<?php

namespace App\Services;

use App\Models\HariModul;
use App\Models\Langganan;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use Illuminate\Support\Carbon;

class AksesPremiumService
{
    private const BATAS_PREVIEW_WEEK = 1;

    public function isPremium(Pengguna $user): bool
    {
        return $this->punyaLanggananAktif($user);
    }

    public function punyaAksesPenuh(Pengguna $user): bool
    {
        return $this->punyaAksesGlobal($user);
    }

    public function bolehAksesModul(Pengguna $user, ?Modul $module): bool
    {
        $paid = $this->punyaAksesKelas($user, $module?->program_pembelajaran_id);
        if (! $paid && (! $this->isModulPreviewGratis($module) || $this->previewLimit($user, $module) === 0)) {
            return false;
        }

        return $this->bolehAksesJadwalKloter($user, $module);
    }

    // Null means the whole module is available. Zero means a claim is required or unavailable.
    public function trialLimit(Pengguna $user, Modul $module): ?int
    {
        return $this->punyaAksesKelas($user, $module->program_pembelajaran_id)
            ? null
            : $this->previewLimit($user, $module);
    }

    private function previewLimit(Pengguna $user, Modul $module): ?int
    {
        $program = $module->programPembelajaran;
        if ($program && ! array_key_exists('trial_day_limit', $program->getAttributes())) {
            $program = ProgramPembelajaran::find($program->id);
        }
        if ($program?->trial_day_limit === null) {
            return null;
        }

        $claim = $user->trialClaims()->where('program_pembelajaran_id', $program->id)->first();

        return $claim ? $claim->day_limit : 0;
    }

    public function bolehAksesHari(Pengguna $user, HariModul $day): bool
    {
        if (! $day->module || $day->status !== 'published' || ! $this->bolehAksesModul($user, $day->module)) {
            return false;
        }

        $limit = $this->trialLimit($user, $day->module);

        return $limit === null || $day->day_number <= $limit;
    }

    public function trialPayload(Pengguna $user, ProgramPembelajaran $program, string $state): ?array
    {
        if ($program->trial_day_limit === null || $state === 'active') {
            return null;
        }

        $claim = $user->trialClaims()->where('program_pembelajaran_id', $program->id)->first();
        $limit = $claim ? $claim->day_limit : $program->trial_day_limit;
        $week = $program->modules()->where('week_number', 1)->where('status', 'published')->first();
        $days = $week?->days()
            ->where('status', 'published')->when($limit !== null, fn ($q) => $q->where('day_number', '<=', $limit))
            ->orderBy('day_number')->get(['id', 'day_number']) ?? collect();
        $completed = $user->dayProgress()->whereIn('module_day_id', $days->pluck('id'))->whereNotNull('completed_at')
            ->pluck('module_day_id');
        $next = $days->first(fn ($day) => ! $completed->contains($day->id));
        $canClaim = $state === 'trial' && ! $claim && $limit > 0 && $days->count() === $limit
            && $days->last()?->day_number === $limit;

        return [
            'claimed' => (bool) $claim,
            'can_claim' => $canClaim,
            'day_limit' => $limit,
            'total_days' => $days->count(),
            'completed_days' => $completed->count(),
            'next_day' => $next?->day_number,
            'completed' => $claim && $days->isNotEmpty() && ! $next,
        ];
    }

    public function isModulPreviewGratis(?Modul $module): bool
    {
        return $module !== null && (int) $module->week_number <= self::BATAS_PREVIEW_WEEK;
    }

    public function punyaAksesKelas(Pengguna $user, ?int $programPembelajaranId): bool
    {
        if ($this->punyaAksesGlobal($user)) {
            return true;
        }

        return $programPembelajaranId !== null && $this->punyaAksesProgram($user, $programPembelajaranId);
    }

    public function bolehAksesJadwalKloter(Pengguna $user, ?Modul $module): bool
    {
        if (! $module?->program_pembelajaran_id || ! $module->week_number) {
            return true;
        }

        $kloter = app(KloterBelajarService::class)->kloterAktifUser($user, (int) $module->program_pembelajaran_id);

        if (! $kloter) {
            return true;
        }

        $mingguAktif = app(KloterBelajarService::class)->mingguAktif($kloter);

        return $mingguAktif === null || (int) $module->week_number <= $mingguAktif;
    }

    /**
     * One entry per subscription scope. Keep exam eligibility separate from
     * the classes the student can actually open in the published catalog.
     */
    public function riwayatAksesKelas(Pengguna $user): array
    {
        $today = Langganan::hariIni();
        $rows = $user->subscriptions()
            ->with('programPembelajaran:id,title,status')
            ->withExists(['anggotaKloter as anggota_aktif' => fn ($query) => $query->where('status', 'active')])
            ->orderByDesc('is_lifetime')
            ->orderByDesc('end_date')
            ->orderByDesc('id')
            ->get();
        $classes = [];
        foreach ($rows as $row) {
            $global = in_array($row->scope_type, [null, 'global'], true);
            $id = $global ? 0 : $row->program_pembelajaran_id;
            if (! $global && (! $id || ! $row->programPembelajaran)) {
                continue;
            }
            $published = $global || $row->programPembelajaran->status === 'published';
            $eligible = $global || $row->scope_type === 'program'
                || ($row->scope_type === 'kloter' && ($row->is_lifetime || $row->anggota_aktif));
            $state = match (true) {
                $row->status === 'cancelled' => 'cancelled',
                $row->status === 'expired' || $row->end_date?->lt($today) => 'expired',
                $row->status !== 'active' || (! $row->is_lifetime && ! $row->end_date) => 'unavailable',
                ! $published || ! $eligible => 'unavailable',
                $row->start_date?->gt($today) => 'upcoming',
                default => 'active',
            };
            // An existing valid grant takes precedence over older or revoked ones.
            $rank = ['active' => 3, 'upcoming' => 2];
            if (isset($classes[$id]) && ($rank[$classes[$id]['state']] ?? 1) >= ($rank[$state] ?? 1)) {
                continue;
            }
            $classes[$id] = [
                'program_id' => $id,
                'title' => $global ? 'Semua kelas' : $row->programPembelajaran->title,
                'state' => $state,
                'published' => $published,
                'start_label' => $row->start_date?->locale('id')->translatedFormat('j F Y'),
                'is_lifetime' => $row->is_lifetime,
                'end_date' => $row->end_date?->toDateString(),
                'date_label' => $row->end_date?->copy()->locale('id')->translatedFormat('j F Y'),
            ];
        }

        return $classes;
    }

