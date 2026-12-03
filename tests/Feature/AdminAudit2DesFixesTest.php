<?php

use App\Models\DeckPresentasi;
use App\Models\DokkaiPassage;
use App\Models\DokkaiQuestion;
use App\Models\Exam;
use App\Models\ExamAttempt;
use App\Models\ExamAttemptSection;
use App\Models\ExamSection;
use App\Models\ExamSession;
use App\Models\ExamVersion;
use App\Models\Flashcard;
use App\Models\GrammarBank;
use App\Models\HariModul;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\PengerjaanKuis;
use App\Models\ProgramPembelajaran;
use App\Models\Progres;
use App\Models\ReviewFlashcard;
use App\Models\SetFlashcard;
use App\Models\SlidePresentasi;
use App\Models\Soal;
use App\Services\KuisGrammarService;
use App\Services\ProgresRoadmapService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

function auditAdminFixture(): array
{
    $admin = Pengguna::factory()->create([
        'role' => 'admin',
        'admin_scope' => Pengguna::ADMIN_SCOPE_GLOBAL,
        'status' => 'active',
    ]);
    $user = Pengguna::factory()->create([
        'role' => 'user',
        'status' => 'active',
    ]);
    $level = LevelPembelajaran::create([
        'level_name' => 'JLPT N3',
        'stage' => 3,
        'is_premium' => false,
    ]);
    $program = ProgramPembelajaran::create([
        'level_id' => $level->id,
        'title' => 'Kelas Audit Admin',
        'slug' => 'kelas-audit-admin-'.Str::random(6),
        'status' => 'published',
    ]);
    $module = Modul::create([
        'level_id' => $level->id,
        'program_pembelajaran_id' => $program->id,
        'title' => 'Minggu 1 Audit',
        'week_number' => 1,
        'status' => 'published',
    ]);
    $day = HariModul::create([
        'module_id' => $module->id,
        'day_number' => 1,
        'title' => 'Hari 1 Audit',
        'status' => 'published',
    ]);

    return compact('admin', 'user', 'level', 'program', 'module', 'day');
}

it('counts pivot-attached vocabulary and dokkai questions accurately on admin dashboard (A4/A15)', function () {
    ['admin' => $admin, 'level' => $level, 'module' => $module, 'day' => $day] = auditAdminFixture();

    $deck = DeckPresentasi::create([
        'level_id' => $level->id,
        'created_by' => $admin->id,
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'title' => 'Deck 1',
        'status' => 'published',
        'audience_scope' => DeckPresentasi::AUDIENCE_SHARED,
    ]);
    SlidePresentasi::create([
        'presentation_deck_id' => $deck->id,
        'title' => 'Slide 1',
        'order' => 1,
    ]);

    $vocab = Kosakata::create([
        'content_type' => Kosakata::TYPE_KOSAKATA,
        'module_id' => null,
        'word' => '準備',
        'reading' => 'じゅんび',
        'meaning_id' => 'persiapan',
        'jlpt_level' => 'N3',
        'status' => 'published',
    ]);
    $day->vocabulary()->attach($vocab->id, ['sort_order' => 1]);

    $set = SetFlashcard::create([
        'level_id' => $level->id,
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'title' => 'Set Audit',
        'status' => 'published',
    ]);
    Flashcard::create([
        'flashcard_set_id' => $set->id,
        'vocabulary_id' => $vocab->id,
        'front_text' => '準備',
        'reading' => 'じゅんび',
        'back_text' => 'persiapan',
        'order' => 1,
    ]);

    $dokkaiQuiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'dokkai',
        'status' => 'published',
        'passing_score' => 70,
    ]);
    $passage = DokkaiPassage::create([
        'quiz_id' => $dokkaiQuiz->id,
        'title' => 'Wacana Audit',
        'status' => 'published',
    ]);
    DokkaiQuestion::create([
        'dokkai_passage_id' => $passage->id,
        'question_number' => 1,
        'question_text' => 'Apa isi wacana?',
        'options' => ['A', 'B', 'C', 'D'],
        'correct_answer' => 'A',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('coverage.0.ready_count', 4)
            ->where('actionItems.1.value', 0)
        );
});

