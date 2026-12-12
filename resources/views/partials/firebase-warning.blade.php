<div id="firebase-warning" hidden class="mb-6 flex items-start gap-3 rounded-2xl border border-warn/20 bg-warn-soft p-4 text-sm text-ink">
    <x-icon name="alert" class="mt-0.5 size-5 shrink-0 text-warn" />
    <div>
        <p class="font-semibold">Firebase belum dikonfigurasi</p>
        <p class="mt-1 text-ink-2">
            Isi variabel <code class="rounded bg-white/70 px-1">VITE_FIREBASE_*</code> di file <code class="rounded bg-white/70 px-1">.env</code>,
            lalu jalankan ulang <code class="rounded bg-white/70 px-1">npm run dev</code>. Untuk coba tanpa project Firebase,
            set <code class="rounded bg-white/70 px-1">VITE_FIREBASE_USE_EMULATOR=true</code> dan jalankan <code class="rounded bg-white/70 px-1">npm run emulators</code>. Panduan lengkap ada di README.
        </p>
    </div>
</div>
