<?php

use App\Models\Flashcard;
use App\Models\HariModul;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Models\ReviewFlashcard;
use App\Models\SetFlashcard;
use App\Models\Soal;
use App\Services\SoalKuisService;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

function interleavedMojiFixture(): array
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
        'title' => 'JLPT N3 Interleaved',
        'slug' => 'jlpt-n3-interleaved-'.Str::random(6),
        'status' => 'published',
    ]);
    $module = Modul::create([
        'level_id' => $level->id,
        'program_pembelajaran_id' => $program->id,
        'title' => 'Minggu 1 Interleaved',
        'week_number' => 1,
        'status' => 'published',
    ]);
    $day = HariModul::create([
        'module_id' => $module->id,
        'day_number' => 1,
        'title' => 'Hari 1 — Parkir & Rumah',
        'status' => 'published',
        'handwriting_enabled' => true,
        'handwriting_mode' => 'guided_then_blank',
    ]);

    $vocabKanji1 = Kosakata::create([
        'content_type' => Kosakata::TYPE_KANJI,
        'module_id' => $module->id,
        'word' => '駐車場',
        'reading' => 'ちゅうしゃじょう',
        'meaning_id' => 'tempat parkir',
        'example_sentence' => '車を駐車場に止めます。',
        'example_meaning' => 'Saya memarkir mobil di tempat parkir.',
        'jlpt_level' => 'N3',
        'status' => 'published',
    ]);
    $vocabKanji2 = Kosakata::create([
        'content_type' => Kosakata::TYPE_KANJI,
        'module_id' => $module->id,
        'word' => '無料',
        'reading' => 'むりょう',
        'meaning_id' => 'gratis',
        'example_sentence' => '入場は無料です。',
        'example_meaning' => 'Masuknya gratis.',
        'jlpt_level' => 'N3',
        'status' => 'published',
    ]);
    $vocabKotoba = Kosakata::create([
        'content_type' => Kosakata::TYPE_KOSAKATA,
        'module_id' => $module->id,
        'word' => '台所',
        'reading' => 'だいどころ',
        'meaning_id' => 'dapur',
        'example_sentence' => '台所で料理をします。',
        'example_meaning' => 'Memasak di dapur.',
        'jlpt_level' => 'N3',
        'status' => 'published',
    ]);

    $set = SetFlashcard::create([
        'level_id' => $level->id,
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'title' => 'Set Hari 1',
        'status' => 'published',
    ]);

    $cardKanji1 = Flashcard::create([
        'flashcard_set_id' => $set->id,
        'vocabulary_id' => $vocabKanji1->id,
        'front_text' => '駐車場',
        'reading' => 'ちゅうしゃじょう',
        'back_text' => 'tempat parkir',
        'example_sentence' => '車を駐車場に止めます。',
        'example_meaning' => 'Saya memarkir mobil di tempat parkir.',
        'order' => 1,
    ]);
    $cardKanji2 = Flashcard::create([
        'flashcard_set_id' => $set->id,
        'vocabulary_id' => $vocabKanji2->id,
        'front_text' => '無料',
        'reading' => 'むりょう',
        'back_text' => 'gratis',
        'example_sentence' => '入場は無料です。',
        'example_meaning' => 'Masuknya gratis.',
        'order' => 2,
    ]);
    $cardKotoba = Flashcard::create([
        'flashcard_set_id' => $set->id,
        'vocabulary_id' => $vocabKotoba->id,
        'front_text' => '台所',
        'reading' => 'だいどころ',
        'back_text' => 'dapur',
        'example_sentence' => '台所で料理をします。',
        'example_meaning' => 'Memasak di dapur.',
        'order' => 3,
    ]);

    $quiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'multiple_choice',
        'status' => 'published',
        'passing_score' => 70,
    ]);
    $day->update(['checkpoint_quiz_id' => $quiz->id]);

    // Manual questions that still carry stale content_type = 'kosakata' (as in Month 1 production)
    $qKanjiMeaning = Soal::create([
        'quiz_id' => $quiz->id,
        'type' => 'multiple_choice',
        'content_type' => 'kosakata',
        'question_text' => 'Apa arti dari 駐車場?',
        'correct_answer' => 'tempat parkir',
        'options' => ['tempat parkir', 'gratis', 'dapur', 'stasiun'],
        'order' => 0,
        'points' => 1,
    ]);
    $qKanjiReading = Soal::create([
        'quiz_id' => $quiz->id,
        'type' => 'multiple_choice',
        'stage' => 'word_to_reading',
        'content_type' => 'kosakata',
        'question_text' => 'Bagaimana cara baca 駐車場?',
        'question_reading' => 'ちゅうしゃじょう',
        'correct_answer' => 'ちゅうしゃじょう',
        'options' => ['ちゅうしゃじょう', 'むりょう', 'だいどころ', 'えき'],
        'order' => 1,
        'points' => 1,
    ]);
    $qKotobaMeaning = Soal::create([
        'quiz_id' => $quiz->id,
        'type' => 'multiple_choice',
        'content_type' => 'kosakata',
        'question_text' => 'Apa arti dari 台所?',
        'correct_answer' => 'dapur',
        'options' => ['dapur', 'tempat parkir', 'gratis', 'kamar'],
        'order' => 2,
        'points' => 1,
    ]);

    return compact(
        'admin', 'user', 'level', 'program', 'module', 'day', 'set',
        'vocabKanji1', 'vocabKanji2', 'vocabKotoba',
        'cardKanji1', 'cardKanji2', 'cardKotoba',
        'quiz', 'qKanjiMeaning', 'qKanjiReading', 'qKotobaMeaning'
    );
}

