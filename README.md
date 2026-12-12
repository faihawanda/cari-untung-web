# Cari Untung

> **"Dari catat di kertas, jadi naik omzet pakai AI."**

Aplikasi web asisten bisnis untuk pemilik warung & UMKM mikro: hitung HPP, tentukan harga jual,
lihat keuntungan, simulasikan keputusan, dan dapatkan rekomendasi dari AI Mentor.

- **Tema:** Economy & Digital Empowerment
- **SDG 8:** Decent Work and Economic Growth, **Target 8.3**
- **Stack:** Laravel 13 (Blade + Vite + Tailwind CSS v4) · Firebase Authentication · Cloud Firestore · Chart.js

---

## Fitur (MVP)

| Halaman | Fitur |
|---|---|
| `/` Landing Page | Pengenalan, manfaat, cara kerja, CTA |
| `/masuk` | Daftar / masuk dengan email-password atau Google (Firebase Auth) |
| `/dashboard` | Total omzet, biaya produksi, keuntungan, status usaha (Untung/Impas/Rugi), grafik penjualan, produk paling menguntungkan, **Kartu Keputusan Hari Ini**, **Indeks Kesehatan Usaha**, catat penjualan |
| `/kalkulator` | **Smart HPP Calculator** (HPP, harga rekomendasi, untung, margin, BEP, komposisi biaya) + **What-If Simulation** (harga +Rp500, bahan +15%, penjualan −10% / +20%, slider bebas, grafik & tabel perbandingan) |
| `/mentor` | **AI Mentor Warung**: chat, analisis kondisi usaha, masalah & peluang terdeteksi, 3 rekomendasi tindakan |

Semua data (profil, produk, penjualan, simulasi, riwayat chat) disimpan di **Cloud Firestore**, bukan localStorage.

---

## Cara menjalankan

### 1. Prasyarat
- PHP 8.3+ dan Composer
- Node.js 20+ dan npm
- (Opsional, untuk emulator) Java 21+

### 2. Install
```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
```

### 3. Hubungkan ke Firebase

