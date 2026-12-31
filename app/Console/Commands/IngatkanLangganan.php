<?php

namespace App\Console\Commands;

use App\Models\Langganan;
use App\Services\AksesPremiumService;
use App\Services\NotifikasiPenggunaService;
use Illuminate\Console\Command;

class IngatkanLangganan extends Command
{
    protected $signature = 'subscriptions:remind';

    protected $description = 'Ingatkan siswa sebelum akses materi berakhir.';

    public function handle(AksesPremiumService $akses, NotifikasiPenggunaService $notifikasi): int
    {
        $dates = [];
        foreach ([7, 3, 1, 0] as $days) {
            $dates[today()->addDays($days)->toDateString()] = $days;
        }

        $subscriptions = Langganan::with('user')
            ->where('status', 'active')
            ->where('is_lifetime', false)
            ->whereIn('end_date', array_keys($dates))
            ->whereDate('start_date', '<=', today())
            ->lazyById();

        foreach ($subscriptions as $subscription) {
            $user = $subscription->user;
            if (! $user || $user->status !== 'active') {
                continue;
            }

            $program = (int) $subscription->program_pembelajaran_id;
            $grant = $akses->aksesUntukProgram($akses->riwayatAksesKelas($user), $program);
            $date = $subscription->end_date->toDateString();
            if ($grant['state'] !== 'active' || $grant['program_id'] !== $program || $grant['end_date'] !== $date) {
                continue;
            }

            $days = $dates[$date];
            $key = "access:{$program}:{$date}:{$days}";
            if ($user->notifications()->where('data->meta->dedupe_key', $key)->exists()) {
                continue;
            }

            $notifikasi->kirimKePengguna(
                $user,
                'subscription_reminder',
                $days ? "Akses materi berakhir {$days} hari lagi" : 'Hari terakhir akses materi',
                "{$grant['title']} aktif sampai {$grant['date_label']}. Perpanjang akses untuk lanjut belajar. Progres tetap tersimpan.",
                route('user.kelas.index'),
                ['dedupe_key' => $key, 'subscription_id' => $subscription->id, 'days_left' => $days],
                'access',
                'warning',
                false
            );
        }

        return self::SUCCESS;
    }
}
