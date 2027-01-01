<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\DeckPresentasi;
use App\Models\Flashcard;
use App\Models\HariModul;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\Modul;
use App\Models\PengerjaanKuis;
use App\Models\ProgramPembelajaran;
use App\Models\ProgresHariModul;
use App\Models\ReviewFlashcard;
use App\Models\SesiKelasLive;
use App\Models\SetFlashcard;
use App\Models\Soal;
use App\Models\TargetUjianPengguna;
use App\Models\UserModuleDialogView;
use App\Models\UserProgramDialogView;
use App\Services\AksesKuisPenggunaService;
use App\Services\AksesPremiumService;
use App\Services\ExamAccessService;
use App\Services\KelasPenggunaPayloadService;
use App\Services\KloterBelajarService;
use App\Services\PembelajaranPenggunaService;
use App\Services\PenilaianJawabanKuisService;
use App\Services\ProgresRoadmapService;
use App\Services\TokuDialogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ModulController extends Controller
{
    public function program(
        ProgramPembelajaran $program,
        AksesPremiumService $aksesPremium,
        KloterBelajarService $kloterService,
        AksesKuisPenggunaService $aksesKuis,
        KelasPenggunaPayloadService $kelasPayload,
        ExamAccessService $examAccess
    ) {
        $user = Auth::user();

        abort_unless($program->status === 'published', 404);
        $program->loadMissing(['level', 'curriculumTrack']);

        $classAccess = $kelasPayload->forProgram($user, $program);
        $trialDays = $this->trialDayIds($user, $program, $aksesPremium);

        $moduls = $program->modules()
            ->with([
                'level',

                'presentationDecks' => fn ($query) => $query
                    ->shared()
                    ->whereIn('week_slot', ['opening', 'after_day', 'closing'])
                    ->where('status', 'published')
                    ->whereHas('slides')
                    ->with('day:id,module_id,day_number,title')
                    ->withCount('slides')
                    ->orderBy('sort_order')
                    ->orderBy('id'),
                'days' => fn ($query) => $query
                    ->where('status', 'published')
                    ->with([
                        'checkpointQuiz.questions',
                        'exam' => fn ($query) => $query
                            ->select(['id', 'slug', 'title', 'category', 'ssw_field', 'level_id', 'type', 'access_type', 'status'])
                            ->with(['level:id,level_name', 'publishedVersion' => fn ($versions) => $versions
                                ->select(['exam_versions.id', 'exam_versions.exam_id', 'exam_versions.version_number', 'exam_versions.status'])]),
                        'flashcardSets' => fn ($query) => $query
                            ->where('status', 'published')
                            ->withCount('flashcards')
                            ->with([
                                'flashcards' => fn ($cardQuery) => $cardQuery
                                    ->select(['id', 'flashcard_set_id', 'vocabulary_id'])
                                    ->with([
                                        'vocabulary:id,content_type',
                                        'reviews' => fn ($reviewQuery) => $reviewQuery
                                            ->where('user_id', $user->id)
                                            ->where('skill', 'recognition')
                                            ->select(['id', 'flashcard_id', 'user_id', 'status', 'skill', 'last_result']),
                                    ]),
                            ]),
                        'quizzes' => fn ($query) => $query
                            ->where('status', 'published')
                            ->withCount('questions')
                            ->withExists(['attempts as grammar_passed' => fn ($attemptQuery) => $attemptQuery
                                ->where('quizzes.type', 'grammar')
                                ->where('attempts.user_id', $user->id)
                                ->where('attempts.status', 'completed')
                                ->whereRaw('attempts.score >= COALESCE(quizzes.passing_score, 70)')
                                ->withCompleteGrammarAnswers()])
                            ->with([
                                'grammarLesson:id,quiz_id,lesson_key,pattern,title',
                                'dokkaiPassage:id,quiz_id,title,sub_title,jlpt_level,theme_category,estimated_reading_time,xp_reward',
                                'attempts' => fn ($attemptQuery) => $attemptQuery
                                    ->regularQuiz()
                                    ->where('user_id', $user->id)
                                    ->where('status', 'completed')
                                    ->select(['id', 'user_id', 'quiz_id', 'focus', 'score', 'status']),
                            ]),
                        'presentationDecks' => fn ($query) => $query
                            ->shared()
                            ->where('status', 'published')
                            ->withCount('slides')
                            ->with(['slides' => fn ($slideQuery) => $slideQuery
                                ->select([
                                    'id',
                                    'presentation_deck_id',
                                    'title',
                                    'layout',
                                    'content',
                                    'media_url',
                                    'background',
                                    'snapshot_url',
                                    'order',
                                ])
                                ->orderBy('order')
                                ->limit(1)]),
                        'vocabulary' => fn ($query) => $query->where('status', 'published'),
                    ])
                    ->orderBy('day_number'),
            ])
            ->where('status', 'published')
            ->orderBy('week_number')
            ->orderBy('id')
            ->get();
        $seenModuleDialogIds = UserModuleDialogView::query()
            ->where('user_id', $user->id)
            ->whereIn('module_id', $moduls->pluck('id'))
            ->pluck('module_id')
            ->flip()
            ->all();
        $tokuDialogService = app(TokuDialogService::class);

        $kloterAktif = $kloterService->kloterAktifUser($user, $program->id);
        $mingguAktifKloter = $kloterService->mingguAktif($kloterAktif);
        $fallbackLiveModuleId = $moduls
            ->firstWhere('week_number', $mingguAktifKloter)?->id
            ?? $moduls->first()?->id;
        $liveSessionsByModule = collect();

        if ($kloterAktif?->dalamPeriode(now()) && $fallbackLiveModuleId) {
            $liveSessionsByModule = SesiKelasLive::query()
                ->with([
                    'mentor:id,username',
                    'deck:id,module_id,title',
                ])
                ->where('program_pembelajaran_id', $program->id)
                ->where('kloter_belajar_id', $kloterAktif->id)
                ->where(function ($query) {
                    $query->whereIn('status', ['scheduled', 'live'])
                        ->orWhere(fn ($query) => $query->where('status', 'ended')
                            ->where(fn ($query) => $query->whereNotNull('recording_url')->orWhereNotNull('summary_url')));
                })
                ->orderByRaw("CASE WHEN status = 'live' THEN 0 ELSE 1 END")
                ->orderBy('scheduled_at')
                ->get()
                ->groupBy(fn (SesiKelasLive $session) => $session->deck?->module_id ?? $fallbackLiveModuleId);
        }

        $liveRsvps = \Illuminate\Support\Facades\DB::table('live_class_rsvps')
            ->where('user_id', $user->id)
            ->whereIn('live_class_session_id', $liveSessionsByModule->flatten()->pluck('id'))
            ->pluck('response', 'live_class_session_id');
        $canAccessLiveMaterials = $aksesPremium->punyaAksesKelas($user, $program->id);
        $kickedLiveSessionIds = \Illuminate\Support\Facades\DB::table('live_class_participants')
            ->where('user_id', $user->id)->whereNotNull('kicked_at')
            ->whereIn('live_class_session_id', $liveSessionsByModule->flatten()->pluck('id'))
            ->pluck('live_class_session_id')->all();

        $completedModulIds = collect();
        if ($trialDays !== null) {
            foreach ($moduls as $module) {
                $module->setRelation('presentationDecks', $module->presentationDecks->filter(
                    fn ($deck) => $trialDays->contains($deck->module_day_id)
                        || ($trialDays->isNotEmpty() && $module->week_number === 1 && $deck->week_slot === 'opening' && ! $deck->module_day_id)
                ));
            }
        }
        $viewableExamMap = $examAccess->viewableExamMap($user, $moduls->flatMap(fn ($module) => $module->days->pluck('exam'))->filter());

        $weeks = $moduls->values()->map(function (Modul $modul, int $index) use (&$completedModulIds, $user, $aksesPremium, $moduls, $program, $kloterAktif, $mingguAktifKloter, $aksesKuis, $liveSessionsByModule, $liveRsvps, $canAccessLiveMaterials, $kickedLiveSessionIds, $viewableExamMap, $tokuDialogService, $seenModuleDialogIds, $classAccess, $trialDays) {
            $flashcardSet = $this->firstFlashcardSetFor($modul, $trialDays);
            $flashcardStats = $this->flashcardStats($user->id, $flashcardSet);
            $presentationCount = $modul->presentationDecks->count();
            $sessions = $liveSessionsByModule->get($modul->id, collect());
            $liveSession = $sessions->first();
            $vocabularyCount = $this->vocabularyQueryForModules(collect([$modul->id]), $trialDays)->count('vocabulary_bank.id');

            $hasFlashcard = $flashcardStats['total'] > 0;
            $hasPresentation = $presentationCount > 0;
            $hasVocabulary = $vocabularyCount > 0;
            $hasDayContent = $modul->days->contains(fn (HariModul $day) => (
                $day->flashcardSets->isNotEmpty()
                || $day->quizzes->isNotEmpty()
                || $day->presentationDecks->isNotEmpty()
                || $day->vocabulary->isNotEmpty()
            ));
            $flashcardDone = ! $hasFlashcard || $flashcardStats['reviewed'] >= $flashcardStats['total'];
            $isDone = $user->progress()
                ->where('module_id', $modul->id)
                ->whereNotNull('completed_at')
                ->exists();
            $isSubscriptionLocked = ! $aksesPremium->bolehAksesModul($user, $modul);
            $isKloterLocked = $kloterAktif && $mingguAktifKloter !== null && (int) $modul->week_number > $mingguAktifKloter;
            $hasContent = $hasFlashcard || $hasPresentation || $hasVocabulary || $hasDayContent;
            $primaryUrl = null;
            $primaryLabel = 'Pilih Resource';

            $status = 'unavailable';
            if (! $hasContent) {
                $status = 'unavailable';
            } elseif ($isSubscriptionLocked && $trialDays !== null) {
                $status = 'locked';
            } elseif ($isDone) {
                $status = 'done';
                $completedModulIds->push($modul->id);
            } elseif ($index === 0 || $completedModulIds->contains($moduls[$index - 1]->id ?? null)) {
                $status = $isSubscriptionLocked ? 'locked' : 'active';
            }

            $weekCanOpen = in_array($status, ['active', 'done'], true) && ! $isKloterLocked && ! $isSubscriptionLocked;
            $completedDayIds = ProgresHariModul::query()
                ->where('user_id', $user->id)
                ->whereIn('module_day_id', $modul->days->pluck('id'))
                ->whereNotNull('completed_at')
                ->pluck('module_day_id');

            $allQuizIdsInModul = $modul->days->flatMap->quizzes->pluck('id')->unique();
            $mixedAttemptsByQuiz = PengerjaanKuis::query()
                ->where('user_id', $user->id)
                ->whereIn('quiz_id', $allQuizIdsInModul)
                ->where('status', 'completed')
                ->dayMixed()
                ->get(['id', 'quiz_id', 'score'])
                ->groupBy('quiz_id');

            $days = $modul->days->values()->map(function (HariModul $day, int $dayIndex) use ($program, $modul, $weekCanOpen, $completedDayIds, $mixedAttemptsByQuiz, $aksesKuis, $user, $viewableExamMap, $trialDays) {
                if ($trialDays !== null && ! $trialDays->contains($day->id)) {
                    return [
                        'id' => $day->id,
                        'day_number' => $day->day_number,
                        'title' => 'Hari '.$day->day_number,
                        'status' => 'locked',
                        'lock_reason' => 'Lihat paket kelas untuk membuka materi ini.',
                        'has_content' => true,
                        'trial_locked' => true,
                        'presentation_previews' => [],
                        'vocabulary_preview' => [],
                        'grammar_lessons' => [],
                        'dokkai_lessons' => [],
                    ];
                }
                $checkpointQuiz = $day->checkpointQuiz?->status === 'published' && $day->checkpointQuiz?->questions?->isNotEmpty()
                    ? $day->checkpointQuiz
                    : null;
                $quizAccess = $checkpointQuiz
                    ? $aksesKuis->status($user, $checkpointQuiz)
                    : ['allowed' => false, 'message' => 'Kuis checkpoint belum tersedia.'];
                $dayDone = $completedDayIds->contains($day->id);
                $previousDayDone = $dayIndex === 0 || $completedDayIds->contains($modul->days[$dayIndex - 1]?->id);
                $dayStatus = $dayDone ? 'done' : ($weekCanOpen && $previousDayDone ? 'active' : 'locked');
                $presentationCount = $day->presentationDecks->sum('slides_count');
                $flashcardCount = $day->flashcardSets->sum('flashcards_count');
                $flashcardReviewed = $day->flashcardSets
                    ->flatMap->flashcards
                    ->filter(fn ($card) => $card->reviews->contains(fn ($review) => $review->isCompleted()))
                    ->count();
                $questionCount = $day->quizzes->where('type', '!=', 'dokkai')->sum('questions_count');
                $grammarLessons = $day->quizzes
                    ->where('type', 'grammar')
                    ->filter(fn (Kuis $quiz) => $quiz->questions_count > 0 && $quiz->grammarLesson)
                    ->sortBy('id')
                    ->map(function (Kuis $quiz) {
                        $bestScore = $quiz->attempts->max('score');
                        $passingScore = (int) ($quiz->passing_score ?? 70);
                        $progressStatus = $bestScore === null ? 'not_started' : ($quiz->grammar_passed ? 'passed' : 'needs_retry');

                        return [
                            'id' => $quiz->id,
                            'pattern' => $quiz->grammarLesson->pattern,
                            'title' => $quiz->grammarLesson->title,
                            'passing_score' => $passingScore,
                            'best_score' => $bestScore,
                            'progress_status' => $progressStatus,
                            'done' => $progressStatus === 'passed',
                        ];
                    })
                    ->values();
                $dokkaiLessons = $day->quizzes
                    ->where('type', 'dokkai')
                    ->filter(fn (Kuis $quiz) => (bool) $quiz->dokkaiPassage)
                    ->map(function (Kuis $quiz) {
                        $passage = $quiz->dokkaiPassage;
                        $bestScore = $quiz->attempts->max('score');
                        $passingScore = (int) ($quiz->passing_score ?? 70);
                        $progressStatus = $this->quizProgressStatus($bestScore, $passingScore);

                        return [
                            'id' => $quiz->id,
                            'title' => $passage->title,
                            'sub_title' => $passage->sub_title,
                            'jlpt_level' => $passage->jlpt_level,
                            'theme_category' => $passage->theme_category,
                            'estimated_reading_time' => (int) ($passage->estimated_reading_time ?? 5),
                            'xp_reward' => (int) ($passage->xp_reward ?? 80),
                            'passing_score' => $passingScore,
                            'best_score' => $bestScore,
                            'progress_status' => $progressStatus,
                            'done' => $progressStatus === 'passed',
                        ];
                    })
                    ->values();
                $checkpointBestScore = $day->quizzes->firstWhere('id', $checkpointQuiz?->id)?->attempts->max('score');
                $targetQuizId = $checkpointQuiz?->id ?? $day->quizzes->first()?->id;
                $dayMixedAttempts = $targetQuizId ? ($mixedAttemptsByQuiz->get($targetQuizId) ?? collect()) : collect();
                $mixedBestScore = $dayMixedAttempts->isNotEmpty() ? $dayMixedAttempts->max('score') : null;
                $mixedPassingScore = (int) ($checkpointQuiz->passing_score ?? 70);
                $mixedProgressStatus = $mixedBestScore === null ? 'not_started' : ($this->quizProgressStatus($mixedBestScore, $mixedPassingScore));
                $mixedDone = $mixedProgressStatus === 'passed';
                $hasContent = $presentationCount > 0 || $flashcardCount > 0 || $questionCount > 0 || $day->vocabulary->isNotEmpty() || $dokkaiLessons->isNotEmpty();
                $completionMethod = $checkpointQuiz ? 'checkpoint' : ($flashcardCount > 0 ? 'flashcard' : null);
                $isReady = $hasContent && $completionMethod;
                $examSummary = null;
                if ($day->exam?->status === 'published' && $day->exam->publishedVersion) {
                    $canViewExam = $viewableExamMap[$day->exam->id] ?? false;
                    $dayLockedForExam = ! $weekCanOpen || ! $previousDayDone || ! $isReady;
                    $examLocked = $dayLockedForExam || ! $canViewExam;
                    $examSummary = [
                        'id' => $day->exam->id,
                        'slug' => $day->exam->slug,
                        'title' => $day->exam->title,
                        'category' => $day->exam->category,
                        'ssw_field' => $day->exam->ssw_field,
                        'level' => $day->exam->level?->level_name,
                        'type' => $day->exam->type,
                        'access_type' => $day->exam->access_type,
                        'locked' => $examLocked,
                        'lock_reason' => $dayLockedForExam
                            ? (! $isReady ? 'Materi Hari ini belum siap.' : (! $weekCanOpen ? 'Minggu ini belum terbuka.' : 'Selesaikan Hari sebelumnya.'))
                            : (! $canViewExam ? ($day->exam->access_type === 'premium' ? 'Ujian ini memerlukan akses premium.' : 'Ujian ini khusus peserta kloter yang ditentukan.') : null),
                        'url' => $examLocked ? null : route('user.exams.show', $day->exam->slug),
                    ];
                }
                $presentationPreviews = $day->presentationDecks
                    ->take(3)
                    ->map(function (DeckPresentasi $deck) {
                        $cover = $deck->slides->first();

                        return [
                            'id' => $deck->id,
                            'title' => $deck->title,
                            'description' => Str::limit(strip_tags((string) $deck->description), 120),
                            'slides_count' => $deck->slides_count,
                            'cover' => $cover ? [
                                'title' => $cover->title,
                                'layout' => $cover->layout,
                                'content_excerpt' => Str::limit(strip_tags((string) $cover->content), 100),
                                'media_url' => $cover->media_url,
                                'snapshot_url' => $cover->snapshot_url,
                                'background' => $cover->background,
                            ] : null,
                        ];
                    })
                    ->values();
                $vocabularyPreview = $day->vocabulary
                    ->take(3)
                    ->map(fn (Kosakata $item) => [
                        'id' => $item->id,
                        'type' => $item->content_type,
                        'word' => $item->word,
                        'reading' => $item->reading,
                        'meaning' => $item->meaning_id,
                    ])
                    ->values();
                $kanjiCount = $day->vocabulary->where('content_type', 'kanji')->count();
                $kotobaCount = $day->vocabulary->where('content_type', '!=', 'kanji')->count();
                $dayFlashcards = $day->flashcardSets->flatMap->flashcards->unique('id')->values();
                $kanjiFlashcards = $dayFlashcards->filter(fn ($card) => $card->vocabulary?->content_type === 'kanji')->values();
                $kotobaFlashcards = $dayFlashcards->filter(fn ($card) => $card->vocabulary?->content_type !== 'kanji')->values();
                $kanjiKnownCount = $kanjiFlashcards->filter(
                    fn ($card) => $card->reviews->contains(fn ($review) => $review->isCompleted())
                )->count();
                $kotobaKnownCount = $kotobaFlashcards->filter(
                    fn ($card) => $card->reviews->contains(fn ($review) => $review->isCompleted())
                )->count();
                $kanjiTotalCards = $kanjiFlashcards->count();
                $kotobaTotalCards = $kotobaFlashcards->count();
                $checkpointQuizModel = $day->quizzes->firstWhere('id', $checkpointQuiz?->id);
                $checkpointAttempts = $checkpointQuizModel?->attempts ?? collect();
                $checkpointPassingScore = (int) ($checkpointQuiz->passing_score ?? 70);
                $checkpointNonHandwriting = $checkpointQuiz
                    ? $checkpointQuiz->questions->where('type', '!=', 'handwriting')->values()
                    : collect();
                $kanjiQuizCount = $checkpointNonHandwriting->isNotEmpty()
                    ? \App\Services\PembelajaranPenggunaService::filterQuestionsByFocus($checkpointNonHandwriting, 'kanji', true)->count()
                    : 0;
                $kotobaQuizCount = $checkpointNonHandwriting->isNotEmpty()
                    ? \App\Services\PembelajaranPenggunaService::filterQuestionsByFocus($checkpointNonHandwriting, 'kosakata', true)->count()
                    : 0;
                $kanjiBestScore = $kanjiQuizCount ? $checkpointAttempts->whereIn('focus', [null, 'kanji'])->max('score') : null;
                $kotobaBestScore = $kotobaQuizCount ? $checkpointAttempts->whereIn('focus', [null, 'kosakata'])->max('score') : null;
                $kanjiQuizPassed = $kanjiBestScore !== null && (int) $kanjiBestScore >= $checkpointPassingScore;
                $kotobaQuizPassed = $kotobaBestScore !== null && (int) $kotobaBestScore >= $checkpointPassingScore;
                $kanjiDone = $kanjiQuizCount > 0 ? $kanjiQuizPassed : ($kanjiTotalCards > 0 && $kanjiKnownCount >= $kanjiTotalCards);
                $kotobaDone = $kotobaQuizCount > 0 ? $kotobaQuizPassed : ($kotobaTotalCards > 0 && $kotobaKnownCount >= $kotobaTotalCards);
                $dayUnlockedForMoji = $weekCanOpen && $previousDayDone && $isReady;
                $mojiGoiDone = ($kanjiTotalCards > 0 || $kotobaTotalCards > 0 || $kanjiQuizCount > 0 || $kotobaQuizCount > 0)
                    ? ((($kanjiTotalCards === 0 && $kanjiQuizCount === 0) || $kanjiDone)
                        && (($kotobaTotalCards === 0 && $kotobaQuizCount === 0) || $kotobaDone))
                    : ($this->quizProgressStatus($checkpointBestScore, $checkpointPassingScore) === 'passed');

                return [
                    'id' => $day->id,
                    'day_number' => $day->day_number,
                    'title' => $day->title,
                    'description' => $day->description,
                    'status' => $isReady ? $dayStatus : 'unavailable',
                    'lock_reason' => ! $hasContent
                        ? 'Konten Hari ini belum tersedia.'
                        : (! $completionMethod
                            ? 'Kuis Day belum tersedia.'
                            : ($weekCanOpen ? 'Selesaikan Hari sebelumnya.' : 'Minggu ini belum terbuka.')),
                    'has_content' => $hasContent,
                    'completion_method' => $completionMethod,
                    'checkpoint_quiz_id' => $checkpointQuiz?->id,
                    'exam_summary' => $examSummary,
                    'presentations_count' => $presentationCount,
                    'presentation_previews' => $presentationPreviews,
                    'vocabulary_count' => $day->vocabulary->count(),
                    'vocabulary_preview' => $vocabularyPreview,
                    'flashcard_total' => $flashcardCount,
                    'flashcard_reviewed' => $flashcardReviewed,
                    'flashcard_summary' => [
                        'total' => $flashcardCount,
                        'reviewed' => $flashcardReviewed,
                    ],
                    'questions_count' => $questionCount,
                    'grammar_lessons' => $grammarLessons,
                    'dokkai_lessons' => $dokkaiLessons,
                    'checkpoint_summary' => $checkpointQuiz ? [
                        'id' => $checkpointQuiz->id,
                        'questions_count' => $checkpointQuiz->questions->count(),
                        'passing_score' => (int) ($checkpointQuiz->passing_score ?? 70),
                        'time_limit' => (int) ($checkpointQuiz->time_limit ?? 0),
                        'best_score' => $checkpointBestScore,
                        'progress_status' => $this->quizProgressStatus($checkpointBestScore, (int) ($checkpointQuiz->passing_score ?? 70)),
                        'locked' => ! $quizAccess['allowed'],
                        'lock_reason' => $quizAccess['allowed'] ? null : $quizAccess['message'],
                    ] : null,
                    'presentation_url' => $presentationCount > 0
                        ? route('user.modul.program.presentasi', ['program' => $program->slug, 'module' => $modul->id, 'day' => $day->id])
                        : null,
                    'vocabulary_url' => $day->vocabulary->isNotEmpty()
                        ? route('user.modul.program.kosakata', ['program' => $program->slug, 'module' => $modul->id, 'day' => $day->id])
                        : null,
                    'quiz_url' => $checkpointQuiz && $quizAccess['allowed'] ? route('user.quizzes.show', $checkpointQuiz->id) : null,
                    'moji_goi' => [
                        'kanji_count' => $kanjiTotalCards > 0 ? $kanjiTotalCards : $kanjiCount,
                        'kotoba_count' => $kotobaTotalCards > 0 ? $kotobaTotalCards : $kotobaCount,
                        'kanji_known' => $kanjiKnownCount,
                        'kotoba_known' => $kotobaKnownCount,
                        'kanji_quiz_count' => $kanjiQuizCount,
                        'kotoba_quiz_count' => $kotobaQuizCount,
                        'kanji_best_score' => $kanjiBestScore,
                        'kotoba_best_score' => $kotobaBestScore,
                        'kanji_quiz_passed' => $kanjiQuizPassed,
                        'kotoba_quiz_passed' => $kotobaQuizPassed,
                        'kanji_done' => $kanjiDone,
                        'kotoba_done' => $kotobaDone,
                        'moji_goi_done' => $mojiGoiDone,
                        'kanji_url' => $dayUnlockedForMoji && $kanjiTotalCards > 0
                            ? route('user.moji-goi.show', ['moduleDay' => $day->id, 'focus' => 'kanji'])
                            : ($checkpointQuiz && $quizAccess['allowed']
                                ? route('user.quizzes.show', ['quiz' => $checkpointQuiz->id, 'focus' => 'kanji'])
                                : null),
                        'kotoba_url' => $dayUnlockedForMoji && $kotobaTotalCards > 0
                            ? route('user.moji-goi.show', ['moduleDay' => $day->id, 'focus' => 'kotoba'])
                            : ($checkpointQuiz && $quizAccess['allowed']
                                ? route('user.quizzes.show', ['quiz' => $checkpointQuiz->id, 'focus' => 'kosakata'])
                                : null),
                    ],
                    'quiz_locked_reason' => $checkpointQuiz && ! $quizAccess['allowed'] ? $quizAccess['message'] : null,
                    'primary_url' => $checkpointQuiz && $quizAccess['allowed']
                        ? route('user.quizzes.show', $checkpointQuiz->id)
                        : null,
                    'mixed_quiz_summary' => [
                        'available' => $isReady,
                        'locked' => ! $weekCanOpen || ! $previousDayDone || ! $isReady || ($checkpointQuiz && ! $quizAccess['allowed']),
                        'lock_reason' => ! $hasContent
                            ? 'Konten Hari ini belum tersedia.'
                            : (! $isReady
                                ? 'Kuis checkpoint belum siap.'
                                : ($checkpointQuiz && ! $quizAccess['allowed']
                                    ? $quizAccess['message']
                                    : (! $weekCanOpen || ! $previousDayDone
                                        ? 'Selesaikan Hari sebelumnya.'
                                        : null))),
                        'best_score' => $mixedBestScore,
                        'passing_score' => $mixedPassingScore,
                        'progress_status' => $mixedProgressStatus,
                        'is_done' => $mixedDone,
                    ],
                ];
            });
            $allDaysCompleted = $days->isNotEmpty() && $days->every(fn (array $day) => $day['status'] === 'done');
            $weeklyExamPayload = [];
            $presentationPayloads = $modul->presentationDecks
                ->sortBy(fn (DeckPresentasi $deck) => [
                    ['opening' => 0, 'after_day' => 1, 'closing' => 2][$deck->week_slot] ?? 3,
                    $deck->day?->day_number ?? 0,
                    $deck->sort_order,
                    $deck->id,
                ])
                ->map(function (DeckPresentasi $deck) use ($program, $modul, $weekCanOpen, $completedDayIds, $allDaysCompleted) {
                    $locked = match ($deck->week_slot) {
                        'after_day' => ! $weekCanOpen || ! $completedDayIds->contains($deck->module_day_id),
                        'closing' => ! $allDaysCompleted,
                        default => ! $weekCanOpen,
                    };

                    return [
                        'id' => $deck->id,
                        'title' => $deck->title,
                        'slides_count' => $deck->slides_count,
                        'placement' => $deck->week_slot,
                        'module_day_id' => $deck->module_day_id,
                        'day_number' => $deck->day?->day_number,
                        'sort_order' => $deck->sort_order,
                        'locked' => $locked,
                        'url' => $locked ? null : route('user.modul.program.presentasi', [
                            'program' => $program->slug,
                            'module' => $modul->id,
                            'deck' => $deck->id,
                        ]),
                    ];
                })
                ->values();

            return [
                'id' => $modul->id,
                'title' => 'Week '.($modul->week_number ?? ($index + 1)).' - '.$modul->title,
                'display_title' => $modul->title,
                'week_number' => $modul->week_number ?? ($index + 1),
                'subtitle' => $modul->description ?? 'Flashcard dan kuis mingguan.',
                'status' => $status,
                'completed_days' => $trialDays === null ? $completedDayIds->count() : $completedDayIds->intersect($trialDays)->count(),
                'access_expired' => $hasContent && $isSubscriptionLocked && $classAccess['access_state'] === 'expired',
                'is_premium' => (bool) $modul->level?->is_premium,
                'lock_reason' => match (true) {
                    ! $hasContent => 'Konten minggu ini belum tersedia.',
                    $isSubscriptionLocked && $classAccess['access_state'] === 'expired' =>
                        'Akses kelas berakhir pada '.$classAccess['access_date_label'].'. Progres tetap tersimpan.',
                    $isSubscriptionLocked && ! in_array($classAccess['access_state'], ['active', 'trial'], true) => $classAccess['status'].'.',
                    $isKloterLocked => 'Minggu ini belum terbuka untuk kloter kamu.',
                    $isSubscriptionLocked && $trialDays !== null => 'Lihat pilihan akses kelas untuk melanjutkan.',
                    $isSubscriptionLocked => 'Uji coba gratis hanya mencakup Minggu 1 di kelas ini.',
                    default => 'Selesaikan minggu sebelumnya.',
                },
                'has_content' => $hasContent,
                'has_study_content' => $hasFlashcard || $hasDayContent,
                'flashcard_set_id' => $flashcardSet?->id,
                'quiz_id' => null,
                'flashcard_done' => $flashcardDone,
                'quiz_done' => $allDaysCompleted,
                'quiz_unlocked' => false,
                'quiz_locked_reason' => null,
                'passing_score' => 70,
                'flashcard_total' => $flashcardStats['total'],
                'flashcard_reviewed' => $flashcardStats['reviewed'],
                'questions_count' => 0,
                'presentations_count' => $presentationCount,
                'vocabulary_count' => $vocabularyCount,
                'presentation_url' => $hasPresentation ? route('user.modul.program.presentasi', ['program' => $program->slug, 'module' => $modul->id]) : null,
                'vocabulary_url' => $hasVocabulary ? route('user.modul.program.kosakata', ['program' => $program->slug, 'module' => $modul->id]) : null,
                'quiz_url' => null,
                'primary_url' => $primaryUrl,
                'primary_label' => $primaryLabel,
                'best_score' => null,
                'kloter_locked' => (bool) $isKloterLocked,
                'isFinal' => $index === $moduls->count() - 1,
                'days' => $days,
                'presentations' => $presentationPayloads,
                'opening_dialog' => $trialDays !== null && ! $weekCanOpen ? null : $tokuDialogService->hydrateForViewer($modul->opening_dialog),
                'opening_dialog_seen' => isset($seenModuleDialogIds[$modul->id]),
                'weekly_exams' => [],
                'all_days_completed' => $allDaysCompleted,
                'live_session' => $liveSession ? [
                    'id' => $liveSession->id,
                    'status' => $liveSession->status,
                    'scheduled_at' => $liveSession->scheduled_at?->toIso8601String(),
                    'mentor_name' => $liveSession->mentor?->username,
                    'deck_title' => $liveSession->deck?->title,
                    'join_url' => $liveSession->status === 'live'
                        ? route('user.live-classes.show', $liveSession->join_code, absolute: false)
                        : null,
                ] : null,
                'live_sessions' => $sessions->map(fn ($session) => [
                    'id' => $session->id,
                    'status' => $session->status,
                    'scheduled_at' => $session->scheduled_at?->toIso8601String(),
                    'mentor_name' => $session->mentor?->username,
                    'deck_title' => $session->deck?->title,
                    'join_url' => $session->status === 'live' ? route('user.live-classes.show', $session->join_code, absolute: false) : null,
                    'rsvp_url' => route('user.live-classes.rsvp', $session->join_code, absolute: false),
                    'rsvp' => $liveRsvps[$session->id] ?? null,
                    'recording_url' => $canAccessLiveMaterials && ! in_array($session->id, $kickedLiveSessionIds) && $session->status === 'ended' ? $session->recording_url : null,
                    'summary_url' => $canAccessLiveMaterials && ! in_array($session->id, $kickedLiveSessionIds) && $session->status === 'ended' ? $session->summary_url : null,
                    'access_allowed' => $canAccessLiveMaterials && ! in_array($session->id, $kickedLiveSessionIds),
                ])->values(),
            ];
        });

        $moduleIds = $moduls->pluck('id');
        $accessibleModuleIds = $moduls
            ->filter(fn (Modul $modul) => $aksesPremium->bolehAksesModul($user, $modul))
            ->pluck('id');
        $resourceWeek = $weeks->first(fn ($week) => in_array($week['status'], ['active', 'done'], true) && $week['has_content']);
        $examTarget = TargetUjianPengguna::query()
            ->where('user_id', $user->id)
            ->where('program_pembelajaran_id', $program->id)
            ->first();
        $completedWeekCount = $weeks->where('status', 'done')->count();
        $remainingWeeks = max(0, $weeks->count() - $completedWeekCount);
        $examTargetPayload = null;

        $dokkaiItems = $weeks->flatMap(function ($week) {
            $weekLocked = in_array($week['status'], ['locked', 'unavailable'], true);

            return collect($week['days'] ?? [])->flatMap(function ($day) use ($week, $weekLocked) {
                $dayLocked = $weekLocked || in_array($day['status'], ['locked', 'unavailable'], true);

                return collect($day['dokkai_lessons'] ?? [])->map(function ($dokkai) use ($week, $day, $dayLocked) {
                    return array_merge($dokkai, [
                        'week_number' => $week['week_number'],
                        'week_title' => $week['display_title'] ?? $week['title'],
                        'day_number' => $day['day_number'],
                        'day_title' => $day['title'],
                        'locked' => $dayLocked,
                        'lock_reason' => $dayLocked ? ($day['lock_reason'] ?? $week['lock_reason'] ?? 'Materi belum terbuka.') : null,
                    ]);
                });
            });
        })->values();
        $dokkaiCount = $dokkaiItems->count();
        $dokkaiCompletedCount = $dokkaiItems->where('done', true)->count();

        if ($examTarget) {
            $daysRemaining = (int) today()->diffInDays($examTarget->exam_date, false);
            $paceMessage = match (true) {
                $remainingWeeks === 0 => 'Roadmap selesai. Pertahankan kemampuan dengan review materi.',
                $daysRemaining < 0 => 'Tanggal ujian telah lewat. Perbarui target untuk membuat rencana baru.',
                $daysRemaining === 0 => 'Hari ujian telah tiba. Semoga berhasil!',
                $daysRemaining < $remainingWeeks => 'Target sudah dekat. Prioritaskan Minggu aktif terlebih dahulu.',
                default => sprintf(
                    'Selesaikan sekitar 1 Minggu setiap %d hari.',
                    max(1, (int) floor($daysRemaining / $remainingWeeks)),
                ),
            };

            $examTargetPayload = [
                'exam_date' => $examTarget->exam_date->toDateString(),
                'days_remaining' => $daysRemaining,
                'remaining_weeks' => $remainingWeeks,
                'pace_message' => $paceMessage,
            ];
        }

        return Inertia::render('User/Modul/DaftarModul', [
            'weeks' => $weeks,
            'program' => [
                'id' => $program->id,
                'title' => $program->title,
                'slug' => $program->slug,
                'description' => $program->description,
                'level' => $program->level?->level_name,
                'curriculum' => $program->curriculumTrack ? [
                    'code' => $program->curriculumTrack->code,
                    'name' => $program->curriculumTrack->name,
                ] : null,
                'lessons' => $moduls->count(),
                'completed_lessons' => $completedWeekCount,
                'progress' => $moduls->isNotEmpty()
                    ? (int) round(($completedWeekCount / $moduls->count()) * 100)
                    : 0,
                ...$classAccess,
                'resources' => [
                    'presentations_count' => $weeks->whereIn('id', $accessibleModuleIds)->sum('presentations_count'),
                    'vocabulary_count' => $this->vocabularyQueryForModules($accessibleModuleIds, $trialDays)->count('vocabulary_bank.id'),
                    'flashcard_count' => Flashcard::whereHas('set', fn ($query) => $query
                        ->whereIn('module_id', $accessibleModuleIds)
                        ->when($trialDays !== null, fn ($q) => $q->whereIn('module_day_id', $trialDays))
                        ->where('status', 'published'))
                        ->count(),
                    'quiz_count' => Kuis::whereIn('module_id', $accessibleModuleIds)
                        ->when($trialDays !== null, fn ($q) => $q->whereIn('module_day_id', $trialDays))
                        ->where('status', 'published')
                        ->whereHas('questions')
                        ->count(),
                    'dokkai_count' => $dokkaiCount,
                    'dokkai_completed_count' => $dokkaiCompletedCount,
                    'dokkai_items' => $dokkaiItems,
                    'presentations_url' => route('user.modul.program.presentasi', $program->slug),
                    'vocabulary_url' => route('user.modul.program.kosakata', $program->slug),
                    'quizzes_url' => $resourceWeek['quiz_url'] ?? null,
                ],
                'exam_target' => $examTargetPayload,
                'opening_dialog' => $trialDays?->isEmpty() ? null : $tokuDialogService->hydrateForViewer($program->opening_dialog),
                'opening_dialog_seen' => UserProgramDialogView::query()
                    ->where('user_id', $user->id)
                    ->where('program_pembelajaran_id', $program->id)
                    ->exists(),
            ],
            'back_url' => route('user.kelas.index'),
        ]);
    }

    public function kosakata(
        ProgramPembelajaran $program,
        Request $request,
        AksesPremiumService $aksesPremium,
        ProgresRoadmapService $progresRoadmap
    ) {
        $user = Auth::user();

        abort_unless($program->status === 'published', 404);
        $program->loadMissing(['level', 'curriculumTrack']);

        $trialDays = $this->trialDayIds($user, $program, $aksesPremium);
        $moduleIds = $this->accessibleModuleIdsForProgram($program, $user, $aksesPremium, $progresRoadmap);
        $selectedModuleId = $this->selectedAccessibleModuleId($request, $moduleIds);
        $queryModuleIds = $selectedModuleId ? collect([$selectedModuleId]) : $moduleIds;
        $query = $this->vocabularyQueryForModules($queryModuleIds, $trialDays);
        $selectedDayId = $this->selectedAccessibleDayId($request, $queryModuleIds, $user, $progresRoadmap);

        if ($selectedDayId) {
            $query->whereHas('days', fn ($dayQuery) => $dayQuery->whereKey($selectedDayId));
        }

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($query) use ($search) {
                $query->where('word', 'like', "%{$search}%")
                    ->orWhere('reading', 'like', "%{$search}%")
                    ->orWhere('meaning_id', 'like', "%{$search}%")
                    ->orWhere('meaning_en', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category') && $request->category !== 'all') {
            $query->where('category', $request->category);
        }

        if ($request->filled('jlpt_level') && $request->jlpt_level !== 'all') {
            $query->where('jlpt_level', $request->jlpt_level);
        }

        if ($request->filled('content_type') && $request->content_type !== 'all') {
            $query->where('content_type', $request->content_type);
        }

        $categories = $this->vocabularyQueryForModules($queryModuleIds, $trialDays)
            ->whereNotNull('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->filter()
            ->values();
        $availableLevels = $this->vocabularyQueryForModules($queryModuleIds, $trialDays)
            ->whereNotNull('jlpt_level')
            ->distinct()
            ->orderBy('jlpt_level')
            ->pluck('jlpt_level')
            ->values();

        return Inertia::render('User/Kosakata/KosakataPage', [
            'program' => [
                'title' => $program->title,
                'slug' => $program->slug,
                'level' => $program->level?->level_name,
                'curriculum' => $program->curriculumTrack ? [
                    'code' => $program->curriculumTrack->code,
                    'name' => $program->curriculumTrack->name,
                ] : null,
                'roadmap_url' => route('user.modul.program', $program->slug),
            ],
            'modules' => $program->modules()
                ->whereIn('id', $moduleIds)
                ->orderBy('week_number')
                ->get(['id', 'title', 'week_number']),
            'selected_module_id' => $selectedModuleId,
            'selected_day_id' => $selectedDayId,
            'vocabulary' => $query
                ->orderBy('jlpt_level')
                ->orderBy('word')
                ->paginate(18)
                ->withQueryString(),
            'filters' => $request->only('search', 'category', 'jlpt_level', 'module', 'content_type'),
            'categories' => $categories,
            'available_levels' => $availableLevels,
        ]);
    }

    public function presentasi(
        ProgramPembelajaran $program,
        Request $request,
        AksesPremiumService $aksesPremium,
        ProgresRoadmapService $progresRoadmap
    ) {
        $user = Auth::user();

        abort_unless($program->status === 'published', 404);

        $trialDays = $this->trialDayIds($user, $program, $aksesPremium);
        $moduleIds = $this->accessibleModuleIdsForProgram($program, $user, $aksesPremium, $progresRoadmap);
        $selectedModuleId = $this->selectedAccessibleModuleId($request, $moduleIds);
        $queryModuleIds = $selectedModuleId ? collect([$selectedModuleId]) : $moduleIds;
        $selectedDayId = $this->selectedAccessibleDayId($request, $queryModuleIds, $user, $progresRoadmap);
        $selectedSlot = $request->string('slot')->toString();
        $selectedDeckId = $request->integer('deck');

        abort_if($selectedSlot !== '' && ! in_array($selectedSlot, ['opening', 'after_day', 'closing'], true), 404);
        abort_if($selectedSlot !== '' && ! $selectedModuleId, 404);

        $selectedDeck = $selectedDeckId
            ? DeckPresentasi::query()
                ->whereKey($selectedDeckId)
                ->whereIn('module_id', $moduleIds)
                ->shared()
                ->where('status', 'published')
                ->whereHas('slides')
                ->firstOrFail()
            : null;

        if ($trialDays !== null && $selectedDeck) {
            abort_unless($trialDays->contains($selectedDeck->module_day_id)
                || ($selectedDeck->week_slot === 'opening' && ! $selectedDeck->module_day_id), 403);
        }

        if ($selectedDeck?->week_slot === 'after_day') {
            abort_unless(
                ProgresHariModul::query()
                    ->where('user_id', $user->id)
                    ->where('module_day_id', $selectedDeck->module_day_id)
                    ->whereNotNull('completed_at')
                    ->exists(),
                403,
                'Selesaikan Day terkait untuk membuka presentasi ini.'
            );
        }

        if ($selectedSlot === 'closing' || $selectedDeck?->week_slot === 'closing') {
            abort_unless(
                $user->progress()
                    ->where('module_id', $selectedDeck?->module_id ?? $selectedModuleId)
                    ->whereNotNull('completed_at')
                    ->exists(),
                403,
                'Selesaikan ujian Mingguan untuk membuka presentasi penutup.'
            );
        }

        $decks = DeckPresentasi::with(['module:id,title,week_number', 'slides'])
            ->withCount('slides')
            ->whereIn('module_id', $selectedDeck ? collect([$selectedDeck->module_id]) : $queryModuleIds)
            ->shared()
            ->when($trialDays !== null, fn ($query) => $query->where(fn ($q) => $q
                ->whereIn('module_day_id', $trialDays)
                ->orWhere(fn ($opening) => $opening->whereNull('module_day_id')->where('week_slot', 'opening'))))
            ->when($selectedDeck, fn ($query) => $query->whereKey($selectedDeck->id))
            ->when(! $selectedDeck && $selectedDayId, fn ($query) => $query->where('module_day_id', $selectedDayId))
            ->when(! $selectedDeck && $selectedModuleId && ! $selectedDayId && $selectedSlot === '', fn ($query) => $query->whereNull('module_day_id'))
            ->when(! $selectedDeck && $selectedSlot !== '', fn ($query) => $query->where('week_slot', $selectedSlot))
            ->where('status', 'published')
            ->orderBy('module_id')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(function (DeckPresentasi $deck) {
                return [
                    'id' => $deck->id,
                    'title' => $deck->title,
                    'description' => $deck->description,
                    'module' => $deck->module ? [
                        'id' => $deck->module->id,
                        'title' => $deck->module->title,
                        'week_number' => $deck->module->week_number,
                    ] : null,
                    'slides_count' => $deck->slides_count,
                    'source_type' => $deck->source_type,
                    'source_file_url' => $deck->finalPdfPath()
                        ? route('presentations.pdf.content', $deck, false)
                        : null,
                    'slides' => $deck->slides->map(function ($slide) {
                        $meta = $slide->source_meta ?? [];
                        $canvas = $slide->canvas_json ?? [];

                        return [
                            'id' => $slide->id,
                            'title' => $slide->title,
                            'layout' => $slide->layout,
                            'content' => $slide->content,
                            'media_url' => $slide->media_url,
                            'background' => $slide->background,
                            'accent_color' => $slide->accent_color,
                            'order' => $slide->order,
                            'jamboard_snapshot' => $slide->jamboard_snapshot,
                            'snapshot_url' => $slide->snapshot_url,
                            'canvas_json' => $slide->canvas_json,
                            'canvas_width' => $meta['canvas_width'] ?? $meta['width'] ?? $canvas['width'] ?? null,
                            'canvas_height' => $meta['canvas_height'] ?? $meta['height'] ?? $canvas['height'] ?? null,
                        ];
                    })->values(),
                ];
            })
            ->values();

        return Inertia::render('User/Presentasi/PresentasiPage', [
            'program' => [
                'title' => $program->title,
                'slug' => $program->slug,
                'level' => $program->level?->level_name,
                'roadmap_url' => route('user.modul.program', $program->slug),
            ],
            'modules' => $program->modules()
                ->whereIn('id', $moduleIds)
                ->orderBy('week_number')
                ->get(['id', 'title', 'week_number']),
            'selected_module_id' => $selectedModuleId,
            'selected_day_id' => $selectedDayId,
            'decks' => $decks,
        ]);
    }

    public function lesson($weekId, AksesPremiumService $aksesPremium)
    {
        $user = Auth::user();
        $modul = Modul::where('status', 'published')->findOrFail($weekId);

        abort_unless($aksesPremium->bolehAksesModul($user, $modul), 403);

        $modul->loadMissing('programPembelajaran');

        return redirect()
            ->to($modul->programPembelajaran
                ? route('user.modul.program', $modul->programPembelajaran->slug)
                : route('user.kelas.index'))
            ->with('info', 'Latihan flashcard mandiri sudah dipindahkan ke dalam kuis Day.');
    }

    public function quiz($weekId)
    {
        $modul = Modul::with('programPembelajaran')->findOrFail($weekId);
        $url = $modul->programPembelajaran
            ? route('user.modul.program', $modul->programPembelajaran->slug)
            : route('user.kelas.index');

        return redirect($url);
    }

    public function checkQuestion(Request $request, Soal $question, AksesKuisPenggunaService $aksesKuis, PenilaianJawabanKuisService $penilaian)
    {
        $question->load('quiz.module');

        abort_unless($question->quiz?->status === 'published', 404);
        $aksesKuis->abortJikaTerkunci($request->user(), $question->quiz);

        if ($question->type === 'handwriting') {
            $validated = $request->validate([
                'answer' => ['nullable', 'string', 'max:4'],
                'answer_payload' => ['required', 'array'],
                'answer_payload.completed_strokes' => ['required', 'integer', 'min:0', 'max:100'],
                'answer_payload.total_strokes' => ['required', 'integer', 'min:1', 'max:100'],
                'answer_payload.attempts_by_stroke' => ['nullable', 'array', 'max:100'],
                'answer_payload.mistakes' => ['required', 'integer', 'min:0', 'max:10000'],
                'answer_payload.hints_used' => ['required', 'integer', 'min:0', 'max:10000'],
                'answer_payload.duration_ms' => ['required', 'integer', 'min:0', 'max:86400000'],
                'answer_payload.revealed' => ['required', 'boolean'],
            ]);
            $payload = $validated['answer_payload'];
            $mastered = $penilaian->benar($question, $validated['answer'] ?? null, $payload);

            return response()->json([
                'is_correct' => $mastered,
                'practice_only' => true,
                'mastery_status' => $mastered ? 'review' : 'learning',
                'message' => $mastered
                    ? 'Urutan stroke selesai. Latihan masuk progres repetisi.'
                    : 'Panduan membantu menyelesaikan karakter. Latihan dicatat untuk diulang.',
                'explanation' => $question->explanation,
                'explanation_reading' => $question->explanation_reading,
            ]);
        }

        $validated = $request->validate([
            'answer' => ['required', 'string', 'max:2000'],
            'answer_payload' => ['nullable', 'array'],
        ]);

        return response()->json([
            'is_correct' => $penilaian->jawabanSama($validated['answer'], (string) $question->correct_answer),
            'correct_answer' => $question->correct_answer,
            'correct_answer_reading' => $question->correct_answer_reading,
            'practice_only' => false,
            'explanation' => $question->explanation,
            'explanation_reading' => $question->explanation_reading,
        ]);
    }

    private function firstFlashcardSetFor(Modul $modul, $trialDays): ?SetFlashcard
    {
        return SetFlashcard::where('module_id', $modul->id)
            ->when($trialDays !== null, fn ($q) => $q->whereIn('module_day_id', $trialDays))
            ->where('status', 'published')
            ->whereHas('flashcards')
            ->orderBy('id')
            ->first();
    }

    private function flashcardStats(int $userId, ?SetFlashcard $flashcardSet): array
    {
        if (! $flashcardSet) {
            return ['total' => 0, 'reviewed' => 0];
        }

        $cardIds = Flashcard::where('flashcard_set_id', $flashcardSet->id)->pluck('id');

        return [
            'total' => $cardIds->count(),
            'reviewed' => ReviewFlashcard::where('user_id', $userId)
                ->where('skill', 'recognition')
                ->whereIn('flashcard_id', $cardIds)
                ->count(),
        ];
    }

    private function accessibleModuleIdsForProgram(
        ProgramPembelajaran $program,
        $user,
        AksesPremiumService $aksesPremium,
        ProgresRoadmapService $progresRoadmap
    ) {
        return $program->modules()
            ->where('status', 'published')
            ->get()
            ->filter(fn (Modul $modul) => $aksesPremium->bolehAksesModul($user, $modul)
                && $progresRoadmap->statusAksesModul($user, $modul)['allowed'])
            ->pluck('id');
    }

    private function selectedAccessibleDayId(
        Request $request,
        $moduleIds,
        $user,
        ProgresRoadmapService $progresRoadmap
    ): ?int {
        if (! $request->filled('day')) {
            return null;
        }

        $day = HariModul::query()
            ->whereKey($request->integer('day'))
            ->where('status', 'published')
            ->whereIn('module_id', $moduleIds)
            ->firstOrFail();

        $access = $progresRoadmap->statusAksesHari($user, $day);
        abort_unless($access['allowed'], 403, $access['message']);

        return $day->id;
    }

    private function selectedAccessibleModuleId(Request $request, $moduleIds): ?int
    {
        $module = $request->input('module');

        if ($module === null || $module === '' || $module === 'all') {
            return null;
        }

        if (! is_scalar($module) || ! ctype_digit((string) $module) || (int) $module < 1) {
            return null;
        }

        $moduleId = (int) $module;

        abort_unless($moduleIds->contains($moduleId), 403, 'Selesaikan Minggu sebelumnya terlebih dahulu.');

        return $moduleId;
    }

    private function quizProgressStatus($bestScore, int $passingScore): string
    {
        if ($bestScore === null) {
            return 'not_started';
        }

        return (int) $bestScore >= $passingScore ? 'passed' : 'needs_retry';
    }

    public function markProgramOpeningDialogSeen(Request $request, ProgramPembelajaran $program): JsonResponse
    {
        UserProgramDialogView::updateOrCreate(
            ['user_id' => $request->user()->id, 'program_pembelajaran_id' => $program->id],
            ['seen_at' => now()]
        );

        return response()->json(['ok' => true]);
    }

    public function markOpeningDialogSeen(Request $request, Modul $module): JsonResponse
    {
        UserModuleDialogView::updateOrCreate(
            ['user_id' => $request->user()->id, 'module_id' => $module->id],
            ['seen_at' => now()]
        );

        return response()->json(['ok' => true]);
    }

    private function trialDayIds($user, ProgramPembelajaran $program, AksesPremiumService $access)
    {
        if ($program->trial_day_limit === null) {
            return null;
        }

        $week = $program->modules()->where('week_number', 1)->where('status', 'published')->first();
        if (! $week) {
            return $access->punyaAksesKelas($user, $program->id) ? null : collect();
        }
        $limit = $access->trialLimit($user, $week);

        return $limit === null ? null : $week->days()->where('status', 'published')
            ->where('day_number', '<=', $limit)->pluck('id');
    }

    private function vocabularyQueryForModules($moduleIds, $trialDays)
    {
        return Kosakata::query()
            ->select('vocabulary_bank.*')
            ->where('status', 'published')
            ->when($trialDays !== null, fn ($query) => $query->where(fn ($q) => $q
                ->whereHas('days', fn ($days) => $days->whereIn('module_days.id', $trialDays))
                ->orWhereHas('flashcards.set', fn ($sets) => $sets->whereIn('module_day_id', $trialDays)->where('status', 'published'))))
            ->where(function ($query) use ($moduleIds) {
                $query->whereIn('module_id', $moduleIds)
                    ->orWhereHas('days', fn ($dayQuery) => $dayQuery->whereIn('module_id', $moduleIds))
                    ->orWhereHas('flashcards.set', fn ($query) => $query
                        ->whereIn('module_id', $moduleIds)
                        ->where('status', 'published'));
            })
            ->distinct();
    }
}