it('completes flashcard day and module when checkpoint quiz is only an empty draft (A5)', function () {
    ['user' => $user, 'level' => $level, 'module' => $module, 'day' => $day] = auditAdminFixture();

    $draftQuiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'multiple_choice',
        'status' => 'draft',
        'passing_score' => 70,
    ]);
    $day->update(['checkpoint_quiz_id' => $draftQuiz->id]);

    $set = SetFlashcard::create([
        'level_id' => $level->id,
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'title' => 'Flashcard Only Day',
        'status' => 'published',
    ]);
    $card = Flashcard::create([
        'flashcard_set_id' => $set->id,
        'front_text' => '漢字',
        'reading' => 'かんじ',
        'back_text' => 'kanji',
        'order' => 1,
    ]);
    ReviewFlashcard::create([
        'user_id' => $user->id,
        'flashcard_id' => $card->id,
        'skill' => 'recognition',
        'status' => 'known',
        'last_result' => 'correct',
        'mastery_level' => 1,
        'last_reviewed_at' => now(),
        'next_review_at' => now()->addDay(),
    ]);

    $result = app(ProgresRoadmapService::class)->selesaikanDariFlashcard($user, $set);

    expect($result['day_completed'])->toBeTrue();
    expect($result['module_completed'])->toBeTrue();
    expect(Progres::where('user_id', $user->id)->where('module_id', $module->id)->whereNotNull('completed_at')->exists())->toBeTrue();
});

it('returns relative storage url from admin upload endpoint (A6)', function () {
    Storage::fake('public');
    ['admin' => $admin] = auditAdminFixture();

    $response = $this->actingAs($admin)->postJson(route('admin.upload'), [
        'file' => UploadedFile::fake()->image('cover.png', 200, 200),
    ]);

    $response->assertOk();
    expect($response->json('url'))->toStartWith('/storage/uploads/content/images/');
    expect($response->json('url'))->not->toContain('localhost');
});

it('links grammar lesson to grammar bank entry when synced via KuisGrammarService (A7)', function () {
    ['admin' => $admin, 'level' => $level, 'module' => $module, 'day' => $day] = auditAdminFixture();

    $bank = GrammarBank::create([
        'level_id' => $level->id,
        'jlpt_level' => 'N3',
        'lesson_key' => 'ba-hodo-audit',
        'pattern' => '〜ば〜ほど',
        'title' => 'Semakin ... semakin ...',
        'meaning' => 'Semakin A semakin B',
        'formula' => 'Vば + V辞書形 + ほど',
        'examples' => [['japanese' => '読めば読むほど面白い', 'reading' => 'よめばよむほどおもしろい', 'translation' => 'Semakin dibaca semakin menarik']],
        'status' => 'published',
        'created_by' => $admin->id,
    ]);

    $quiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'grammar',
        'status' => 'draft',
        'passing_score' => 70,
    ]);

    app(KuisGrammarService::class)->sync($quiz, [
        'passing_score' => 70,
        'lesson' => [
            'grammar_bank_id' => $bank->id,
            'level' => 'JLPT N3',
            'pattern' => '〜ば〜ほど',
            'title' => 'Semakin ... semakin ...',
            'meaning' => 'Semakin A semakin B',
            'formula' => 'Vば + V辞書形 + ほど',
            'explanation' => 'Menunjukkan peningkatan bertahap.',
            'examples' => [['japanese' => '読めば読むほど面白い', 'reading' => 'よめばよむほどおもしろい', 'translation' => 'Semakin dibaca semakin menarik']],
        ],
        'stages' => [
            [
                'id' => 'transformation',
                'questions' => [[
                    'type' => 'transformation',
                    'prompt' => 'Ubah bentuk 読む',
                    'choices' => ['読めば', '読みば'],
                    'correctAnswer' => '読めば',
                ]],
            ],
            [
                'id' => 'sentence_builder',
                'questions' => [[
                    'type' => 'sentence_builder',
                    'prompt' => 'Susun kalimat',
                    'tokens' => [
                        ['id' => 't1', 'text' => '読めば'],
                        ['id' => 't2', 'text' => '読むほど'],
                    ],
                    'correctOrder' => ['t1', 't2'],
                ]],
            ],
            [
                'id' => 'context_choice',
                'questions' => [[
                    'type' => 'context_choice',
                    'prompt' => 'Pilih jawaban tepat',
                    'context' => '練習すればするほど上手になります。',
                    'choices' => ['上手になります', '下手になります'],
                    'correctAnswer' => '上手になります',
                ]],
            ],
        ],
    ]);

    expect($bank->lessons()->count())->toBe(1);
    expect($quiz->fresh('grammarLesson')->grammarLesson->grammar_bank_id)->toBe($bank->id);
});

