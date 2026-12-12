/**
 * Akses data Cloud Firestore.
 *
 * Struktur data (semua milik satu user, dijaga oleh firestore.rules):
 *
 *   users/{uid}                         profil usaha
 *   users/{uid}/products/{productId}    produk + input & hasil HPP
 *   users/{uid}/sales/{saleId}          catatan penjualan harian
 *   users/{uid}/simulations/{simId}     simulasi What-If yang disimpan
 *   users/{uid}/mentorChats/{msgId}     riwayat obrolan AI Mentor
 */
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
    where,
    writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { hitungHPP } from '../lib/calc.js';
import { hariLalu } from '../lib/format.js';

const userDoc = (uid) => doc(db, 'users', uid);
const col = (uid, name) => collection(db, 'users', uid, name);
const withId = (snap) => ({ id: snap.id, ...snap.data() });

/* ------------------------------ Profil ---------------------------------- */

export async function getProfile(uid) {
    const snap = await getDoc(userDoc(uid));
    return snap.exists() ? snap.data() : null;
}

/** Buat profil baru (dipanggil sekali saat daftar) */
export function createProfile(uid, data) {
    return setDoc(userDoc(uid), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

/** Ubah sebagian profil */
export function saveProfile(uid, data) {
    return setDoc(userDoc(uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

/* ------------------------------ Produk ---------------------------------- */

const FIELD_INPUT_PRODUK = [
    'nama',
    'bahanBaku',
    'gasListrik',
    'kemasan',
    'biayaLain',
    'jumlahProduksi',
    'targetUntung',
    'hargaJual',
    'terjualPerHari',
];

/** Simpan input + hasil hitung (hasil ikut disimpan agar mudah dibaca di Firebase Console) */
function dokumenProduk(input) {
    const data = Object.fromEntries(FIELD_INPUT_PRODUK.map((k) => [k, input[k] ?? null]));
    const h = hitungHPP(input);
    return {
        ...data,
        hasil: {
            totalBiaya: h.totalBiaya,
            hpp: Math.round(h.hpp * 100) / 100,
            hargaRekomendasi: h.hargaRekomendasi,
            hargaDipakai: h.hargaDipakai,
            untungPerProduk: Math.round(h.untungPerProduk * 100) / 100,
            margin: Math.round(h.margin * 10) / 10,
            bepUnit: Number.isFinite(h.bepUnit) ? h.bepUnit : null,
        },
        updatedAt: serverTimestamp(),
    };
}

export async function listProducts(uid) {
    const snap = await getDocs(query(col(uid, 'products'), orderBy('createdAt', 'asc')));
    return snap.docs.map(withId);
}

export async function saveProduct(uid, input, id = null) {
    if (id) {
        await updateDoc(doc(col(uid, 'products'), id), dokumenProduk(input));
        return id;
    }
    const ref = await addDoc(col(uid, 'products'), { ...dokumenProduk(input), createdAt: serverTimestamp() });
    return ref.id;
}

export function deleteProduct(uid, id) {
    return deleteDoc(doc(col(uid, 'products'), id));
}

/* ----------------------------- Penjualan -------------------------------- */

/** Ambil penjualan sejak N hari lalu (default 60 hari) */
export async function listSales(uid, sejakHari = 60) {
    const snap = await getDocs(
        query(col(uid, 'sales'), where('tanggal', '>=', hariLalu(sejakHari)), orderBy('tanggal', 'desc')),
    );
    // Urutkan juga per waktu input untuk tanggal yang sama (tanpa perlu composite index)
    const waktu = (s) => s.createdAt?.toMillis?.() ?? 0;
    return snap.docs.map(withId).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || waktu(b) - waktu(a));
}

/**
 * @param {{productId, productName, qty, hargaJual, hpp, tanggal}} sale
 */
export async function addSale(uid, sale) {
    const qty = Number(sale.qty) || 0;
    const omzet = qty * (Number(sale.hargaJual) || 0);
    const biaya = qty * (Number(sale.hpp) || 0);
    const ref = await addDoc(col(uid, 'sales'), {
        productId: sale.productId,
        productName: sale.productName,
        qty,
        hargaJual: Number(sale.hargaJual) || 0,
        hpp: Math.round((Number(sale.hpp) || 0) * 100) / 100,
        omzet,
        biaya: Math.round(biaya),
        untung: Math.round(omzet - biaya),
        tanggal: sale.tanggal,
        createdAt: serverTimestamp(),
    });
    return ref.id;
}

export function deleteSale(uid, id) {
    return deleteDoc(doc(col(uid, 'sales'), id));
}

/* ----------------------------- Simulasi --------------------------------- */

export async function saveSimulation(uid, sim) {
    const ref = await addDoc(col(uid, 'simulations'), { ...sim, createdAt: serverTimestamp() });
    return ref.id;
}

export async function listSimulations(uid, max = 5) {
    const snap = await getDocs(query(col(uid, 'simulations'), orderBy('createdAt', 'desc'), limit(max)));
    return snap.docs.map(withId);
}

/* ---------------------------- AI Mentor --------------------------------- */

export function addMentorMessage(uid, message) {
    return addDoc(col(uid, 'mentorChats'), { ...message, createdAt: serverTimestamp() });
}

export async function listMentorMessages(uid, max = 30) {
    const snap = await getDocs(query(col(uid, 'mentorChats'), orderBy('createdAt', 'desc'), limit(max)));
    return snap.docs.map(withId).reverse();
}

export async function clearMentorMessages(uid) {
    const snap = await getDocs(col(uid, 'mentorChats'));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
}

/* ---------------------------- Data contoh ------------------------------- */

/**
 * Isi akun dengan data contoh (3 produk + penjualan 21 hari) untuk demo ke juri.
 */
export async function seedDemoData(uid) {
    const produkContoh = [
        { nama: 'Nasi Goreng', bahanBaku: 180000, gasListrik: 25000, kemasan: 20000, biayaLain: 0, jumlahProduksi: 40, targetUntung: 40, hargaJual: 10000, terjualPerHari: 36 },
        { nama: 'Es Teh Manis', bahanBaku: 30000, gasListrik: 5000, kemasan: 25000, biayaLain: 0, jumlahProduksi: 60, targetUntung: 100, hargaJual: 3000, terjualPerHari: 55 },
        { nama: 'Gorengan', bahanBaku: 65000, gasListrik: 15000, kemasan: 10000, biayaLain: 0, jumlahProduksi: 100, targetUntung: 50, hargaJual: 1000, terjualPerHari: 85 },
    ];

    const batch = writeBatch(db);
    const produk = produkContoh.map((p) => {
        const ref = doc(col(uid, 'products'));
        batch.set(ref, { ...dokumenProduk(p), createdAt: serverTimestamp() });
        return { id: ref.id, ...p, hpp: hitungHPP(p).hpp };
    });

    // Penjualan 21 hari terakhir dengan variasi wajar + tren naik di minggu terakhir
    const acak = mulberry32(42);
    for (let i = 20; i >= 0; i--) {
        if (i === 9 || i === 16) continue; // dua hari libur / lupa catat
        const tanggal = hariLalu(i);
        const faktorTren = i <= 6 ? 1.12 : 1;
        for (const p of produk) {
            const qty = Math.max(0, Math.round(p.terjualPerHari * faktorTren * (0.8 + acak() * 0.35)));
            const omzet = qty * p.hargaJual;
            const biaya = Math.round(qty * p.hpp);
            batch.set(doc(col(uid, 'sales')), {
                productId: p.id,
                productName: p.nama,
                qty,
                hargaJual: p.hargaJual,
                hpp: Math.round(p.hpp * 100) / 100,
                omzet,
                biaya,
                untung: omzet - biaya,
                tanggal,
                demo: true,
                createdAt: serverTimestamp(),
            });
        }
    }

    await batch.commit();
}

/** PRNG kecil supaya data contoh selalu sama (deterministik) */
function mulberry32(seed) {
    return function () {
        let t = (seed += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
