@extends('layouts.base')

@section('title', 'Asisten Bisnis Warung & UMKM')
@section('page', 'landing')

@php
    $fitur = [
        [
            'icon' => 'calculator',
            'judul' => 'Smart HPP Calculator',
            'teks' => 'Masukkan biaya bahan, gas, listrik, dan kemasan. Langsung tahu HPP, harga jual yang pas, margin, dan titik impas.',
            'warna' => 'bg-lime text-ink',
        ],
        [
            'icon' => 'sliders',
            'judul' => 'What-If Simulation',
            'teks' => 'Harga naik Rp500? Bahan baku naik 15%? Lihat dampaknya ke omzet dan untung sebelum benar-benar dijalankan.',
            'warna' => 'bg-brand text-white',
        ],
        [
            'icon' => 'sparkles',
            'judul' => 'AI Mentor Warung',
            'teks' => 'Mentor membaca data usahamu, menemukan masalah, lalu memberi 3 rekomendasi tindakan dengan bahasa sederhana.',
            'warna' => 'bg-ink text-lime',
        ],
        [
            'icon' => 'chart',
            'judul' => 'Dashboard Keuangan',
            'teks' => 'Omzet, biaya, keuntungan, produk terlaris, dan status usaha dalam satu layar, plus Kartu Keputusan Hari Ini.',
            'warna' => 'bg-page text-ink',
        ],
    ];

    $masalah = [
        'Tidak tahu biaya produksi sebenarnya',
        'Harga jual ditentukan pakai perkiraan',
        'Tidak tahu untung bersih usaha',
        'Tidak bisa mensimulasikan keputusan',
        'Sulit memahami laporan & strategi',
    ];
@endphp

