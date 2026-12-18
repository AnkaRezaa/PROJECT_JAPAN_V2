<?php

namespace App\Listeners;

use App\Events\KuisSelesai;
use App\Services\XpService;
use App\Services\StreakService;
use App\Services\PencapaianService;
use Illuminate\Events\Dispatcher;

class ProsesRewardGamifikasi
{
    protected $xpService;
    protected $streakService;
    protected $achievementService;

    public function __construct(XpService $xpService, StreakService $streakService, PencapaianService $achievementService)
    {
        $this->xpService = $xpService;
        $this->streakService = $streakService;
        $this->achievementService = $achievementService;
    }

    public function handleQuizCompleted(KuisSelesai $event)
    {
        $streakInfo = $this->streakService->updateStreak($event->user);
        $sourceType = match ($event->focus) {
            'kanji' => 'quiz_kanji',
            'kosakata' => 'quiz_kosakata',
            default => 'quiz',
        };
        $description = match ($event->focus) {
            'kanji' => 'Penyelesaian Kuis Kanji',
            'kosakata' => 'Penyelesaian Kuis Kotoba',
            default => 'Penyelesaian Kuis',
        };

        if ($event->xpEarned > 0 && ! $event->xpAlreadyAwarded) {
            $this->xpService->awardXP($event->user, $event->xpEarned, $sourceType, $event->quizId, $description);
        }

        if (($streakInfo['bonus_xp'] ?? 0) > 0) {
            $this->xpService->awardXP(
                $event->user,
                (int) $streakInfo['bonus_xp'],
                'streak',
                null,
                'Bonus Streak Harian'
            );
        }

        $newAchievements = $this->achievementService->evaluateAchievements($event->user, 'quiz');

        if (! empty($newAchievements)) {
            session()->flash('newAchievements', $newAchievements);
        }
    }

    public function subscribe(Dispatcher $events): void
    {
        $events->listen(
            KuisSelesai::class,
            [ProsesRewardGamifikasi::class, 'handleQuizCompleted']
        );
    }
}
