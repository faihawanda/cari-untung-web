/**
 * Shell untuk halaman aplikasi (dashboard, kalkulator, mentor):
 * cek login, isi nama user, tombol keluar, modal "Catat Penjualan".
 */
import { isFirebaseConfigured } from '../firebase.js';
import { keluar, requireUser } from '../services/auth.js';
import { addSale, getProfile, listProducts, seedDemoData } from '../services/db.js';
import { lengkapiProduk } from '../lib/calc.js';
import { bindRupiahInputs, esc, isoDate, parseAngka, rupiah, sapaanWaktu, tanggalPanjang } from '../lib/format.js';
import { $, $$, bindModals, closeModal, openModal, setLoading, toast } from '../lib/ui.js';

/**
 * @returns {Promise<{user, profile, uid}>}
 */
export async function bootApp() {
    bindModals();
    bindRupiahInputs();

    if (!isFirebaseConfigured) {
        $('#firebase-warning')?.removeAttribute('hidden');
        $('#app-loading')?.remove();
        return new Promise(() => {});
    }

    const user = await requireUser();
    const profile = (await getProfile(user.uid)) || { namaPemilik: user.displayName || 'Juragan', namaUsaha: 'Warung Saya' };

    const namaDepan = (profile.namaPemilik || 'Juragan').split(' ')[0];
    $$('[data-user-name]').forEach((el) => (el.textContent = profile.namaPemilik || 'Juragan'));
    $$('[data-user-first-name]').forEach((el) => (el.textContent = namaDepan));
    $$('[data-business-name]').forEach((el) => (el.textContent = profile.namaUsaha || 'Warung Saya'));
    $$('[data-user-initial]').forEach((el) => (el.textContent = namaDepan.charAt(0).toUpperCase()));
    $$('[data-greeting]').forEach((el) => (el.textContent = sapaanWaktu()));
    $$('[data-today]').forEach((el) => (el.textContent = tanggalPanjang()));
    $$('[data-logout]').forEach((btn) => btn.addEventListener('click', keluar));

    $('#app-loading')?.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => $('#app-loading')?.remove(), 300);

    return { user, profile, uid: user.uid };
}

/**
 * Modal "Catat Penjualan" (ada di semua halaman aplikasi).
 * @param {string} uid
 * @param {() => void} onSaved dipanggil setelah data tersimpan
 */
export function initSaleModal(uid, onSaved = () => {}) {
    const form = $('#sale-form');
    if (!form) return;
    let products = [];

    const select = $('#sale-product', form);
    const harga = $('#sale-price', form);
    const qty = $('#sale-qty', form);
    const tanggal = $('#sale-date', form);
    const total = $('#sale-total', form);
    const kosong = $('#sale-empty');

    const hitungTotal = () => {
        total.textContent = rupiah(parseAngka(harga.value) * (Number(qty.value) || 0));
    };

    const isiHarga = () => {
        const p = products.find((x) => x.id === select.value);
        if (p) harga.value = new Intl.NumberFormat('id-ID').format(p.hargaJual);
        hitungTotal();
    };

    async function muatProduk() {
        products = (await listProducts(uid)).map(lengkapiProduk);
        select.innerHTML = products.map((p) => `<option value="${esc(p.id)}">${esc(p.nama)}</option>`).join('');
        form.hidden = !products.length;
        kosong.hidden = Boolean(products.length);
        tanggal.value = isoDate();
        tanggal.max = isoDate();
        isiHarga();
    }

    $$('[data-open-sale]').forEach((btn) =>
        btn.addEventListener('click', async () => {
            openModal('sale-modal');
            await muatProduk();
            qty.focus();
        }),
    );

    select.addEventListener('change', isiHarga);
    harga.addEventListener('input', hitungTotal);
    qty.addEventListener('input', hitungTotal);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const p = products.find((x) => x.id === select.value);
        const jumlah = Number(qty.value);
        if (!p || !(jumlah > 0)) {
            toast('Pilih produk dan isi jumlah terjual dulu ya.', 'error');
            return;
        }
        const done = setLoading($('button[type=submit]', form));
        try {
            await addSale(uid, {
                productId: p.id,
                productName: p.nama,
                qty: jumlah,
                hargaJual: parseAngka(harga.value) || p.hargaJual,
                hpp: p.hpp,
                tanggal: tanggal.value || isoDate(),
            });
            toast(`Penjualan ${p.nama} tersimpan.`);
            qty.value = '';
            closeModal('sale-modal');
            onSaved();
        } catch (err) {
            console.error(err);
            toast('Gagal menyimpan ke Firebase. Cek koneksi & rules.', 'error');
        } finally {
            done();
        }
    });
}

/** Tombol "Isi data contoh" */
export function bindSeedButtons(uid, onDone = () => {}) {
    $$('[data-seed-demo]').forEach((btn) =>
        btn.addEventListener('click', async () => {
            const done = setLoading(btn, 'Mengisi data…');
            try {
                await seedDemoData(uid);
                toast('Data contoh berhasil ditambahkan ke Firestore.');
                onDone();
            } catch (err) {
                console.error(err);
                toast('Gagal mengisi data contoh.', 'error');
            } finally {
                done();
            }
        }),
    );
}
