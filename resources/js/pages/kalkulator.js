/**
 * Halaman Kalkulator HPP + What-If Simulation.
 * Semua hasil dihitung ulang setiap input berubah (tanpa reload).
 */
import { bootApp, initSaleModal } from './shell.js';
import { deleteProduct, listProducts, saveProduct, saveSimulation } from '../services/db.js';
import { hitungHPP, lengkapiProduk, PRESET_SIMULASI, simulasi } from '../lib/calc.js';
import { grafikSimulasi, perbaruiData } from '../lib/charts.js';
import { angka, bertanda, esc, parseAngka, persen, rupiah } from '../lib/format.js';
import { $, $$, badgeDelta, icon, setLoading, toast } from '../lib/ui.js';

const KOMPOSISI_WARNA = { bahanBaku: '#4d5df0', gasListrik: '#e05a14', kemasan: '#00b894', biayaLain: '#f2a600' };
const FIELD_RUPIAH = ['bahanBaku', 'gasListrik', 'kemasan', 'biayaLain', 'hargaJual'];
const FIELD_ANGKA = ['jumlahProduksi', 'terjualPerHari', 'targetUntung'];

const state = {
    uid: null,
    products: [],
    editingId: null,
    simProductId: 'form',
    simPeriode: 'bulanan',
    simChart: null,
};

export async function init() {
    const { uid } = await bootApp();
    state.uid = uid;
    initSaleModal(uid);

    const form = $('#hpp-form');
    form.addEventListener('input', () => {
        renderHasil();
        if (state.simProductId === 'form') renderSimulasi();
    });
    form.addEventListener('submit', simpanProduk);
    $('#btn-reset').addEventListener('click', resetForm);

    // Target keuntungan: slider + chip
    $('#f-targetUntung').addEventListener('input', syncTargetChips);
    $('#target-chips').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-target]');
        if (!chip) return;
        $('#f-targetUntung').value = chip.dataset.target;
        form.dispatchEvent(new Event('input'));
        syncTargetChips();
    });

    $('#product-list').addEventListener('click', onProductAction);
    initSimulasi();

    renderHasil();
    await muatProduk();
}

/* ------------------------------------------------------------------ */
/* Form HPP                                                            */
/* ------------------------------------------------------------------ */

function bacaForm() {
    const data = { nama: $('#f-nama').value.trim() };
    FIELD_RUPIAH.forEach((k) => (data[k] = parseAngka($(`#f-${k}`).value)));
    FIELD_ANGKA.forEach((k) => (data[k] = Number($(`#f-${k}`).value) || 0));
    return data;
}

function isiForm(p) {
    $('#f-nama').value = p.nama || '';
    FIELD_RUPIAH.forEach((k) => ($(`#f-${k}`).value = p[k] ? new Intl.NumberFormat('id-ID').format(p[k]) : ''));
    FIELD_ANGKA.forEach((k) => ($(`#f-${k}`).value = p[k] ?? ''));
    if (!p.targetUntung) $('#f-targetUntung').value = 40;
    syncTargetChips();
    renderHasil();
}

