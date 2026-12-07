<?php

use App\Models\Berita;
use App\Models\Flashcard;
use App\Models\HariModul;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Models\SetFlashcard;
use App\Services\PublicNewsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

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

it('returns relative storage URLs for Berita thumbnails even when APP_URL is localhost', function () {
    config(['app.url' => 'http://localhost']);

    $withCover = new Berita([
        'title' => 'Berita Cover',
        'cover_image_path' => 'news/covers/sample.png',
    ]);
    expect($withCover->thumbnailUrl())->toBe('/storage/news/covers/sample.png');

    $withBodyImg = new Berita([
        'title' => 'Berita Body',
        'body' => '<p>Halo <img src="http://localhost/storage/news/inline.png" alt="inline" /></p>',
    ]);
    expect($withBodyImg->thumbnailUrl())->toBe('/storage/news/inline.png');
});

it('returns relative storage URLs for public news summaries, details, and user news attachments', function () {
    config(['app.url' => 'http://localhost']);

    $user = Pengguna::factory()->create(['role' => 'user']);
    $news = Berita::create([
        'title' => 'Berita Lampiran Storage',
        'slug' => 'berita-storage-dec7',
        'excerpt' => 'Ringkasan berita.',
        'body' => '<p>Konten berita.</p>',
        'cover_image_path' => 'news/covers/pub.png',
        'status' => 'published',
        'audience' => 'all',
        'is_public' => true,
        'category' => 'platform',
        'published_at' => now()->subMinute(),
    ]);

    $news->attachments()->create([
        'file_name' => 'doc.pdf',
        'file_type' => 'document',
        'file_path' => 'news/attachments/doc.pdf',
        'sort_order' => 0,
    ]);

    $service = app(PublicNewsService::class);
    $summary = $service->summary($news);
    $detail = $service->detail($news);

    expect($summary['thumbnail_url'])->toBe('/storage/news/covers/pub.png')
        ->and($detail['attachments'][0]['url'])->toBe('/storage/news/attachments/doc.pdf');

    $this->actingAs($user)
        ->get(route('user.news.show', $news))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('newsItem.attachments.0.url', '/storage/news/attachments/doc.pdf'));
});
