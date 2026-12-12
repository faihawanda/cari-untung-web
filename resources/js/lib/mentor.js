/**
 * AI Mentor Warung — Rule-Based Recommendation Engine.
 *
 * Alur: data usaha (produk + penjualan) -> analisisUsaha() menghasilkan daftar "temuan"
 * (masalah / peluang) lengkap dengan aksi -> diurutkan per tingkat prioritas ->
 * diambil 3 teratas sebagai rekomendasi. Semua kalimat memakai bahasa sederhana.
 *
 * Mau tambah aturan? Tambahkan blok baru di analisisUsaha() yang memanggil tambah({...}).
 */
import { indeksKesehatan, ringkasanKeuangan, trenMingguan, bulatkanHarga, nilaiPenjualan } from './calc.js';
import { angka, persen, rupiah, hariLalu } from './format.js';

export const LEVEL = {
    kritis: { urutan: 0, label: 'Penting', badge: 'badge-bad', ikon: 'alert' },
    waspada: { urutan: 1, label: 'Waspada', badge: 'badge-warn', ikon: 'trending-down' },
    peluang: { urutan: 2, label: 'Peluang', badge: 'badge-good', ikon: 'sparkles' },
    info: { urutan: 3, label: 'Tips', badge: 'badge-info', ikon: 'lightbulb' },
};

/** Tips umum untuk melengkapi kalau temuan dari data kurang dari 3 */
const TIPS_UMUM = [
    {
        id: 'tips-pisah-uang',
        level: 'info',
        judul: 'Pisahkan uang usaha dan uang pribadi',
        pesan: 'Kalau uangnya tercampur, untung asli jadi susah kelihatan.',
        aksi: 'Siapkan dompet/rekening khusus usaha dan gaji dirimu sendiri tiap minggu.',
    },
    {
        id: 'tips-qris',
        level: 'info',
        judul: 'Terima pembayaran QRIS',
        pesan: 'Banyak pembeli sekarang jarang bawa uang tunai.',
        aksi: 'Daftar QRIS gratis lewat bank atau e-wallet, lalu tempel kodenya di dekat kasir.',
    },
    {
        id: 'tips-promosi',
        level: 'info',
        judul: 'Promosi gratis di WhatsApp & Google Maps',
        pesan: 'Pelanggan baru sering datang dari rekomendasi dan pencarian di HP.',
        aksi: 'Pasang foto menu di status WhatsApp tiap pagi dan daftarkan warungmu di Google Maps.',
    },
    {
        id: 'tips-dana-darurat',
        level: 'info',
        judul: 'Sisihkan dana cadangan',
        pesan: 'Harga bahan bisa naik tiba-tiba.',
        aksi: 'Sisihkan 10% dari untung harian ke tabungan khusus modal.',
    },
];

/**
 * @param {{products: object[], sales: object[], today?: Date}} data
 *        products sudah dilengkapi lewat lengkapiProduk()
 */
