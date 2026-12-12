@props(['href' => '/'])
<a href="{{ $href }}" {{ $attributes->merge(['class' => 'inline-flex items-center gap-2.5']) }}>
    <x-logo-mark />
    <span class="text-[17px] font-extrabold tracking-tight text-ink">Cari<span class="text-brand">Untung</span></span>
</a>