function syncTargetChips() {
    const v = $('#f-targetUntung').value;
    $('#target-value').textContent = v;
    $$('#target-chips [data-target]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.target === v)));
}

function resetForm() {
    $('#hpp-form').reset();
    state.editingId = null;
    $('#editing-badge').hidden = true;
    $('#save-label').textContent = 'Simpan produk';
    syncTargetChips();
    renderHasil();
    if (state.simProductId === 'form') renderSimulasi();
}

function renderHasil() {
    const input = bacaForm();
    const h = hitungHPP(input);

    $('#r-hpp').textContent = rupiah(h.hpp);
    $('#r-total').textContent = rupiah(h.totalBiaya);
    $('#r-jumlah').textContent = angka(h.jumlahProduksi);
    $('#r-rekom').textContent = rupiah(h.hargaRekomendasi);
    $('#r-target').textContent = input.targetUntung;
    $('#r-untung').textContent = rupiah(h.untungPerProduk);
    $('#r-untung').className = `mt-1 text-xl font-bold ${h.untungPerProduk < 0 ? 'text-bad' : ''}`;
    $('#r-harga-dipakai').textContent = h.valid ? `dengan harga ${rupiah(h.hargaDipakai)}${h.pakaiHargaSendiri ? '' : ' (rekomendasi)'}` : ' ';
    $('#r-margin').textContent = persen(h.margin);
    $('#r-untung-batch').textContent = rupiah(h.untungPerProduksi);

    // Status
    const status = $('#r-status');
    if (!h.valid) {
        status.className = 'badge-neutral';
        status.textContent = 'Isi form untuk mulai';
        $('#r-margin-note').textContent = ' ';
    } else if (h.untungPerProduk < 0) {
        status.className = 'badge-bad';
        status.innerHTML = `${icon('x-circle', 'size-3.5')}Harga di bawah modal`;
        $('#r-margin-note').textContent = 'Rugi di setiap penjualan';
    } else if (h.margin < 15) {
        status.className = 'badge-warn';
        status.innerHTML = `${icon('alert', 'size-3.5')}Margin tipis`;
        $('#r-margin-note').textContent = 'Idealnya di atas 15–20%';
    } else {
        status.className = 'badge-good';
        status.innerHTML = `${icon('check-circle', 'size-3.5')}Harga sehat`;
        $('#r-margin-note').textContent = 'dari harga jual';
    }

    renderBep(h);
    renderKomposisi(h);
}

function renderBep(h) {
    const maks = Math.max(h.jumlahProduksi, 1);
    const bep = Number.isFinite(h.bepUnit) ? h.bepUnit : 0;
    const posisi = Math.min(100, (bep / maks) * 100);

    $('#r-bep').textContent = Number.isFinite(h.bepUnit) ? angka(h.bepUnit) : '–';
    $('#r-bep-max').textContent = angka(h.jumlahProduksi);
    $('#r-bep-bar').style.width = `${posisi}%`;
    $('#r-bep-bar').classList.toggle('rounded-r-full', posisi >= 100);
    $('#r-bep-marker').style.left = `${posisi}%`;

    const teks = $('#r-bep-text');
    if (!h.valid) {
        teks.textContent = 'Isi biaya dan jumlah produksi untuk melihat titik impas.';
    } else if (h.bepTercapai) {
        const sisa = h.jumlahProduksi - h.bepUnit;
        teks.innerHTML = `Modal kembali setelah <strong class="text-ink">${angka(h.bepUnit)} dari ${angka(h.jumlahProduksi)}</strong> produk terjual. ${
            sisa > 0 ? `Sisa <strong class="text-ink">${angka(sisa)}</strong> produk berikutnya adalah keuntungan.` : 'Semua harus terjual untuk balik modal.'
        }`;
    } else {
        teks.innerHTML = `<span class="font-semibold text-bad">Belum balik modal</span> walau semua ${angka(h.jumlahProduksi)} produk terjual. Naikkan harga atau tekan biaya.`;
    }
}

function renderKomposisi(h) {
    const bagian = h.komposisi.filter((k) => k.nilai > 0);
    $('#r-komposisi-bar').innerHTML = bagian
        .map((k) => `<div title="${esc(k.label)} ${persen(k.porsi, 0)}" style="width:${k.porsi}%;background:${KOMPOSISI_WARNA[k.key]}"></div>`)
        .join('');
    $('#r-komposisi').innerHTML = h.komposisi
        .map(
            (k) => `
        <li class="flex items-start gap-2">
            <span class="mt-1 size-2.5 shrink-0 rounded-full" style="background:${KOMPOSISI_WARNA[k.key]}"></span>
            <span><span class="text-ink-2">${esc(k.label)}</span><br><span class="font-semibold">${rupiah(k.nilai)}</span> <span class="text-ink-3">· ${persen(k.porsi, 0)}</span></span>
        </li>`,
        )
        .join('');
}

async function simpanProduk(e) {
    e.preventDefault();
    const data = bacaForm();
    const h = hitungHPP(data);
    if (!data.nama) return toast('Nama produk wajib diisi.', 'error');
    if (!h.valid) return toast('Isi biaya produksi dan jumlah produk dulu.', 'error');

    const done = setLoading($('#hpp-form button[type=submit]'));
    let id;
    try {
        id = await saveProduct(state.uid, data, state.editingId);
    } catch (err) {
        console.error(err);
        toast('Gagal menyimpan ke Firebase.', 'error');
        return done();
    }
    done();
    toast(state.editingId ? `${data.nama} diperbarui.` : `${data.nama} tersimpan ke Firestore.`);
    state.simProductId = id;
    resetForm();
    await muatProduk();
}

/* ------------------------------------------------------------------ */
/* Produk tersimpan                                                    */
/* ------------------------------------------------------------------ */

async function muatProduk() {
    try {
        state.products = (await listProducts(state.uid)).map(lengkapiProduk);
    } catch (err) {
        console.error(err);
        toast('Gagal memuat produk dari Firestore.', 'error');
        state.products = [];
    }
    renderDaftarProduk();
    renderPilihanSimulasi();
    renderSimulasi();
}

function renderDaftarProduk() {
    const list = $('#product-list');
    $('#product-count').textContent = `${state.products.length} produk`;

    if (!state.products.length) {
        list.innerHTML = `
            <div class="col-span-full rounded-2xl bg-page p-5 text-sm text-ink-2">
                Belum ada produk tersimpan. Isi form di samping lalu klik <strong class="text-ink">Simpan produk</strong>.
            </div>`;
        return;
    }

    list.innerHTML = state.products
        .map((p) => {
            const badge = p.hargaJual < p.hpp ? 'badge-bad' : p.margin < 15 ? 'badge-warn' : 'badge-good';
            return `
        <article class="rounded-2xl border border-line p-4 transition hover:border-ink/15 hover:shadow-sm">
            <div class="flex items-start justify-between gap-2">
                <h3 class="font-semibold">${esc(p.nama)}</h3>
                <span class="${badge}">${persen(p.margin, 0)}</span>
            </div>
            <p class="mt-2 text-xs text-ink-3">HPP <span class="font-semibold text-ink-2">${rupiah(p.hpp)}</span> → jual <span class="font-semibold text-ink-2">${rupiah(p.hargaJual)}</span></p>
            <p class="mt-0.5 text-xs text-ink-3">BEP ${Number.isFinite(p.bepUnit) ? angka(p.bepUnit) : '–'} dari ${angka(p.jumlahProduksi)} produk</p>
            <div class="mt-3 flex gap-1.5">
                <button type="button" data-action="edit" data-id="${esc(p.id)}" class="chip py-1.5">${icon('pencil', 'size-3.5')}Edit</button>
                <button type="button" data-action="sim" data-id="${esc(p.id)}" class="chip py-1.5">${icon('sliders', 'size-3.5')}Simulasi</button>
                <button type="button" data-action="delete" data-id="${esc(p.id)}" class="chip ml-auto px-2.5 py-1.5" aria-label="Hapus ${esc(p.nama)}">${icon('trash', 'size-3.5')}</button>
            </div>
        </article>`;
        })
        .join('');
}

async function onProductAction(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const p = state.products.find((x) => x.id === btn.dataset.id);
    if (!p) return;

    if (btn.dataset.action === 'edit') {
        state.editingId = p.id;
        isiForm(p);
        $('#editing-badge').hidden = false;
        $('#editing-badge span').textContent = `Mengedit ${p.nama}`;
        $('#save-label').textContent = 'Simpan perubahan';
        $('#hpp-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (btn.dataset.action === 'sim') {
        state.simProductId = p.id;
        $('#sim-product').value = p.id;
        renderSimulasi();
        $('#simulasi').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (btn.dataset.action === 'delete') {
        if (!confirm(`Hapus produk ${p.nama}? Catatan penjualannya tetap tersimpan.`)) return;
        await deleteProduct(state.uid, p.id);
        if (state.simProductId === p.id) state.simProductId = 'form';
        toast(`${p.nama} dihapus.`);
        muatProduk();
    }
}

/* ------------------------------------------------------------------ */
/* What-If Simulation                                                  */
/* ------------------------------------------------------------------ */

function initSimulasi() {
    const presets = $('#sim-presets');
    presets.insertAdjacentHTML(
        'beforeend',
        PRESET_SIMULASI.map((p) => `<button type="button" class="chip" data-preset="${p.id}">${esc(p.label)}</button>`).join('') +
            `<button type="button" class="chip" data-preset="reset">${icon('refresh', 'size-3.5')}Reset</button>`,
    );

    presets.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-preset]');
        if (!chip) return;
        const preset = PRESET_SIMULASI.find((p) => p.id === chip.dataset.preset);
        const params = { hargaDelta: 0, bahanPct: 0, volumePct: 0, ...(preset?.params || {}) };
        $('#sim-harga').value = params.hargaDelta;
        $('#sim-bahan').value = params.bahanPct;
        $('#sim-volume').value = params.volumePct;
        $$('[data-preset]', presets).forEach((c) => c.setAttribute('aria-pressed', String(c === chip && !!preset)));
        renderSimulasi();
    });

    ['#sim-harga', '#sim-bahan', '#sim-volume'].forEach((sel) =>
        $(sel).addEventListener('input', () => {
            $$('[data-preset]').forEach((c) => c.setAttribute('aria-pressed', 'false'));
            renderSimulasi();
        }),
    );

    $('#sim-product').addEventListener('change', (e) => {
        state.simProductId = e.target.value;
        renderSimulasi();
    });

    $('#sim-period').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-period]');
        if (!btn) return;
        state.simPeriode = btn.dataset.period;
        $$('#sim-period button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderSimulasi();
    });

    $('#sim-save').addEventListener('click', simpanSimulasi);
}

