@extends('layouts.app')

@section('title', 'Dashboard')
@section('page', 'dashboard')

@section('header')
    <p class="text-sm text-ink-3" data-today>&nbsp;</p>
    <h1 class="mt-0.5 text-2xl font-bold tracking-tight sm:text-[28px]">Halo, <span data-user-first-name>Juragan</span>!</h1>
    <p class="text-sm text-ink-2">Siap cari untung hari ini?</p>
@endsection

@section('actions')
    <div class="segmented" id="period" role="group" aria-label="Periode ringkasan">
        <button type="button" data-days="7">7 hari</button>
        <button type="button" data-days="30" aria-pressed="true">30 hari</button>
    </div>
    <button type="button" data-open-sale class="btn-primary">
        <x-icon name="plus" class="size-4" /> Catat Penjualan
    </button>
@endsection

@section('content')
    {{-- Kosong: belum ada data --}}
    <section id="empty-state" hidden class="card card-pad mb-6 overflow-hidden">
        <div class="flex flex-col gap-6 md:flex-row md:items-center">
            <div class="grid size-16 shrink-0 place-items-center rounded-3xl bg-lime-soft text-ink">
                <x-icon name="store" class="size-8" />
            </div>
            <div class="flex-1">
                <h2 class="text-lg font-bold">Selamat datang di Cari Untung!</h2>
                <p class="mt-1 max-w-2xl text-sm text-ink-2">
                    Mulai dengan menghitung HPP produkmu, lalu catat penjualan tiap hari. Mau langsung lihat contohnya?
                    Isi data contoh (3 produk + penjualan 3 minggu) ke Firestore akunmu.
                </p>
            </div>
            <div class="flex flex-wrap gap-2">
                <button type="button" data-seed-demo class="btn-lime"><x-icon name="database" class="size-4" /> Isi data contoh</button>
                <a href="{{ route('kalkulator') }}" class="btn-ghost">Hitung HPP <x-icon name="arrow-right" class="size-4" /></a>
            </div>
        </div>
    </section>

    {{-- KPI --}}
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article class="rounded-[var(--radius-card)] bg-lime p-5 sm:p-6">
            <div class="flex items-center justify-between">
                <span class="grid size-10 place-items-center rounded-full bg-ink text-lime"><x-icon name="wallet" class="size-5" /></span>
                <span class="text-xs font-semibold text-ink/70" data-period-label>30 hari</span>
            </div>
            <p class="mt-6 text-sm font-medium text-ink/75">Total omzet</p>
            <p id="kpi-omzet" class="mt-1 text-[28px] font-bold leading-tight tracking-tight">–</p>
            <p id="kpi-omzet-sub" class="mt-1 text-xs text-ink/70">&nbsp;</p>
        </article>

        <article class="card card-pad">
            <div class="flex items-center justify-between">
                <span class="grid size-10 place-items-center rounded-full bg-page text-ink"><x-icon name="receipt" class="size-5" /></span>
                <span class="text-xs font-semibold text-ink-3" data-period-label>30 hari</span>
            </div>
            <p class="mt-6 text-sm font-medium text-ink-2">Total biaya produksi</p>
            <p id="kpi-biaya" class="mt-1 text-[28px] font-bold leading-tight tracking-tight">–</p>
            <p id="kpi-biaya-sub" class="mt-1 text-xs text-ink-3">&nbsp;</p>
        </article>

        <article class="card card-pad">
            <div class="flex items-center justify-between">
                <span class="grid size-10 place-items-center rounded-full bg-page text-ink"><x-icon name="trending-up" class="size-5" /></span>
                <span class="text-xs font-semibold text-ink-3" data-period-label>30 hari</span>
            </div>
            <p class="mt-6 text-sm font-medium text-ink-2">Estimasi keuntungan</p>
            <p id="kpi-untung" class="mt-1 text-[28px] font-bold leading-tight tracking-tight">–</p>
            <p id="kpi-untung-sub" class="mt-1 text-xs text-ink-3">&nbsp;</p>
        </article>

        <article class="card card-pad">
            <div class="flex items-center justify-between">
                <span class="grid size-10 place-items-center rounded-full bg-page text-ink"><x-icon name="activity" class="size-5" /></span>
                <span class="text-xs font-semibold text-ink-3" data-period-label>30 hari</span>
            </div>
            <p class="mt-6 text-sm font-medium text-ink-2">Status usaha</p>
            <div id="kpi-status" class="mt-2 flex items-center gap-2 text-[28px] font-bold leading-tight tracking-tight">–</div>
            <p id="kpi-status-sub" class="mt-1 text-xs text-ink-3">&nbsp;</p>
        </article>
    </section>

    {{-- Grafik + Indeks Kesehatan --}}
    <section class="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <article class="card card-pad xl:col-span-2">
            <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 class="card-title">Grafik penjualan</h2>
                    <div class="mt-2 flex items-center gap-4 text-xs text-ink-2">
                        <span class="inline-flex items-center gap-1.5"><span class="size-2.5 rounded-[3px] bg-series-1"></span>Omzet</span>
                        <span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-4 rounded bg-series-2"></span>Keuntungan</span>
                    </div>
                </div>
                <div class="segmented" id="chart-range" role="group" aria-label="Rentang grafik">
                    <button type="button" data-days="7">7H</button>
                    <button type="button" data-days="14" aria-pressed="true">14H</button>
                    <button type="button" data-days="30">30H</button>
                </div>
            </div>
            <div class="relative mt-5 h-72">
                <canvas id="sales-chart" role="img" aria-label="Grafik omzet dan keuntungan harian"></canvas>
            </div>
        </article>

        <article class="relative overflow-hidden rounded-[var(--radius-card)] bg-brand p-5 text-white sm:p-6">
            <div class="flex items-start justify-between gap-3">
                <div>
                    <h2 class="text-base font-semibold">Indeks Kesehatan Usaha</h2>
                    <p class="mt-0.5 text-xs text-white/70">14 hari terakhir</p>
                </div>
                <button type="button" id="health-toggle" class="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold transition hover:bg-white/25" aria-expanded="false">
                    Lihat rumus
                </button>
            </div>

            <div class="relative mx-auto mt-2 w-full max-w-[260px]">
                <svg id="health-gauge" viewBox="0 0 200 112" class="w-full" aria-hidden="true"></svg>
                <div class="absolute inset-x-0 bottom-0 text-center">
                    <p class="text-5xl font-bold leading-none tracking-tight"><span id="health-score">–</span><span class="text-lg font-semibold text-white/60">/100</span></p>
                    <p id="health-category" class="mt-2 inline-flex rounded-full bg-lime px-3 py-1 text-xs font-bold text-ink">–</p>
                </div>
            </div>

            <ul id="health-components" class="mt-6 space-y-3"></ul>

            <p id="health-formula" hidden class="mt-4 rounded-2xl bg-white/10 p-3 text-xs leading-relaxed text-white/85">
                Skor = Margin (maks 30) + Titik impas (maks 25) + Stabilitas penjualan (maks 25) + Kelengkapan catatan (maks 20).
                Margin penuh di ≥30%. Titik impas = porsi produk yang rata-rata laku hariannya ≥ BEP. Stabilitas penuh jika variasi omzet harian ≤15%.
                Kelengkapan = hari tercatat dari 14 hari.
            </p>
        </article>
    </section>

    {{-- Keputusan + Produk + Penjualan terakhir --}}
    <section class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <article class="card card-pad flex flex-col">
            <div class="flex items-center justify-between gap-3">
                <h2 class="card-title">Kartu Keputusan Hari Ini</h2>
                <span class="grid size-9 place-items-center rounded-full bg-lime text-ink"><x-icon name="target" class="size-4" /></span>
            </div>
            <div id="decision" class="mt-4 flex flex-1 flex-col">
                <div class="skeleton h-6 w-24"></div>
                <div class="skeleton mt-3 h-7 w-3/4"></div>
                <div class="skeleton mt-3 h-16 w-full"></div>
            </div>
            <a href="{{ route('mentor') }}" class="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-strong">
                Tanya AI Mentor <x-icon name="arrow-right" class="size-4" />
            </a>
        </article>

        <article class="card card-pad">
            <div class="flex items-center justify-between gap-3">
                <h2 class="card-title">Produk paling menguntungkan</h2>
                <span class="text-xs font-semibold text-ink-3" data-period-label>30 hari</span>
            </div>
            <ol id="top-products" class="mt-4 space-y-4">
                <li class="skeleton h-12"></li>
                <li class="skeleton h-12"></li>
                <li class="skeleton h-12"></li>
            </ol>
        </article>

        <article class="card card-pad lg:col-span-2 xl:col-span-1">
            <div class="flex items-center justify-between gap-3">
                <h2 class="card-title">Penjualan terakhir</h2>
                <button type="button" data-open-sale class="btn-icon size-9" aria-label="Catat penjualan"><x-icon name="plus" class="size-4" /></button>
            </div>
            <ul id="recent-sales" class="mt-3 divide-y divide-line-soft">
                <li class="skeleton my-2 h-10"></li>
                <li class="skeleton my-2 h-10"></li>
                <li class="skeleton my-2 h-10"></li>
            </ul>
        </article>
    </section>
@endsection
