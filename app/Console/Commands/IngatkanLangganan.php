<?php

namespace App\Console\Commands;

use App\Models\Langganan;
use App\Models\AnggotaKloter;
use App\Services\AksesPremiumService;
use App\Services\NotifikasiPenggunaService;
use Illuminate\Console\Command;

class IngatkanLangganan extends Command
{
    protected $signature = 'subscriptions:remind';

    protected $description = 'Ingatkan siswa sebelum akses materi berakhir.';

    public function handle(AksesPremiumService $akses, NotifikasiPenggunaService $notifikasi): int
    {
        $today = Langganan::hariIni();
        $dates = [];
        foreach (range(-1, 7) as $days) {
            $dates[$today->copy()->addDays($days)->toDateString()] = $days;
        }

        $subscriptions = Langganan::with('user')
            ->whereIn('status', ['active', 'expired'])
            ->where('is_lifetime', false)
            ->whereIn('end_date', array_keys($dates))
            ->whereDate('start_date', '<=', Langganan::hariIni())
            ->lazyById();

        foreach ($subscriptions as $subscription) {
            $user = $subscription->user;
            if (! $user || $user->status !== 'active') {
                continue;
            }

            $program = (int) $subscription->program_pembelajaran_id;
            $grant = $akses->aksesUntukProgram($akses->riwayatAksesKelas($user), $program);
            $date = $subscription->end_date->toDateString();
            if (($grant['state'] ?? null) !== ($date < $today->toDateString() ? 'expired' : 'active') || $grant['program_id'] !== $program || $grant['end_date'] !== $date) {
                continue;
            }

            $days = $dates[$date];
            if ($days >= 0 && $subscription->status !== 'active') {
                continue;
            }
            $stage = $days >= 4 ? 7 : ($days >= 2 ? 3 : $days);
            if ($stage !== $days && $subscription->created_at?->timezone('Asia/Jakarta')->toDateString() > $subscription->end_date->copy()->subDays($stage)->toDateString()) {
                continue;
            }
            $key = "access:{$program}:{$date}:{$stage}";
            if ($user->notifications()->where('data->meta->dedupe_key', $key)->exists()) {
                continue;
            }

            $notifikasi->kirimKePengguna(
                $user,
                'subscription_reminder',
                match ($days) {
                    -1 => 'Akses materi sudah berakhir',
                    0 => 'Hari terakhir akses materi',
                    default => "Akses materi berakhir {$days} hari lagi",
                },
                $days < 0 ? "{$grant['title']} berakhir pada {$grant['date_label']}. Progres tetap tersimpan."
                    : "{$grant['title']} aktif sampai {$grant['date_label']}. Perpanjang akses untuk lanjut belajar. Progres tetap tersimpan.",
                route('user.kelas.index'),
                ['dedupe_key' => $key, 'subscription_id' => $subscription->id, 'days_left' => $days],
                'access',
                'warning',
                false
            );
        }

        $this->ingatkanKloter($notifikasi, $today);

        return self::SUCCESS;
    }

    private function ingatkanKloter(NotifikasiPenggunaService $notifikasi, $today): void
    {
        $members = AnggotaKloter::with(['user', 'kloterBelajar', 'subscription'])
            ->where('status', 'active')
            ->whereHas('kloterBelajar', fn ($q) => $q->where('status', 'active')
                ->where(fn ($dates) => $dates
                    ->whereBetween('tanggal_mulai', [$today->toDateString(), $today->copy()->addDays(7)->toDateString()])
                    ->orWhereBetween('tanggal_selesai', [$today->copy()->subDay()->toDateString(), $today->copy()->addDays(3)->toDateString()])))
            ->lazyById();

        foreach ($members as $member) {
            $user = $member->user;
            $cohort = $member->kloterBelajar;
            $grant = $member->subscription;
            if ($user?->status !== 'active' || ! $cohort || ($grant && $grant->status !== 'active')) {
                continue;
            }
            foreach (['tanggal_mulai' => [7, 1], 'tanggal_selesai' => [3, -1]] as $field => $milestones) {
                $date = $cohort->$field;
                if (! $date || ! in_array($days = (int) $today->diffInDays($date, false), $milestones, true)) {
                    continue;
                }
                $key = "cohort:{$cohort->id}:{$field}:{$date->toDateString()}:{$days}";
                if ($user->notifications()->where('data->meta->dedupe_key', $key)->exists()) {
                    continue;
                }
                $title = match (true) {
                    $days === -1 => 'Bimbingan selesai · Alumni',
                    $field === 'tanggal_mulai' => "Kloter dimulai {$days} hari lagi",
                    default => "Bimbingan selesai {$days} hari lagi",
                };
                $notifikasi->kirimKePengguna($user, 'cohort_reminder', $title,
                    $cohort->nama.' · '.$date->locale('id')->translatedFormat('j F Y').'. Cek jadwal dan akses materi di menu Kelas.',
                    route('user.kelas.index'), ['dedupe_key' => $key, 'kloter_id' => $cohort->id],
                    'access', 'info', false);
            }
        }
    }
}
