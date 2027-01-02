<?php

use App\Models\LevelPembelajaran;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Services\AksesPremiumService;
use App\Services\ProgresRoadmapService;
use App\Services\UjiCobaKelasService;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $level = LevelPembelajaran::create(['level_name' => 'N3 Trial', 'stage' => 63, 'is_premium' => true]);
    $this->program = ProgramPembelajaran::create([
        'level_id' => $level->id, 'title' => 'JLPT N3', 'slug' => 'n3-trial', 'status' => 'published',
        'learning_type' => 'mandiri', 'sort_order' => 1,
    ]);
    $this->week = $this->program->modules()->create([
        'level_id' => $level->id, 'title' => 'Week 1', 'week_number' => 1, 'status' => 'published',
    ]);
    foreach (range(1, 7) as $number) {
        $day = $this->week->days()->create(['title' => 'Day '.$number, 'status' => 'published', 'day_number' => $number]);
        $set = $day->flashcardSets()->create([
            'level_id' => $level->id, 'module_id' => $this->week->id, 'title' => 'Cards '.$number, 'status' => 'published',
        ]);
        $set->flashcards()->create(['front_text' => 'Word '.$number, 'back_text' => 'Meaning '.$number]);
    }
    $this->student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $this->admin = Pengguna::factory()->create(['role' => 'superadmin', 'status' => 'active']);
    $this->settings = route('superadmin.payments.trial.update', $this->program);
    $this->claim = route('user.trials.claim', $this->program);
    $this->roadmap = route('user.modul.program', $this->program->slug);
});

it('restricts settings to superadmins and validates the published sequence', function () {
    $this->actingAs($this->student)->put($this->settings, ['day_limit' => 5])->assertForbidden();
    $this->actingAs(Pengguna::factory()->create(['role' => 'admin']))->put($this->settings, ['day_limit' => 5])->assertForbidden();
    $this->actingAs($this->admin)->put($this->settings, ['day_limit' => 8])->assertSessionHasErrors('day_limit');
    $this->week->days()->where('day_number', 2)->update(['status' => 'draft']);
    $this->put($this->settings, ['day_limit' => 5])->assertSessionHasErrors('day_limit');
    expect($this->program->fresh()->trial_day_limit)->toBeNull();
});

it('preserves the first week for students with earlier activity', function () {
    $this->student->dayProgress()->create(['module_day_id' => $this->week->days()->first()->id, 'completed_at' => now()]);
    $this->actingAs($this->admin)->put($this->settings, ['day_limit' => 5])->assertSessionHasNoErrors();
    expect($this->student->trialClaims()->sole()->day_limit)->toBeNull();
    $this->actingAs($this->student)->get($this->roadmap)->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('program.trial.claimed', true)->where('weeks.0.days.5.title', 'Day 6'));
});

it('lets a new student defer the offer across sessions and claim only once', function () {
    app(UjiCobaKelasService::class)->configure($this->program, 5);
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $this->actingAs($student)->get(route('user.dashboard'))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('trialOffers.0.day_limit', 5));
    $this->post(route('user.trials.dismiss'))->assertRedirect();
    $this->actingAs($student->fresh())->get(route('user.dashboard'))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('trialOffers', 0));
    expect($student->trialClaims()->count())->toBe(0);
    $this->get(route('user.kelas.index'))->assertInertia(fn (Assert $page) => $page->where('programs', fn ($items) => collect($items)->firstWhere('id', $this->program->id)['trial']['can_claim']));
    $this->post($this->claim)->assertRedirect($this->roadmap);
    $this->post($this->claim)->assertRedirect($this->roadmap);
    $this->actingAs($this->admin)->put($this->settings, ['day_limit' => 3])->assertSessionHasNoErrors();
    $this->put($this->settings, ['day_limit' => 0])->assertSessionHasNoErrors();
    expect($student->trialClaims()->sole()->day_limit)->toBe(5);
    $this->actingAs($this->student)->post($this->claim)->assertSessionHasErrors('trial');
});

it('blocks direct access, keeps daily progress and only opens the claimed days', function () {
    app(UjiCobaKelasService::class)->configure($this->program, 5);
    $this->actingAs($this->student);
    $days = $this->week->days()->get();
    $sets = $this->week->flashcardSets()->get();
    $this->get(route('user.flashcards.show', $sets[0]))->assertForbidden();
    $this->post($this->claim)->assertRedirect($this->roadmap);
    $this->get($this->roadmap)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('weeks.0.days.0.status', 'active')->where('weeks.0.days.5.trial_locked', true)
        ->where('program.resources.flashcard_count', 5));
    foreach ($days->take(5) as $day) {
        $this->student->dayProgress()->create(['module_day_id' => $day->id, 'completed_at' => now()]);
    }
    $this->get(route('user.flashcards.show', $sets[0]))->assertRedirect(route('user.moji-goi.show', ['moduleDay' => $days[0]->id, 'focus' => 'kotoba']));
    $this->get(route('user.flashcards.show', $sets[5]))->assertForbidden();
    $this->get(route('user.modul.program.kosakata', ['program' => $this->program->slug, 'day' => $days[5]->id]))->assertForbidden();
    $this->get(route('user.kelas.index'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('programs', function ($items) {
            $trial = collect($items)->firstWhere('id', $this->program->id)['trial'];
            return $trial['completed'] && $trial['completed_days'] === 5;
        }));
    expect(app(ProgresRoadmapService::class)->statusAksesHari($this->student, $days[5])['allowed'])->toBeFalse();
    $plan = $this->program->paymentPlans()->create([
        'name' => 'N3', 'slug' => 'n3-trial-paid', 'price' => 100000, 'scope_type' => 'program',
        'duration_days' => 30, 'is_lifetime' => true,
    ]);
    $this->student->subscriptions()->create([
        'payment_plan_id' => $plan->id,
        'scope_type' => 'program', 'program_pembelajaran_id' => $this->program->id,
        'status' => 'active', 'start_date' => today(), 'is_lifetime' => true,
    ]);
    expect(app(AksesPremiumService::class)->bolehAksesHari($this->student, $days[5]))->toBeTrue()
        ->and($this->student->dayProgress()->count())->toBe(5);
});

