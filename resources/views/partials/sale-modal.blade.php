{{-- Modal "Catat Penjualan" — dipakai di semua halaman aplikasi (logika: resources/js/pages/shell.js) --}}
<div id="sale-modal" data-modal hidden class="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="sale-title">
    <div class="absolute inset-0" data-close-modal></div>
    <div class="relative w-full max-w-md rounded-t-[28px] bg-surface p-6 shadow-[var(--shadow-pop)] sm:rounded-[28px]">
        <div class="mb-5 flex items-start justify-between gap-4">
            <div>
                <p class="eyebrow">Pencatatan</p>
                <h2 id="sale-title" class="mt-1 text-xl font-bold">Catat Penjualan</h2>
            </div>
            <button type="button" class="btn-icon" data-close-modal aria-label="Tutup"><x-icon name="x" class="size-4" /></button>
        </div>

        <div id="sale-empty" hidden class="rounded-2xl bg-page p-5 text-center">
            <p class="text-sm font-semibold">Belum ada produk</p>
            <p class="mt-1 text-sm text-ink-2">Hitung HPP produk dulu di kalkulator, baru penjualannya bisa dicatat.</p>
            <a href="{{ route('kalkulator') }}" class="btn-lime mt-4">Buka Kalkulator <x-icon name="arrow-right" class="size-4" /></a>
        </div>

        <form id="sale-form" class="space-y-4" hidden>
            <div>
                <label for="sale-product" class="field-label">Produk</label>
                <select id="sale-product" class="input"></select>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label for="sale-qty" class="field-label">Jumlah terjual</label>
                    <div class="input-group">
                        <input id="sale-qty" type="number" min="1" inputmode="numeric" class="input pr-12" placeholder="0" required>
                        <span class="input-suffix">pcs</span>
                    </div>
                </div>
                <div>
                    <label for="sale-price" class="field-label">Harga jual</label>
                    <div class="input-group">
                        <span class="input-prefix">Rp</span>
                        <input id="sale-price" type="text" inputmode="numeric" data-rupiah class="input has-prefix" placeholder="0">
                    </div>
                </div>
            </div>
            <div>
                <label for="sale-date" class="field-label">Tanggal</label>
                <input id="sale-date" type="date" class="input">
            </div>
            <div class="flex items-center justify-between rounded-2xl bg-lime-soft px-4 py-3">
                <span class="text-sm text-ink-2">Total omzet</span>
                <span id="sale-total" class="text-lg font-bold">Rp0</span>
            </div>
            <button type="submit" class="btn-primary w-full py-3">
                <x-icon name="save" class="size-4" /> Simpan ke Firestore
            </button>
        </form>
    </div>
</div>
