<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Models\Pengguna;
use App\Models\Modul;
use App\Models\LevelPembelajaran;
use App\Models\LogReward;
use App\Models\PengerjaanKuis;
use App\Models\Progres;
use App\Services\AccountSuspensionService;
use App\Services\AccountDeletionService;
use App\Services\ChartDataService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class SuperAdminPenggunaController extends SuperAdminDasarController
{
    public function __invoke(Request $request, AccountDeletionService $deletions)
    {
        $filters = [
            'search' => (string) $request->string('search'),
            'status' => $request->string('status')->value() ?: 'all',
        ];

        $totalPublishedModules = max(1, Modul::where('status', 'published')->count());

        $students = Pengguna::query()
            ->where('role', 'user')
            ->withCount([
                'progress as completed_modules_count' => fn ($query) => $query->whereNotNull('completed_at')
                    ->whereHas('module', fn ($modules) => $modules->where('status', 'published')),
            ])
            ->when($filters['search'], function ($query, $search) {
                $query->where(function ($inner) use ($search) {
                    $inner->where('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when(
                $filters['status'] !== 'all',
                fn ($query) => $filters['status'] === 'no_activity'
                    ? $query->where('status', 'active')->whereNull('last_activity_date')
                    : $query->where('status', $filters['status']),
                fn ($query) => $query->where('status', '!=', 'anonymized')
            )
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('SuperAdmin/DataUser/DataUser', [
            'stats' => [
                $this->stat('Total Student', number_format(Pengguna::where('role', 'user')->where('status', '!=', 'anonymized')->count()), 'U'),
                $this->stat('Aktif Mingguan', number_format(Pengguna::where('role', 'user')->where('status', 'active')->whereDate('last_activity_date', '>=', now()->subDays(7)->toDateString())->count()), 'A'),
                $this->stat('Belum ada aktivitas', number_format(Pengguna::where('role', 'user')->where('status', 'active')->whereNull('last_activity_date')->count()), 'R', '0', 'down'),
                $this->stat('Akun Suspended', number_format(Pengguna::where('role', 'user')->where('status', 'suspended')->count()), 'S', '0', 'down'),
            ],
            'users' => $students->through(fn (Pengguna $user) => [
                'id' => $user->id,
                'name' => $user->username,
                'email' => $user->email,
                'raw_status' => $user->status,
                'status' => $this->displayStatus($user->status),
                'suspended_reason' => $user->suspended_reason,
                'suspended_at' => optional($user->suspended_at)->format('d M Y H:i'),
                'xp' => number_format($user->xp),
                'level' => 'Lv ' . $user->level,
                'streak' => $user->streak_count . ' hari',
                'progress' => min(100, (int) round(($user->completed_modules_count / $totalPublishedModules) * 100)) . '%',
                'can_permanently_delete' => $user->status !== 'anonymized' && $deletions->canPermanentlyDelete($user, $request->user()),
                'can_anonymize' => $user->status !== 'anonymized' && $deletions->canAnonymize($user, $request->user()),
                'deletion_blockers' => $user->status === 'anonymized' ? ['Akun telah dianonimkan.'] : $deletions->blockers($user, $request->user()),
            ]),
            'filters' => $filters,
        ]);
    }

    public function updateStatus(Request $request, Pengguna $user, AccountSuspensionService $suspensions)
    {
        abort_if($user->role !== 'user', 404);

        if ($user->status === 'anonymized') {
            return redirect()->back()->with('error', 'Akun yang telah dihapus/dianonimkan tidak dapat diubah statusnya.');
        }

        $validated = $request->validate([
            'status' => ['required', 'in:active,suspended'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $oldStatus = $user->status ?? 'active';
        $reason = !empty($validated['reason']) ? trim($validated['reason']) : null;

        $suspensions->changeStatus($user, $validated['status'], $reason, $request->user());

        $this->logActivity(
            $request,
            'user.status_changed',
            'user',
            $user->id,
            "Mengubah status user {$user->username} dari {$oldStatus} ke {$validated['status']}",
            ['old_status' => $oldStatus, 'new_status' => $validated['status'], 'reason' => $reason]
        );

        $statusText = $validated['status'] === 'suspended' ? 'disuspend' : 'diaktifkan kembali';
        return redirect()->back()->with('success', "Status akun {$user->username} berhasil {$statusText}.");
    }

    public function show(Request $request, Pengguna $user, ChartDataService $chartData)
    {
        abort_if($user->role !== 'user', 404);

        $period = $chartData->resolvePeriod($request);
        $fromDate = $chartData->fromDate($period);
        $user->load([
            'progress.module.level',
            'attempts.quiz.module.level',
            'attempts.quiz.day',
            'kloterBelajar.programPembelajaran',
            'subscriptions.paymentPlan',
        ]);

        $completedProgress = $user->progress->filter(fn (Progres $progress) => $progress->completed_at && $progress->module?->status === 'published');
        $completedModuleIds = $completedProgress->pluck('module_id')->unique()->all();
        $levels = LevelPembelajaran::with(['modules' => fn ($query) => $query->where('status', 'published')])
            ->orderBy('stage')
            ->get();

        $activity = $chartData->dailySeries($period, [
            'progress' => Progres::query()->where('user_id', $user->id)->where('updated_at', '>=', $fromDate)
                ->selectRaw('DATE(updated_at) as day, COUNT(*) as total')->groupBy('day')->pluck('total', 'day'),
            'quiz_attempts' => PengerjaanKuis::query()->where('user_id', $user->id)->where('status', 'completed')->where('attempted_at', '>=', $fromDate)
                ->selectRaw('DATE(attempted_at) as day, COUNT(*) as total')->groupBy('day')->pluck('total', 'day'),
        ]);

        return Inertia::render('Admin/DataUser/DetailUser', [
            'backHref' => route('superadmin.users'),
            'backLabel' => 'Kembali ke Data User',
            'activityRouteName' => 'superadmin.users.show',
            'progressScopeLabel' => 'Progres lintas kelas (per level)',
            'filters' => ['period' => $period],
            'studentActivitySeries' => $activity,
            'student' => [
                'referral' => [
                    ...app(\App\Services\ReferralService::class)->summary($user),
                    'referrer' => Pengguna::whereKey($user->referred_by_user_id)->value('username'),
                ],
                'id' => $user->id,
                'username' => $user->username,
                'email' => $user->email,
                'avatar' => $user->avatar,
                'status' => $user->status,
                'subscription_status' => $user->subscription_status,
                'xp' => (int) $user->xp,
                'level' => (int) $user->level,
                'streak_count' => (int) $user->streak_count,
                'lessons_done' => count($completedModuleIds),
                'quizzes_done' => $user->attempts->where('status', 'completed')->count(),
                'average_score' => round((float) $user->attempts->where('status', 'completed')->avg('score'), 1),
                'kloters' => $user->kloterBelajar->map(fn ($kloter) => [
                    'id' => $kloter->id,
                    'name' => $kloter->nama,
                    'program' => $kloter->programPembelajaran?->title,
                    'status' => $kloter->pivot?->status,
                    'joined_at' => $kloter->pivot?->joined_at
                        ? \Illuminate\Support\Carbon::parse($kloter->pivot->joined_at)->format('d M Y')
                        : null,
                ])->values(),
                'subscriptions' => $user->subscriptions->map(fn ($subscription) => [
                    'id' => $subscription->id,
                    'plan' => $subscription->paymentPlan?->name,
                    'scope' => $subscription->scope_type,
                    'status' => $subscription->status,
                    'ends_at' => $subscription->is_lifetime ? 'Permanen' : optional($subscription->end_date)->format('d M Y'),
                ])->values(),
            ],
            'levelProgress' => $levels->map(function (LevelPembelajaran $level) use ($completedModuleIds) {
                $total = $level->modules->count();
                $completed = $level->modules->whereIn('id', $completedModuleIds)->count();

                return ['id' => $level->id, 'name' => $level->level_name, 'total_lessons' => $total, 'completed_lessons' => $completed, 'percentage' => $total > 0 ? round(($completed / $total) * 100) : 0];
            }),
            'recentProgress' => $completedProgress->sortByDesc('updated_at')->take(10)->values()->map(fn (Progres $progress) => [
                'id' => $progress->id, 'lesson' => $progress->module?->title, 'completed_at' => optional($progress->completed_at)->format('d M Y H:i'),
            ]),
            'recentAttempts' => $user->attempts->where('status', 'completed')->sortByDesc('attempted_at')->take(10)->values()->map(fn (PengerjaanKuis $attempt) => [
                'id' => $attempt->id,
                'quiz' => $attempt->quiz?->type,
                'focus' => $attempt->focus,
                'focus_label' => $attempt->focus === 'kanji' ? 'Kanji' : ($attempt->focus === 'kosakata' ? 'Kotoba' : null),
                'week_number' => $attempt->quiz?->module?->week_number,
                'day_number' => $attempt->quiz?->day?->day_number,
                'lesson' => $attempt->quiz?->module?->title,
                'score' => $attempt->score,
                'xp_earned' => $attempt->xp_earned,
            ]),
            'rewardHistory' => LogReward::query()->where('user_id', $user->id)->latest()->take(10)->get()->map(fn (LogReward $log) => [
                'id' => $log->id, 'description' => $log->description, 'source_type' => $log->source_type, 'xp_amount' => $log->xp_amount, 'created_at' => $log->created_at->format('d M Y H:i'),
            ]),
        ]);
    }

    public function resetPassword(Request $request, Pengguna $user)
    {
        abort_if($user->role !== 'user', 404);

        if ($user->status === 'anonymized') {
            return redirect()->back()->with('error', 'Akun yang telah dihapus/dianonimkan tidak dapat direset passwordnya.');
        }

        $password = Str::password(10, true, true, false, false);

        $user->update([
            'password' => Hash::make($password),
        ]);

        $this->logActivity($request, 'user.password_reset', 'user', $user->id, "Reset password user {$user->username}");

        return redirect()->back()
            ->with('generated_password', $password)
            ->with('password_reset_data', [
                'id' => $user->id,
                'username' => $user->username,
                'email' => $user->email,
                'password' => $password,
            ])
            ->with('success', "Password untuk akun {$user->username} berhasil direset.");
    }

    public function destroy(Request $request, Pengguna $user, AccountDeletionService $deletions)
    {
        abort_if($user->role !== 'user', 404);

        if ($user->status === 'anonymized') {
            return redirect()->back()->with('error', 'Akun ini sudah dalam status terhapus/anonim.');
        }

        try {
            $name = $user->username;
            $deletions->permanentlyDelete($user, $request->user());
            $this->logActivity($request, 'user.deleted', 'user', $user->id, "Menghapus permanen user {$name}");

            return back()->with('success', 'Akun user berhasil dihapus permanen.');
        } catch (ValidationException $e) {
            $message = $e->errors()['delete'][0] ?? 'Tidak dapat menghapus akun ini.';

            return back()->with('error', $message);
        }
    }

    public function anonymize(Request $request, Pengguna $user, AccountDeletionService $deletions)
    {
        abort_if($user->role !== 'user', 404);

        if ($user->status === 'anonymized') {
            return redirect()->back()->with('error', 'Akun ini sudah dalam status terhapus/anonim.');
        }

        try {
            $name = $user->username;
            $deletions->anonymize($user, $request->user());
            $this->logActivity($request, 'user.anonymized', 'user', $user->id, "Menganonimkan user {$name}");

            return back()->with('success', 'Identitas user berhasil dianonimkan.');
        } catch (ValidationException $e) {
            $message = $e->errors()['delete'][0] ?? 'Tidak dapat menganonimkan akun ini.';

            return back()->with('error', $message);
        }
    }
}