function renderPilihanSimulasi() {
    const select = $('#sim-product');
    select.innerHTML =
        `<option value="form">Produk di form kalkulator</option>` +
        state.products.map((p) => `<option value="${esc(p.id)}">${esc(p.nama)}</option>`).join('');
    if (state.simProductId !== 'form' && !state.products.some((p) => p.id === state.simProductId)) state.simProductId = 'form';
    // Default ke produk pertama bila form kosong
    if (state.simProductId === 'form' && !hitungHPP(bacaForm()).valid && state.products.length) {
        state.simProductId = state.products[0].id;
    }
    select.value = state.simProductId;
}

function produkSimulasi() {
    if (state.simProductId === 'form') {
        const input = bacaForm();
        return { ...lengkapiProduk(input), nama: input.nama || 'Produk di form' };
    }
    return state.products.find((p) => p.id === state.simProductId);
}

function paramsSimulasi() {
    return {
        hargaDelta: Number($('#sim-harga').value),
        bahanPct: Number($('#sim-bahan').value),
        volumePct: Number($('#sim-volume').value),
    };
}

function renderSimulasi() {
    const params = paramsSimulasi();
    $('#sim-harga-val').textContent = bertanda(params.hargaDelta);
    $('#sim-bahan-val').textContent = bertanda(params.bahanPct, (n) => `${n}%`);
    $('#sim-volume-val').textContent = bertanda(params.volumePct, (n) => `${n}%`);

    const produk = produkSimulasi();
    const valid = produk && produk.hpp > 0 && produk.hargaJual > 0;
    const sim = simulasi(valid ? produk : { hpp: 0, hargaJual: 0 }, params, state.simPeriode);
    const { awal, hasil, delta } = sim;
    const label = state.simPeriode === 'bulanan' ? 'per bulan' : 'per hari';

    // Kartu perbandingan
    const kartu = [
        { judul: `Omzet ${label}`, a: rupiah(awal.omzet), b: rupiah(hasil.omzet), d: badgeDelta(delta.omzet, bertanda(delta.omzet)) },
        {
            judul: `Keuntungan ${label}`,
            a: rupiah(awal.untung),
            b: rupiah(hasil.untung),
            d: badgeDelta(delta.untung, `${bertanda(delta.untung)} (${bertanda(delta.untungPct, (n) => persen(n, 0))})`),
            sorot: true,
        },
        { judul: 'Margin', a: persen(awal.margin), b: persen(hasil.margin), d: badgeDelta(delta.margin, bertanda(delta.margin, (n) => `${persen(n)} poin`)) },
    ];
    $('#sim-cards').innerHTML = kartu
        .map(
            (k) => `
        <div class="rounded-2xl ${k.sorot ? 'bg-brand text-white' : 'border border-line'} p-4">
            <p class="text-xs ${k.sorot ? 'text-white/75' : 'text-ink-3'}">${k.judul}</p>
            <p class="mt-1 text-xl font-bold tracking-tight">${k.b}</p>
            <p class="mt-0.5 text-xs ${k.sorot ? 'text-white/70' : 'text-ink-3'}">dari ${k.a}</p>
            <div class="mt-2 ${k.sorot ? '[&>span]:bg-white [&>span]:text-ink' : ''}">${k.d}</div>
        </div>`,
        )
        .join('');

    // Insight kalimat sederhana
    $('#sim-insight p').innerHTML = valid ? insightSimulasi(produk, params, sim, label) : 'Isi form kalkulator atau pilih produk tersimpan untuk mulai simulasi.';

    // Grafik
    const dataAwal = [awal.omzet, awal.biaya, awal.untung];
    const dataHasil = [hasil.omzet, hasil.biaya, hasil.untung];
    if (!state.simChart) state.simChart = grafikSimulasi($('#sim-chart'), { awal: dataAwal, hasil: dataHasil });
    else perbaruiData(state.simChart, [dataAwal, dataHasil]);

    // Tabel
    const baris = [
        ['Harga jual', rupiah(awal.harga), rupiah(hasil.harga), bertanda(hasil.harga - awal.harga)],
        ['HPP', rupiah(awal.hpp), rupiah(hasil.hpp), bertanda(hasil.hpp - awal.hpp)],
        ['Terjual', angka(awal.volume), angka(hasil.volume), bertanda(hasil.volume - awal.volume, (n) => angka(n))],
        ['Omzet', rupiah(awal.omzet), rupiah(hasil.omzet), bertanda(delta.omzet)],
        ['Biaya', rupiah(awal.biaya), rupiah(hasil.biaya), bertanda(delta.biaya)],
        ['Keuntungan', rupiah(awal.untung), rupiah(hasil.untung), bertanda(delta.untung)],
    ];
    $('#sim-table').innerHTML = baris
        .map(
            ([n, a, b, d], i) => `
        <tr class="${i === baris.length - 1 ? 'font-bold' : ''}">
            <td class="py-2 pr-2 text-ink-2 ${i === baris.length - 1 ? 'text-ink' : ''}">${n}</td>
            <td class="py-2 text-right">${a}</td>
            <td class="py-2 text-right">${b}</td>
            <td class="py-2 pl-2 text-right text-ink-2">${d}</td>
        </tr>`,
        )
        .join('');
}