export function analisisUsaha({ products = [], sales = [], today = new Date() }) {
    const temuan = [];
    const tambah = (t) => temuan.push(t);

    const ringkas30 = ringkasanKeuangan(sales, { hari: 30, today });
    const ringkas14 = ringkasanKeuangan(sales, { hari: 14, today });
    const tren = trenMingguan(sales, today);
    const kesehatan = indeksKesehatan({ sales, products, today });
    const hariTercatat = new Set(sales.filter((s) => s.tanggal >= hariLalu(13, today)).map((s) => s.tanggal)).size;

    // --- Belum ada data sama sekali -------------------------------------------------
    if (!products.length) {
        tambah({
            id: 'belum-ada-produk',
            level: 'kritis',
            judul: 'Belum ada produk yang dihitung',
            pesan: 'Mentor butuh data biaya supaya bisa kasih saran yang pas.',
            aksi: 'Buka Kalkulator HPP dan masukkan 1 produk paling laku dulu.',
            link: '/kalkulator',
        });
    }

    // --- Aturan per produk ------------------------------------------------------------
    for (const p of products) {
        if (!(p.hpp > 0)) continue;

        // 1. Dijual rugi
        if (p.hargaJual < p.hpp) {
            tambah({
                id: `rugi-${p.id}`,
                level: 'kritis',
                produk: p.nama,
                judul: `${p.nama} dijual rugi`,
                pesan: `Modalnya ${rupiah(p.hpp)}, tapi dijual ${rupiah(p.hargaJual)}. Tiap 1 laku kamu rugi ${rupiah(p.hpp - p.hargaJual)}.`,
                aksi: `Naikkan harga ke ${rupiah(p.hargaRekomendasi)}, atau minimal ${rupiah(bulatkanHarga(p.hpp))} supaya tidak rugi.`,
                dampak: (p.hpp - p.hargaJual) * (p.terjualPerHari || 0),
            });
            continue;
        }

        // 2. Margin tipis
        if (p.margin < 15) {
            const naik = Math.max(p.hargaRekomendasi - p.hargaJual, 500);
            tambah({
                id: `margin-tipis-${p.id}`,
                level: 'waspada',
                produk: p.nama,
                judul: `Untung ${p.nama} tipis (${persen(p.margin)})`,
                pesan: `Dari harga ${rupiah(p.hargaJual)}, untungnya cuma ${rupiah(p.untungPerProduk)} per produk.`,
                aksi: `Coba naikkan ${rupiah(naik)} jadi ${rupiah(p.hargaJual + naik)}. Kenaikan kecil jarang bikin pelanggan kabur.`,
                dampak: naik * (p.terjualPerHari || 0),
            });
        }

        // 3. Bahan baku dominan
        const bahan = p.komposisi?.find((k) => k.key === 'bahanBaku');
        if (bahan && bahan.porsi > 70) {
            const hemat = (p.bahanBaku * 0.1) / (p.jumlahProduksi || 1);
            tambah({
                id: `bahan-dominan-${p.id}`,
                level: 'waspada',
                produk: p.nama,
                judul: `Bahan baku ${p.nama} makan ${persen(bahan.porsi, 0)} biaya`,
                pesan: 'Bagian terbesar modalmu ada di bahan baku, jadi di sinilah hemat paling terasa.',
                aksi: `Belanja grosir atau patungan dengan warung lain. Hemat 10% bahan = untung naik ${rupiah(hemat)} per produk.`,
                dampak: hemat * (p.terjualPerHari || 0),
            });
        }

        // 4. Kemasan mahal
        const kemasan = p.komposisi?.find((k) => k.key === 'kemasan');
        if (kemasan && kemasan.porsi > 20) {
            tambah({
                id: `kemasan-mahal-${p.id}`,
                level: 'waspada',
                produk: p.nama,
                judul: `Kemasan ${p.nama} ${persen(kemasan.porsi, 0)} dari biaya`,
                pesan: 'Biaya kemasan termasuk tinggi untuk usaha mikro.',
                aksi: 'Beli kemasan per bal/dus, atau kasih potongan kecil untuk pembeli yang bawa wadah sendiri.',
            });
        }

        // 5. Margin sehat -> peluang
        if (p.margin >= 40) {
            tambah({
                id: `margin-sehat-${p.id}`,
                level: 'peluang',
                produk: p.nama,
                judul: `${p.nama} punya untung bagus (${persen(p.margin, 0)})`,
                pesan: 'Produk dengan margin besar paling cocok dijadikan andalan promosi.',
                aksi: `Buat paket hemat ${p.nama} + minuman/produk lain supaya pembeli belanja lebih banyak.`,
            });
        }
    }

    // --- Aturan berbasis penjualan ----------------------------------------------------
    if (products.length && !sales.length) {
        tambah({
            id: 'belum-ada-penjualan',
            level: 'kritis',
            judul: 'Penjualan belum dicatat',
            pesan: 'Tanpa catatan penjualan, omzet dan untung asli belum bisa dihitung.',
            aksi: 'Klik "Catat Penjualan" setiap tutup warung. Cukup 1 menit.',
        });
    }

    if (sales.length) {
        // 6. Penjualan di bawah titik impas
        const qty14 = {};
        for (const s of sales.filter((x) => x.tanggal >= ringkas14.mulai)) {
            qty14[s.productId] = (qty14[s.productId] || 0) + nilaiPenjualan(s).qty;
        }
        const nHari = Math.max(1, hariTercatat);
        for (const p of products) {
            if (!Number.isFinite(p.bepUnit) || p.hargaJual < p.hpp) continue;
            const rata = (qty14[p.id] || 0) / nHari;
            if (qty14[p.id] && rata < p.bepUnit) {
                tambah({
                    id: `bawah-bep-${p.id}`,
                    level: 'kritis',
                    produk: p.nama,
                    judul: `${p.nama} belum balik modal`,
                    pesan: `Rata-rata laku ${angka(rata, 1)} per hari, padahal titik impasnya ${angka(p.bepUnit)} per produksi.`,
                    aksi: `Kurangi jumlah produksi supaya tidak banyak sisa, atau dorong penjualan dengan promo jam sepi.`,
                });
            }
        }

        // 7 & 8. Tren mingguan
        if (tren.persen !== null && tren.persen <= -10) {
            tambah({
                id: 'tren-turun',
                level: 'waspada',
                judul: `Omzet minggu ini turun ${persen(Math.abs(tren.persen), 0)}`,
                pesan: `Dari ${rupiah(tren.lalu)} jadi ${rupiah(tren.ini)} dibanding minggu lalu.`,
                aksi: 'Coba promo di jam sepi, cek apakah ada pesaing baru, dan tanya pelanggan tetap apa yang bisa diperbaiki.',
            });
        } else if (tren.persen !== null && tren.persen >= 10) {
            tambah({
                id: 'tren-naik',
                level: 'peluang',
                judul: `Omzet naik ${persen(tren.persen, 0)} minggu ini`,
                pesan: `Dari ${rupiah(tren.lalu)} jadi ${rupiah(tren.ini)}. Pertahankan!`,
                aksi: 'Tambah stok produk terlaris supaya tidak kehabisan. Ini juga saat yang pas untuk coba menu baru.',
            });
        }

        // 9. Produk bintang
        const bintang = ringkas30.produkTerbaik;
        if (bintang && ringkas30.produk.length > 1 && bintang.porsiUntung >= 40) {
            tambah({
                id: 'produk-bintang',
                level: 'peluang',
                produk: bintang.nama,
                judul: `${bintang.nama} sumber untung utama`,
                pesan: `${bintang.nama} menyumbang ${persen(bintang.porsiUntung, 0)} keuntungan 30 hari terakhir.`,
                aksi: `Taruh ${bintang.nama} di posisi paling terlihat dan jangan sampai kehabisan stok.`,
            });
        }

        // 10. Produk lemah
        if (ringkas30.produk.length >= 3) {
            const lemah = ringkas30.produk[ringkas30.produk.length - 1];
            if (lemah.porsiUntung < 10) {
                tambah({
                    id: 'produk-lemah',
                    level: 'info',
                    produk: lemah.nama,
                    judul: `${lemah.nama} kurang menyumbang untung`,
                    pesan: `Hanya ${persen(Math.max(0, lemah.porsiUntung), 0)} dari total untung 30 hari terakhir.`,
                    aksi: 'Evaluasi: naikkan harga, perbaiki resep/tampilan, atau ganti dengan menu yang lebih laku.',
                });
            }
        }

        // 11. Pencatatan bolong
        if (hariTercatat < 10) {
            tambah({
                id: 'catatan-bolong',
                level: 'info',
                judul: `Baru ${hariTercatat} dari 14 hari tercatat`,
                pesan: 'Data yang bolong bikin analisis kurang akurat.',
                aksi: 'Biasakan catat penjualan setiap tutup warung, walau hari itu sepi.',
            });
        }

        // 12. Semua sehat
        if (!temuan.some((t) => t.level === 'kritis' || t.level === 'waspada') && ringkas30.untung > 0) {
            tambah({
                id: 'usaha-sehat',
                level: 'peluang',
                judul: 'Usaha dalam kondisi sehat',
                pesan: `Untung 30 hari terakhir ${rupiah(ringkas30.untung)} dengan margin ${persen(ringkas30.margin)}.`,
                aksi: 'Sisihkan 10% untung untuk modal pengembangan, misalnya tambah menu atau alat masak.',
            });
        }
    }

    temuan.sort((a, b) => LEVEL[a.level].urutan - LEVEL[b.level].urutan || (b.dampak || 0) - (a.dampak || 0));

    return { temuan, ringkas30, ringkas14, tren, kesehatan, hariTercatat, products };
}

