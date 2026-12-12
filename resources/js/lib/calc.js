/**
 * Semua rumus bisnis Cari Untung dalam fungsi murni (tanpa Firebase / DOM),
 * supaya gampang dites dan dijelaskan ke juri.
 */
import { hariLalu, isoDate } from './format.js';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/* -------------------------------------------------------------------------- */
/* A. Smart HPP Calculator                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Pembulatan harga ala warung: ke atas, kelipatan Rp100 (di bawah Rp5.000)
 * atau Rp500 (Rp5.000 ke atas).
 */
export function bulatkanHarga(x) {
    if (!(x > 0)) return 0;
    const step = x < 5000 ? 100 : 500;
    return Math.ceil(x / step) * step;
}

/**
 * @param {object} input semua biaya untuk SEKALI produksi
 * @param {number} input.bahanBaku
 * @param {number} input.gasListrik
 * @param {number} input.kemasan
 * @param {number} [input.biayaLain]
 * @param {number} input.jumlahProduksi  jumlah produk yang dihasilkan
 * @param {number} input.targetUntung    % dari HPP (markup), mis. 30
 * @param {number} [input.hargaJual]     harga jual sekarang (opsional)
 */
export function hitungHPP(input) {
    const bahanBaku = num(input.bahanBaku);
    const gasListrik = num(input.gasListrik);
    const kemasan = num(input.kemasan);
    const biayaLain = num(input.biayaLain);
    const jumlahProduksi = Math.max(0, num(input.jumlahProduksi));
    const targetUntung = num(input.targetUntung);

    const totalBiaya = bahanBaku + gasListrik + kemasan + biayaLain;
    const hpp = jumlahProduksi > 0 ? totalBiaya / jumlahProduksi : 0;
    const hargaRekomendasi = bulatkanHarga(hpp * (1 + targetUntung / 100));
    const hargaDipakai = num(input.hargaJual) > 0 ? num(input.hargaJual) : hargaRekomendasi;

    const untungPerProduk = hargaDipakai - hpp;
    const margin = hargaDipakai > 0 ? (untungPerProduk / hargaDipakai) * 100 : 0;
    const untungPerProduksi = untungPerProduk * jumlahProduksi;

    // BEP (unit): berapa produk harus laku supaya biaya sekali produksi kembali.
    const bepUnit = hargaDipakai > 0 ? Math.ceil(totalBiaya / hargaDipakai) : Infinity;
    const bepTercapai = Number.isFinite(bepUnit) && bepUnit <= jumlahProduksi;

    const komposisi = [
        { key: 'bahanBaku', label: 'Bahan baku', nilai: bahanBaku },
        { key: 'gasListrik', label: 'Gas & listrik', nilai: gasListrik },
        { key: 'kemasan', label: 'Kemasan', nilai: kemasan },
        { key: 'biayaLain', label: 'Lainnya', nilai: biayaLain },
    ].map((k) => ({ ...k, porsi: totalBiaya > 0 ? (k.nilai / totalBiaya) * 100 : 0 }));

    return {
        totalBiaya,
        hpp,
        hargaRekomendasi,
        hargaDipakai,
        pakaiHargaSendiri: num(input.hargaJual) > 0,
        untungPerProduk,
        untungPerProduksi,
        margin,
        bepUnit,
        bepTercapai,
        jumlahProduksi,
        komposisi,
        valid: totalBiaya > 0 && jumlahProduksi > 0,
    };
}

/* -------------------------------------------------------------------------- */
/* B. What-If Simulation                                                      */
/* -------------------------------------------------------------------------- */

export const PRESET_SIMULASI = [
    { id: 'harga-naik', label: 'Harga jual +Rp500', params: { hargaDelta: 500 } },
    { id: 'bahan-naik', label: 'Bahan baku +15%', params: { bahanPct: 15 } },
    { id: 'jual-turun', label: 'Penjualan −10%', params: { volumePct: -10 } },
    { id: 'jual-naik', label: 'Penjualan +20%', params: { volumePct: 20 } },
];

function proyeksi(harga, hpp, volume) {
    const omzet = harga * volume;
    const biaya = hpp * volume;
    const untung = omzet - biaya;
    return { harga, hpp, volume, omzet, biaya, untung, margin: omzet > 0 ? (untung / omzet) * 100 : 0 };
}

/**
 * Asumsi: biaya per produk (HPP) ikut jumlah produksi, dan produksi menyesuaikan penjualan.
 *
 * @param {object} produk  { hargaJual, hpp, bahanBaku, jumlahProduksi, terjualPerHari }
 * @param {object} params  { hargaDelta (Rp), bahanPct (%), volumePct (%) }
 * @param {'harian'|'bulanan'} periode
 */