it('redirects GET /admin/live-classes to create instead of 405 (A9)', function () {
    ['admin' => $admin] = auditAdminFixture();

    $this->actingAs($admin)
        ->get('/admin/live-classes')
        ->assertRedirect(route('admin.live-classes.create'));
});

it('displays SSW category label and mode_label on admin exam results instead of JLPT N3 (A11)', function () {
    ['admin' => $admin, 'user' => $user, 'level' => $level] = auditAdminFixture();

    $exam = Exam::create([
        'title' => 'Latihan Tokutei Ginou Kaigo',
        'slug' => 'latihan-ssw-kaigo-'.Str::random(6),
        'level_id' => $level->id,
        'category' => 'ssw',
        'ssw_field' => 'Kaigo',
        'type' => 'practice',
        'access_type' => 'free',
        'status' => 'published',
        'created_by' => $admin->id,
    ]);
    $version = ExamVersion::create([
        'exam_id' => $exam->id,
        'version_number' => 1,
        'status' => 'published',
        'created_by' => $admin->id,
    ]);
    $section = ExamSection::create([
        'exam_version_id' => $version->id,
        'key' => 'vocabulary',
        'title' => 'Kosakata',
        'short_title' => 'Kosakata',
        'sort_order' => 1,
        'time_limit_seconds' => 1800,
        'estimated_max_score' => 60,
        'estimated_pass_score' => 19,
    ]);
    $session = ExamSession::create([
        'exam_version_id' => $version->id,
        'name' => 'Sesi SSW',
        'status' => 'active',
        'starts_at' => now()->subHour(),
        'ends_at' => now()->addHour(),
        'created_by' => $admin->id,
    ]);
    $attempt = ExamAttempt::create([
        'exam_session_id' => $session->id,
        'exam_version_id' => $version->id,
        'user_id' => $user->id,
        'attempt_number' => 1,
        'submission_token' => (string) Str::uuid(),
        'mode' => 'full',
        'status' => 'submitted',
        'estimated_score' => 0,
        'estimated_passed' => null,
        'started_at' => now()->subMinutes(5),
        'deadline_at' => now()->addHour(),
        'submitted_at' => now(),
    ]);
    ExamAttemptSection::create([
        'exam_attempt_id' => $attempt->id,
        'exam_section_id' => $section->id,
        'status' => 'submitted',
        'estimated_score' => 0,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.exams.results'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('results.0.level', 'Tokutei Ginou (SSW) · Kaigo')
            ->where('results.0.mode_label', 'Latihan')
            ->where('results.0.status', 'completed')
        );
});

it('scopes startAttempt max_attempts check by focus for moji-goi quizzes (C1)', function () {
    ['user' => $user, 'module' => $module, 'day' => $day] = auditAdminFixture();

    $quiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'multiple_choice',
        'status' => 'published',
        'max_attempts' => 1,
        'passing_score' => 70,
    ]);
    Soal::create([
        'quiz_id' => $quiz->id,
        'type' => 'multiple_choice',
        'content_type' => 'kanji',
        'question_text' => '漢字',
        'correct_answer' => 'かんじ',
        'options' => ['かんじ', 'ほん'],
        'order' => 0,
        'points' => 1,
    ]);

    PengerjaanKuis::create([
        'user_id' => $user->id,
        'quiz_id' => $quiz->id,
        'focus' => 'kanji',
        'submission_token' => (string) Str::uuid(),
        'status' => 'completed',
        'score' => 100,
        'xp_earned' => 10,
        'started_at' => now()->subMinutes(2),
        'completed_at' => now()->subMinute(),
        'attempted_at' => now()->subMinute(),
    ]);

    // Kanji attempt limit is reached (1/1)
    $this->actingAs($user)
        ->postJson(route('user.attempts.start', $quiz), [
            'submission_token' => (string) Str::uuid(),
            'focus' => 'kanji',
        ])
        ->assertStatus(422);

    // Kosakata focus is separate and still allowed (0/1)
    $this->actingAs($user)
        ->postJson(route('user.attempts.start', $quiz), [
            'submission_token' => (string) Str::uuid(),
            'focus' => 'kosakata',
        ])
        ->assertOk();
});