it('maps stale kosakata-labeled kanji questions to kanji session cards and builds Type 3 sentence mode', function () {
    ['user' => $user, 'day' => $day, 'qKanjiMeaning' => $qKanjiMeaning, 'qKanjiReading' => $qKanjiReading] = interleavedMojiFixture();

    $this->actingAs($user)
        ->get(route('user.moji-goi.show', ['moduleDay' => $day->id, 'focus' => 'kanji']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('User/Modul/SesiMojiGoi')
            ->where('focus', 'kanji')
            ->where('quiz_question_count', 2)
            ->has('cards', 2)
            ->where('cards.0.front_text', '駐車場')
            ->has('cards.0.questions', 3)
            ->where('cards.0.questions.0.db_question_id', $qKanjiMeaning->id)
            ->where('cards.0.questions.0.question_kind', 'meaning')
            ->where('cards.0.questions.1.db_question_id', $qKanjiReading->id)
            ->where('cards.0.questions.1.question_kind', 'reading')
            ->where('cards.0.questions.1.disable_question_narration', true)
            ->where('cards.0.questions.1.question_reading', null)
            ->where('cards.0.questions.2.is_synthetic', true)
            ->where('cards.0.questions.2.question_kind', 'sentence_kanji')
            ->where('cards.0.questions.2.question_text', '車を（ちゅうしゃじょう）に止めます。')
            ->where('cards.0.questions.2.highlight_text', '（ちゅうしゃじょう）')
            ->where('cards.0.questions.2.correct_answer', '駐車場')
        );
});

it('excludes kanji-mapped questions from kotoba session and pairs kotoba questions to kotoba cards', function () {
    ['user' => $user, 'day' => $day, 'qKotobaMeaning' => $qKotobaMeaning] = interleavedMojiFixture();

    $this->actingAs($user)
        ->get(route('user.moji-goi.show', ['moduleDay' => $day->id, 'focus' => 'kotoba']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('User/Modul/SesiMojiGoi')
            ->where('focus', 'kotoba')
            ->where('quiz_question_count', 1)
            ->has('cards', 1)
            ->where('cards.0.front_text', '台所')
            ->has('cards.0.questions', 2)
            ->where('cards.0.questions.0.db_question_id', $qKotobaMeaning->id)
            ->where('cards.0.questions.0.question_kind', 'meaning')
            ->where('cards.0.questions.1.question_kind', 'sentence_kanji')
            ->where('cards.0.questions.1.question_text', '（だいどころ）で料理をします。')
        );
});

it('scores focused kanji attempt from interleaved session and updates kanji progress separately from kotoba', function () {
    ['user' => $user, 'program' => $program, 'quiz' => $quiz, 'cardKanji1' => $c1, 'cardKanji2' => $c2, 'qKanjiMeaning' => $q1, 'qKanjiReading' => $q2] = interleavedMojiFixture();

    foreach ([$c1, $c2] as $card) {
        ReviewFlashcard::create([
            'user_id' => $user->id,
            'flashcard_id' => $card->id,
            'skill' => 'recognition',
            'status' => 'known',
            'last_result' => 'correct',
            'last_reviewed_at' => now(),
            'next_review_at' => now()->addDay(),
        ]);
    }

    $this->actingAs($user)
        ->postJson(route('user.attempts.store'), [
            'quiz_id' => $quiz->id,
            'focus' => 'kanji',
            'submission_token' => (string) Str::uuid(),
            'answers' => [
                ['question_id' => $q1->id, 'answer_text' => 'tempat parkir'],
                ['question_id' => $q2->id, 'answer_text' => 'ちゅうしゃじょう'],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('score', 100);

    $this->actingAs($user)
        ->get(route('user.modul.program', $program->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('weeks.0.days.0.moji_goi.kanji_done', true)
            ->where('weeks.0.days.0.moji_goi.kanji_best_score', 100)
            ->where('weeks.0.days.0.moji_goi.kotoba_done', false)
        );
});

it('exposes matched_card in admin builder and persists manual flashcard links and generated content_type', function () {
    ['admin' => $admin, 'quiz' => $quiz, 'cardKanji1' => $cardKanji1, 'cardKanji2' => $cardKanji2, 'qKanjiMeaning' => $q1] = interleavedMojiFixture();

    $this->actingAs($admin)
        ->get(route('admin.quizzes.builder', $quiz->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('questions.0.matched_card.flashcard_id', $cardKanji1->id)
            ->where('questions.0.matched_card.word', '駐車場')
            ->where('questions.0.matched_card.content_type', 'kanji')
        );

    // Manual link via syncQuestions without generation_mode persists cleanly
    $service = app(SoalKuisService::class);
    $service->syncQuestions($quiz, [
        'passing_score' => 70,
        'questions' => [[
            'id' => $q1->id,
            'type' => 'multiple_choice',
            'source_type' => 'flashcard',
            'source_id' => $cardKanji2->id,
            'generation_mode' => null,
            'content_type' => 'kanji',
            'question_text' => 'Apa arti dari 無料?',
            'correct_answer' => 'gratis',
            'options' => ['gratis', 'mahal'],
            'points' => 1,
        ]],
    ]);

    $reloaded = $q1->fresh();
    expect($reloaded->source_type)->toBe('flashcard')
        ->and($reloaded->source_id)->toBe($cardKanji2->id)
        ->and($reloaded->content_type)->toBe('kanji');

    // storeGeneratedQuestions preserves content_type
    $createdCount = $service->storeGeneratedQuestions($quiz, [[
        'type' => 'multiple_choice',
        'stage' => 'word_to_reading',
        'source_type' => 'vocabulary',
        'source_id' => $cardKanji2->vocabulary_id,
        'generation_mode' => 'word_to_reading',
        'content_type' => 'kanji',
        'question_text' => 'Cara baca 無料?',
        'correct_answer' => 'むりょう',
        'options' => ['むりょう', 'ゆうりょう'],
        'points' => 1,
    ]]);

    expect($createdCount)->toBe(1);
    $generated = $quiz->questions()->where('source_id', $cardKanji2->vocabulary_id)->firstOrFail();
    expect($generated->content_type)->toBe('kanji');
});


it('grants separate XP for Kanji and Kotoba sessions on the same day plus streak bonus without collision', function () {
    ['user' => $user, 'quiz' => $quiz, 'qKanjiMeaning' => $qKanjiMeaning, 'qKanjiReading' => $qKanjiReading, 'qKotobaMeaning' => $qKotobaMeaning] = interleavedMojiFixture();

    $this->actingAs($user)
        ->postJson(route('user.attempts.store'), [
            'quiz_id' => $quiz->id,
            'focus' => 'kanji',
            'submission_token' => (string) Str::uuid(),
            'interleaved_mastery' => true,
            'answers' => [
                ['question_id' => $qKanjiMeaning->id, 'answer_text' => 'tempat parkir'],
                ['question_id' => $qKanjiReading->id, 'answer_text' => 'ちゅうしゃじょう'],
            ],
            'first_try_results' => [
                ['question_id' => $qKanjiMeaning->id, 'is_correct' => true],
                ['question_id' => $qKanjiReading->id, 'is_correct' => false],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('score', 70)
        ->assertJsonPath('accuracy', 50);

    $xpAfterKanji = $user->fresh()->xp;
    expect($xpAfterKanji)->toBeGreaterThan(0);

    $this->actingAs($user)
        ->postJson(route('user.attempts.store'), [
            'quiz_id' => $quiz->id,
            'focus' => 'kotoba',
            'submission_token' => (string) Str::uuid(),
            'interleaved_mastery' => true,
            'answers' => [
                ['question_id' => $qKotobaMeaning->id, 'answer_text' => 'dapur'],
            ],
            'first_try_results' => [
                ['question_id' => $qKotobaMeaning->id, 'is_correct' => true],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('score', 100)
        ->assertJsonPath('accuracy', 100);

    expect($user->fresh()->xp)->toBeGreaterThan($xpAfterKanji);
});

it('redirects flashcard show to moji-goi and separates flashcard review XP by focus', function () {
    ['user' => $user, 'day' => $day, 'set' => $set, 'cardKanji1' => $cardKanji1, 'cardKotoba' => $cardKotoba] = interleavedMojiFixture();

    $this->actingAs($user)
        ->get(route('user.flashcards.show', $set->id))
        ->assertRedirect(route('user.moji-goi.show', ['moduleDay' => $day->id, 'focus' => 'kanji']));

    $this->actingAs($user)
        ->post(route('user.flashcards.review', $cardKanji1->id), [
            'action' => 'known',
            'completed' => true,
            'focus' => 'kanji',
        ])
        ->assertRedirect();

    $xpAfterKanji = $user->fresh()->xp;
    expect($xpAfterKanji)->toBeGreaterThan(0);

    $this->actingAs($user)
        ->post(route('user.flashcards.review', $cardKotoba->id), [
            'action' => 'known',
            'completed' => true,
            'focus' => 'kosakata',
        ])
        ->assertRedirect();

    expect($user->fresh()->xp)->toBe($xpAfterKanji + 10);
});

it('generates flashcard quiz questions without reading leak and groups analytics by focus', function () {
    ['admin' => $admin, 'user' => $user, 'set' => $set, 'quiz' => $quiz, 'qKanjiMeaning' => $q1, 'qKanjiReading' => $q2, 'qKotobaMeaning' => $q3] = interleavedMojiFixture();

    $this->actingAs($admin)
        ->post(route('admin.flashcards.generate-quiz', $set->id), [
            'quiz_id' => $quiz->id,
            'mode' => 'word_to_meaning',
            'content_type' => 'kanji',
            'count' => 2,
        ])
        ->assertRedirect();

    $generated = $quiz->questions()->where('source_type', 'vocabulary')->where('generation_mode', 'word_to_meaning')->first();
    if ($generated) {
        expect($generated->question_text)->not->toContain('(')
            ->and($generated->question_reading)->not->toBeNull();
    }

    // Create completed attempts for kanji & kotoba plus 1 incomplete attempt that must be excluded
    \App\Models\PengerjaanKuis::create([
        'user_id' => $user->id,
        'quiz_id' => $quiz->id,
        'focus' => 'kanji',
        'score' => 50,
        'status' => 'completed',
        'attempted_at' => now(),
    ]);
    \App\Models\PengerjaanKuis::create([
        'user_id' => $user->id,
        'quiz_id' => $quiz->id,
        'focus' => 'kosakata',
        'score' => 90,
        'status' => 'completed',
        'attempted_at' => now(),
    ]);
    \App\Models\PengerjaanKuis::create([
        'user_id' => $user->id,
        'quiz_id' => $quiz->id,
        'focus' => 'kosakata',
        'score' => 0,
        'status' => 'in_progress',
        'attempted_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get(route('admin.analytics'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('lowScoreQuizzes', fn ($items) => collect($items)->contains(fn ($i) => $i['focus'] === 'kanji' && (float) $i['average_score'] === 50.0)
                && collect($items)->contains(fn ($i) => $i['focus'] === 'kosakata' && (float) $i['average_score'] === 90.0))
        );
});


it('exposes batched content_summary on admin programs index and accepts expanded focus filters on admin modules index', function () {
    ['admin' => $admin, 'program' => $program, 'module' => $module, 'day' => $day] = interleavedMojiFixture();

    $grammarQuiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'grammar',
        'passing_score' => 70,
        'status' => 'published',
    ]);
    Soal::create([
        'quiz_id' => $grammarQuiz->id,
        'type' => 'multiple_choice',
        'stage' => 'transformation',
        'question_text' => 'Ubahlah ke bentuk -te.',
        'correct_answer' => '食べて',
        'options' => ['食べて', '食べた'],
        'order' => 0,
        'points' => 1,
    ]);

    $dokkaiQuiz = Kuis::create([
        'module_id' => $module->id,
        'module_day_id' => $day->id,
        'type' => 'dokkai',
        'passing_score' => 70,
        'status' => 'published',
    ]);
    $passage = \App\Models\DokkaiPassage::create([
        'quiz_id' => $dokkaiQuiz->id,
        'title' => 'Bacaan Hari 1',
        'jlpt_level' => 'N3',
        'status' => 'published',
    ]);
    \App\Models\DokkaiQuestion::create([
        'dokkai_passage_id' => $passage->id,
        'question_number' => 1,
        'question_text' => 'Apa isi bacaan?',
        'options' => [
            ['id' => 'a', 'text' => 'Parkir', 'is_correct' => true],
            ['id' => 'b', 'text' => 'Sekolah', 'is_correct' => false],
        ],
        'order' => 1,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.programs.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('programs.data', function ($items) use ($program) {
                $summary = collect($items)->firstWhere('id', $program->id)['content_summary'] ?? null;

                return is_array($summary)
                    && $summary['weeks_count'] === 1
                    && $summary['days_count'] === 1
                    && $summary['kanji_cards_count'] === 2
                    && $summary['kotoba_cards_count'] === 1
                    && $summary['moji_goi_questions_count'] === 3
                    && $summary['grammar_lessons_count'] === 1
                    && $summary['grammar_questions_count'] === 1
                    && $summary['dokkai_passages_count'] === 1
                    && $summary['dokkai_questions_count'] === 1;
            })
        );

    foreach (['moji_goi', 'grammar', 'dokkai', 'flashcard'] as $focusValue) {
        $this->actingAs($admin)
            ->get(route('admin.modules.index', ['program_id' => $program->id, 'focus' => $focusValue]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('filters.focus', $focusValue));
    }
});
