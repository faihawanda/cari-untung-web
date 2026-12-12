<?php

namespace App\Http\Controllers;

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\RateLimitException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * AI Mentor via LLM (OPSIONAL).
 *
 * Frontend tetap punya mentor rule-based. Endpoint ini hanya dipakai kalau
 * MENTOR_LLM_ENABLED=true dan ANTHROPIC_API_KEY terisi di .env. API key tidak
 * pernah dikirim ke browser. Kalau endpoint gagal, frontend otomatis kembali
 * ke jawaban rule-based.
 */
class MentorController extends Controller
{
    private const SYSTEM_PROMPT = <<<'PROMPT'
        Kamu adalah "Mentor Warung", asisten bisnis untuk pemilik warung dan UMKM mikro di Indonesia.
        Kamu menerima pertanyaan pengguna beserta ringkasan data usahanya (HPP per produk, harga jual,
        margin, titik impas, omzet & keuntungan 30 hari, tren mingguan, indeks kesehatan usaha, dan
        temuan dari sistem rule-based).

        Cara menjawab:
        - Pakai Bahasa Indonesia sehari-hari yang sopan dan sederhana, seperti ngobrol dengan pemilik warung.
          Hindari istilah akuntansi yang rumit; kalau terpaksa, jelaskan singkat.
        - Dasarkan jawaban pada angka di data. Sebut angka penting dalam Rupiah (contoh: Rp12.500).
        - Jangan mengarang data yang tidak ada. Kalau datanya kurang, katakan dan sarankan apa yang perlu dicatat.
        - Jawab singkat: maksimal 2 paragraf pendek, lalu tutup dengan tepat 3 saran tindakan bernomor
          yang konkret dan bisa langsung dilakukan minggu ini.
        - Teks biasa saja, tanpa markdown tebal, heading, atau tabel.
        PROMPT;

    public function ask(Request $request): JsonResponse
    {
        if (! config('services.mentor.llm_enabled')) {
            return response()->json(['message' => 'Mentor LLM tidak diaktifkan.'], 503);
        }

        $validated = $request->validate([
            'question' => ['required', 'string', 'max:300'],
            'context' => ['required', 'array'],
        ]);

        $context = json_encode($validated['context'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        if (strlen($context) > 12000) {
            return response()->json(['message' => 'Data konteks terlalu besar.'], 422);
        }

        $client = new Client(
            apiKey: config('services.mentor.api_key'),
            requestOptions: ['timeout' => 60, 'maxRetries' => 2],
        );

        try {
            $message = $client->beta->messages->create(
                model: config('services.mentor.model'),
                maxTokens: 2048,
                system: self::SYSTEM_PROMPT,
                messages: [[
                    'role' => 'user',
                    'content' => "<data_usaha>\n{$context}\n</data_usaha>\n\nPertanyaan: {$validated['question']}",
                ]],
                outputConfig: ['effort' => 'low'],
                // Kalau model utama menolak karena kebijakan, server mencoba model pengganti.
                fallbacks: 'default',
                betas: ['server-side-fallback-2026-07-01'],
            );
        } catch (RateLimitException $e) {
            return response()->json(['message' => 'Mentor sedang ramai, coba lagi sebentar.'], 429);
        } catch (APIStatusException $e) {
            Log::warning('Mentor LLM API error', ['status' => $e->getCode(), 'type' => $e->getType()]);

            return response()->json(['message' => 'Mentor AI sedang tidak tersedia.'], 502);
        } catch (APIConnectionException $e) {
            Log::warning('Mentor LLM connection error', ['error' => $e->getMessage()]);

            return response()->json(['message' => 'Tidak bisa terhubung ke layanan AI.'], 502);
        }

        if ($message->stopReason === 'refusal') {
            return response()->json(['message' => 'Pertanyaan tidak bisa dijawab oleh AI.'], 422);
        }

        $answer = '';
        foreach ($message->content as $block) {
            if ($block->type === 'text') {
                $answer .= $block->text;
            }
        }

        return response()->json(['answer' => trim($answer)]);
    }
}
