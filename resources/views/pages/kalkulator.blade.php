@extends('layouts.app')

@section('title', 'Kalkulator & Simulasi')
@section('page', 'kalkulator')

@section('header')
    <p class="text-sm text-ink-3">Smart HPP Calculator · What-If Simulation</p>
    <h1 class="mt-0.5 text-2xl font-bold tracking-tight sm:text-[28px]">Kalkulator & Simulasi</h1>
@endsection

@section('actions')
    <a href="#simulasi" class="btn-ghost"><x-icon name="sliders" class="size-4" /> Ke simulasi</a>
@endsection

@section('content')
    <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {{-- ========== FORM HPP ========== --}}
        <form id="hpp-form" class="card card-pad self-start" novalidate>
            <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                    <span class="grid size-11 place-items-center rounded-2xl bg-lime text-ink"><x-icon name="calculator" class="size-5" /></span>
                    <div>
                        <h2 class="card-title">Hitung HPP</h2>
                        <p class="text-xs text-ink-3">Isi biaya untuk <strong class="font-semibold text-ink-2">sekali produksi</strong></p>
                    </div>
                </div>
                <span id="editing-badge" hidden class="badge-info">
                    <x-icon name="pencil" class="size-3.5" /> <span>Mengedit</span>
                </span>
            </div>

            <div class="mt-6 space-y-5">
                <div>
                    <label for="f-nama" class="field-label">Nama produk</label>
                    <input id="f-nama" name="nama" type="text" class="input" placeholder="mis. Nasi Goreng" maxlength="60" required>
                </div>

                <fieldset>
                    <legend class="field-label">Biaya produksi</legend>
                    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        @foreach ([
                            ['bahanBaku', 'Bahan baku', '180.000'],
                            ['gasListrik', 'Gas & listrik', '25.000'],
                            ['kemasan', 'Kemasan', '20.000'],
                            ['biayaLain', 'Lainnya (opsional)', '0'],
                        ] as [$name, $label, $placeholder])
                            <div>
                                <label for="f-{{ $name }}" class="mb-1 block text-xs font-medium text-ink-2">{{ $label }}</label>
                                <div class="input-group">
                                    <span class="input-prefix">Rp</span>
                                    <input id="f-{{ $name }}" name="{{ $name }}" type="text" inputmode="numeric" data-rupiah class="input has-prefix" placeholder="{{ $placeholder }}">
                                </div>
                            </div>
                        @endforeach
                    </div>
                </fieldset>

                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label for="f-jumlahProduksi" class="field-label">Jumlah produk dihasilkan</label>
                        <div class="input-group">
                            <input id="f-jumlahProduksi" name="jumlahProduksi" type="number" min="1" inputmode="numeric" class="input pr-12" placeholder="40" required>
                            <span class="input-suffix">pcs</span>
                        </div>
                    </div>
                    <div>
                        <label for="f-terjualPerHari" class="field-label">Perkiraan terjual / hari</label>
                        <div class="input-group">
                            <input id="f-terjualPerHari" name="terjualPerHari" type="number" min="0" inputmode="numeric" class="input pr-12" placeholder="= jumlah produksi">
                            <span class="input-suffix">pcs</span>
                        </div>
                    </div>
                </div>

                <div>
                    <div class="flex items-center justify-between">
                        <label for="f-targetUntung" class="field-label mb-0">Target keuntungan</label>
                        <span class="rounded-full bg-lime px-2.5 py-0.5 text-sm font-bold"><span id="target-value">40</span>%</span>
                    </div>
                    <input id="f-targetUntung" name="targetUntung" type="range" min="0" max="150" step="5" value="40" class="range mt-3">
                    <div class="mt-3 flex flex-wrap gap-2" id="target-chips">
                        @foreach ([20, 30, 40, 50, 100] as $t)
                            <button type="button" class="chip" data-target="{{ $t }}" @if ($t === 40) aria-pressed="true" @endif>{{ $t }}%</button>
                        @endforeach
                    </div>
                    <p class="field-hint">Persentase dari HPP. Contoh: HPP Rp5.000 + 40% = Rp7.000.</p>
                </div>

                <div>
                    <label for="f-hargaJual" class="field-label">Harga jual sekarang <span class="font-normal text-ink-3">(opsional)</span></label>
                    <div class="input-group">
                        <span class="input-prefix">Rp</span>
                        <input id="f-hargaJual" name="hargaJual" type="text" inputmode="numeric" data-rupiah class="input has-prefix" placeholder="Kosongkan = pakai rekomendasi">
                    </div>
                </div>
            </div>

            <div class="mt-6 flex flex-wrap gap-2">
                <button type="submit" class="btn-primary flex-1"><x-icon name="save" class="size-4" /> <span id="save-label">Simpan produk</span></button>
                <button type="button" id="btn-reset" class="btn-ghost"><x-icon name="refresh" class="size-4" /> Reset</button>
            </div>
        </form>

        {{-- ========== HASIL HPP ========== --}}
        <div class="space-y-6">
            <section class="card card-pad" aria-live="polite">
                <div class="flex items-center justify-between gap-3">
                    <h2 class="card-title">Hasil perhitungan</h2>
                    <span id="r-status" class="badge-neutral">Isi form untuk mulai</span>
                </div>

                <div class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div class="rounded-3xl bg-page p-5">
                        <p class="text-sm font-medium text-ink-2">HPP per produk</p>
                        <p id="r-hpp" class="mt-1 text-[40px] font-bold leading-tight tracking-tight">Rp0</p>
                        <p class="mt-1 text-xs text-ink-3">Total biaya <span id="r-total" class="font-semibold text-ink-2">Rp0</span> ÷ <span id="r-jumlah">0</span> produk</p>
                    </div>
                    <div class="rounded-3xl bg-lime p-5">
                        <p class="text-sm font-medium text-ink/75">Rekomendasi harga jual</p>
                        <p id="r-rekom" class="mt-1 text-[40px] font-bold leading-tight tracking-tight">Rp0</p>
                        <p class="mt-1 text-xs text-ink/70">HPP + target <span id="r-target">40</span>%, dibulatkan ke atas</p>
                    </div>
                </div>

                <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div class="rounded-2xl border border-line p-4">
                        <p class="text-xs text-ink-3">Untung per produk</p>
                        <p id="r-untung" class="mt-1 text-xl font-bold">Rp0</p>
                        <p id="r-harga-dipakai" class="mt-0.5 text-[11px] text-ink-3">&nbsp;</p>
                    </div>
                    <div class="rounded-2xl border border-line p-4">
                        <p class="text-xs text-ink-3">Margin keuntungan</p>
                        <p id="r-margin" class="mt-1 text-xl font-bold">0%</p>
                        <p id="r-margin-note" class="mt-0.5 text-[11px] text-ink-3">&nbsp;</p>
                    </div>
                    <div class="rounded-2xl border border-line p-4">
                        <p class="text-xs text-ink-3">Untung per produksi</p>
                        <p id="r-untung-batch" class="mt-1 text-xl font-bold">Rp0</p>
                        <p class="mt-0.5 text-[11px] text-ink-3">jika semua terjual</p>
                    </div>
                </div>

                {{-- BEP --}}
                <div class="mt-4 rounded-3xl border border-line p-5">
                    <div class="flex flex-wrap items-baseline justify-between gap-2">
                        <p class="text-sm font-semibold">Break Even Point (BEP)</p>
                        <p class="text-sm"><span id="r-bep" class="text-xl font-bold">0</span> <span class="text-ink-3">produk</span></p>
                    </div>
                    <div class="relative mt-4 h-3 rounded-full bg-good-soft">
                        <div id="r-bep-bar" class="absolute inset-y-0 left-0 rounded-l-full bg-[#f6c7c4]" style="width:0%"></div>
                        <div id="r-bep-marker" class="absolute -top-1 h-5 w-1 -translate-x-1/2 rounded-full bg-ink" style="left:0%"></div>
                    </div>
                    <div class="mt-2 flex justify-between text-[11px] text-ink-3">
                        <span>0</span>
                        <span class="inline-flex items-center gap-3">
                            <span class="inline-flex items-center gap-1"><span class="size-2 rounded-full bg-[#f6c7c4]"></span>Menutup modal</span>
                            <span class="inline-flex items-center gap-1"><span class="size-2 rounded-full bg-good-soft ring-1 ring-good/30"></span>Untung</span>
                        </span>
                        <span id="r-bep-max">0</span>
                    </div>
                    <p id="r-bep-text" class="mt-3 text-sm text-ink-2">Isi biaya dan jumlah produksi untuk melihat titik impas.</p>
                </div>

                {{-- Komposisi biaya --}}
                <div class="mt-4">
                    <p class="text-sm font-semibold">Komposisi biaya</p>
                    <div id="r-komposisi-bar" class="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full bg-line-soft"></div>
                    <ul id="r-komposisi" class="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-4"></ul>
                </div>
            </section>

            <section class="card card-pad">
                <div class="flex items-center justify-between gap-3">
                    <div>
                        <h2 class="card-title">Produk tersimpan</h2>
                        <p class="text-xs text-ink-3">Tersimpan di Firestore akunmu</p>
                    </div>
                    <span id="product-count" class="badge-neutral">0 produk</span>
                </div>
                <div id="product-list" class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div class="skeleton h-28"></div>
                    <div class="skeleton h-28"></div>
                </div>
            </section>
        </div>
    </div>

    {{-- ========== WHAT-IF SIMULATION ========== --}}
    <section id="simulasi" class="card card-pad mt-6 scroll-mt-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
            <div class="flex items-center gap-3">
                <span class="grid size-11 place-items-center rounded-2xl bg-brand text-white"><x-icon name="sliders" class="size-5" /></span>
                <div>
                    <h2 class="card-title">What-If Simulation</h2>
                    <p class="text-xs text-ink-3">Lihat dampak keputusan sebelum dijalankan, langsung tanpa reload</p>
                </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <label for="sim-product" class="sr-only">Produk yang disimulasikan</label>
                <select id="sim-product" class="input w-auto min-w-48 py-2"></select>
                <div class="segmented" id="sim-period" role="group" aria-label="Periode simulasi">
                    <button type="button" data-period="harian">Harian</button>
                    <button type="button" data-period="bulanan" aria-pressed="true">Bulanan</button>
                </div>
            </div>
        </div>

        <div class="mt-5 flex flex-wrap items-center gap-2" id="sim-presets">
            <span class="mr-1 text-xs font-semibold text-ink-3">Skenario cepat:</span>
            {{-- diisi dari PRESET_SIMULASI di calc.js --}}
        </div>

        <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            {{-- Slider --}}
            <div class="space-y-6 rounded-3xl bg-page p-5">
                <div>
                    <div class="flex items-center justify-between text-sm">
                        <label for="sim-harga" class="font-medium">Perubahan harga jual</label>
                        <span id="sim-harga-val" class="font-bold">Rp0</span>
                    </div>
                    <input id="sim-harga" type="range" min="-3000" max="3000" step="100" value="0" class="range mt-3">
                </div>
                <div>
                    <div class="flex items-center justify-between text-sm">
                        <label for="sim-bahan" class="font-medium">Harga bahan baku</label>
                        <span id="sim-bahan-val" class="font-bold">0%</span>
                    </div>
                    <input id="sim-bahan" type="range" min="-30" max="50" step="5" value="0" class="range mt-3">
                </div>
                <div>
                    <div class="flex items-center justify-between text-sm">
                        <label for="sim-volume" class="font-medium">Jumlah penjualan</label>
                        <span id="sim-volume-val" class="font-bold">0%</span>
                    </div>
                    <input id="sim-volume" type="range" min="-50" max="50" step="5" value="0" class="range mt-3">
                </div>
                <p class="flex gap-2 text-xs leading-relaxed text-ink-3">
                    <x-icon name="info" class="size-4 shrink-0" />
                    Asumsi: jumlah produksi menyesuaikan penjualan, bulan = 30 hari.
                </p>
                <button type="button" id="sim-save" class="btn-ghost w-full"><x-icon name="save" class="size-4" /> Simpan simulasi</button>
            </div>

            {{-- Hasil --}}
            <div>
                <div id="sim-cards" class="grid grid-cols-1 gap-3 sm:grid-cols-3"></div>

                <div id="sim-insight" class="mt-4 flex gap-3 rounded-2xl bg-lime-soft p-4 text-sm font-medium leading-relaxed">
                    <span class="mt-0.5 shrink-0"><x-icon name="sparkles" class="size-5" /></span>
                    <p>Pilih skenario atau geser slider untuk melihat dampaknya.</p>
                </div>

                <div class="mt-5 grid grid-cols-1 gap-6">
                    <div>
                        <div class="flex items-center gap-4 text-xs text-ink-2">
                            <span class="inline-flex items-center gap-1.5"><span class="size-2.5 rounded-[3px] bg-[#c3c8d2]"></span>Kondisi awal</span>
                            <span class="inline-flex items-center gap-1.5"><span class="size-2.5 rounded-[3px] bg-series-1"></span>Simulasi</span>
                        </div>
                        <div class="relative mt-3 h-56">
                            <canvas id="sim-chart" role="img" aria-label="Perbandingan kondisi awal dan simulasi"></canvas>
                        </div>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-sm">
                            <thead>
                                <tr class="text-left text-xs text-ink-3">
                                    <th class="pb-2 font-medium"></th>
                                    <th class="pb-2 text-right font-medium">Awal</th>
                                    <th class="pb-2 text-right font-medium">Simulasi</th>
                                    <th class="pb-2 text-right font-medium">Selisih</th>
                                </tr>
                            </thead>
                            <tbody id="sim-table" class="tabular divide-y divide-line-soft"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </section>
@endsection