function insightSimulasi(produk, params, sim, label) {
    const perubahan = [];
    if (params.hargaDelta) perubahan.push(`harga ${produk.nama} ${params.hargaDelta > 0 ? 'naik' : 'turun'} ${rupiah(Math.abs(params.hargaDelta))}`);
    if (params.bahanPct) perubahan.push(`bahan baku ${params.bahanPct > 0 ? 'naik' : 'turun'} ${Math.abs(params.bahanPct)}%`);
    if (params.volumePct) perubahan.push(`penjualan ${params.volumePct > 0 ? 'naik' : 'turun'} ${Math.abs(params.volumePct)}%`);

    if (!perubahan.length) {
        return `Kondisi sekarang: ${produk.nama} menghasilkan untung <strong>${rupiah(sim.awal.untung)}</strong> ${label}. Pilih skenario untuk membandingkan.`;
    }

    const d = sim.delta.untung;
    const arah = d >= 0 ? 'naik' : 'turun';
    let saran = '';
    if (sim.hasil.untung < 0) saran = ' Hati-hati, kondisi ini membuat usaha rugi.';
    else if (params.bahanPct > 0 && d < 0) {
        const kompensasi = Math.ceil(((produk.bahanBaku / (produk.jumlahProduksi || 1)) * params.bahanPct) / 100 / 100) * 100;
        saran = ` Untuk menutupnya, harga perlu naik sekitar ${rupiah(kompensasi)}.`;
    }

    return `Jika ${perubahan.join(', ')}, keuntungan ${label} <strong>${arah} ${rupiah(Math.abs(d))}</strong> menjadi <strong>${rupiah(sim.hasil.untung)}</strong>.${saran}`;
}

async function simpanSimulasi() {
    const produk = produkSimulasi();
    if (!produk || !(produk.hpp > 0)) return toast('Belum ada produk untuk disimulasikan.', 'error');
    const params = paramsSimulasi();
    const sim = simulasi(produk, params, state.simPeriode);

    const done = setLoading($('#sim-save'));
    try {
        await saveSimulation(state.uid, {
            productId: state.simProductId === 'form' ? null : state.simProductId,
            productName: produk.nama,
            periode: state.simPeriode,
            params,
            awal: sim.awal,
            hasil: sim.hasil,
            delta: sim.delta,
        });
        toast('Simulasi tersimpan ke Firestore.');
    } catch (err) {
        console.error(err);
        toast('Gagal menyimpan simulasi.', 'error');
    } finally {
        done();
    }
}
