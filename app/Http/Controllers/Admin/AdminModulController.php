<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ModulRequest;
use App\Models\CurriculumTrack;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\ProgramPembelajaran;
use App\Services\ExamAccessService;
use App\Services\KloterBelajarService;
use App\Services\NotifikasiPenggunaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AdminModulController extends Controller
{
    public function __construct(private readonly KloterBelajarService $kloterService) {}

    public function programsIndex(Request $request)
    {
        $query = ProgramPembelajaran::with(['level', 'curriculumTrack'])
            ->withCount([
                'modules' => fn ($query) => $query->where('status', 'published'),
                'kloterBelajar',
                'liveClassSessions',
                'paymentPlans' => fn ($q) => $q->nonTechnical(),
                'subscriptions', 'transactions', 'accessKeys',
            ])
            ->orderBy('sort_order')
            ->orderBy('id');
        $this->kloterService->batasiProgramDikelola($query, $request->user());

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($query) use ($search) {
                $query->where('title', 'like', "%{$search}%")
                    ->orWhere('instructor_name', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('type') && in_array($request->type, ['mandiri', 'mentor'], true)) {
            $query->where('learning_type', $request->type);
        }

        $programs = $query->paginate(12)->through(function ($program) {
            $isMentor = $program->isMentor();
            $lockReason = $program->learningTypeLockReason();

            return [
                ...$program->toArray(),
                'is_mentor' => $isMentor,
                'can_change_learning_type' => $lockReason === null,
                'learning_type_lock_reason' => $lockReason,
                'learning_type' => $isMentor ? 'mentor' : 'mandiri',
                'learning_type_label' => $isMentor ? 'Kelas Mentor (Bimbingan Guru)' : 'Kelas Mandiri (Self-Paced)',
                'kloters_count' => (int) $program->kloter_belajar_count,
            ];
        })->withQueryString();

        return Inertia::render('Admin/ModulMateri/ManajemenKelas', [
            'programs' => $programs,
            'tracks' => CurriculumTrack::where('status', 'active')->orderBy('sort_order')->get(['id', 'code', 'name']),
            'levels' => LevelPembelajaran::with('curriculumTrack:id,code,name')->orderBy('stage')->get(),
            'filters' => $request->only('search', 'status', 'type'),
        ]);
    }

    public function storeProgram(Request $request)
    {
        abort_unless($request->user()->isAdminGlobal(), 403, 'Hanya Admin Global yang dapat membuat kelas.');
        $validated = $this->prepareProgramInput($request);
        $validated['slug'] = $this->uniqueProgramSlug($validated['title']);

        ProgramPembelajaran::create($validated);

        return redirect()->back()->with('success', 'Kelas berhasil dibuat.');
    }

    public function updateProgram(Request $request, ProgramPembelajaran $program)
    {
        abort_unless($request->user()->isAdminGlobal(), 403, 'Hanya Admin Global yang dapat mengubah informasi kelas.');
        $previousThumbnailUrl = $program->thumbnail_url;
        DB::transaction(function () use ($request, $program) {
            $locked = ProgramPembelajaran::whereKey($program->id)->lockForUpdate()->firstOrFail();
            $validated = $this->prepareProgramInput($request, $locked);
            $locked->update($validated);
            $program->setRawAttributes($locked->getAttributes(), true);
        });

        if ($previousThumbnailUrl !== $program->thumbnail_url) {
            $this->deleteManagedThumbnail($previousThumbnailUrl);
        }

        return redirect()->back()->with('success', 'Kelas berhasil diperbarui.');
    }

    public function destroyProgram(Request $request, ProgramPembelajaran $program)
    {
        abort_unless($request->user()->isAdminGlobal(), 403, 'Hanya Admin Global yang dapat menghapus kelas.');

        if ($program->modules()->exists()) {
            return redirect()->back()->with('error', 'Kelas tidak dapat dihapus karena masih memiliki modul materi terkait.');
        }

        if ($program->kloterBelajar()->exists()) {
            return redirect()->back()->with('error', 'Kelas tidak dapat dihapus karena masih terhubung dengan kloter belajar.');
        }

        if ($program->paymentPlans()->exists() || $program->subscriptions()->exists()) {
            return redirect()->back()->with('error', 'Kelas tidak dapat dihapus karena masih memiliki paket pembayaran atau langganan.');
        }

        $thumbnailUrl = $program->thumbnail_url;
        try {
            $program->delete();
        } catch (\Throwable $e) {
            report($e);

            return redirect()->back()->with('error', 'Gagal menghapus kelas karena terdapat data transaksi atau paket terkait.');
        }

        $this->deleteManagedThumbnail($thumbnailUrl);

        return redirect()->back()->with('success', 'Kelas berhasil dihapus.');
    }

    public function index(Request $request)
    {
        $focus = in_array($request->string('focus')->toString(), ['roadmap', 'flashcard', 'presentation'], true)
            ? $request->string('focus')->toString()
            : 'roadmap';

        $availableProgramsQuery = ProgramPembelajaran::with(['level', 'curriculumTrack'])
            ->withCount(['modules', 'kloterBelajar'])
            ->orderBy('sort_order')
            ->orderBy('id');
        $this->kloterService->batasiProgramDikelola($availableProgramsQuery, $request->user());
        $availablePrograms = $availableProgramsQuery->get()->map(function ($p) {
            $isMentor = $p->isMentor();

            return [
                ...$p->toArray(),
                'is_mentor' => $isMentor,
                'learning_type' => $isMentor ? 'mentor' : 'mandiri',
                'learning_type_label' => $isMentor ? 'Kelas Mentor (Bimbingan Guru)' : 'Kelas Mandiri (Self-Paced)',
                'kloters_count' => (int) $p->kloter_belajar_count,
            ];
        });

        if (! $request->filled('program_id') || $request->program_id === 'all') {
            if ($availablePrograms->isNotEmpty()) {
                return redirect()->route('admin.modules.index', [
                    'program_id' => $availablePrograms->first()['id'],
                    'focus' => $focus,
                ]);
            }

            return redirect()->route('admin.programs.index')->with('warning', 'Silakan buat kelas terlebih dahulu.');
        }

        $this->kloterService->abortJikaProgramDiLuarCakupan($request->user(), $request->integer('program_id'));

        $examOptions = app(ExamAccessService::class)
            ->selectableExamsQuery($request->user(), $request->integer('program_id'))
            ->with('level:id,level_name')
            ->orderBy('title')->get(['id', 'slug', 'title', 'category', 'ssw_field', 'level_id', 'type']);
        $selectableExamIds = $examOptions->modelKeys();

        $query = Modul::with([
            'level',
            'programPembelajaran',
            'presentationDecks' => fn ($resourceQuery) => $resourceQuery
                ->whereIn('week_slot', ['opening', 'after_day', 'closing'])
                ->select(['id', 'module_id', 'module_day_id', 'week_slot', 'sort_order', 'title', 'status'])
                ->with('day:id,module_id,day_number,title')
                ->withCount('slides'),
            'days' => fn ($dayQuery) => $dayQuery
                ->select([
                    'id',
                    'module_id',
                    'day_number',
                    'title',
                    'description',
                    'status',
                    'checkpoint_quiz_id',
                    'exam_id',
                    'kotoba_intro_title',
                    'kotoba_intro_body',
                    'handwriting_enabled',
                    'handwriting_mode',
                ])
                ->withCount('vocabulary')
                ->with([
                    'exam' => fn ($query) => $query
                        ->select(['id', 'slug', 'title', 'category', 'ssw_field', 'level_id', 'type', 'access_type', 'status'])
                        ->with('level:id,level_name'),
                    'flashcardSets' => fn ($resourceQuery) => $resourceQuery
                        ->select(['id', 'module_id', 'module_day_id', 'title', 'status'])
                        ->withCount('flashcards'),
                    'quizzes' => fn ($resourceQuery) => $resourceQuery
                        ->select(['id', 'module_id', 'module_day_id', 'type', 'passing_score', 'status'])
                        ->with([
                            'grammarLesson:id,quiz_id,pattern,title',
                            'dokkaiPassage' => fn ($passageQuery) => $passageQuery
                                ->select(['id', 'quiz_id', 'title', 'jlpt_level'])
                                ->withCount('questions'),
                        ])
                        ->withCount('questions'),
                    'presentationDecks' => fn ($resourceQuery) => $resourceQuery
                        ->select(['id', 'module_id', 'module_day_id', 'title', 'status'])
                        ->withCount('slides'),
                ])
                ->orderBy('day_number'),
        ])
            ->withCount([
                'days',
                'flashcardSets',
                'quizzes as standard_quizzes_count' => fn ($quizQuery) => $quizQuery->whereNotIn('type', ['grammar', 'dokkai']),
                'presentationDecks',
            ])
            ->orderBy('program_pembelajaran_id')
            ->orderBy('level_id')
            ->orderBy('week_number');

        if ($request->user()->isMentor()) {
            $query->whereIn('program_pembelajaran_id', $this->kloterService->programIdsDikelola($request->user()));
        }

        if ($request->filled('search')) {
            $query->where('title', 'like', '%'.$request->search.'%');
        }

        $query->where('program_pembelajaran_id', $request->integer('program_id'));

        $modules = $query->paginate(10)->through(fn ($module) => [
            'id' => $module->id,
            'title' => $module->title,
            'description' => $module->description,
            'week_number' => $module->week_number,
            'status' => $module->status ?? 'published',
            'level' => $module->level,
            'program' => $module->programPembelajaran,
            'lesson_count' => 0,
            'day_count' => $module->days_count,
            'days_count' => $module->days_count,
            'flashcard_count' => $module->flashcard_sets_count,
            'quiz_count' => $module->standard_quizzes_count,
            'presentation_count' => $module->presentation_decks_count,
            'is_ready' => $module->flashcard_sets_count > 0 && $module->standard_quizzes_count > 0,
            'weekly_presentations' => $module->presentationDecks
                ->map(fn ($deck) => $this->presentationPayload($deck))
                ->values(),
            'weekly_exams' => [],
            'days' => $module->days->map(function ($day) use ($selectableExamIds) {
                $publishedFlashcardCount = $day->flashcardSets
                    ->where('status', 'published')
                    ->sum('flashcards_count');
                $checkpointQuiz = $day->quizzes->firstWhere('id', $day->checkpoint_quiz_id);
                $hasValidCheckpoint = $checkpointQuiz?->status === 'published'
                    && $checkpointQuiz->questions_count > 0;
                $completionMethod = $hasValidCheckpoint
                    ? 'checkpoint'
                    : ($publishedFlashcardCount > 0 ? 'flashcard' : null);

                return [
                    'id' => $day->id,
                    'day_number' => $day->day_number,
                    'title' => $day->title,
                    'description' => $day->description,
                    'status' => $day->status,
                    'checkpoint_quiz_id' => $day->checkpoint_quiz_id,
                    'kotoba_intro_title' => $day->kotoba_intro_title,
                    'kotoba_intro_body' => $day->kotoba_intro_body,
                    'handwriting_enabled' => (bool) $day->handwriting_enabled,
                    'handwriting_mode' => $day->handwriting_mode ?: 'guided_then_blank',
                    'exam_id' => $day->exam_id,
                    'exam' => $day->exam ? [
                        'id' => $day->exam->id,
                        'slug' => $day->exam->slug,
                        'title' => $day->exam->title,
                        'category' => $day->exam->category,
                        'ssw_field' => $day->exam->ssw_field,
                        'level' => $day->exam->level?->level_name,
                        'type' => $day->exam->type,
                        'access_type' => $day->exam->access_type,
                        'status' => $day->exam->status,
                        'is_available' => in_array($day->exam_id, $selectableExamIds, true),
                    ] : null,
                    'completion_method' => $completionMethod,
                    'is_ready' => $completionMethod !== null,
                    'vocabulary_count' => $day->vocabulary_count,
                    'flashcard_sets' => $day->flashcardSets->map(fn ($set) => [
                        'id' => $set->id,
                        'title' => $set->title,
                        'status' => $set->status,
                        'item_count' => $set->flashcards_count,
                    ]),
                    'quizzes' => $day->quizzes->whereNotIn('type', ['grammar', 'dokkai'])->map(fn ($quiz) => [
                        'id' => $quiz->id,
                        'title' => 'Kuis #'.$quiz->id,
                        'type' => $quiz->type,
                        'status' => $quiz->status,
                        'passing_score' => $quiz->passing_score,
                        'item_count' => $quiz->questions_count,
                    ])->values(),
                    'grammar_lesson_count' => $day->quizzes->where('type', 'grammar')->count(),
                    'grammar_quizzes' => $day->quizzes->where('type', 'grammar')->map(fn ($quiz) => [
                        'id' => $quiz->id,
                        'status' => $quiz->status,
                        'pattern' => $quiz->grammarLesson?->pattern,
                        'title' => $quiz->grammarLesson?->title,
                        'item_count' => $quiz->questions_count,
                    ])->values(),
                    'dokkai_lesson_count' => $day->quizzes->where('type', 'dokkai')->count(),
                    'dokkai_quizzes' => $day->quizzes->where('type', 'dokkai')->map(fn ($quiz) => [
                        'id' => $quiz->id,
                        'status' => $quiz->status,
                        'title' => $quiz->dokkaiPassage?->title,
                        'jlpt_level' => $quiz->dokkaiPassage?->jlpt_level,
                        'item_count' => $quiz->dokkaiPassage?->questions_count ?? 0,
                    ])->values(),
                    'presentation_decks' => $day->presentationDecks->map(fn ($deck) => [
                        'id' => $deck->id,
                        'title' => $deck->title,
                        'status' => $deck->status,
                        'item_count' => $deck->slides_count,
                    ]),
                ];
            }),
        ]);

        return Inertia::render('Admin/ModulMateri/ManajemenModulMateri', [
            'modules' => $modules,
            'exam_options' => $examOptions->map(fn ($exam) => [
                'id' => $exam->id,
                'title' => $exam->title,
                'category' => $exam->category,
                'ssw_field' => $exam->ssw_field,
                'level' => $exam->level?->level_name,
            ])->values(),
            'levels' => LevelPembelajaran::orderBy('stage')->get(),
            'programs' => $availablePrograms,
            'filters' => [
                ...$request->only('search', 'program_id', 'week_id', 'day_id'),
                'focus' => $focus,
            ],
        ]);
    }

    private function presentationPayload($deck): ?array
    {
        if (! $deck) {
            return null;
        }

        return [
            'id' => $deck->id,
            'title' => $deck->title,
            'week_slot' => $deck->week_slot,
            'sort_order' => $deck->sort_order,
            'day' => $deck->day ? [
                'id' => $deck->day->id,
                'day_number' => $deck->day->day_number,
                'title' => $deck->day->title,
            ] : null,
            'status' => $deck->status,
            'item_count' => $deck->slides_count,
        ];
    }

    public function store(ModulRequest $request, NotifikasiPenggunaService $notifikasi)
    {
        $this->kloterService->abortJikaProgramDiLuarCakupan($request->user(), $request->integer('program_pembelajaran_id'));
        $module = Modul::create($request->validated());

        if ($module->status === 'published') {
            $this->kirimNotifikasiModulTerbit($module, $notifikasi, 'new_module');
        }

        return redirect()->back()->with('success', 'Modul berhasil dibuat');
    }

    public function update(ModulRequest $request, Modul $module, NotifikasiPenggunaService $notifikasi)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $module->id);
        $this->kloterService->abortJikaProgramDiLuarCakupan($request->user(), $request->integer('program_pembelajaran_id'));
        $oldStatus = $module->status;
        $module->update($request->validated());

        if ($oldStatus !== 'published' && $module->status === 'published') {
            $this->kirimNotifikasiModulTerbit($module, $notifikasi, 'new_module');
        }

        return redirect()->back()->with('success', 'Modul berhasil diperbarui');
    }

    public function destroy(Request $request, Modul $module)
    {
        $this->kloterService->abortJikaModulDiLuarCakupan($request->user(), (int) $module->id);

        $flashcardCount = $module->flashcardSets()->count();
        $quizCount = $module->quizzes()->count();

        if ($flashcardCount > 0 || $quizCount > 0) {
            return redirect()->back()->with('error', 'Modul tidak dapat dihapus karena masih memiliki konten terkait.');
        }

        try {
            $module->delete();

            return redirect()->back()->with('success', 'Modul berhasil dihapus');
        } catch (\Throwable $e) {
            return redirect()->back()->with('error', 'Gagal menghapus modul: data masih berelasi dengan aktivitas atau bank konten.');
        }
    }

    private function prepareProgramInput(Request $request, ?ProgramPembelajaran $program = null): array
    {
        if ($request->input('level_id') === '' || $request->input('level_id') === '0') {
            $request->merge(['level_id' => null]);
        }

        $track = CurriculumTrack::whereKey($request->integer('curriculum_track_id'))->first();

        $validated = $request->validate([
            'curriculum_track_id' => ['required', 'exists:curriculum_tracks,id'],
            'learning_type' => [$program ? 'sometimes' : 'required', 'required', Rule::in(['mandiri', 'mentor'])],
            'level_id' => [
                Rule::requiredIf($track?->code === 'jlpt'),
                'nullable',
                Rule::exists('levels', 'id')->where(
                    fn ($query) => $query->where('curriculum_track_id', $request->integer('curriculum_track_id'))
                ),
            ],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'instructor_name' => ['nullable', 'string', 'max:255'],
            'thumbnail_url' => ['nullable', 'string', 'max:2048'],
            'thumbnail_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'status' => ['required', Rule::in(['draft', 'published'])],
            'sort_order' => ['required', 'integer', 'min:1'],
        ]);

        if ($program && isset($validated['learning_type']) && $validated['learning_type'] !== $program->learning_type
            && ($reason = $program->learningTypeLockReason(true))) {
            throw ValidationException::withMessages(['learning_type' => $reason]);
        }

        if ($request->hasFile('thumbnail_file')) {
            $thumbnailPath = $request->file('thumbnail_file')->store('kelas-thumbnails', 'public');
            $validated['thumbnail_url'] = '/storage/'.ltrim($thumbnailPath, '/');
        } elseif (array_key_exists('thumbnail_url', $validated)) {
            $validated['thumbnail_url'] = ProgramPembelajaran::normalizeThumbnailUrl($validated['thumbnail_url']);
        }

        unset($validated['thumbnail_file']);

        return $validated;
    }

    private function deleteManagedThumbnail(?string $thumbnailUrl): void
    {
        if (! $thumbnailUrl) {
            return;
        }

        $path = ltrim(Str::after($thumbnailUrl, '/storage/'), '/');

        if ($path !== ltrim($thumbnailUrl, '/') && str_starts_with($path, 'kelas-thumbnails/')) {
            Storage::disk('public')->delete($path);
        }
    }

    private function uniqueProgramSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'kelas';
        $slug = $base;
        $counter = 2;

        while (ProgramPembelajaran::where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    private function kirimNotifikasiModulTerbit(Modul $module, NotifikasiPenggunaService $notifikasi, string $jenis): void
    {
        $module->loadMissing('programPembelajaran');

        $url = $module->programPembelajaran
            ? route('user.modul.program', $module->programPembelajaran->slug)
            : route('user.kelas.index');

        $notifikasi->kirimKePenggunaYangBisaAksesModul(
            $module,
            $jenis,
            'Modul baru tersedia',
            "Week {$module->week_number}: {$module->title} sudah bisa dipelajari.",
            $url,
            ['module_id' => $module->id]
        );
    }
}
