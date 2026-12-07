<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\KuisRequest;
use App\Models\Flashcard;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\Modul;
use App\Models\SetFlashcard;
use App\Models\Soal;
use App\Services\ImportSpreadsheetService;
use App\Services\KloterBelajarService;
use App\Services\MojiGoiSessionService;
use App\Services\NotifikasiPenggunaService;
use App\Services\QuizGenerator\QuizGeneratorDraft;
use App\Services\QuizGenerator\QuizGeneratorManager;
use App\Services\SoalKuisService;
use App\Services\TemplateExcelService;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AdminKuisController extends Controller
{
    public function __construct(private readonly KloterBelajarService $kloterService) {}

    public function store(
        KuisRequest $request,
        NotifikasiPenggunaService $notifikasi
    ) {
        $validated = $request->validated();
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $validated['module_id']);
        $stayOnRoadmap = (bool) Arr::pull($validated, 'stay_on_roadmap', false);
        $validated['available_at'] = filled($validated['module_day_id'] ?? null)
            ? null
            : ($validated['available_at'] ?? null);
        $validated['status'] = 'draft';

        $quiz = DB::transaction(function () use ($validated) {
            Modul::query()->lockForUpdate()->findOrFail($validated['module_id']);

            return Kuis::create($validated);
        });

        if ($quiz->status === 'published') {
            $this->kirimNotifikasiKuisTerbit($quiz, $notifikasi);
        }

        if ($stayOnRoadmap) {
            return redirect()->back()->with('success', 'Latihan menulis berhasil ditambahkan ke Day.');
        }

        return redirect()->route('admin.quizzes.builder', $quiz)->with('success', 'Kuis berhasil dibuat');
    }

    public function update(KuisRequest $request, Kuis $quiz, NotifikasiPenggunaService $notifikasi)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
        $validated = $request->validated();
        $validated['available_at'] = filled($validated['module_day_id'] ?? null)
            ? null
            : ($validated['available_at'] ?? null);

        [$quiz, $oldStatus] = DB::transaction(function () use ($quiz, $validated) {
            Modul::query()->lockForUpdate()->findOrFail($validated['module_id']);
            $current = Kuis::query()->lockForUpdate()->findOrFail($quiz->id);
            $oldStatus = $current->status;

            if (($validated['status'] ?? $oldStatus) === 'published' && ! $current->questions()->exists()) {
                throw ValidationException::withMessages(['status' => 'Kuis tanpa soal tidak dapat dipublikasikan.']);
            }

            $current->update($validated);

            return [$current, $oldStatus];
        });

        if ($oldStatus !== 'published' && $quiz->status === 'published') {
            $this->kirimNotifikasiKuisTerbit($quiz, $notifikasi);
        }

        return redirect()->back()->with('success', 'Kuis berhasil diperbarui');
    }

    public function updateStatus(Request $request, Kuis $quiz, NotifikasiPenggunaService $notifikasi)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
        $validated = $request->validate([
            'status' => ['required', 'in:draft,published'],
        ]);

        [$quiz, $oldStatus] = DB::transaction(function () use ($quiz, $validated) {
            $current = Kuis::query()->lockForUpdate()->findOrFail($quiz->id);
            $oldStatus = $current->status;

            if ($validated['status'] === 'published' && ! $current->questions()->exists()) {
                throw ValidationException::withMessages([
                    'status' => 'Kuis tanpa soal tidak dapat dipublikasikan.',
                ]);
            }

            $current->update($validated);

            return [$current, $oldStatus];
        });

        if ($oldStatus !== 'published' && $quiz->status === 'published') {
            $this->kirimNotifikasiKuisTerbit($quiz, $notifikasi);
        }

        return redirect()->back()->with('success', 'Status kuis berhasil diperbarui');
    }

    public function destroy(Request $request, Kuis $quiz)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
        $module = $quiz->module()->first(['id', 'program_pembelajaran_id']);
        $dayId = $quiz->module_day_id;

        DB::transaction(function () use ($quiz) {
            $quiz->delete();
        });

        return $module
            ? redirect()->route('admin.modules.index', [
                'program_id' => $module->program_pembelajaran_id,
                'week_id' => $module->id,
                'day_id' => $dayId,
                'focus' => 'roadmap',
            ])->with('success', 'Kuis berhasil dihapus')
            : redirect()->route('admin.programs.index')->with('success', 'Kuis berhasil dihapus');
    }

    public function legacyQuestionsIndex()
    {
        return redirect()->route('admin.programs.index');
    }

    public function legacyQuestionEdit(Soal $question)
    {
        return redirect()->route('admin.quizzes.builder', $question->quiz_id);
    }

    public function legacyQuestionsGone()
    {
        abort(410, 'Soal dikelola lewat Builder Kuis.');
    }

    public function builder(Kuis $quiz, Request $request)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
        $quiz->load([
            'module:id,program_pembelajaran_id,title,week_number,level_id',
            'module.level:id,level_name',
            'module.programPembelajaran:id,curriculum_track_id,level_id,title',
            'module.programPembelajaran.curriculumTrack:id,code,name',
            'day:id,module_id,day_number,title,handwriting_enabled,handwriting_mode,kotoba_intro_title,kotoba_intro_body',
            'questions' => fn ($query) => $query
                ->withCount([
                    'attemptAnswers as attempts_count',
                    'attemptAnswers as correct_count' => fn ($answerQuery) => $answerQuery->where('is_correct', true),
                ])
                ->orderBy('order'),
        ]);

        $flashcardWorkspace = null;

        if ($quiz->module_day_id) {
            $vocabularyQuery = Kosakata::query()
                ->where(function ($query) use ($quiz) {
                    $query->whereNull('module_id')
                        ->orWhere('module_id', $quiz->module_id);
                })
                ->orderBy('word');

            if ($request->filled('search')) {
                $search = $request->string('search')->toString();
                $vocabularyQuery->where(function ($query) use ($search) {
                    $query->where('word', 'like', "%{$search}%")
                        ->orWhere('reading', 'like', "%{$search}%")
                        ->orWhere('meaning_id', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%");
                });
            }

            if ($request->filled('status') && $request->status !== 'all') {
                $vocabularyQuery->where('status', $request->status);
            }

            if ($request->filled('content_type') && $request->content_type !== 'all') {
                $vocabularyQuery->where('content_type', $request->content_type);
            }

            $flashcardWorkspace = [
                'sets' => SetFlashcard::query()
                    ->with([
                        'level:id,level_name',
                        'module:id,program_pembelajaran_id,title,week_number',
                        'day:id,module_id,day_number,title',
                        'flashcards.vocabulary',
                    ])
                    ->where('module_id', $quiz->module_id)
                    ->where('module_day_id', $quiz->module_day_id)
                    ->orderBy('id')
                    ->get(),
                'vocabulary' => $vocabularyQuery->paginate(12)->withQueryString(),
                'filters' => $request->only('search', 'status', 'content_type'),
            ];
        }

        $nonHandwritingQuestions = $quiz->questions
            ->where('type', '!=', 'handwriting')
            ->values();
        $dayFlashcards = $flashcardWorkspace
            ? collect($flashcardWorkspace['sets'])->flatMap(fn ($set) => $set->flashcards)->unique('id')->values()
            : collect();
        $cardLinks = MojiGoiSessionService::resolveCardLinks($nonHandwritingQuestions, $dayFlashcards);

        return Inertia::render('Admin/Kuis/BuilderKuisKosakata', [
            'quiz' => [
                'id' => $quiz->id,
                'title' => 'Kuis '.($quiz->day?->title ?? $quiz->module?->title ?? ''),
                'attempt_count' => $quiz->attempts()->count(),
                'type' => $quiz->type,
                'time_limit' => $quiz->time_limit,
                'passing_score' => $quiz->passing_score ?? 70,
                'shuffle_questions' => (bool) ($quiz->shuffle_questions ?? false),
                'shuffle_options' => (bool) ($quiz->shuffle_options ?? false),
                'max_attempts' => $quiz->max_attempts,
                'explanation_display' => $quiz->explanation_display ?: 'after_answer',
                'handwriting_enabled' => $quiz->day?->handwriting_enabled ?? true,
                'handwriting_mode' => $quiz->day?->handwriting_mode ?: 'guided_then_blank',
                'available_at' => $quiz->available_at?->toISOString(),
                'status' => $quiz->status ?? 'published',
                'module' => $quiz->module,
                'day' => $quiz->day,
                'lesson' => null,
            ],
            'questions' => $nonHandwritingQuestions
                ->map(fn ($question) => [
                    'id' => $question->id,
                    'type' => $question->type ?: ($quiz->type ?: 'multiple_choice'),
                    'stage' => $question->stage,
                    'source_type' => $question->source_type,
                    'source_id' => $question->source_id,
                    'generation_mode' => $question->generation_mode,
                    'content_type' => $question->content_type,
                    'matched_card' => $cardLinks[$question->id] ?? null,
                    'question_text' => $question->question_text,
                    'highlight_text' => $question->highlight_text,
                    'question_reading' => $question->question_reading,
                    'show_question_reading' => $question->show_question_reading ?? false,
                    'correct_answer' => $question->correct_answer,
                    'correct_answer_reading' => $question->correct_answer_reading,
                    'options' => $question->options ?? [],
                    'option_readings' => $question->option_readings ?? [],
                    'explanation' => $question->explanation,
                    'explanation_reading' => $question->explanation_reading,
                    'audio_url' => $question->audio_url,
                    'order' => $question->order,
                    'points' => (int) ($question->points ?? 1),
                    'attempts_count' => (int) $question->attempts_count,
                    'correct_count' => (int) $question->correct_count,
                    'correct_rate' => $question->attempts_count > 0
                        ? round(($question->correct_count / $question->attempts_count) * 100, 1)
                        : null,
                ]),
            'flashcardWorkspace' => $flashcardWorkspace,
        ]);
    }

    public function updateQuestions(Request $request, Kuis $quiz, SoalKuisService $questions)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);

        $validated = $request->validate([
            'time_limit' => ['nullable', 'integer', 'min:0', 'max:1440'],
            'passing_score' => ['nullable', 'integer', 'min:1', 'max:100'],
            'shuffle_questions' => ['sometimes', 'boolean'],
            'shuffle_options' => ['sometimes', 'boolean'],
            'max_attempts' => ['nullable', 'integer', 'min:1', 'max:100'],
            'explanation_display' => ['sometimes', Rule::in(['after_answer', 'after_finish', 'never'])],
            'deleted_question_ids' => ['sometimes', 'array'],
            'deleted_question_ids.*' => ['integer'],
            'questions' => 'present|array',
            'questions.*.id' => 'nullable|integer',
            'questions.*.type' => ['required', Rule::in(['multiple_choice', 'fill_blank', 'listening'])],
            'questions.*.stage' => ['nullable', Rule::in(['word_to_reading', 'sentence_kanji', 'word_to_meaning', 'meaning_to_word', 'reading_to_word', 'transformation', 'sentence_builder', 'context_choice'])],
            'questions.*.source_type' => ['nullable', Rule::in(['vocabulary', 'flashcard'])],
            'questions.*.source_id' => 'nullable|integer|min:1',
            'questions.*.generation_mode' => 'nullable|string|max:50',
            'questions.*.content_type' => ['nullable', Rule::in(['kanji', 'kosakata', 'bunpo'])],
            'questions.*.question_text' => 'required|string|max:5000',
            'questions.*.highlight_text' => 'nullable|string|max:500',
            'questions.*.question_reading' => 'nullable|string|max:5000',
            'questions.*.show_question_reading' => 'sometimes|boolean',
            'questions.*.correct_answer' => 'required|string|max:1000',
            'questions.*.correct_answer_reading' => 'nullable|string|max:1000',
            'questions.*.options' => 'nullable|array',
            'questions.*.option_readings' => 'nullable|array',
            'questions.*.option_readings.*' => 'nullable|string|max:1000',
            'questions.*.explanation' => 'nullable|string|max:5000',
            'questions.*.explanation_reading' => 'nullable|string|max:5000',
            'questions.*.audio_url' => 'nullable|string|max:2048',
            'questions.*.points' => ['nullable', 'integer', 'min:1', 'max:1000'],
        ]);

        DB::transaction(function () use ($quiz, $validated, $questions) {
            $quiz->update([
                'time_limit' => $validated['time_limit'] ?? null,
                'passing_score' => $validated['passing_score'] ?? ($quiz->passing_score ?? 70),
                'shuffle_questions' => array_key_exists('shuffle_questions', $validated)
                    ? (bool) $validated['shuffle_questions']
                    : (bool) ($quiz->shuffle_questions ?? false),
                'shuffle_options' => array_key_exists('shuffle_options', $validated)
                    ? (bool) $validated['shuffle_options']
                    : (bool) ($quiz->shuffle_options ?? false),
                'max_attempts' => array_key_exists('max_attempts', $validated)
                    ? ($validated['max_attempts'] ?: null)
                    : $quiz->max_attempts,
                'explanation_display' => $validated['explanation_display'] ?? ($quiz->explanation_display ?: 'after_answer'),
            ]);

            $questions->syncQuestions($quiz, $validated);
        });

        return redirect()->back()->with('success', 'Soal kuis berhasil disimpan');
    }

    public function importQuestions(
        Request $request,
        Kuis $quiz,
        ImportSpreadsheetService $spreadsheets,
        SoalKuisService $questions
    ) {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);

        $validated = $request->validate([
            'import_file' => ['required', 'file', 'max:2048'],
        ]);

        $file = $validated['import_file'];
        $extension = strtolower($file->getClientOriginalExtension());

        if (! in_array($extension, ['csv', 'txt', 'xlsx'], true)) {
            return redirect()->back()->withErrors(['import_file' => 'Format import harus CSV atau XLSX.']);
        }

        $rows = $spreadsheets->rows($file->getRealPath(), $extension);

        if (empty($rows)) {
            return redirect()->back()->withErrors(['import_file' => 'Tidak ada baris soal yang dapat diimport atau header tidak valid.']);
        }

        $created = $questions->importRows($quiz, $rows);

        if ($created === 0) {
            return redirect()->back()->withErrors(['import_file' => 'Tidak ada soal valid. Pastikan kolom question_text dan correct_answer terisi.']);
        }

        return redirect()->back()->with('success', "{$created} soal berhasil diimport.");
    }

    public function previewImportQuestions(
        Request $request,
        Kuis $quiz,
        ImportSpreadsheetService $spreadsheets,
        SoalKuisService $questions
    ) {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);

        $validated = $request->validate([
            'import_file' => ['required', 'file', 'max:2048'],
        ]);

        $file = $validated['import_file'];
        $extension = strtolower($file->getClientOriginalExtension());

        if (! in_array($extension, ['csv', 'txt', 'xlsx'], true)) {
            return response()->json([
                'message' => 'Format import harus CSV atau XLSX.',
            ], 422);
        }

        $rows = $spreadsheets->rows($file->getRealPath(), $extension);

        if (empty($rows)) {
            return response()->json([
                'message' => 'Tidak ada baris soal yang dapat diimport atau header tidak valid.',
            ], 422);
        }

        return response()->json($questions->previewRows($quiz, $rows));
    }

    public function downloadImportTemplate(
        Request $request,
        Kuis $quiz,
        string $format,
        TemplateExcelService $templates,
        SoalKuisService $questions
    ) {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);

        $format = strtolower($format);

        if (! in_array($format, ['csv', 'xlsx'], true)) {
            abort(404);
        }

        $headers = $questions->importHeaders();
        $rows = $questions->templateRows($quiz);
        $filename = 'toku-up-quiz-import-template-v1.'.$format;

        if ($format === 'csv') {
            return $templates->csvResponse($headers, $rows, $filename);
        }

        $path = $templates->xlsxPath($headers, $rows, 'Kuis Import', 'toku_up_quiz_template_');

        return response()
            ->download($path, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ])
            ->deleteFileAfterSend(true);
    }

    public function generateVocabularyQuestions(Request $request, Kuis $quiz, SoalKuisService $questions, QuizGeneratorManager $generator)
    {
        $validated = $this->validateVocabularyGenerator($request, $quiz);

        $draft = $generator->generate('vocab', ['_quiz' => $quiz, 'level' => $validated['jlpt_level'] ?? 'all', 'input' => $validated], ['count' => $validated['count']]);
        $created = $questions->storeGeneratedQuestions($quiz, QuizGeneratorDraft::vocabularyQuestions($draft));

        return redirect()->back()->with('success', "{$created} soal berhasil dibuat dari bank konten.");
    }

    public function generateTypeOneQuestions(Request $request, Kuis $quiz)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
        $validated = $request->validate([
            'flashcard_id' => ['nullable', 'integer'],
        ]);

        if (! $quiz->module_day_id) {
            throw ValidationException::withMessages([
                'generate' => 'Kuis belum terhubung ke Hari (Day) tertentu.',
            ]);
        }

        $dayCards = Flashcard::query()
            ->with('vocabulary:id,word,reading,content_type')
            ->whereHas('set', fn ($q) => $q->where('module_day_id', $quiz->module_day_id))
            ->orderBy('order')
            ->orderBy('id')
            ->get();

        $targetCards = ! empty($validated['flashcard_id'])
            ? $dayCards->where('id', (int) $validated['flashcard_id'])->values()
            : $dayCards;

        if ($targetCards->isEmpty()) {
            throw ValidationException::withMessages([
                'generate' => 'Kartu flashcard pada Day ini tidak ditemukan.',
            ]);
        }

        $quiz->load('questions');
        $existingLinks = MojiGoiSessionService::resolveCardLinks($quiz->questions, $dayCards);
        $cardsWithTypeOne = collect($existingLinks)
            ->filter(fn (array $link) => ($link['question_kind'] ?? null) === MojiGoiSessionService::KIND_READING)
            ->pluck('flashcard_id')
            ->filter()
            ->unique()
            ->all();

        $readingPool = $dayCards
            ->map(fn (Flashcard $card) => trim((string) ($card->vocabulary?->reading ?: $card->reading)))
            ->filter()
            ->unique()
            ->values();

        if ($readingPool->count() < 4) {
            $moduleReadings = Kosakata::query()
                ->where(function ($q) use ($quiz) {
                    $q->where('module_id', $quiz->module_id)
                        ->orWhereNull('module_id');
                })
                ->whereNotNull('reading')
                ->where('reading', '!=', '')
                ->limit(40)
                ->pluck('reading')
                ->map(fn ($r) => trim((string) $r))
                ->filter()
                ->unique();

            $readingPool = $readingPool->concat($moduleReadings)->unique()->values();
        }

        $created = DB::transaction(function () use ($quiz, $targetCards, $cardsWithTypeOne, $readingPool) {
            $nextOrder = ((int) $quiz->questions()->max('order')) + 1;
            $count = 0;

            foreach ($targetCards as $card) {
                if (in_array($card->id, $cardsWithTypeOne, true)) {
                    continue;
                }

                $word = trim((string) ($card->vocabulary?->word ?: $card->front_text));
                $reading = trim((string) ($card->vocabulary?->reading ?: $card->reading));
                if ($word === '' || $reading === '') {
                    continue;
                }

                $distractors = $readingPool
                    ->reject(fn (string $candidate) => $candidate === $reading)
                    ->shuffle()
                    ->take(3)
                    ->values();

                if ($distractors->count() < 3) {
                    foreach (['あいう', 'かきく', 'さしす', 'たちつ'] as $fallback) {
                        if ($fallback !== $reading && ! $distractors->contains($fallback)) {
                            $distractors->push($fallback);
                        }
                        if ($distractors->count() >= 3) {
                            break;
                        }
                    }
                }

                $options = collect([$reading])->concat($distractors->take(3))->shuffle()->values()->all();
                $contentType = ($card->vocabulary?->content_type === 'kanji') ? 'kanji' : 'kosakata';

                $quiz->questions()->create([
                    'type' => 'multiple_choice',
                    'stage' => 'word_to_reading',
                    'generation_mode' => 'word_to_reading',
                    'source_type' => 'flashcard',
                    'source_id' => $card->id,
                    'content_type' => $contentType,
                    'question_text' => "Pilih cara baca yang benar untuk {$word}",
                    'highlight_text' => $word,
                    'question_reading' => null,
                    'show_question_reading' => false,
                    'correct_answer' => $reading,
                    'options' => $options,
                    'option_readings' => [],
                    'order' => $nextOrder++,
                    'points' => 1,
                ]);
                $count++;
            }

            return $count;
        });

        if ($created === 0) {
            return redirect()->back()->with('info', 'Semua kartu yang memiliki cara baca sudah mempunyai soal Tipe 1.');
        }

        return redirect()->back()->with('success', "{$created} soal Tipe 1 (Cara Baca) berhasil dibuat.");
    }

    public function previewVocabularyQuestions(Request $request, Kuis $quiz, SoalKuisService $questions, QuizGeneratorManager $generator)
    {
        $validated = $this->validateVocabularyGenerator($request, $quiz);
        $draft = $generator->generate('vocab', ['_quiz' => $quiz, 'level' => $validated['jlpt_level'] ?? 'all', 'input' => $validated], ['count' => $validated['count']]);

        return response()->json(['count' => count($draft['questions']), 'vocabulary_ids' => array_column(array_column($draft['questions'], 'source'), 'id'), 'questions' => QuizGeneratorDraft::vocabularyQuestions($draft)]);
    }

    private function validateVocabularyGenerator(Request $request, Kuis $quiz): array
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
        $validated = $request->validate([
            'jlpt_level' => ['nullable', 'string', 'max:8'],
            'category' => ['nullable', 'string', 'max:100'],
            'count' => ['required', 'integer', 'min:1', 'max:50'],
            'mode' => ['required', Rule::in(['word_to_meaning', 'meaning_to_word', 'reading_to_word', 'word_to_reading'])],
            'status' => ['required', Rule::in(['published', 'draft', 'all'])],
            'content_type' => ['nullable', Rule::in([...Kosakata::contentTypes(), 'all'])],
            'vocabulary_ids' => ['nullable', 'array', 'max:50'],
            'vocabulary_ids.*' => [
                'integer',
                Rule::exists('vocabulary_bank', 'id')->where(
                    fn ($query) => $query
                        ->whereNull('module_id')
                        ->orWhere('module_id', $quiz->module_id)
                ),
            ],
        ]);

        $validated['module_id'] = $quiz->module_id;

        return $validated;
    }

    private function kirimNotifikasiKuisTerbit(Kuis $quiz, NotifikasiPenggunaService $notifikasi): void
    {
        $quiz->loadMissing('module.programPembelajaran');

        if (! $quiz->module) {
            return;
        }

        $url = $quiz->module->programPembelajaran
            ? route('user.modul.program', $quiz->module->programPembelajaran->slug)
            : route('user.kelas.index');

        $notifikasi->kirimKePenggunaYangBisaAksesModul(
            $quiz->module,
            'new_quiz',
            'Kuis baru tersedia',
            "Kuis untuk {$quiz->module->title} sudah bisa dikerjakan.",
            $url,
            ['quiz_id' => $quiz->id, 'module_id' => $quiz->module_id]
        );
    }
}