export function simulasi(produk, params = {}, periode = 'bulanan') {
    const hari = periode === 'bulanan' ? 30 : 1;
    const hargaDelta = num(params.hargaDelta);
    const bahanPct = num(params.bahanPct);
    const volumePct = num(params.volumePct);

    const hpp = num(produk.hpp);
    const harga = num(produk.hargaJual);
    const volumeHarian = num(produk.terjualPerHari) || num(produk.jumlahProduksi);
    const bahanPerUnit = num(produk.jumlahProduksi) > 0 ? num(produk.bahanBaku) / num(produk.jumlahProduksi) : 0;

    const awal = proyeksi(harga, hpp, volumeHarian * hari);
    const hasil = proyeksi(
        Math.max(0, harga + hargaDelta),
        hpp + bahanPerUnit * (bahanPct / 100),
        volumeHarian * (1 + volumePct / 100) * hari,
    );

    const selisih = (key) => hasil[key] - awal[key];
    const persenUbah = (key) => (awal[key] !== 0 ? ((hasil[key] - awal[key]) / Math.abs(awal[key])) * 100 : 0);

    return {
        periode,
        awal,
        hasil,
        delta: {
            omzet: selisih('omzet'),
            biaya: selisih('biaya'),
            untung: selisih('untung'),
            margin: selisih('margin'),
            omzetPct: persenUbah('omzet'),
            untungPct: persenUbah('untung'),
        },
    };
}

/* -------------------------------------------------------------------------- */
/* D. Dashboard Keuangan                                                      */
/* -------------------------------------------------------------------------- */

/** Nilai satu transaksi penjualan (fallback kalau field turunan belum ada) */
export function nilaiPenjualan(s) {
    const qty = num(s.qty);
    const omzet = s.omzet != null ? num(s.omzet) : qty * num(s.hargaJual);
    const biaya = s.biaya != null ? num(s.biaya) : qty * num(s.hpp);
    return { qty, omzet, biaya, untung: omzet - biaya };
}

/** Status usaha: Untung / Impas / Rugi (impas = untung dalam ±2% omzet) */
export function statusUsaha(omzet, untung) {
    if (omzet <= 0 && untung === 0) return { key: 'kosong', label: 'Belum ada data' };
    const batas = Math.max(omzet * 0.02, 1);
    if (untung > batas) return { key: 'untung', label: 'Untung' };
    if (untung < -batas) return { key: 'rugi', label: 'Rugi' };
    return { key: 'impas', label: 'Impas' };
}

/**
 * Ringkasan keuangan untuk N hari terakhir (termasuk hari ini).
 */
export function ringkasanKeuangan(sales, { hari = 30, today = new Date() } = {}) {
    const mulai = hariLalu(hari - 1, today);
    const dalamPeriode = sales.filter((s) => s.tanggal >= mulai);

    // Seri harian (hari kosong tetap muncul sebagai 0)
    const seri = [];
    for (let i = hari - 1; i >= 0; i--) {
        seri.push({ tanggal: hariLalu(i, today), omzet: 0, biaya: 0, untung: 0, qty: 0 });
    }
    const idx = Object.fromEntries(seri.map((d, i) => [d.tanggal, i]));

    const perProduk = new Map();
    let omzet = 0;
    let biaya = 0;
    let qty = 0;

    for (const s of dalamPeriode) {
        const v = nilaiPenjualan(s);
        omzet += v.omzet;
        biaya += v.biaya;
        qty += v.qty;

        const d = seri[idx[s.tanggal]];
        if (d) {
            d.omzet += v.omzet;
            d.biaya += v.biaya;
            d.untung += v.untung;
            d.qty += v.qty;
        }

        const key = s.productId || s.productName;
        const p = perProduk.get(key) || { productId: s.productId, nama: s.productName, omzet: 0, untung: 0, qty: 0 };
        p.omzet += v.omzet;
        p.untung += v.untung;
        p.qty += v.qty;
        perProduk.set(key, p);
    }

    const untung = omzet - biaya;
    const produk = [...perProduk.values()]
        .map((p) => ({ ...p, porsiUntung: untung > 0 ? (p.untung / untung) * 100 : 0 }))
        .sort((a, b) => b.untung - a.untung);

    return {
        hari,
        mulai,
        omzet,
        biaya,
        untung,
        qty,
        margin: omzet > 0 ? (untung / omzet) * 100 : 0,
        transaksi: dalamPeriode.length,
        status: statusUsaha(omzet, untung),
        seri,
        produk,
        produkTerbaik: produk[0] || null,
    };
}

/** Perbandingan omzet 7 hari terakhir vs 7 hari sebelumnya */
export function trenMingguan(sales, today = new Date()) {
    const awalIni = hariLalu(6, today);
    const awalLalu = hariLalu(13, today);
    let ini = 0;
    let lalu = 0;
    for (const s of sales) {
        const { omzet } = nilaiPenjualan(s);
        if (s.tanggal >= awalIni) ini += omzet;
        else if (s.tanggal >= awalLalu) lalu += omzet;
    }
    return { ini, lalu, persen: lalu > 0 ? ((ini - lalu) / lalu) * 100 : null };
}

