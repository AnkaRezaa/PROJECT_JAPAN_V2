<?php

namespace App\Http\Controllers;

use App\Models\ProgramPembelajaran;
use App\Services\UjiCobaKelasService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class UjiCobaKelasController extends Controller
{
    public function __construct(private readonly UjiCobaKelasService $trials) {}

    public function update(Request $request, ProgramPembelajaran $program): RedirectResponse
    {
        $data = $request->validate(['day_limit' => ['required', 'integer', 'between:0,65535']]);
        $protected = $this->trials->configure($program, (int) $data['day_limit']);

        return back()->with('success', 'Pengaturan uji coba disimpan. '.$protected.' siswa mendapat perlindungan akses Minggu 1.');
    }

    public function claim(Request $request, ProgramPembelajaran $program): RedirectResponse
    {
        $this->trials->claim($request->user(), $program);

        return redirect()->route('user.modul.program', $program->slug);
    }

    public function dismiss(Request $request): RedirectResponse
    {
        $this->trials->dismiss($request->user());

        return back();
    }
}
