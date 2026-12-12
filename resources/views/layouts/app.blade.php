{{-- Layout untuk halaman aplikasi (butuh login): sidebar + konten + navigasi mobile --}}
@extends('layouts.base')

@section('body')
    {{-- Layar loading saat Firebase memulihkan sesi login --}}
    <div id="app-loading" class="fixed inset-0 z-50 grid place-items-center bg-page transition duration-300">
        <div class="flex flex-col items-center gap-4">
            <x-logo-mark class="size-12 animate-pulse" />
            <p class="text-sm text-ink-3">Menyiapkan warungmu…</p>
        </div>
    </div>

    <div class="mx-auto flex min-h-screen max-w-[1480px] gap-6 p-3 sm:p-4 lg:p-6">
        @include('partials.sidebar')

        <main class="min-w-0 flex-1 pb-28 lg:pb-2">
            @include('partials.firebase-warning')

            {{-- Header halaman --}}
            <header class="mb-6 flex flex-wrap items-end justify-between gap-4 pt-2 lg:pt-1">
                <div class="flex min-w-0 items-center gap-3">
                    <x-logo-mark class="size-10 shrink-0 lg:hidden" />
                    <div class="min-w-0">
                        @yield('header')
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    @yield('actions')
                </div>
            </header>

            @yield('content')
        </main>
    </div>

    @include('partials.mobile-nav')
    @include('partials.sale-modal')
@endsection