@section('body')
    {{-- ================= NAVBAR ================= --}}
    <header class="sticky top-0 z-40 border-b border-line/60 bg-page/85 backdrop-blur">
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <x-logo />
            <nav class="hidden items-center gap-8 text-sm font-medium text-ink-2 md:flex">
                <a href="#fitur" class="hover:text-ink">Fitur</a>
                <a href="#cara-kerja" class="hover:text-ink">Cara kerja</a>
                <a href="#dampak" class="hover:text-ink">Dampak</a>
            </nav>
            <div class="flex items-center gap-2">
                <a href="{{ route('login') }}" class="btn-ghost hidden sm:inline-flex" data-guest-only>Masuk</a>
                <a href="{{ route('login') }}?mode=daftar" class="btn-primary" data-cta>Mulai gratis</a>
            </div>
        </div>
    </header>

    <main>
        {{-- ================= HERO ================= --}}
        <section class="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-2 lg:pt-20 lg:pb-24">
            <div>
                <span class="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2">
                    <span class="size-2 rounded-full bg-[#a21942]"></span> SDG 8 · Decent Work & Economic Growth
                </span>
                <h1 class="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-balance sm:text-5xl lg:text-[56px]">
                    Dari catat di kertas, jadi <span class="relative whitespace-nowrap"><span class="relative z-10">naik omzet</span><span class="absolute inset-x-0 bottom-1 -z-0 h-4 rounded-full bg-lime sm:h-5"></span></span> pakai AI.
                </h1>
                <p class="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
                    Cari Untung membantu pemilik warung & UMKM mikro menghitung biaya produksi, menentukan harga jual,
                    melihat keuntungan, dan mendapat saran pengembangan usaha. Semuanya dalam bahasa yang gampang dipahami.
                </p>
                <div class="mt-8 flex flex-wrap gap-3">
                    <a href="{{ route('login') }}?mode=daftar" class="btn-lime px-6 py-3.5 text-base" data-cta>
                        Mulai hitung untung <x-icon name="arrow-right" class="size-4" />
                    </a>
                    <a href="#fitur" class="btn-ghost px-6 py-3.5 text-base">Lihat fitur</a>
                </div>
                <dl class="mt-10 grid max-w-md grid-cols-3 gap-4">
                    <div>
                        <dt class="text-xs text-ink-3">Fitur utama</dt>
                        <dd class="text-2xl font-bold">4</dd>
                    </div>
                    <div>
                        <dt class="text-xs text-ink-3">Biaya</dt>
                        <dd class="text-2xl font-bold">Gratis</dd>
                    </div>
                    <div>
                        <dt class="text-xs text-ink-3">Rumus ribet</dt>
                        <dd class="text-2xl font-bold">0</dd>
                    </div>
                </dl>
            </div>

            {{-- Preview tampilan aplikasi (ilustrasi dengan angka contoh) --}}
            <div class="relative" aria-label="Contoh tampilan aplikasi">
                <div class="absolute -inset-6 -z-10 rounded-[48px] bg-gradient-to-br from-lime/50 via-transparent to-brand/20 blur-2xl"></div>
                <div class="grid grid-cols-2 gap-4">
                    <div class="card col-span-2 p-5">
                        <div class="flex items-center justify-between">
                            <p class="text-sm font-semibold">Nasi Goreng</p>
                            <span class="badge-good"><x-icon name="check-circle" class="size-3.5" />Harga sehat</span>
                        </div>
                        <div class="mt-4 grid grid-cols-2 gap-3">
                            <div class="rounded-2xl bg-page p-4">
                                <p class="text-xs text-ink-3">HPP per porsi</p>
                                <p class="mt-1 text-2xl font-bold">Rp5.625</p>
                            </div>
                            <div class="rounded-2xl bg-lime p-4">
                                <p class="text-xs text-ink/70">Harga rekomendasi</p>
                                <p class="mt-1 text-2xl font-bold">Rp8.000</p>
                            </div>
                        </div>
                        <div class="mt-4">
                            <div class="flex justify-between text-xs text-ink-3"><span>Balik modal di 29 dari 40 porsi</span><span>BEP</span></div>
                            <div class="relative mt-2 h-2.5 rounded-full bg-good-soft">
                                <div class="absolute inset-y-0 left-0 w-[72%] rounded-l-full bg-[#f6c7c4]"></div>
                            </div>
                        </div>
                    </div>
                    <div class="rounded-[var(--radius-card)] bg-brand p-5 text-white">
                        <p class="text-xs text-white/75">Indeks Kesehatan</p>
                        <p class="mt-2 text-4xl font-bold">78<span class="text-base text-white/60">/100</span></p>
                        <span class="mt-3 inline-flex rounded-full bg-lime px-2.5 py-1 text-xs font-bold text-ink">Baik</span>
                    </div>
                    <div class="card p-5">
                        <p class="text-xs text-ink-3">Kartu Keputusan</p>
                        <p class="mt-2 text-sm font-semibold leading-snug">Naikkan harga gorengan jadi Rp1.500</p>
                        <p class="mt-2 text-xs text-ink-2">Margin naik dari 10% ke 40%</p>
                    </div>
                </div>
                <p class="mt-3 text-center text-xs text-ink-3">Ilustrasi dengan angka contoh</p>
            </div>
        </section>

        {{-- ================= MASALAH ================= --}}
        <section class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="card card-pad sm:p-8">
                <div class="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_2fr] lg:items-center">
                    <div>
                        <p class="eyebrow">Masalahnya</p>
                        <h2 class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Banyak warung untung di kertas, tapi bingung di kantong.</h2>
                    </div>
                    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        @foreach ($masalah as $i => $m)
                            <li class="flex items-center gap-3 rounded-2xl bg-page px-4 py-3.5 text-sm font-medium">
                                <span class="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-xs font-bold text-ink-2">{{ $i + 1 }}</span>
                                {{ $m }}
                            </li>
                        @endforeach
                    </ul>
                </div>
            </div>
        </section>

        {{-- ================= FITUR ================= --}}
        <section id="fitur" class="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
            <div class="max-w-2xl">
                <p class="eyebrow">Fitur</p>
                <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Empat alat sederhana untuk usaha yang lebih untung</h2>
            </div>
            <div class="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
                @foreach ($fitur as $f)
                    <article class="card card-pad sm:p-7">
                        <span class="grid size-12 place-items-center rounded-2xl {{ $f['warna'] }}"><x-icon :name="$f['icon']" class="size-6" /></span>
                        <h3 class="mt-5 text-lg font-bold">{{ $f['judul'] }}</h3>
                        <p class="mt-2 text-sm leading-relaxed text-ink-2">{{ $f['teks'] }}</p>
                    </article>
                @endforeach
            </div>

            <article class="mt-5 overflow-hidden rounded-[var(--radius-card)] bg-ink p-6 text-white sm:p-8">
                <div class="grid grid-cols-1 gap-8 md:grid-cols-[2fr_1fr] md:items-center">
                    <div>
                        <span class="inline-flex rounded-full bg-lime px-3 py-1 text-xs font-bold text-ink">Fitur pembeda</span>
                        <h3 class="mt-4 text-2xl font-bold">Indeks Kesehatan Usaha</h3>
                        <p class="mt-2 max-w-xl text-sm leading-relaxed text-white/70">
                            Satu angka 0–100 yang merangkum kondisi usahamu dari margin keuntungan, titik impas, stabilitas penjualan,
                            dan kelengkapan pencatatan. Rumusnya transparan, jadi kamu tahu persis bagian mana yang perlu diperbaiki.
                        </p>
                    </div>
                    <div class="grid grid-cols-2 gap-3 text-sm">
                        @foreach (['Margin' => 30, 'Titik impas' => 25, 'Stabilitas' => 25, 'Pencatatan' => 20] as $label => $maks)
                            <div class="rounded-2xl bg-white/10 p-3">
                                <p class="text-white/60">{{ $label }}</p>
                                <p class="font-bold">maks {{ $maks }}</p>
                            </div>
                        @endforeach
                    </div>
                </div>
            </article>
        </section>

        {{-- ================= CARA KERJA ================= --}}
        <section id="cara-kerja" class="scroll-mt-20 bg-surface py-20">
            <div class="mx-auto max-w-6xl px-4 sm:px-6">
                <div class="max-w-2xl">
                    <p class="eyebrow">Cara kerja</p>
                    <h2 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Tiga langkah, lima menit</h2>
                </div>
                <ol class="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                    @foreach ([
                        ['Masukkan biaya', 'Isi biaya bahan, gas, listrik, kemasan, dan jumlah produk sekali masak.'],
                        ['Lihat harga & untung', 'Dapatkan HPP, harga jual rekomendasi, margin, dan titik impas secara otomatis.'],
                        ['Ikuti saran mentor', 'Catat penjualan harian, lalu dapatkan rekomendasi tindakan yang jelas setiap hari.'],
                    ] as $i => [$judul, $teks])
                        <li class="rounded-[var(--radius-card)] border border-line p-6">
                            <span class="grid size-10 place-items-center rounded-full {{ $i === 0 ? 'bg-lime' : 'bg-page' }} text-sm font-bold">{{ $i + 1 }}</span>
                            <h3 class="mt-5 font-bold">{{ $judul }}</h3>
                            <p class="mt-2 text-sm leading-relaxed text-ink-2">{{ $teks }}</p>
                        </li>
                    @endforeach
                </ol>
            </div>
        </section>

        {{-- ================= DAMPAK / SDG ================= --}}
        <section id="dampak" class="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
            <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div class="card card-pad sm:p-8">
                    <p class="eyebrow">Dampak</p>
                    <h2 class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Mendukung SDG 8, Target 8.3</h2>
                    <p class="mt-3 text-sm leading-relaxed text-ink-2">
                        Mendorong kegiatan produktif, penciptaan lapangan kerja layak, kewirausahaan, kreativitas, dan pertumbuhan UMKM.
                        Dengan memahami angka usahanya, pemilik warung bisa mengambil keputusan yang lebih baik dan usahanya bisa naik kelas.
                    </p>
                </div>
                <div class="flex flex-col justify-between rounded-[var(--radius-card)] bg-brand p-6 text-white sm:p-8">
                    <div>
                        <h2 class="text-2xl font-bold tracking-tight sm:text-3xl">Siap cari untung?</h2>
                        <p class="mt-3 text-sm leading-relaxed text-white/75">Daftar gratis, hitung HPP produk pertamamu, dan lihat seberapa besar untung yang sebenarnya.</p>
                    </div>
                    <div class="mt-8">
                        <a href="{{ route('login') }}?mode=daftar" class="btn-lime px-6 py-3.5" data-cta>Daftar sekarang <x-icon name="arrow-right" class="size-4" /></a>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <footer class="border-t border-line">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-ink-3 sm:flex-row sm:px-6">
            <x-logo />
            <p>Economy & Digital Empowerment · SDG 8 · {{ date('Y') }}</p>
        </div>
    </footer>
@endsection
