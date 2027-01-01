<?php

namespace App\Http\Middleware;

use App\Models\Kuis;
use App\Services\AksesPremiumService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class SubscriptionMiddleware
{
    public function __construct(private AksesPremiumService $aksesPremium)
    {
    }

    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::user();

        if (! $user || $user->role !== 'user') {
            return $next($request);
        }

        $module = null;

        if ($request->routeIs('user.quizzes.show')) {
            $quizParam = $request->route('quiz');
            $quiz = $quizParam instanceof Kuis
                ? $quizParam->loadMissing('module.level')
                : Kuis::with('module.level')->find($quizParam);

            $module = $quiz?->module;
        } elseif ($request->routeIs('user.moji-goi.show')) {
            $dayParam = $request->route('moduleDay');
            $day = $dayParam instanceof \App\Models\HariModul
                ? $dayParam->loadMissing('module.level')
                : \App\Models\HariModul::with('module.level')->find($dayParam);

            $module = $day?->module;
        }

        if ($module && ! $this->aksesPremium->bolehAksesModul($user, $module)) {
            $access = $this->aksesPremium->aksesUntukProgram(
                $this->aksesPremium->riwayatAksesKelas($user),
                (int) $module->program_pembelajaran_id
            );
            $message = match ($access['state']) {
                'expired' => 'Akses kelas berakhir pada '.$access['date_label'].'. Progres tetap tersimpan.',
                'cancelled' => 'Akses kelas telah dibatalkan.',
                'unavailable' => 'Kelas belum tersedia. Hubungi admin.',
                'active' => 'Minggu ini belum terbuka untuk kloter kamu.',
                default => $module->programPembelajaran?->trial_day_limit !== null
                    ? 'Lihat pilihan akses kelas di Kelas Saya.' : 'Uji coba gratis hanya mencakup Minggu 1 di kelas ini.',
            };

            return redirect()
                ->route('pricing')
                ->with('error', $message);
        }

        return $next($request);
    }
}
