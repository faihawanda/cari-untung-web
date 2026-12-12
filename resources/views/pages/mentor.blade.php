@extends('layouts.app')

@section('title', 'AI Mentor')
@section('page', 'mentor')

@section('header')
    <p class="text-sm text-ink-3">Asisten bisnis berbasis data usahamu</p>
    <h1 class="mt-0.5 text-2xl font-bold tracking-tight sm:text-[28px]">AI Mentor Warung</h1>
@endsection

@section('content')
    <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {{-- ========== CHAT ========== --}}
        <section class="card flex h-[calc(100vh-11rem)] min-h-[560px] flex-col overflow-hidden">
            <div class="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-4 sm:px-6">
                <div class="flex items-center gap-3">
                    <span class="grid size-11 place-items-center rounded-full bg-lime text-ink"><x-icon name="sparkles" class="size-5" /></span>
                    <div>
                        <p class="font-semibold">Mentor Warung</p>
                        <p id="mentor-mode" class="text-xs text-ink-3">Rekomendasi berbasis aturan</p>
                    </div>
                </div>
                <button type="button" id="chat-clear" class="btn-icon" title="Hapus riwayat obrolan" aria-label="Hapus riwayat obrolan">
                    <x-icon name="trash" class="size-4" />
                </button>
            </div>

            <div id="chat-log" class="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6" aria-live="polite"></div>

            <div class="border-t border-line-soft px-5 py-4 sm:px-6">
                <div id="chat-suggestions" class="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1"></div>
                <form id="chat-form" class="flex items-center gap-2">
                    <label for="chat-input" class="sr-only">Tulis pertanyaan</label>
                    <input id="chat-input" type="text" class="input rounded-full" placeholder="Tanya soal harga, untung, biaya, atau cara biar laris…" autocomplete="off" maxlength="300">
                    <button type="submit" class="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-lime transition hover:bg-black" aria-label="Kirim">
                        <x-icon name="send" class="size-5" />
                    </button>
                </form>
            </div>
        </section>

        {{-- ========== ANALISIS ========== --}}
        <div class="space-y-6">
            <section class="card card-pad">
                <div class="flex items-center justify-between gap-3">
                    <h2 class="card-title">Analisis kondisi usaha</h2>
                    <span id="a-status"></span>
                </div>

                <div class="mt-5 flex items-center gap-5 rounded-3xl bg-brand p-5 text-white">
                    <div class="relative size-24 shrink-0">
                        <svg viewBox="0 0 100 100" class="size-24 -rotate-90" aria-hidden="true">
                            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="10" />
                            <circle id="a-ring" cx="50" cy="50" r="42" fill="none" stroke="#ccf25c" stroke-width="10" stroke-linecap="round" stroke-dasharray="263.9" stroke-dashoffset="263.9" class="transition-[stroke-dashoffset] duration-700" />
                        </svg>
                        <span id="a-score" class="absolute inset-0 grid place-items-center text-2xl font-bold">–</span>
                    </div>
                    <div>
                        <p class="text-sm text-white/75">Indeks Kesehatan Usaha</p>
                        <p id="a-category" class="text-2xl font-bold">–</p>
                        <p class="mt-1 text-xs text-white/70">Dari margin, titik impas, stabilitas & kelengkapan catatan.</p>
                    </div>
                </div>

                <dl class="mt-4 grid grid-cols-2 gap-3">
                    <div class="rounded-2xl border border-line p-4">
                        <dt class="text-xs text-ink-3">Omzet 30 hari</dt>
                        <dd id="a-omzet" class="mt-1 text-lg font-bold">–</dd>
                    </div>
                    <div class="rounded-2xl border border-line p-4">
                        <dt class="text-xs text-ink-3">Keuntungan 30 hari</dt>
                        <dd id="a-untung" class="mt-1 text-lg font-bold">–</dd>
                    </div>
                    <div class="rounded-2xl border border-line p-4">
                        <dt class="text-xs text-ink-3">Margin</dt>
                        <dd id="a-margin" class="mt-1 text-lg font-bold">–</dd>
                    </div>
                    <div class="rounded-2xl border border-line p-4">
                        <dt class="text-xs text-ink-3">Tren mingguan</dt>
                        <dd id="a-tren" class="mt-1 text-lg font-bold">–</dd>
                    </div>
                </dl>

                <h3 class="mt-6 text-sm font-semibold">Masalah & peluang terdeteksi</h3>
                <ul id="a-findings" class="mt-3 space-y-2"></ul>
            </section>

            <section class="card card-pad">
                <div class="flex items-center justify-between gap-3">
                    <h2 class="card-title">3 rekomendasi tindakan</h2>
                    <span class="grid size-9 place-items-center rounded-full bg-lime text-ink"><x-icon name="target" class="size-4" /></span>
                </div>
                <ol id="a-recs" class="mt-4 space-y-3"></ol>
            </section>
        </div>
    </div>
@endsection