/** 3 rekomendasi tindakan teratas (dilengkapi tips umum bila kurang) */
export function rekomendasiTeratas(analisis, n = 3) {
    const pilihan = analisis.temuan.slice(0, n);
    for (const tip of TIPS_UMUM) {
        if (pilihan.length >= n) break;
        pilihan.push(tip);
    }
    return pilihan;
}

/** Satu keputusan paling penting untuk hari ini */
export function kartuKeputusan(analisis) {
    return rekomendasiTeratas(analisis, 1)[0];
}

/* -------------------------------------------------------------------------- */
/* Menjawab pertanyaan pengguna                                               */
/* -------------------------------------------------------------------------- */

const INTENT = [
    { key: 'harga', kata: ['harga', 'mahal', 'murah', 'jual berapa', 'naikin', 'naikkan', 'pasang harga'] },
    { key: 'untung', kata: ['untung', 'laba', 'rugi', 'profit', 'cuan', 'omzet', 'pendapatan'] },
    { key: 'biaya', kata: ['biaya', 'modal', 'bahan', 'hemat', 'kemasan', 'gas', 'listrik', 'hpp'] },
    { key: 'jualan', kata: ['sepi', 'laku', 'promosi', 'promo', 'pelanggan', 'ramai', 'jualan', 'pemasaran', 'pembeli'] },
    { key: 'produk', kata: ['produk', 'menu', 'terlaris', 'paling', 'andalan'] },
    { key: 'kesehatan', kata: ['sehat', 'kondisi', 'skor', 'indeks', 'nilai', 'keadaan'] },
];

