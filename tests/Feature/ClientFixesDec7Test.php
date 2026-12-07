<?php

use App\Models\Flashcard;
use App\Models\HariModul;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Models\SetFlashcard;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function makeDec7Fixture(): array
{
    $level = LevelPembelajaran::create([
        'level_name' => 'N4',
        'stage' => 2,
        'is_premium' => false,
    ]);

    $program = ProgramPembelajaran::create([
        'level_id' => $level->id,
        'title' => 'Program N4',
        'slug' => 'program-n4-dec7',
        'status' => 'published',
    ]);

    $module = Modul::create([
        'program_pembelajaran_id' => $program->id,
        'level_id' => $level->id,
        'title' => 'Minggu 1',
        'week_number' => 1,
        'status' => 'published',
    ]);

    $day = HariModul::create([
        'module_id' => $module->id,
        'day_number' => 1,
        'title' => 'Hari 1',
        'status' => 'published',
    ]);

    return compact('level', 'program', 'module', 'day');
}

it('allows saving global vocabulary entries already linked to module days via flashcard builder', function () {
    $fixture = makeDec7Fixture();
    $admin = Pengguna::factory()->create(['role' => 'admin']);

    $vocab = Kosakata::create([
        'module_id' => null,
        'word' => '冷蔵庫',
        'reading' => 'れいぞうこ',
        'meaning_id' => 'Kulkas',
        'content_type' => 'kosakata',
        'status' => 'draft',
    ]);
    $vocab->days()->sync([$fixture['day']->id]);

    $response = $this->actingAs($admin)->put(route('admin.vocabulary.update', $vocab), [
        'word' => '冷蔵庫',
        'reading' => 'れいぞうこ',
        'meaning_id' => 'Lemari es',
        'content_type' => 'kosakata',
        'module_id' => null,
        'module_day_ids' => [$fixture['day']->id],
        'status' => 'published',
    ]);

    $response->assertRedirect()->assertSessionDoesntHaveErrors();

    $vocab->refresh();
    expect($vocab->meaning_id)->toBe('Lemari es')
        ->and($vocab->status)->toBe('published')
        ->and($vocab->days()->pluck('module_days.id')->all())->toBe([$fixture['day']->id]);
});

it('generates type 1 reading questions from day flashcards idempotently even with fewer than 4 cards', function () {
    $fixture = makeDec7Fixture();
    $admin = Pengguna::factory()->create(['role' => 'admin']);

    $vocab = Kosakata::create([
        'module_id' => $fixture['module']->id,
        'word' => '曲がる',
        'reading' => 'まがる',
        'meaning_id' => 'Belok',
        'content_type' => 'kosakata',
        'status' => 'published',
    ]);

    $set = SetFlashcard::create([
        'module_id' => $fixture['module']->id,
        'module_day_id' => $fixture['day']->id,
        'level_id' => $fixture['level']->id,
        'title' => 'Set Hari 1',
        'status' => 'published',
    ]);

    $card = Flashcard::create([
        'flashcard_set_id' => $set->id,
        'vocabulary_id' => $vocab->id,
        'front_text' => '曲がる',
        'reading' => 'まがる',
        'back_text' => 'Belok',
        'order' => 1,
    ]);

    $quiz = Kuis::create([
        'module_id' => $fixture['module']->id,
        'module_day_id' => $fixture['day']->id,
        'type' => 'multiple_choice',
        'passing_score' => 70,
        'status' => 'draft',
    ]);

    $this->actingAs($admin)
        ->post(route('admin.quizzes.questions.generate-type-one', $quiz), [
            'flashcard_id' => $card->id,
        ])
        ->assertRedirect()
        ->assertSessionDoesntHaveErrors();

    $quiz->refresh();
    expect($quiz->questions()->count())->toBe(1);

    $q = $quiz->questions()->first();
    expect($q->stage)->toBe('word_to_reading')
        ->and($q->generation_mode)->toBe('word_to_reading')
        ->and($q->show_question_reading)->toBeFalse()
        ->and($q->correct_answer)->toBe('まがる')
        ->and($q->source_type)->toBe('flashcard')
        ->and($q->source_id)->toBe($card->id)
        ->and($q->options)->toHaveCount(4);

    // Calling again should not create duplicate Type 1 questions
    $this->actingAs($admin)
        ->post(route('admin.quizzes.questions.generate-type-one', $quiz))
        ->assertRedirect()
        ->assertSessionDoesntHaveErrors();

    expect($quiz->questions()->count())->toBe(1);
});