/* -------------------------------------------------------------------------- */
/* Fitur pembeda: Indeks Kesehatan Usaha (0–100)                              */
/* -------------------------------------------------------------------------- */

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * Skor transparan dari 4 komponen (total 100):
 *  1. Margin keuntungan   (30) — margin 30% atau lebih = penuh.
 *  2. Titik impas         (25) — porsi produk yang rata-rata penjualan hariannya ≥ BEP.
 *  3. Stabilitas penjualan(25) — koefisien variasi omzet harian ≤ 15% = penuh, ≥ 60% = 0.
 *  4. Kelengkapan catatan (20) — hari yang tercatat dari 14 hari terakhir.
 */
export function indeksKesehatan({ sales, products, today = new Date(), jendela = 14 }) {
    const mulai = hariLalu(jendela - 1, today);
    const terbaru = sales.filter((s) => s.tanggal >= mulai);

    // 1. Margin
    let omzet = 0;
    let untung = 0;
    for (const s of terbaru) {
        const v = nilaiPenjualan(s);
        omzet += v.omzet;
        untung += v.untung;
    }
    const margin = omzet > 0 ? (untung / omzet) * 100 : 0;
    const skorMargin = clamp01(margin / 30) * 30;

    // 2. Titik impas
    const hariTercatat = new Set(terbaru.map((s) => s.tanggal));
    const nHari = Math.max(1, hariTercatat.size);
    const qtyPerProduk = {};
    for (const s of terbaru) qtyPerProduk[s.productId] = (qtyPerProduk[s.productId] || 0) + num(s.qty);
    const produkValid = products.filter((p) => Number.isFinite(p.bepUnit) && p.bepUnit > 0);
    const lolosBep = produkValid.filter((p) => (qtyPerProduk[p.id] || 0) / nHari >= p.bepUnit).length;
    const rasioBep = produkValid.length ? lolosBep / produkValid.length : 0;
    const skorBep = rasioBep * 25;

    // 3. Stabilitas (hanya hari yang tercatat; hari bolong dinilai di komponen 4)
    const omzetHarian = {};
    for (const s of terbaru) omzetHarian[s.tanggal] = (omzetHarian[s.tanggal] || 0) + nilaiPenjualan(s).omzet;
    const nilai = Object.values(omzetHarian);
    let cv = null;
    if (nilai.length >= 3) {
        const rata = nilai.reduce((a, b) => a + b, 0) / nilai.length;
        const sd = Math.sqrt(nilai.reduce((a, b) => a + (b - rata) ** 2, 0) / nilai.length);
        cv = rata > 0 ? sd / rata : 1;
    }
    const skorStabil = cv === null ? 0 : clamp01((0.6 - cv) / (0.6 - 0.15)) * 25;

    // 4. Kelengkapan pencatatan
    const skorCatat = (hariTercatat.size / jendela) * 20;

    const total = Math.round(skorMargin + skorBep + skorStabil + skorCatat);

    return {
        total,
        kategori: kategoriKesehatan(total),
        komponen: [
            {
                key: 'margin',
                label: 'Margin keuntungan',
                skor: skorMargin,
                maks: 30,
                detail: `Margin ${margin.toFixed(1).replace('.', ',')}% (penuh di ≥30%)`,
            },
            {
                key: 'bep',
                label: 'Titik impas',
                skor: skorBep,
                maks: 25,
                detail: produkValid.length
                    ? `${lolosBep} dari ${produkValid.length} produk laku di atas BEP`
                    : 'Belum ada produk dengan BEP',
            },
            {
                key: 'stabil',
                label: 'Stabilitas penjualan',
                skor: skorStabil,
                maks: 25,
                detail: cv === null ? 'Butuh minimal 3 hari data' : `Variasi omzet harian ${(cv * 100).toFixed(0)}% (penuh di ≤15%)`,
            },
            {
                key: 'catat',
                label: 'Kelengkapan pencatatan',
                skor: skorCatat,
                maks: 20,
                detail: `${hariTercatat.size} dari ${jendela} hari tercatat`,
            },
        ],
    };
}

export function kategoriKesehatan(skor) {
    if (skor >= 80) return { key: 'sangat-baik', label: 'Sangat Baik' };
    if (skor >= 65) return { key: 'baik', label: 'Baik' };
    if (skor >= 45) return { key: 'cukup', label: 'Cukup' };
    return { key: 'perlu-perhatian', label: 'Perlu Perhatian' };
}

/** Lengkapi dokumen produk dari Firestore dengan hasil hitungan terbaru */
export function lengkapiProduk(p) {
    const h = hitungHPP(p);
    return {
        ...p,
        totalBiaya: h.totalBiaya,
        hpp: h.hpp,
        hargaRekomendasi: h.hargaRekomendasi,
        hargaJual: h.hargaDipakai,
        untungPerProduk: h.untungPerProduk,
        margin: h.margin,
        bepUnit: h.bepUnit,
        komposisi: h.komposisi,
        terjualPerHari: num(p.terjualPerHari) || h.jumlahProduksi,
    };
}

export { isoDate };
