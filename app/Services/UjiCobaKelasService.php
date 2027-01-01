<?php

namespace App\Services;

use App\Models\KlaimUjiCoba;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UjiCobaKelasService
{
    public function __construct(private readonly AksesPremiumService $access) {}

    public function configure(ProgramPembelajaran $program, int $limit): int
    {
        return DB::transaction(function () use ($program, $limit) {
            $class = ProgramPembelajaran::lockForUpdate()->findOrFail($program->id);
            abort_unless($class->status === 'published', 404);
            if ($limit > 0 && ! $this->hasPublishedDays($class, $limit)) {
                throw ValidationException::withMessages([
                    'day_limit' => 'Terbitkan semua Hari 1 sampai Hari '.$limit.' di Minggu 1 terlebih dahulu.',
                ]);
            }

            $protected = 0;
            if ($class->trial_day_limit === null) {
                $protected = $this->protectExistingStudents($class);
            }
            $class->trial_day_limit = $limit;
            $class->trial_enabled_at = $limit > 0 ? ($class->trial_enabled_at ?? now()) : null;
            $class->save();

            return $protected;
        }, 3);
    }

    private function hasPublishedDays(ProgramPembelajaran $program, int $limit): bool
    {
        $week = $program->modules()->where('status', 'published')->where('week_number', 1)->first();

        return $week && $week->days()->where('status', 'published')->whereBetween('day_number', [1, $limit])->count() === $limit;
    }

    private function protectExistingStudents(ProgramPembelajaran $program): int
    {
        $weeks = $program->modules()->where('week_number', 1)->pluck('id');
        $students = DB::table('progress')->whereIn('module_id', $weeks)->select('user_id')
            ->union(DB::table('module_day_progress as p')->join('module_days as d', 'd.id', '=', 'p.module_day_id')
                ->whereIn('d.module_id', $weeks)->select('p.user_id'))
            ->union(DB::table('attempts as a')->join('quizzes as q', 'q.id', '=', 'a.quiz_id')
                ->whereIn('q.module_id', $weeks)->select('a.user_id'))
            ->union(DB::table('flashcard_reviews as r')->join('flashcards as c', 'c.id', '=', 'r.flashcard_id')
                ->join('flashcard_sets as s', 's.id', '=', 'c.flashcard_set_id')
                ->whereIn('s.module_id', $weeks)->select('r.user_id'));

        $count = 0;
        DB::table('users')->where('role', 'user')->whereIn('id', $students)->select('id')
            ->chunkById(500, function ($users) use ($program, &$count) {
                $count += DB::table('class_trial_claims')->insertOrIgnore($users->map(fn ($user) => [
                    'user_id' => $user->id,
                    'program_pembelajaran_id' => $program->id,
                    'day_limit' => null,
                    'claimed_at' => now(),
                ])->all());
            });

        return $count;
    }

    public function claim(Pengguna $student, ProgramPembelajaran $program): void
    {
        DB::transaction(function () use ($student, $program) {
            $class = ProgramPembelajaran::lockForUpdate()->findOrFail($program->id);
            $user = Pengguna::lockForUpdate()->findOrFail($student->id);
            abort_unless($class->status === 'published', 404);

            $existing = $user->trialClaims()->where('program_pembelajaran_id', $class->id)->exists();
            if (! $existing) {
                $state = app(KelasPenggunaPayloadService::class)->forProgram($user, $class)['access_state'];
                if ($state !== 'trial' || ! $class->trial_day_limit || ! $this->hasPublishedDays($class, $class->trial_day_limit)) {
                    throw ValidationException::withMessages(['trial' => 'Uji coba kelas ini sedang tidak tersedia.']);
                }
                $user->trialClaims()->create([
                    'program_pembelajaran_id' => $class->id,
                    'day_limit' => $class->trial_day_limit,
                    'claimed_at' => now(),
                ]);
            }
            $this->dismiss($user);
        }, 3);
    }

    public function dismiss(Pengguna $user): void
    {
        Pengguna::whereKey($user->id)->whereNull('trial_offer_seen_at')->update(['trial_offer_seen_at' => now()]);
    }

    public function offers(Pengguna $user): array
    {
        if ($user->trial_offer_seen_at || ! $user->created_at) {
            return [];
        }

        $classes = $this->access->riwayatAksesKelas($user);
        $payload = app(KelasPenggunaPayloadService::class);

        return ProgramPembelajaran::where('status', 'published')->where('trial_day_limit', '>', 0)
            ->where('trial_enabled_at', '<=', $user->created_at)
            ->withExists(['paymentPlans as has_package' => fn ($q) => $q->where('is_active', true)->where('price', '>', 0)->whereIn('scope_type', ['program', 'kloter'])])
            ->orderBy('sort_order')->orderBy('id')->get()
            ->filter(fn ($program) => $payload->forProgram($user, $program, $classes)['trial']['can_claim'])
            ->map(fn ($program) => [
                'id' => $program->id,
                'title' => $program->title,
                'day_limit' => $program->trial_day_limit,
                'has_package' => $program->has_package,
            ])->values()->all();
    }
}