it('excludes locked material from the library and blocks quizzes and presentation files', function () {
    $days = $this->week->days()->get();
    foreach ([0, 5] as $index) {
        $word = App\Models\Kosakata::create([
            'module_id' => $this->week->id, 'content_type' => 'kanji', 'word' => 'Word '.$index,
            'meaning_id' => 'Meaning '.$index, 'status' => 'published',
        ]);
        $days[$index]->vocabulary()->attach($word);
        $deck = $days[$index]->presentationDecks()->create([
            'module_id' => $this->week->id, 'level_id' => $this->week->level_id, 'week_slot' => 'after_day',
            'title' => 'Deck '.$index, 'status' => 'published', 'audience_scope' => 'shared',
        ]);
        $deck->slides()->create(['layout' => 'title', 'title' => 'Slide', 'content' => 'Content', 'order' => 1]);
    }
    $quiz = $days[5]->quizzes()->create([
        'module_id' => $this->week->id, 'type' => 'multiple_choice', 'status' => 'published', 'passing_score' => 70,
    ]);
    app(UjiCobaKelasService::class)->configure($this->program, 5);
    $this->actingAs($this->student)->post($this->claim)->assertRedirect();
    foreach ($days->take(5) as $day) {
        $this->student->dayProgress()->create(['module_day_id' => $day->id, 'completed_at' => now()]);
    }
    $this->get(route('user.modul.program.kosakata', $this->program->slug))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('vocabulary.data', 1)->where('vocabulary.data.0.word', 'Word 0'));
    $this->get(route('user.modul.program.presentasi', $this->program->slug))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('decks', 1)->where('decks.0.title', 'Deck 0'));
    $this->get(route('user.modul.program.presentasi', ['program' => $this->program->slug, 'deck' => $deck->id]))->assertForbidden();
    $this->get(route('presentations.pdf.content', $deck))->assertForbidden();
    expect(app(App\Services\AksesKuisPenggunaService::class)->status($this->student, $quiz)['allowed'])->toBeFalse();
});

it('keeps claims separate for each class and does not offer a new trial on expiry', function () {
    $second = $this->program->replicate();
    $second->slug = 'n3-other';
    $second->save();
    $week = $this->week->replicate();
    $week->program_pembelajaran_id = $second->id;
    $week->save();
    $week->days()->create(['day_number' => 1, 'title' => 'First day', 'status' => 'published']);
    $trials = app(UjiCobaKelasService::class);
    $trials->configure($this->program, 5);
    $trials->configure($second, 1);
    $this->actingAs($this->student)->post($this->claim)->assertRedirect();
    $this->post(route('user.trials.claim', $second))->assertRedirect();
    expect($this->student->trialClaims()->count())->toBe(2);
    $plan = $this->program->paymentPlans()->create([
        'name' => 'N3', 'slug' => 'n3-expired', 'price' => 100000, 'scope_type' => 'program', 'duration_days' => 30,
    ]);
    $this->student->subscriptions()->create([
        'payment_plan_id' => $plan->id, 'scope_type' => 'program', 'program_pembelajaran_id' => $this->program->id,
        'status' => 'expired', 'start_date' => today()->subDays(31), 'end_date' => today()->subDay(),
    ]);
    $this->get($this->roadmap)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('program.access_state', 'expired')->where('program.trial.can_claim', false)
        ->where('program.trial.day_limit', 5)->where('weeks.0.days.5.trial_locked', true));
});

it('shows only claimed trial days on Beranda and never recommends the locked day', function () {
    app(UjiCobaKelasService::class)->configure($this->program, 5);
    $this->actingAs($this->student)->get(route('user.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('learningDashboard.programs', 0)
            ->where('learningDashboard.previews.0.slug', $this->program->slug)
            ->where('learningDashboard.previews.0.weeks', 1)
            ->where('learningDashboard.primary_id', null));

    $this->post($this->claim)->assertRedirect($this->roadmap);
    $this->get(route('user.dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('learningDashboard.primary_id', $this->program->id)
        ->where('learningDashboard.programs.0.is_trial', true)
        ->has('learningDashboard.previews', 0)
        ->has('learningDashboard.programs.0.roadmap_steps', 5)
        ->where('learningDashboard.programs.0.roadmap_steps.4.done', false)
        ->where('learningDashboard.programs.0.finished', false)
        ->where('learningDashboard.next_module.current_day.number', 1));

    foreach ($this->week->days()->where('day_number', '<=', 5)->get() as $day) {
        $this->student->dayProgress()->create(['module_day_id' => $day->id, 'completed_at' => now()]);
    }
    $this->get(route('user.dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('learningDashboard.programs.0.finished', true)
        ->where('learningDashboard.programs.0.has_package', false)
        ->where('learningDashboard.programs.0.progress', 100)
        ->where('learningDashboard.programs.0.roadmap_steps.4.done', true)
        ->where('learningDashboard.next_module.current_day', null));
});
