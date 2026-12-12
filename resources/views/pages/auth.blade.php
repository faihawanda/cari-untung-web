@extends('layouts.base')

@section('title', 'Masuk')
@section('page', 'auth')

@section('body')
    <div class="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        {{-- Form --}}
        <div class="flex flex-col px-4 py-6 sm:px-10">
            <x-logo />

            <div class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
                @include('partials.firebase-warning')

                <h1 id="auth-title" class="text-3xl font-bold tracking-tight">Selamat datang kembali</h1>
                <p id="auth-subtitle" class="mt-2 text-sm text-ink-2">Masuk untuk melihat kondisi usahamu hari ini.</p>

                <div class="segmented mt-8 w-full" role="tablist">
                    <button type="button" class="flex-1 py-2" data-mode="masuk" aria-pressed="true">Masuk</button>
                    <button type="button" class="flex-1 py-2" data-mode="daftar">Daftar</button>
                </div>

                <form id="auth-form" class="mt-6 space-y-4" novalidate>
                    <div data-only="daftar" hidden>
                        <label for="a-nama" class="field-label">Nama kamu</label>
                        <input id="a-nama" type="text" class="input" placeholder="mis. Bu Sari" autocomplete="name">
                    </div>
                    <div data-only="daftar" hidden>
                        <label for="a-usaha" class="field-label">Nama usaha</label>
                        <input id="a-usaha" type="text" class="input" placeholder="mis. Warung Makan Bu Sari">
                    </div>
                    <div>
                        <label for="a-email" class="field-label">Email</label>
                        <input id="a-email" type="email" class="input" placeholder="nama@email.com" autocomplete="email" required>
                    </div>
                    <div>
                        <div class="flex items-center justify-between">
                            <label for="a-password" class="field-label">Password</label>
                            <button type="button" id="forgot" data-only="masuk" class="mb-1.5 text-xs font-semibold text-brand hover:text-brand-strong">Lupa password?</button>
                        </div>
                        <input id="a-password" type="password" class="input" placeholder="Minimal 6 karakter" autocomplete="current-password" required>
                    </div>

                    <p id="auth-error" hidden class="flex items-center gap-2 rounded-2xl bg-bad-soft px-4 py-3 text-sm font-medium text-bad">
                        <x-icon name="alert" class="size-4 shrink-0" /><span></span>
                    </p>

                    <button type="submit" id="auth-submit" class="btn-primary w-full py-3">Masuk</button>
                </form>

                <div class="my-6 flex items-center gap-3 text-xs text-ink-3">
                    <span class="h-px flex-1 bg-line"></span> atau <span class="h-px flex-1 bg-line"></span>
                </div>

                <button type="button" id="google-btn" class="btn-ghost w-full py-3">
                    <svg class="size-5" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
                    </svg>
                    Lanjut dengan Google
                </button>

                <p class="mt-8 text-center text-xs text-ink-3">Data usahamu disimpan aman di Firebase dan hanya bisa diakses oleh akunmu.</p>
            </div>
        </div>

        {{-- Panel kanan --}}
        <div class="relative hidden overflow-hidden bg-brand p-10 text-white lg:flex lg:flex-col lg:justify-between">
            <div class="absolute -top-24 -right-24 size-96 rounded-full bg-white/10"></div>
            <div class="absolute -bottom-32 -left-16 size-80 rounded-full bg-lime/20"></div>

            <a href="{{ route('landing') }}" class="relative inline-flex items-center gap-2 self-end text-sm text-white/80 hover:text-white">
                Kembali ke beranda <x-icon name="arrow-right" class="size-4" />
            </a>

            <div class="relative max-w-md">
                <div class="rounded-[28px] bg-white p-5 text-ink shadow-[var(--shadow-pop)]">
                    <div class="flex items-center gap-3">
                        <span class="grid size-10 place-items-center rounded-full bg-lime"><x-icon name="sparkles" class="size-5" /></span>
                        <div>
                            <p class="text-sm font-semibold">Kartu Keputusan Hari Ini</p>
                            <p class="text-xs text-ink-3">dari AI Mentor Warung</p>
                        </div>
                    </div>
                    <p class="mt-4 text-sm leading-relaxed text-ink-2">Gorengan dijual dengan untung tipis (10%). Naikkan harga Rp500 supaya tiap produksi tetap balik modal.</p>
                </div>
                <h2 class="mt-10 text-4xl font-bold leading-tight tracking-tight">Dari catat di kertas, jadi naik omzet pakai AI.</h2>
                <p class="mt-4 text-white/75">Hitung HPP, simulasikan keputusan, dan dapatkan saran usaha berbasis datamu sendiri.</p>
            </div>

            <p class="relative text-xs text-white/60">SDG 8 · Decent Work & Economic Growth</p>
        </div>
    </div>
@endsection
