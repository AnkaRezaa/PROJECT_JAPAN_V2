<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\HariModul;
use App\Models\Kuis;
use App\Models\ProgramPembelajaran;
use App\Services\ImportKuisGrammarService;
use App\Services\ImportSpreadsheetService;
use App\Services\KloterBelajarService;
use App\Services\KuisGrammarService;
use App\Services\QuizGenerator\QuizGeneratorDraft;
use App\Services\QuizGenerator\QuizGeneratorManager;
use App\Services\TemplateExcelService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminGrammarQuizController extends Controller
{
    public function __construct(
        private readonly KloterBelajarService $kloter,
        private readonly KuisGrammarService $grammar
    ) {}

    public function index(Request $request, HariModul $moduleDay)
    {
        $this->authorizeDay($request, $moduleDay);

        return response()->json([
            'lessons' => $moduleDay->quizzes()
                ->where('type', 'grammar')
                ->with(['grammarLesson', 'questions'])
                ->withExists('attempts')
                ->get()
                ->map(fn (Kuis $quiz) => $this->adminPayload($quiz)),
        ]);
    }

    public function show(Request $request, Kuis $quiz)
    {
        $this->authorizeQuiz($request, $quiz);

        return response()->json(['lesson' => $this->adminPayload($quiz)]);
    }

    public function store(Request $request, HariModul $moduleDay)
    {
        $this->authorizeDay($request, $moduleDay);
        $validated = $this->validatePayload($request);

        $quiz = DB::transaction(function () use ($moduleDay, $validated) {
            $quiz = Kuis::create([
                'module_id' => $moduleDay->module_id,
                'module_day_id' => $moduleDay->id,
                'type' => 'grammar',
                'time_limit' => $validated['time_limit'] ?? null,
                'passing_score' => $validated['passing_score'] ?? 70,
                'status' => 'draft',
            ]);

            return $this->grammar->sync($quiz, $validated);
        });

        return response()->json([
            'message' => 'Draf Grammar berhasil disimpan.',
            'lesson' => $this->adminPayload($quiz),
        ], 201);
    }

    public function update(Request $request, Kuis $quiz)
    {
        $this->authorizeQuiz($request, $quiz);
        $validated = $this->validatePayload($request, $quiz);
        $quiz = $this->grammar->sync($quiz, $validated);

        return response()->json([
            'message' => 'Draf Grammar berhasil diperbarui.',
            'lesson' => $this->adminPayload($quiz),
        ]);
    }

    public function updateStatus(Request $request, Kuis $quiz)
    {
        $this->authorizeQuiz($request, $quiz);
        $validated = $request->validate(['status' => ['required', Rule::in(['draft', 'published'])]]);

        if ($validated['status'] === 'published') {
            $this->grammar->assertPublishable($quiz);
        }

        $quiz->update(['status' => $validated['status']]);

        return response()->json([
            'message' => $validated['status'] === 'published'
                ? 'Lesson Grammar berhasil diterbitkan.'
                : 'Lesson Grammar dikembalikan menjadi draf.',
            'status' => $quiz->status,
            ...$this->deleteMetadata($quiz),
        ]);
    }

    public function destroy(Request $request, Kuis $quiz)
    {
        $this->authorizeQuiz($request, $quiz);
        DB::transaction(function () use ($quiz) {
            $locked = Kuis::whereKey($quiz->id)->lockForUpdate()->firstOrFail();
            if ($locked->attempts()->exists()) {
                throw ValidationException::withMessages([
                    'lesson' => $this->deleteBlockReason($locked),
                ]);
            }
            $locked->delete();
        });

        return response()->json(['message' => 'Lesson Grammar berhasil dihapus.']);
    }

    private function adminPayload(Kuis $quiz): array
    {
        return [...$this->grammar->payload($quiz, true), ...$this->deleteMetadata($quiz)];
    }

    private function deleteMetadata(Kuis $quiz): array
    {
        $hasAttempts = $quiz->attempts_exists ?? $quiz->attempts()->exists();

        return ['can_delete' => ! $hasAttempts, 'delete_block_reason' => $hasAttempts ? $this->deleteBlockReason($quiz) : null];
    }

    private function deleteBlockReason(Kuis $quiz): string
    {
        return $quiz->status === 'draft'
            ? 'Lesson draf sudah tersembunyi. Riwayat siswa tetap disimpan.'
            : 'Lesson memiliki riwayat pengerjaan. Ubah menjadi draf untuk menyembunyikannya.';
    }

    public function generateDraft(Request $request, QuizGeneratorManager $generator)
    {
        if (empty(trim($request->input('lesson.pattern', '')))) {
            return response()->json([
                'message' => 'Pola Grammar wajib diisi terlebih dahulu sebelum membuat soal.',
            ], 422);
        }

        $validated = $request->validate([
            'lesson' => ['required', 'array'],
            'lesson.pattern' => ['required', 'string', 'max:255'],
            'lesson.title' => ['nullable', 'string', 'max:255'],
            'lesson.meaning' => ['nullable', 'string', 'max:5000'],
            'lesson.formula' => ['nullable', 'string', 'max:5000'],
            'lesson.explanation' => ['nullable', 'string', 'max:10000'],
            'lesson.level' => ['nullable', 'string', 'max:30'],
            'lesson.examples' => ['nullable', 'array', 'max:20'],
            'lesson.examples.*' => ['required', 'array'],
            'lesson.examples.*.japanese' => ['nullable', 'string', 'max:5000'],
            'lesson.examples.*.reading' => ['nullable', 'string', 'max:5000'],
            'lesson.examples.*.translation' => ['nullable', 'string', 'max:5000'],
            'settings' => ['nullable', 'array'],
            'settings.counts' => ['nullable', 'array'],
            'settings.counts.transformation' => ['nullable', 'integer', 'min:1', 'max:20'],
            'settings.counts.sentence_builder' => ['nullable', 'integer', 'min:1', 'max:20'],
            'settings.counts.context_choice' => ['nullable', 'integer', 'min:1', 'max:20'],
            'settings.useDistractors' => ['nullable', 'boolean'],
            'settings.difficulty' => ['nullable', 'string', 'in:easy,medium,hard,mixed'],
            'settings.autoMeaning' => ['nullable', 'boolean'],
            'settings.target_form' => ['nullable', 'string', 'in:auto,te,ba,nai,ta,dict,stem,potential,passive,causative'],
        ], [
            'lesson.pattern.required' => 'Pola Grammar wajib diisi terlebih dahulu sebelum membuat soal.',
        ], [
            'lesson.pattern' => 'Pola Grammar',
            'lesson.title' => 'Judul Materi',
            'lesson.meaning' => 'Arti Pola',
            'lesson.formula' => 'Rumus Pola',
        ]);

        $draft = $generator->generate('grammar', ['_quiz' => null, 'level' => preg_replace('/^JLPT\s*/i', '', $validated['lesson']['level'] ?? 'N3'), 'input' => $validated['lesson']], $validated['settings'] ?? []);
        $formattedStages = QuizGeneratorDraft::grammarStages($draft);

        return response()->json([
            'message' => 'Draf kuis berhasil di-generate secara otomatis.',
            'stages' => $formattedStages,
            'warnings' => $draft['warnings'],
        ]);
    }

    public function regenerateQuestion(
        Request $request,
        QuizGeneratorManager $generator
    ) {
        $validated = $request->validate([
            'stage' => ['required', 'string', 'in:transformation,sentence_builder,context_choice'],
            'index' => ['nullable', 'integer', 'min:0'],
            'lesson' => ['required', 'array'],
            'lesson.pattern' => ['nullable', 'string', 'max:255'],
            'lesson.formula' => ['nullable', 'string', 'max:5000'],
            'lesson.level' => ['nullable', 'string', 'max:30'],
            'lesson.examples' => ['nullable', 'array', 'max:20'],
            'lesson.examples.*' => ['required', 'array'],
            'lesson.examples.*.japanese' => ['required', 'string', 'max:5000'],
            'lesson.examples.*.reading' => ['nullable', 'string', 'max:5000'],
            'lesson.examples.*.translation' => ['nullable', 'string', 'max:5000'],
            'settings' => ['nullable', 'array'],
            'settings.target_form' => ['nullable', 'string', 'in:auto,te,ba,nai,ta,dict,stem,potential,passive,causative'],
        ]);

        $payload = ['_quiz' => null, 'level' => preg_replace('/^JLPT\s*/i', '', $validated['lesson']['level'] ?? 'N3'), 'input' => $validated['lesson']];
        $question = $generator->regenerate('grammar', 'legacy', [
            'payload' => $payload, 'settings' => $validated['settings'] ?? [],
            'existing_questions' => [['id' => 'legacy', 'stage' => $validated['stage']]],
        ]);
        $stages = QuizGeneratorDraft::grammarStages(QuizGeneratorDraft::pack('grammar', $payload['level'], [], [$question]));
        $question = collect($stages)->firstWhere('id', $validated['stage'])['questions'][0];

        return response()->json([
            'message' => 'Soal berhasil diperbarui dengan variasi baru.',
            'question' => $question,
        ]);
    }

    public function template(
        Request $request,
        ProgramPembelajaran $program,
        TemplateExcelService $excel
    ) {
        $this->kloter->abortJikaProgramDiLuarCakupan($request->user(), $program->id);
        $format = $request->query('format', 'xlsx');

        if ($format === 'csv') {
            $headers = ['stage', 'prompt', 'source_text', 'context', 'options_or_tokens', 'correct_answer_or_order', 'feedback', 'points', 'pattern', 'title', 'formula', 'meaning', 'highlight_text'];
            $sampleRows = [
                ['transformation', 'Ubah ke bentuk (ば).', '勉強する', '', '勉強すれば|勉強したら|勉強して', '勉強すれば', 'する berubah menjadi すれば.', 1, '～ば～ほど', 'Semakin..., semakin...', 'Vば + V辞書形 + ほど', 'Semakin A, semakin B'],
                ['sentence_builder', 'Susun kalimat yang benar.', '', 'Semakin belajar, semakin mahir.', '勉強すれば|する|ほど|上手になります|まで', '勉強すれば|する|ほど|上手になります', 'Susun pola ば～ほど.', 1, '～ば～ほど', 'Semakin..., semakin...', 'Vば + V辞書形 + ほど', 'Semakin A, semakin B'],
                ['context_choice', 'Pilih kalimat yang sesuai.', '', 'Semakin sering latihan, semakin mahir.', '練習すればするほど、上手になります。|練習したことがあります。', '練習すればするほど、上手になります。', 'Gunakan pola ば～ほど.', 1, '～ば～ほど', 'Semakin..., semakin...', 'Vば + V辞書形 + ほど', 'Semakin A, semakin B'],
            ];

            $tempPath = tempnam(sys_get_temp_dir(), 'grammar-csv-');
            $handle = fopen($tempPath, 'w');
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, $headers);
            foreach ($sampleRows as $row) {
                fputcsv($handle, $row);
            }
            fclose($handle);

            return response()->download($tempPath, 'template-kuis-grammar-'.$program->slug.'.csv')->deleteFileAfterSend(true);
        }

        $path = $excel->xlsxWorkbookPath([
            'Materi' => [
                'headers' => ['lesson_key', 'level', 'module_week', 'day_number', 'pattern', 'title', 'meaning', 'formula', 'explanation'],
                'rows' => [
                    ['n3-ba-hodo', 'JLPT N3', 1, 1, '〜ば〜ほど', 'Semakin..., semakin...', 'Semakin kondisi A terjadi, semakin meningkat kondisi B', 'V-ば + V-辞書形 + ほど', 'Menunjukkan hubungan dua hal yang berbanding lurus dan berubah seimbang.'],
                    ['n5-te-wa-ikenai', 'JLPT N5', 1, 1, '〜てはいけない', 'Tidak boleh...', 'Larangan melakukan suatu perbuatan', 'V-て + はいけない', 'Pola dasar untuk menyatakan larangan atau aturan formal.'],
                ],
            ],
            'Contoh' => [
                'headers' => ['lesson_key', 'order', 'japanese', 'reading', 'translation'],
                'rows' => [
                    ['n3-ba-hodo', 1, '勉強すればするほど、日本語が上手になります。', 'べんきょうすればするほど、にほんごがじょうずになります。', 'Semakin banyak belajar, semakin mahir bahasa Jepang.'],
                    ['n3-ba-hodo', 2, '練習すればするほど、慣れてきます。', 'れんしゅうすればするほど、なれてきます。', 'Semakin sering latihan, semakin terbiasa.'],
                    ['n5-te-wa-ikenai', 1, 'ここでタバコを吸ってはいけません。', 'ここでたばこをすってはいけません。', 'Tidak boleh merokok di sini.'],
                    ['n5-te-wa-ikenai', 2, '教室で大声を出してはいけません。', 'きょうしつでおおごえをだしてはいけません。', 'Tidak boleh bersuara keras di ruang kelas.'],
                ],
            ],
            'Soal' => [
                'headers' => ['lesson_key', 'stage', 'order', 'prompt', 'source_text', 'context', 'options_or_tokens', 'correct_answer_or_order', 'feedback', 'points', 'highlight_text'],
                'rows' => [
                    ['n3-ba-hodo', 'transformation', 1, 'Ubah kata kerja ke bentuk yang tepat untuk pola (〜ば〜ほど).', '勉強する', '', '勉強すればほど|勉強したらほど|勉強してほど|勉強しないほど', '勉強すればほど', 'Gunakan bentuk pengandaian ば dari kata 勉強する yaitu 勉強すれば.', 1],
                    ['n3-ba-hodo', 'sentence_builder', 1, 'Susun potongan kata berikut menjadi kalimat utuh.', '', 'Semakin banyak belajar, semakin mahir bahasa Jepang.', '勉強すれば|するほど|日本語が|上手になります|まで', '勉強すれば|するほど|日本語が|上手になります', 'Urutan yang benar mengikuti kaidah V-ば + するほど. Kata sampai (まで) adalah pengecoh.', 1],
                    ['n3-ba-hodo', 'context_choice', 1, 'Pilih kalimat yang paling tepat untuk situasi di bawah.', '', 'Situasi: Semakin sering latihan, kemampuan berbicara semakin meningkat.', '練習すればするほど、上手になりますよ。|練習したことがありますよ。|練習しなければなりませんよ。|練習してもいいですよ。', '練習すればするほど、上手になりますよ。', 'Kalimat ini menyatakan hubungan berbanding lurus antara latihan dan peningkatan kemampuan.', 1],
                    ['n5-te-wa-ikenai', 'transformation', 1, 'Ubah kata kerja berikut ke bentuk larangan 〜てはいけません.', '吸う', '', '吸ってはいけません|吸ってはいけます|吸わなくてはいけません|吸ったらいいです', '吸ってはいけません', 'Bentuk て dari 吸う adalah 吸って lalu disambung はいけません.', 1],
                    ['n5-te-wa-ikenai', 'sentence_builder', 1, 'Susun potongan kata berikut menjadi kalimat larangan.', '', 'Dilarang merokok di dalam ruangan ini.', 'この部屋で|タバコを|吸って|はいけません|から', 'この部屋で|タバコを|吸って|はいけません', 'Urutan yang tepat: lokasi -> objek -> kata kerja larangan.', 1],
                    ['n5-te-wa-ikenai', 'context_choice', 1, 'Pilih kalimat yang tepat untuk situasi larangan.', '', 'Situasi: Memberitahu anak kecil agar tidak berlari di dalam koridor rumah sakit.', '病院の廊下を走ってはいけません。|病院の廊下を走ったことがあります。|病院の廊下を走らなければなりません。|病院の廊下を走ってもいいです。', '病院の廊下を走ってはいけません。', 'Gunakan pola 〜てはいけません untuk menyatakan larangan tegas.', 1],
                ],
            ],
        ], 'grammar-template-');

        return response()->download($path, 'template-kuis-grammar-'.$program->slug.'.xlsx')->deleteFileAfterSend(true);
    }

    public function previewImport(
        Request $request,
        ProgramPembelajaran $program,
        ImportSpreadsheetService $spreadsheets,
        ImportKuisGrammarService $importer
    ) {
        $this->kloter->abortJikaProgramDiLuarCakupan($request->user(), $program->id);
        $validated = $request->validate([
            'import_file' => ['required', 'file', 'mimes:xlsx,csv,txt', 'max:2048'],
            'module_day_id' => ['nullable', 'integer', 'exists:hari_moduls,id'],
        ]);

        $file = $validated['import_file'];
        $extension = strtolower($file->getClientOriginalExtension());
        $day = ! empty($validated['module_day_id']) ? HariModul::find($validated['module_day_id']) : null;

        if ($extension === 'csv' || $extension === 'txt') {
            $rows = $spreadsheets->parseCsvRows($file->getRealPath());

            return response()->json($importer->previewFlatCsv($program, $rows, $day));
        }

        $sheets = $spreadsheets->xlsxSheets($file->getRealPath());

        return response()->json($importer->preview($program, $sheets));
    }

    public function import(
        Request $request,
        ProgramPembelajaran $program,
        ImportSpreadsheetService $spreadsheets,
        ImportKuisGrammarService $importer
    ) {
        $this->kloter->abortJikaProgramDiLuarCakupan($request->user(), $program->id);
        $validated = $request->validate([
            'import_file' => ['required', 'file', 'mimes:xlsx,csv,txt', 'max:2048'],
            'module_day_id' => ['nullable', 'integer', 'exists:hari_moduls,id'],
        ]);

        $file = $validated['import_file'];
        $extension = strtolower($file->getClientOriginalExtension());
        $day = ! empty($validated['module_day_id']) ? HariModul::find($validated['module_day_id']) : null;

        if ($extension === 'csv' || $extension === 'txt') {
            $rows = $spreadsheets->parseCsvRows($file->getRealPath());
            $preview = $importer->previewFlatCsv($program, $rows, $day);
        } else {
            $preview = $importer->preview($program, $spreadsheets->xlsxSheets($file->getRealPath()));
        }

        if (! $preview['valid']) {
            return response()->json($preview, 422);
        }

        $count = ($extension === 'csv' || $extension === 'txt')
            ? $importer->commitFlatCsv($program, $preview, $day)
            : $importer->commit($program, $preview);

        return response()->json(['message' => "{$count} lesson Grammar disimpan sebagai draf.", 'imported_count' => $count]);
    }

    private function validatePayload(Request $request, ?Kuis $quiz = null): array
    {
        $messages = [
            'lesson.pattern.required' => 'Pola Grammar wajib diisi.',
            'lesson.title.required' => 'Judul materi grammar wajib diisi.',
            'lesson.meaning.required' => 'Arti pola grammar wajib diisi.',
            'lesson.formula.required' => 'Rumus pola grammar wajib diisi.',
            'lesson.examples.*.japanese.required' => 'Kalimat Jepang pada contoh wajib diisi.',
            'lesson.examples.*.translation.required' => 'Arti Indonesia pada contoh kalimat wajib diisi.',
            'stages.size' => 'Kuis grammar harus memiliki 3 tahapan (stage).',
            'stages.*.questions.min' => 'Setiap stage minimal harus memiliki 1 butir soal sebelum disimpan.',
            'stages.*.questions.*.prompt.required' => 'Instruksi pertanyaan wajib diisi.',
            'stages.*.questions.*.choices.*.required' => 'Pilihan jawaban tidak boleh kosong.',
        ];

        $customAttributes = [
            'lesson.pattern' => 'Pola Grammar',
            'lesson.title' => 'Judul Materi',
            'lesson.meaning' => 'Arti Pola',
            'lesson.formula' => 'Rumus Pola',
            'lesson.explanation' => 'Penjelasan Singkat',
            'lesson.examples' => 'Contoh Kalimat',
            'lesson.examples.*.japanese' => 'Kalimat Jepang Contoh',
            'lesson.examples.*.reading' => 'Cara Baca Contoh',
            'lesson.examples.*.translation' => 'Arti Indonesia Contoh',
            'stages' => 'Tahapan Stage',
            'stages.*.questions' => 'Daftar Soal',
        ];

        $validated = $request->validate([
            'time_limit' => ['nullable', 'integer', 'min:0', 'max:86400'],
            'passing_score' => ['nullable', 'integer', 'min:1', 'max:100'],
            'settings' => ['nullable', 'array'],
            'lesson' => ['required', 'array'],
            'lesson.grammar_bank_id' => ['nullable', 'integer', 'exists:grammar_bank,id'],
            'lesson.lesson_key' => [
                'nullable', 'string', 'max:120', 'regex:/^[a-z0-9][a-z0-9-]*$/',
                Rule::unique('grammar_lessons', 'lesson_key')->ignore($quiz?->grammarLesson?->id),
            ],
            'lesson.level' => ['nullable', 'string', 'max:30'],
            'lesson.pattern' => ['required', 'string', 'max:255'],
            'lesson.title' => ['required', 'string', 'max:255'],
            'lesson.meaning' => ['required', 'string', 'max:5000'],
            'lesson.formula' => ['required', 'string', 'max:5000'],
            'lesson.explanation' => ['nullable', 'string', 'max:10000'],
            'lesson.examples' => ['present', 'array', 'max:20'],
            'lesson.examples.*.japanese' => ['required', 'string', 'max:5000'],
            'lesson.examples.*.reading' => ['nullable', 'string', 'max:5000'],
            'lesson.examples.*.translation' => ['required', 'string', 'max:5000'],
            'lesson.explanation_dialog' => ['nullable', 'array'],
            'lesson.explanation_dialog.title' => ['nullable', 'string', 'max:160'],
            'lesson.explanation_dialog.lines' => ['nullable', 'array', 'max:60'],
            'lesson.explanation_dialog.lines.*.speaker' => ['required', 'string', Rule::in(\App\Services\TokuDialogService::SPEAKERS)],
            'lesson.explanation_dialog.lines.*.speaker_label' => ['nullable', 'string', 'max:60'],
            'lesson.explanation_dialog.lines.*.text' => ['required', 'string', 'max:2000'],
            'lesson.explanation_dialog.lines.*.board' => ['nullable', 'string', 'max:2000'],
            'lesson.explanation_dialog.lines.*.characters' => ['nullable', 'array', 'max:4'],
            'stages' => ['required', 'array', 'size:3'],
            'stages.*.id' => ['required', Rule::in(KuisGrammarService::STAGES)],
            'stages.*.questions' => ['required', 'array', 'min:1', 'max:100'],
            'stages.*.questions.*.id' => ['nullable', 'integer'],
            'stages.*.questions.*.type' => ['required', Rule::in(KuisGrammarService::STAGES)],
            'stages.*.questions.*.prompt' => ['required', 'string', 'max:5000'],
            'stages.*.questions.*.highlight_text' => ['nullable', 'string', 'max:500'],
            'stages.*.questions.*.japanese' => ['nullable', 'string', 'max:5000'],
            'stages.*.questions.*.reading' => ['nullable', 'string', 'max:5000'],
            'stages.*.questions.*.translation' => ['nullable', 'string', 'max:5000'],
            'stages.*.questions.*.context' => ['nullable', 'string', 'max:5000'],
            'stages.*.questions.*.choices' => ['nullable', 'array', 'min:2', 'max:10'],
            'stages.*.questions.*.choices.*' => ['required', 'string', 'max:2000'],
            'stages.*.questions.*.choices_reading' => ['nullable', 'array', 'list', 'max:10'],
            'stages.*.questions.*.choices_reading.*' => ['nullable', 'string', 'max:1000'],
            'stages.*.questions.*.correctAnswer' => ['nullable', 'string', 'max:2000'],
            'stages.*.questions.*.tokens' => ['nullable', 'array', 'min:2', 'max:20'],
            'stages.*.questions.*.tokens.*.id' => ['required_with:stages.*.questions.*.tokens', 'string', 'max:80'],
            'stages.*.questions.*.tokens.*.text' => ['required_with:stages.*.questions.*.tokens', 'string', 'max:1000'],
            'stages.*.questions.*.tokens.*.reading' => ['nullable', 'string', 'max:1000'],
            'stages.*.questions.*.tokens.*.distractor' => ['nullable', 'boolean'],
            'stages.*.questions.*.correctOrder' => ['nullable', 'array', 'min:1', 'max:20'],
            'stages.*.questions.*.correctOrder.*' => ['string', 'max:80'],
            'stages.*.questions.*.explanation' => ['nullable', 'string', 'max:5000'],
            'stages.*.questions.*.points' => ['nullable', 'integer', 'min:1', 'max:1000'],
        ], $messages, $customAttributes);

        foreach ($validated['stages'] as $stageIndex => $stage) {
            foreach ($stage['questions'] as $questionIndex => $question) {
                if (count($question['choices_reading'] ?? []) > count($question['choices'] ?? [])) {
                    throw ValidationException::withMessages([
                        "stages.{$stageIndex}.questions.{$questionIndex}.choices_reading" => 'Jumlah bacaan kana tidak boleh melebihi jumlah pilihan jawaban.',
                    ]);
                }
            }
        }

        $questionIds = collect($validated['stages'])
            ->flatMap(fn (array $stage) => $stage['questions'])
            ->pluck('id')
            ->filter()
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        $ownedQuestionCount = $quiz
            ? $quiz->questions()->whereIn('id', $questionIds)->count()
            : 0;

        if ($questionIds->isNotEmpty() && $ownedQuestionCount !== $questionIds->count()) {
            throw ValidationException::withMessages([
                'stages' => 'Terdapat soal yang bukan bagian dari lesson Grammar ini.',
            ]);
        }

        return $validated;
    }

    private function authorizeDay(Request $request, HariModul $day): void
    {
        $this->kloter->abortJikaModulDiLuarCakupan($request->user(), (int) $day->module_id);
    }

    private function authorizeQuiz(Request $request, Kuis $quiz): void
    {
        abort_unless($quiz->isGrammar(), 404);
        $this->kloter->abortJikaModulDiLuarCakupan($request->user(), (int) $quiz->module_id);
    }
}
