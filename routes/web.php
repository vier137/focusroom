<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// ── FocusRoom ──────────────────────────────────────────────
// Semua halaman cukup di-render oleh Inertia, tidak butuh DB.
// Data disimpan di localStorage / IndexedDB di sisi browser.

Route::get('/', fn() => Inertia::render('Home/Index'));
Route::get('/timer', fn() => Inertia::render('Timer/Index'));
Route::get('/tugas', fn() => Inertia::render('Tugas/Index'));
Route::get('/statistik', fn() => Inertia::render('Statistik/Index'));
Route::get('/suara', fn() => Inertia::render('Suara/Index'));
Route::get('/pengaturan', fn() => Inertia::render('Pengaturan/Index'));