    public function aksesUntukProgram(array $classes, int $programId): array
    {
        $global = $classes[0] ?? null;
        $class = $classes[$programId] ?? null;
        if (($global['state'] ?? null) === 'active'
            && (($class['state'] ?? null) !== 'active' || $global['is_lifetime'] || (! $class['is_lifetime'] && $global['end_date'] >= $class['end_date']))) {
            return $global;
        }

        return $class ?? ['state' => 'trial', 'date_label' => null];
    }

    public function statusAkses(Pengguna $user): array
    {
        $classes = collect($this->riwayatAksesKelas($user));
        $active = $classes->where('state', 'active')->sortBy('end_date');
        $global = $active->has(0);
        $ids = $active->except(0)->keys()->values();
        $expired = $classes->where('published', true)->where('state', 'expired')->sortByDesc('end_date')->first();
        $unavailable = $classes->firstWhere('state', 'unavailable');
        $upcoming = $classes->firstWhere('state', 'upcoming');
        $state = match (true) {
            $active->isNotEmpty() => 'active',
            (bool) $upcoming => 'upcoming',
            (bool) $expired => 'expired',
            (bool) $unavailable => 'unavailable',
            $classes->isNotEmpty() => 'inactive',
            default => 'free',
        };
        $single = $active->count() === 1 ? $active->first() : null;
        $until = ! empty($single['end_date']) ? Carbon::parse($single['end_date'], 'Asia/Jakarta')->endOfDay() : null;
        $nextDate = $active->whereNotNull('end_date')->first()['end_date'] ?? null;
        $nextEnd = $nextDate ? Carbon::parse($nextDate, 'Asia/Jakarta')->endOfDay() : null;
        $daysLeft = $nextEnd ? $this->sisaHariSampai($nextEnd) : null;

        return [
            'state' => $state,
            'label' => match ($state) {
                'active' => $global ? 'Premium · Semua kelas' : 'Premium · '.$ids->count().' kelas',
                'upcoming' => 'Menunggu kloter',
                'expired' => 'Akses berakhir',
                'unavailable' => 'Kelas tidak tersedia',
                'inactive' => 'Akses tidak aktif',
                default => 'Gratis',
            },
            'detail' => match ($state) {
                'active' => $single ? $single['title'].($single['is_lifetime'] ? ' · Akses materi permanen' : ' aktif sampai '.$single['date_label']) : 'Lihat masa aktif tiap kelas di profil.',
                'upcoming' => $upcoming['title'].' mulai '.$upcoming['start_label'],
                'expired' => $expired['title'].' berakhir pada '.$expired['date_label'],
                'unavailable' => $unavailable['title'].' belum bisa diakses. Hubungi admin.',
                'inactive' => 'Tidak ada kelas aktif.',
                default => ProgramPembelajaran::where('status', 'published')->whereNotNull('trial_day_limit')->exists()
                    ? 'Lihat uji coba di Kelas Saya' : 'Uji coba gratis Minggu 1',
            },
            'classes' => $classes->values()->all(),
            'subscription_status' => $state === 'active' ? 'premium' : 'free',
            'is_premium' => $state === 'active',
            'has_full_access' => $global,
            'scope_type' => $global ? 'global' : ($ids->isNotEmpty() ? 'program' : null),
            'active_program_ids' => $ids->all(),
            'active_program_count' => $ids->count(),
            'free_preview_week_limit' => self::BATAS_PREVIEW_WEEK,
            'active_until' => $until?->toIso8601String(),
            'active_until_label' => $single['date_label'] ?? null,
            'premium_days_left' => $daysLeft,
            'should_show_upgrade' => ($active->isEmpty() && ! $upcoming) || ($daysLeft !== null && $daysLeft <= 3),
        ];
    }

    private function sisaHariSampai($tanggal): int
    {
        if (! $tanggal || $tanggal->isPast()) {
            return 0;
        }

        return max(1, (int) ceil(now()->diffInDays($tanggal, false)));
    }

    private function punyaLanggananAktif(Pengguna $user): bool
    {
        return $user->subscriptions()->layakPremium()->exists();
    }

    private function punyaAksesGlobal(Pengguna $user): bool
    {
        $punyaGlobalAktif = $user->subscriptions()
            ->layakPremium()
            ->where(function ($query) {
                $query->where('scope_type', AksesLanggananService::SCOPE_GLOBAL)
                    ->orWhereNull('scope_type');
            })
            ->exists();

        if ($punyaGlobalAktif) {
            return true;
        }

        return false;
    }

    private function punyaAksesProgram(Pengguna $user, int $programPembelajaranId): bool
    {
        return $user->subscriptions()
            ->layakPremium()
            ->where('program_pembelajaran_id', $programPembelajaranId)
            ->whereIn('scope_type', ['program', 'kloter'])
            ->exists();
    }
}
