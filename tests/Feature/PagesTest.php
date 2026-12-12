<?php

namespace Tests\Feature;

use Tests\TestCase;

class PagesTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Tidak butuh hasil `npm run build` untuk menjalankan test
        $this->withoutVite();
    }

    public function test_semua_halaman_bisa_dibuka(): void
    {
        foreach (['/', '/masuk', '/dashboard', '/kalkulator', '/mentor'] as $url) {
            $this->get($url)->assertOk();
        }
    }

    public function test_landing_menampilkan_tagline(): void
    {
        $this->get('/')->assertSee('naik omzet', false)->assertSee('SDG 8', false);
    }

    public function test_halaman_aplikasi_memuat_modul_yang_benar(): void
    {
        $this->get('/dashboard')->assertSee('data-page="dashboard"', false);
        $this->get('/kalkulator')->assertSee('data-page="kalkulator"', false);
        $this->get('/mentor')->assertSee('data-page="mentor"', false);
    }

    public function test_mentor_llm_nonaktif_secara_default(): void
    {
        config(['services.mentor.llm_enabled' => false]);

        $this->postJson('/api/mentor/ask', ['question' => 'Harga sudah pas?', 'context' => ['produk' => []]])
            ->assertStatus(503);
    }

    public function test_mentor_llm_memvalidasi_input(): void
    {
        config(['services.mentor.llm_enabled' => true]);

        $this->postJson('/api/mentor/ask', [])->assertStatus(422)->assertJsonValidationErrors(['question', 'context']);
    }
}
