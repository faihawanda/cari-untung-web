/**
 * Unit test rumus bisnis Cari Untung.
 * Jalankan: npm run test:js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bulatkanHarga, hitungHPP, indeksKesehatan, ringkasanKeuangan, simulasi, statusUsaha } from '../../resources/js/lib/calc.js';
import { analisisUsaha, deteksiIntent, jawabPertanyaan, rekomendasiTeratas } from '../../resources/js/lib/mentor.js';
import { lengkapiProduk } from '../../resources/js/lib/calc.js';
import { hariLalu } from '../../resources/js/lib/format.js';

const nasiGoreng = { nama: 'Nasi Goreng', bahanBaku: 180000, gasListrik: 25000, kemasan: 20000, biayaLain: 0, jumlahProduksi: 40, targetUntung: 40, hargaJual: 10000 };

test('pembulatan harga ala warung', () => {
    assert.equal(bulatkanHarga(1350), 1400); // < Rp5.000 -> kelipatan 100
    assert.equal(bulatkanHarga(7875), 8000); // >= Rp5.000 -> kelipatan 500
    assert.equal(bulatkanHarga(0), 0);
});

test('HPP, harga rekomendasi, margin, dan BEP', () => {
    const h = hitungHPP(nasiGoreng);
    assert.equal(h.totalBiaya, 225000);
    assert.equal(h.hpp, 5625);
    assert.equal(h.hargaRekomendasi, 8000); // 5625 x 1.4 = 7875 -> 8000
    assert.equal(h.untungPerProduk, 4375); // pakai harga jual sendiri Rp10.000
    assert.equal(h.margin, 43.75);
    assert.equal(h.bepUnit, 23); // ceil(225000 / 10000)
    assert.equal(h.bepTercapai, true);
});

test('HPP tanpa harga jual memakai harga rekomendasi', () => {
    const h = hitungHPP({ ...nasiGoreng, hargaJual: 0 });
    assert.equal(h.hargaDipakai, 8000);
    assert.equal(h.bepUnit, 29); // ceil(225000 / 8000)
});

test('jumlah produksi nol tidak membuat error', () => {
    const h = hitungHPP({ bahanBaku: 1000, jumlahProduksi: 0 });
    assert.equal(h.hpp, 0);
    assert.equal(h.valid, false);
});

test('simulasi: bahan baku naik 15% menurunkan untung', () => {
    const p = lengkapiProduk({ ...nasiGoreng, terjualPerHari: 40 });
    const s = simulasi(p, { bahanPct: 15 }, 'harian');
    // bahan per porsi 4.500 -> naik 675 per porsi x 40 porsi
    assert.equal(Math.round(s.delta.untung), -27000);
    assert.equal(s.awal.omzet, s.hasil.omzet);
});

test('simulasi: harga +Rp500 dan penjualan +20% (bulanan)', () => {
    const p = lengkapiProduk({ ...nasiGoreng, terjualPerHari: 40 });
    assert.equal(simulasi(p, { hargaDelta: 500 }, 'bulanan').delta.untung, 500 * 40 * 30);
    assert.equal(Math.round(simulasi(p, { volumePct: 20 }, 'harian').hasil.volume), 48);
});

test('status usaha untung / impas / rugi', () => {
    assert.equal(statusUsaha(100000, 30000).key, 'untung');
    assert.equal(statusUsaha(100000, 1000).key, 'impas');
    assert.equal(statusUsaha(100000, -5000).key, 'rugi');
});

function penjualanContoh(hari, qty = 40) {
    return Array.from({ length: hari }, (_, i) => ({
        productId: 'p1',
        productName: 'Nasi Goreng',
        qty,
        hargaJual: 10000,
        hpp: 5625,
        tanggal: hariLalu(i),
    }));
}

test('ringkasan keuangan 30 hari', () => {
    const r = ringkasanKeuangan(penjualanContoh(30), { hari: 30 });
    assert.equal(r.omzet, 30 * 40 * 10000);
    assert.equal(r.untung, 30 * 40 * 4375);
    assert.equal(r.seri.length, 30);
    assert.equal(r.produkTerbaik.nama, 'Nasi Goreng');
});

test('indeks kesehatan: data stabil & lengkap = skor tinggi', () => {
    const produk = [{ id: 'p1', ...lengkapiProduk(nasiGoreng) }];
    const h = indeksKesehatan({ sales: penjualanContoh(14), products: produk });
    assert.equal(h.total, 100);
    assert.equal(h.kategori.label, 'Sangat Baik');
});

test('indeks kesehatan: tanpa data = 0', () => {
    assert.equal(indeksKesehatan({ sales: [], products: [] }).total, 0);
});

test('mentor: produk dijual rugi jadi prioritas pertama', () => {
    const rugi = { id: 'p2', ...lengkapiProduk({ nama: 'Kopi', bahanBaku: 50000, gasListrik: 0, kemasan: 0, jumlahProduksi: 20, targetUntung: 50, hargaJual: 2000 }) };
    const a = analisisUsaha({ products: [rugi], sales: [] });
    assert.equal(a.temuan[0].id, 'rugi-p2');
    assert.equal(rekomendasiTeratas(a).length, 3);
});

test('mentor: deteksi maksud pertanyaan', () => {
    assert.equal(deteksiIntent('Harga jualku sudah pas belum?'), 'harga');
    assert.equal(deteksiIntent('warung lagi sepi'), 'jualan');
    assert.equal(deteksiIntent('gimana cara hemat bahan baku'), 'biaya');
    const a = analisisUsaha({ products: [{ id: 'p1', ...lengkapiProduk(nasiGoreng) }], sales: penjualanContoh(14) });
    assert.equal(jawabPertanyaan('kenapa untungku kecil', a).rekomendasi.length, 3);
});
