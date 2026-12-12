<?php

use App\Http\Controllers\MentorController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Halaman
|--------------------------------------------------------------------------
| Autentikasi & data ditangani Firebase di sisi browser (resources/js).
| Halaman aplikasi dijaga oleh guard di JS (requireUser) dan, yang terpenting,
| oleh Firestore Security Rules (firestore.rules).
*/

Route::view('/', 'pages.landing')->name('landing');
Route::view('/masuk', 'pages.auth')->name('login');
Route::view('/dashboard', 'pages.dashboard')->name('dashboard');
Route::view('/kalkulator', 'pages.kalkulator')->name('kalkulator');
Route::view('/mentor', 'pages.mentor')->name('mentor');

/*
|--------------------------------------------------------------------------
| AI Mentor via LLM (opsional)
|--------------------------------------------------------------------------
*/

Route::post('/api/mentor/ask', [MentorController::class, 'ask'])
    ->middleware('throttle:10,1')
    ->name('mentor.ask');