1. Buka [Firebase Console](https://console.firebase.google.com) → **Add project**.
2. **Authentication** → *Get started* → aktifkan **Email/Password** dan **Google**.
3. **Firestore Database** → *Create database* (mode production, pilih region `asia-southeast2` Jakarta).
4. **Project settings** → *Your apps* → tambah **Web app** (`</>`) → salin konfigurasinya ke `.env`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=nama-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=nama-project
   VITE_FIREBASE_STORAGE_BUCKET=nama-project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   Nilai-nilai ini memang dirancang untuk ada di frontend. Yang menjaga data adalah Security Rules.
5. Pasang **Security Rules**: salin isi `firestore.rules` ke *Firestore → Rules → Publish*, atau:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add          # pilih project kamu
   npx firebase-tools deploy --only firestore:rules
   ```

### 4. Jalankan (dua terminal)
```bash
php artisan serve
```
```bash
npm run dev
```
Buka http://localhost:8000. (Alternatif satu perintah: `composer run dev`.)

> Setiap kali mengubah variabel `VITE_*` di `.env`, restart `npm run dev`.

### Mode tanpa project Firebase (Emulator)

Cocok untuk development bareng tanpa mengganggu data asli:
```bash
# terminal 1
npm run emulators            # Auth :9099, Firestore :8080, UI :4000
# terminal 2 & 3 (set dulu VITE_FIREBASE_USE_EMULATOR=true di .env)
php artisan serve
npm run dev
```
Lihat isi database di http://127.0.0.1:4000. Data emulator hilang saat emulator dimatikan.

### Data contoh untuk demo
Setelah daftar, klik **"Isi data contoh"** di dashboard: 3 produk (Nasi Goreng, Es Teh Manis, Gorengan)
dan penjualan 3 minggu langsung tertulis ke Firestore akunmu. Cocok untuk demo ke juri.

---

## Struktur kode

```
app/
  Http/Controllers/MentorController.php   Endpoint opsional LLM untuk AI Mentor
  View/Components/Icon.php                <x-icon name="..."/>
resources/
  css/app.css                             Design tokens (warna, kartu, tombol) — light mode
  views/
    layouts/base.blade.php                <head>, Vite, config untuk JS
    layouts/app.blade.php                 Shell aplikasi: sidebar + header + nav HP
    partials/                             sidebar, mobile-nav, sale-modal, firebase-warning
    pages/                                landing, auth, dashboard, kalkulator, mentor
  js/
    app.js                                Router: memuat modul sesuai <body data-page>
    firebase.js                           Inisialisasi Firebase (+ emulator)
    services/auth.js                      Login, daftar, Google, guard halaman
    services/db.js                        Semua akses Firestore + data contoh
    lib/calc.js                           RUMUS: HPP, BEP, simulasi, ringkasan, indeks kesehatan
    lib/mentor.js                         Mesin rekomendasi rule-based AI Mentor
    lib/charts.js                         Chart.js dengan tema aplikasi
    lib/format.js                         Format Rupiah, tanggal, dll.
    lib/ui.js, lib/icons.json             Toast, modal, ikon
    pages/*.js                            Logika tiap halaman
tests/js/calc.test.js                     Unit test rumus (npm run test:js)
tests/Feature/PagesTest.php               Feature test Laravel (php artisan test)
firestore.rules                           Security rules
firebase.json                             Konfigurasi emulator & deploy rules
```

### Struktur data Firestore

```
users/{uid}                         { namaPemilik, namaUsaha, email, createdAt }
users/{uid}/products/{id}           { nama, bahanBaku, gasListrik, kemasan, biayaLain, jumlahProduksi,
                                      targetUntung, hargaJual, terjualPerHari, hasil:{hpp, margin, bepUnit, ...} }
users/{uid}/sales/{id}              { productId, productName, qty, hargaJual, hpp, omzet, biaya, untung, tanggal:"YYYY-MM-DD" }
users/{uid}/simulations/{id}        { productName, periode, params, awal, hasil, delta }
users/{uid}/mentorChats/{id}        { role: "user"|"mentor", text, source: "rule"|"llm", jawaban }
```

---

## Rumus (transparan, untuk dijelaskan ke juri)

**Smart HPP Calculator** (`lib/calc.js → hitungHPP`)
- Total biaya = bahan baku + gas & listrik + kemasan + lainnya (untuk sekali produksi)
- HPP per produk = total biaya ÷ jumlah produk
- Harga rekomendasi = HPP × (1 + target%), dibulatkan ke atas (kelipatan Rp100 di bawah Rp5.000, Rp500 di atasnya)
- Untung per produk = harga jual − HPP, margin = untung ÷ harga jual
- BEP (unit) = ⌈total biaya ÷ harga jual⌉, yaitu berapa produk harus laku agar modal sekali produksi kembali

**What-If Simulation** (`simulasi`)
- HPP baru = HPP + (bahan baku per produk × % kenaikan bahan)
- Volume baru = terjual per hari × (1 + % perubahan penjualan), bulanan = 30 hari
- Asumsi: produksi menyesuaikan penjualan

**Status usaha:** Untung jika keuntungan > 2% omzet, Rugi jika < −2%, selain itu Impas.

**Indeks Kesehatan Usaha** (0–100, data 14 hari terakhir)
| Komponen | Maks | Skor penuh jika |
|---|---|---|
| Margin keuntungan | 30 | margin ≥ 30% (linear dari 0%) |
| Titik impas | 25 | semua produk rata-rata laku hariannya ≥ BEP |
| Stabilitas penjualan | 25 | koefisien variasi omzet harian ≤ 15% (0 jika ≥ 60%) |
| Kelengkapan pencatatan | 20 | 14 dari 14 hari tercatat |

Kategori: ≥80 Sangat Baik · ≥65 Baik · ≥45 Cukup · <45 Perlu Perhatian.

**AI Mentor (rule-based)** (`lib/mentor.js`)
Data → `analisisUsaha()` menghasilkan *temuan* dengan level **Penting / Waspada / Peluang / Tips**
(contoh aturan: dijual rugi, margin < 15%, bahan baku > 70% biaya, kemasan > 20%, penjualan di bawah BEP,
omzet turun/naik ≥ 10% minggu ini, produk bintang ≥ 40% untung, pencatatan bolong) → diurutkan →
3 teratas jadi rekomendasi. Pertanyaan pengguna dicocokkan ke topik (harga, untung, biaya, jualan,
produk, kesehatan) lewat kata kunci. Tambah aturan baru cukup dengan menambah blok `tambah({...})`.

---

## (Opsional) AI Mentor dengan LLM

Mentor rule-based sudah jalan tanpa API key. Kalau ada waktu, aktifkan LLM:
```env
MENTOR_LLM_ENABLED=true
ANTHROPIC_API_KEY=sk-ant-...
MENTOR_LLM_MODEL=claude-opus-5-5
```
Alurnya: browser mengirim pertanyaan + ringkasan data usaha (tanpa data pribadi) ke
`POST /api/mentor/ask` (Laravel) → Laravel memanggil Claude API → jawaban tampil di chat.
API key hanya ada di server. Kalau LLM gagal, chat otomatis kembali ke jawaban rule-based.
Endpoint dibatasi 10 request/menit per IP.

> Untuk produksi, tambahkan verifikasi Firebase ID token di endpoint ini supaya hanya user yang login yang bisa memakainya.

---

## Testing

```bash
npm run test:js      # unit test rumus HPP, simulasi, indeks kesehatan, mentor
php artisan test     # feature test halaman & endpoint mentor
```

## Ide pengembangan berikutnya
- Halaman profil/pengaturan usaha (ubah nama usaha, target margin default)
- Catat biaya tetap bulanan (sewa, gaji) → BEP bulanan
- Ekspor laporan bulanan ke PDF
- PWA (bisa di-install di HP & dipakai offline dengan Firestore offline persistence)
- Verifikasi ID token Firebase di endpoint LLM
# cari-untung-web
