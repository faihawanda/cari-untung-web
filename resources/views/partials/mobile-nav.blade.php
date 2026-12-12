{{-- Navigasi bawah untuk HP (terinspirasi bottom bar referensi) --}}
<nav class="fixed inset-x-3 bottom-3 z-40 lg:hidden" style="padding-bottom: env(safe-area-inset-bottom)">
    <div class="mx-auto flex max-w-md items-center justify-between rounded-full border border-line/80 bg-surface/95 p-2 shadow-[var(--shadow-pop)] backdrop-blur">
        <a href="{{ route('dashboard') }}" class="mobile-nav-link" aria-label="Dashboard" @if (request()->routeIs('dashboard')) aria-current="page" @endif>
            <x-icon name="home" />
        </a>
        <a href="{{ route('kalkulator') }}" class="mobile-nav-link" aria-label="Kalkulator & Simulasi" @if (request()->routeIs('kalkulator')) aria-current="page" @endif>
            <x-icon name="calculator" />
        </a>
        <button type="button" data-open-sale class="grid size-12 place-items-center rounded-full bg-ink text-lime" aria-label="Catat penjualan">
            <x-icon name="plus" />
        </button>
        <a href="{{ route('mentor') }}" class="mobile-nav-link" aria-label="AI Mentor" @if (request()->routeIs('mentor')) aria-current="page" @endif>
            <x-icon name="sparkles" />
        </a>
        <button type="button" data-logout class="mobile-nav-link" aria-label="Keluar">
            <x-icon name="logout" />
        </button>
    </div>
</nav>
