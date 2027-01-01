<?php

namespace App\Services;

use App\Models\Langganan;
use App\Models\AnggotaKloter;
use App\Models\PaketPembayaran;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use Illuminate\Support\Collection;

class KelasPenggunaPayloadService
{
    public function __construct(
        private readonly AksesPremiumService $aksesPremium,
        private readonly KloterBelajarService $kloterService,
    ) {
    }

    public function forProgram(Pengguna $user, ProgramPembelajaran $program, ?array $classes = null): array
    {
        $program->loadMissing([
            'level:id,level_name',
            'paymentPlans' => fn ($query) => $query
                ->where('is_active', true)
                ->where('price', '>', 0)
                ->whereIn('scope_type', [
                    AksesLanggananService::SCOPE_PROGRAM,
                    AksesLanggananService::SCOPE_KLOTER,
                ])
                ->orderBy('price'),
        ]);

        $plans = $program->paymentPlans;
        $firstPlan = $plans->first();
        $hasMentoredPlan = $plans->contains(
            fn (PaketPembayaran $plan) => $plan->scope_type === AksesLanggananService::SCOPE_KLOTER
        );
        $enrollmentStates = AnggotaKloter::query()
            ->with(['kloterBelajar.admin:id,username', 'transaction:id,transaction_code'])
            ->where('user_id', $user->id)
            ->whereIn('status', ['paid_pending_approval', 'rejected'])
            ->whereHas('kloterBelajar', fn ($query) => $query
                ->where('program_pembelajaran_id', $program->id))
            ->whereHas('transaction', fn ($query) => $query->where('status', 'success'))
            ->latest('updated_at')
            ->get();
        $kloterAktif = $this->kloterService->kloterAktifUser($user, $program->id);
        $pendingEnrollment = $enrollmentStates->firstWhere('status', 'paid_pending_approval');
        $rejectedEnrollment = $enrollmentStates->firstWhere('status', 'rejected');
        $mode = $firstPlan?->scope_type;
        $classes ??= $this->aksesPremium->riwayatAksesKelas($user);
        $access = $this->aksesPremium->aksesUntukProgram($classes, $program->id);
        $hasClassAccess = $access['state'] === 'active';
        $state = match (true) {
            $hasClassAccess => 'active',
            (bool) $rejectedEnrollment => 'refund',
            (bool) $pendingEnrollment => 'pending',
            default => $access['state'],
        };

        return [
            'thumbnail_url' => $this->thumbnailUrl($program->thumbnail_url),
            'instructor_name' => $program->instructor_name,
            'level' => $program->level?->level_name,
            'type' => $program->level?->level_name ? 'Kelas '.$program->level->level_name : 'Kelas utama',
            'access_state' => $state,
            'trial' => $this->aksesPremium->trialPayload($user, $program, $state),
            'cohort_phase' => match (true) {
                $state === 'upcoming' => 'upcoming',
                ! $hasClassAccess || ! $kloterAktif => null,
                $kloterAktif->tanggal_mulai?->gt(Langganan::hariIni()) => 'upcoming',
                $kloterAktif->tanggal_selesai?->lt(Langganan::hariIni()) => 'alumni',
                default => 'ongoing',
            },
            'other_class_active' => $state === 'trial' && collect($classes)->contains('state', 'active'),
            'is_lifetime' => $state === 'active' && ($access['is_lifetime'] ?? false),
            'access_date_label' => in_array($state, ['active', 'expired'], true) ? $access['date_label'] : null,
            'status' => match ($state) {
                'active' => 'Aktif',
                'upcoming' => 'Terdaftar, mulai '.($access['start_label'] ?? ''),
                'expired' => 'Akses berakhir',
                'unavailable' => 'Kelas tidak tersedia',
                'cancelled' => 'Akses dibatalkan',
                'pending' => 'Menunggu persetujuan mentor',
                'refund' => 'Refund sedang diproses',
                default => 'Preview',
            },
            'has_class_access' => $hasClassAccess,
            'waiting_for_kloter' => $state === 'upcoming',
            'waiting_for_approval' => $state === 'pending',
            'refund_required' => $state === 'refund',
            'access_mode' => $mode,
            'access_mode_label' => ($mode !== null ? $mode === AksesLanggananService::SCOPE_KLOTER : $program->isMentor()) ? 'Kelas Mentor' : 'Kelas Mandiri',
            'kloter' => $kloterAktif ? [
                'id' => $kloterAktif->id,
                'nama' => $kloterAktif->nama,
                'kode' => $kloterAktif->kode,
                'admin_name' => $kloterAktif->admin?->username,
                'tanggal_mulai' => optional($kloterAktif->tanggal_mulai)->toDateString(),
                'tanggal_mulai_label' => $kloterAktif->tanggal_mulai?->locale('id')->translatedFormat('j F Y'),
                'tanggal_selesai_label' => $kloterAktif->tanggal_selesai?->locale('id')->translatedFormat('j F Y'),
                'minggu_aktif' => $this->kloterService->mingguAktif($kloterAktif),
            ] : null,
            'payment_plan' => $firstPlan ? $this->planPayload($firstPlan, $user) : null,
            'payment_plans' => $plans->map(fn (PaketPembayaran $plan) => $this->planPayload($plan, $user))->values(),
            'available_kloters' => $hasMentoredPlan
                ? $this->kloterPayloads($this->kloterService->kloterTersediaUntukCheckout($program->id))
                : [],
            'pending_enrollment' => $pendingEnrollment ? [
                'kloter_name' => $pendingEnrollment->kloterBelajar?->nama,
                'mentor_name' => $pendingEnrollment->kloterBelajar?->admin?->username,
                'transaction_code' => $pendingEnrollment->transaction?->transaction_code,
            ] : null,
            'rejected_enrollment' => $rejectedEnrollment ? [
                'kloter_name' => $rejectedEnrollment->kloterBelajar?->nama,
                'mentor_name' => $rejectedEnrollment->kloterBelajar?->admin?->username,
                'transaction_code' => $rejectedEnrollment->transaction?->transaction_code,
            ] : null,
        ];
    }

