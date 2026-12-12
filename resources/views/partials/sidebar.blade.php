@php
    $menu = [
        ['route' => 'dashboard', 'label' => 'Dashboard', 'icon' => 'home'],
        ['route' => 'kalkulator', 'label' => 'Kalkulator & Simulasi', 'icon' => 'calculator'],
        ['route' => 'mentor', 'label' => 'AI Mentor', 'icon' => 'sparkles'],
    ];
@endphp

<aside class="sticky top-6 hidden h-[calc(100vh-3rem)] w-64 shrink-0 flex-col rounded-[var(--radius-card)] border border-line/70 bg-surface p-4 shadow-[var(--shadow-card)] lg:flex">
    <x-logo href="{{ route('dashboard') }}" class="px-2 pt-1" />

    <p class="eyebrow mt-8 mb-2 px-3">Menu</p>
    <nav class="flex flex-col gap-1">
        @foreach ($menu as $item)
            <a href="{{ route($item['route']) }}" class="nav-link" @if (request()->routeIs($item['route'])) aria-current="page" @endif>
                <span class="nav-icon"><x-icon :name="$item['icon']" class="size-4" /></span>
                {{ $item['label'] }}
            </a>
        @endforeach
    </nav>

    <div class="mt-auto space-y-4">
        <div class="rounded-2xl bg-lime-soft p-4">
            <p class="text-sm font-semibold text-ink">Sudah tutup warung?</p>
            <p class="mt-1 text-xs leading-relaxed text-ink-2">Catat penjualan hari ini supaya analisis tetap akurat.</p>
            <button type="button" data-open-sale class="btn-primary mt-3 w-full py-2 text-xs">
                <x-icon name="plus" class="size-4" /> Catat Penjualan
            </button>
        </div>

        <div class="flex items-center gap-3 rounded-2xl border border-line p-2.5">
            <span data-user-initial class="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">J</span>
            <div class="min-w-0 flex-1">
                <p data-user-name class="truncate text-sm font-semibold">Juragan</p>
                <p data-business-name class="truncate text-xs text-ink-3">Warung Saya</p>
            </div>
            <button type="button" data-logout class="btn-icon size-9 border-0" title="Keluar" aria-label="Keluar">
                <x-icon name="logout" class="size-4" />
            </button>
        </div>
    </div>
</aside>