export const CONTOH_PERTANYAAN = [
    'Harga jualku sudah pas belum?',
    'Kenapa untungku kecil?',
    'Gimana cara hemat bahan baku?',
    'Warung lagi sepi, harus apa?',
    'Produk mana yang paling menguntungkan?',
];

export function deteksiIntent(pertanyaan) {
    const q = pertanyaan.toLowerCase();
    let terbaik = { key: 'umum', skor: 0 };
    for (const intent of INTENT) {
        const skor = intent.kata.filter((k) => q.includes(k)).length;
        if (skor > terbaik.skor) terbaik = { key: intent.key, skor };
    }
    return terbaik.key;
}

/**
 * @returns {{ intent: string, pembuka: string, poin: string[], rekomendasi: object[] }}
 */
export function jawabPertanyaan(pertanyaan, analisis) {
    const intent = deteksiIntent(pertanyaan);
    const { products, ringkas30, tren, kesehatan, temuan } = analisis;
    const poin = [];
    let pembuka = '';
    let filter = () => true;

    if (!products.length) {
        return {
            intent,
            pembuka: 'Aku belum punya data usahamu. Yuk isi Kalkulator HPP dulu, nanti aku bisa jawab lebih tepat.',
            poin: [],
            rekomendasi: rekomendasiTeratas(analisis),
        };
    }

    switch (intent) {
        case 'harga':
            pembuka = 'Ini cek harga jual tiap produkmu dibanding modal (HPP):';
            for (const p of products) {
                const status = p.hargaJual < p.hpp ? 'RUGI' : p.margin < 15 ? 'tipis' : p.margin >= 40 ? 'bagus' : 'aman';
                poin.push(
                    `${p.nama}: modal ${rupiah(p.hpp)}, dijual ${rupiah(p.hargaJual)} → untung ${rupiah(p.untungPerProduk)} (${persen(p.margin)}, ${status}). Harga saran: ${rupiah(p.hargaRekomendasi)}.`,
                );
            }
            filter = (t) => /^(rugi|margin-tipis|margin-sehat)/.test(t.id);
            break;

        case 'untung':
            pembuka = ringkas30.omzet
                ? `Dalam 30 hari terakhir omzetmu ${rupiah(ringkas30.omzet)}, biaya ${rupiah(ringkas30.biaya)}, jadi untungnya ${rupiah(ringkas30.untung)} (margin ${persen(ringkas30.margin)}). Status: ${ringkas30.status.label}.`
                : 'Penjualan belum dicatat, jadi untung asli belum bisa dihitung. Ini perkiraan per produk:';
            for (const p of products) {
                poin.push(`${p.nama}: untung ${rupiah(p.untungPerProduk)} per produk, BEP ${angka(p.bepUnit)} dari ${angka(p.jumlahProduksi)} produksi.`);
            }
            if (tren.persen !== null) poin.push(`Omzet minggu ini ${tren.persen >= 0 ? 'naik' : 'turun'} ${persen(Math.abs(tren.persen), 0)} dibanding minggu lalu.`);
            filter = (t) => /^(rugi|bawah-bep|margin-tipis|tren|bahan)/.test(t.id);
            break;

        case 'biaya':
            pembuka = 'Ini bagian biaya terbesar di tiap produk. Hemat di bagian paling besar paling terasa hasilnya:';
            for (const p of products) {
                const terbesar = [...(p.komposisi || [])].sort((a, b) => b.nilai - a.nilai)[0];
                if (terbesar) poin.push(`${p.nama}: ${terbesar.label.toLowerCase()} ${persen(terbesar.porsi, 0)} dari total biaya ${rupiah(p.totalBiaya)}.`);
            }
            poin.push('Tips: catat harga bahan dari 2–3 toko, beli yang tahan lama secara grosir, dan pakai sisa bahan untuk menu lain.');
            filter = (t) => /^(bahan|kemasan|margin-tipis)/.test(t.id);
            break;

        case 'jualan':
            pembuka =
                tren.persen !== null
                    ? `Omzet 7 hari terakhir ${rupiah(tren.ini)}, ${tren.persen >= 0 ? 'naik' : 'turun'} ${persen(Math.abs(tren.persen), 0)} dari minggu lalu. Beberapa cara menarik pembeli:`
                    : 'Beberapa cara sederhana menarik lebih banyak pembeli:';
            poin.push('Buat paket hemat (produk utama + minuman) dengan harga sedikit lebih murah dari beli satuan.');
            poin.push('Promo jam sepi, misalnya diskon Rp1.000 jam 14.00–16.00.');
            poin.push('Kartu stempel: beli 10 gratis 1 untuk pelanggan tetap.');
            poin.push('Foto menu yang menarik di status WhatsApp dan Google Maps.');
            filter = (t) => /^(tren|produk-bintang|bawah-bep|usaha-sehat|belum-ada-penjualan)/.test(t.id);
            break;

        case 'produk':
            if (ringkas30.produk.length) {
                pembuka = 'Urutan produk berdasarkan untung 30 hari terakhir:';
                ringkas30.produk.forEach((p, i) => poin.push(`${i + 1}. ${p.nama}: untung ${rupiah(p.untung)} dari ${angka(p.qty)} terjual (${persen(Math.max(0, p.porsiUntung), 0)} dari total).`));
            } else {
                pembuka = 'Belum ada penjualan tercatat, jadi ini urutan berdasarkan untung per produk:';
                [...products].sort((a, b) => b.untungPerProduk - a.untungPerProduk).forEach((p, i) => poin.push(`${i + 1}. ${p.nama}: ${rupiah(p.untungPerProduk)} per produk (${persen(p.margin)}).`));
            }
            filter = (t) => /^(produk-bintang|produk-lemah|margin-sehat)/.test(t.id);
            break;

        case 'kesehatan':
            pembuka = `Indeks Kesehatan Usahamu ${kesehatan.total}/100 (${kesehatan.kategori.label}). Rinciannya:`;
            for (const k of kesehatan.komponen) poin.push(`${k.label}: ${Math.round(k.skor)}/${k.maks} — ${k.detail}.`);
            break;

        default:
            pembuka = ringkas30.omzet
                ? `Gambaran singkat usahamu: omzet 30 hari ${rupiah(ringkas30.omzet)}, untung ${rupiah(ringkas30.untung)}, skor kesehatan ${kesehatan.total}/100 (${kesehatan.kategori.label}).`
                : `Kamu punya ${products.length} produk yang sudah dihitung HPP-nya. Ini hal yang perlu diperhatikan:`;
            temuan.slice(0, 3).forEach((t) => poin.push(`${t.judul}. ${t.pesan}`));
    }

    const relevan = temuan.filter(filter);
    const sisa = temuan.filter((t) => !relevan.includes(t));
    const rekomendasi = rekomendasiTeratas({ temuan: [...relevan, ...sisa] });

    return { intent, pembuka, poin, rekomendasi };
}