    private function planPayload(PaketPembayaran $plan, ?Pengguna $user = null): array
    {
        $discount = $user
            ? app(ReferralService::class)->discountForCheckout($user, (int) $plan->price)
            : null;

        return [
            'id' => $plan->id,
            'name' => $plan->name,
            'price' => $plan->price,
            'price_formatted' => 'Rp '.number_format($plan->price),
            'discounted_price' => $discount && $discount['discount_amount'] > 0 ? $discount['final_amount'] : null,
            'discounted_price_formatted' => $discount && $discount['discount_amount'] > 0 ? 'Rp '.number_format($discount['final_amount']) : null,
            'referral_discount_percent' => $discount && $discount['discount_amount'] > 0 ? $discount['percent'] : 0,
            'is_lifetime' => $plan->is_lifetime,
            'duration_days' => $plan->duration_days,
            'scope_type' => $plan->scope_type,
        ];
    }

    private function kloterPayloads(Collection $kloters): array
    {
        return $kloters->map(fn ($kloter) => [
            'id' => $kloter->id,
            'name' => $kloter->nama,
            'mentor_name' => $kloter->admin?->username,
            'start_date' => optional($kloter->tanggal_mulai)->toDateString(),
            'start_date_label' => optional($kloter->tanggal_mulai)->format('d M Y'),
            'end_date_label' => $kloter->tanggal_selesai?->locale('id')->translatedFormat('j F Y'),
            'max_students' => $kloter->max_siswa,
            'remaining_seats' => $kloter->remaining_seats,
        ])->values()->all();
    }

    public function thumbnailUrl(?string $thumbnailUrl): ?string
    {
        if (! $thumbnailUrl || str_starts_with($thumbnailUrl, 'http://') || str_starts_with($thumbnailUrl, 'https://')) {
            return $thumbnailUrl;
        }

        $relativePath = '/'.ltrim($thumbnailUrl, '/');
        $publicFile = public_path(ltrim($relativePath, '/'));

        return is_file($publicFile) ? $relativePath.'?v='.filemtime($publicFile) : $relativePath;
    }
}