/** Ringkasan data untuk dikirim ke LLM (opsional) — tanpa data pribadi */
export function konteksUntukLLM(analisis) {
    const { products, ringkas30, tren, kesehatan, temuan } = analisis;
    return {
        produk: products.map((p) => ({
            nama: p.nama,
            hpp: Math.round(p.hpp),
            hargaJual: p.hargaJual,
            hargaRekomendasi: p.hargaRekomendasi,
            margin: Number(p.margin.toFixed(1)),
            bepUnit: Number.isFinite(p.bepUnit) ? p.bepUnit : null,
            jumlahProduksi: p.jumlahProduksi,
            komposisiBiaya: (p.komposisi || []).filter((k) => k.nilai > 0).map((k) => `${k.label} ${k.porsi.toFixed(0)}%`),
        })),
        keuangan30Hari: {
            omzet: Math.round(ringkas30.omzet),
            biaya: Math.round(ringkas30.biaya),
            untung: Math.round(ringkas30.untung),
            margin: Number(ringkas30.margin.toFixed(1)),
            status: ringkas30.status.label,
        },
        trenMingguan: tren.persen === null ? null : Number(tren.persen.toFixed(1)),
        indeksKesehatan: { skor: kesehatan.total, kategori: kesehatan.kategori.label },
        temuanRuleBased: temuan.slice(0, 6).map((t) => `${t.judul} — ${t.aksi}`),
    };
}
