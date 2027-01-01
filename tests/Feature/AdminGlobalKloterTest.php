<?php

use App\Models\AnggotaKloter;
use App\Models\HariModul;
use App\Models\KloterBelajar;
use App\Models\Kuis;
use App\Models\Langganan;
use App\Models\LevelPembelajaran;
use App\Models\Modul;
use App\Models\PaketPembayaran;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Models\ProgresHariModul;
use App\Models\Soal;
use App\Models\Transaksi;
use App\Services\AksesLanggananService;
use App\Services\ImportSpreadsheetService;
use App\Services\KloterBelajarService;
use App\Services\TemplateExcelService;
use Database\Seeders\DemoDataSeeder;
use Database\Seeders\PenggunaSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

function createAdminGlobalKloterFixture(): array
{
    $level = LevelPembelajaran::create([
        'level_name' => 'N3 Scope',
        'stage' => 90,
        'is_premium' => true,
    ]);
    $programA = ProgramPembelajaran::create([
        'level_id' => $level->id,
        'title' => 'Program Scope A',
        'slug' => 'program-scope-a',
        'status' => 'published',
        'sort_order' => 1,
    ]);
    $programB = ProgramPembelajaran::create([
        'level_id' => $level->id,
        'title' => 'Program Scope B',
        'slug' => 'program-scope-b',
        'status' => 'published',
        'sort_order' => 2,
    ]);
    $globalAdmin = Pengguna::factory()->create([
        'username' => 'Global Admin',
        'role' => 'admin',
        'admin_scope' => Pengguna::ADMIN_SCOPE_GLOBAL,
        'status' => 'active',
    ]);
    $kloterAdmin = Pengguna::factory()->create([
        'username' => 'Kloter Admin A',
        'role' => 'admin',
        'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER,
        'status' => 'active',
    ]);
    $otherKloterAdmin = Pengguna::factory()->create([
        'username' => 'Kloter Admin B',
        'role' => 'admin',
        'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER,
        'status' => 'active',
    ]);
    $studentA = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $studentB = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $kloterA = KloterBelajar::create([
        'program_pembelajaran_id' => $programA->id,
        'admin_id' => $kloterAdmin->id,
        'nama' => 'Kloter Scope A',
        'kode' => 'KLT-SCOPE-A',
        'tanggal_mulai' => now()->subWeek()->toDateString(),
        'tanggal_selesai' => now()->addMonth()->toDateString(),
        'status' => 'active',
    ]);
    $kloterB = KloterBelajar::create([
        'program_pembelajaran_id' => $programB->id,
        'admin_id' => $otherKloterAdmin->id,
        'nama' => 'Kloter Scope B',
        'kode' => 'KLT-SCOPE-B',
        'tanggal_mulai' => now()->subWeek()->toDateString(),
        'tanggal_selesai' => now()->addMonth()->toDateString(),
        'status' => 'active',
    ]);

    foreach ([[$kloterA, $studentA], [$kloterB, $studentB]] as [$kloter, $student]) {
        AnggotaKloter::create([
            'kloter_belajar_id' => $kloter->id,
            'user_id' => $student->id,
            'joined_at' => now(),
            'status' => 'active',
        ]);
    }

    return compact(
        'level',
        'programA',
        'programB',
        'globalAdmin',
        'kloterAdmin',
        'otherKloterAdmin',
        'studentA',
        'studentB',
        'kloterA',
        'kloterB'
    );
}

function quizAuthoringScopeFixture(): array
{
    $fixture = createAdminGlobalKloterFixture();
    $module = Modul::create([
        'level_id' => $fixture['level']->id,
        'program_pembelajaran_id' => $fixture['programA']->id,
        'title' => 'Quiz scope week',
        'week_number' => 1,
        'status' => 'published',
    ]);
    $day = HariModul::create([
        'module_id' => $module->id, 'day_number' => 1, 'title' => 'Quiz scope day', 'status' => 'published',
    ]);
    $otherModule = Modul::create([
        'level_id' => $fixture['level']->id, 'program_pembelajaran_id' => $fixture['programB']->id,
        'title' => 'Other program week', 'week_number' => 1, 'status' => 'published',
    ]);
    $quiz = Kuis::create([
        'module_id' => $module->id, 'module_day_id' => $day->id, 'type' => 'multiple_choice',
        'passing_score' => 70, 'time_limit' => 120, 'status' => 'published',
    ]);
    $question = Soal::create([
        'quiz_id' => $quiz->id, 'type' => 'multiple_choice', 'question_text' => 'Original question',
        'correct_answer' => 'A', 'options' => ['A', 'B'], 'order' => 1, 'points' => 1,
    ]);
    $sameProgramMentor = Pengguna::factory()->create(['role' => 'admin', 'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER]);
    KloterBelajar::create([
        'program_pembelajaran_id' => $fixture['programA']->id, 'admin_id' => $sameProgramMentor->id,
        'nama' => 'Other cohort in program A', 'kode' => 'KLT-QUIZ-SHARED', 'status' => 'active',
        'tanggal_mulai' => now()->subWeek(), 'tanggal_selesai' => now()->addMonth(),
    ]);
    $unassignedMentor = Pengguna::factory()->create(['role' => 'admin', 'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER]);
    $legacyGlobalAdmin = Pengguna::factory()->create(['role' => 'admin', 'admin_scope' => null]);

    return [...$fixture, ...compact('module', 'otherModule', 'quiz', 'question', 'sameProgramMentor', 'unassignedMentor', 'legacyGlobalAdmin')];
}

it('allows quiz authoring scope for global admins and mentors sharing the assigned program', function (string $actorKey) {
    $fixture = quizAuthoringScopeFixture();
    $quiz = $fixture['quiz'];
    $this->actingAs($fixture[$actorKey]);

    $this->post(route('admin.quizzes.builder.update', $quiz), [
        'passing_score' => 80, 'time_limit' => 90,
        'questions' => [[
            'id' => $fixture['question']->id, 'type' => 'multiple_choice', 'question_text' => 'Updated question',
            'correct_answer' => 'A', 'options' => ['A', 'B'], 'points' => 1,
        ]],
    ])->assertRedirect()->assertSessionHasNoErrors();
    expect($quiz->fresh()->passing_score)->toBe(80)
        ->and($quiz->fresh()->time_limit)->toBe(90)
        ->and($fixture['question']->fresh()->question_text)->toBe('Updated question');

    $snapshot = fn () => [$quiz->fresh()->getAttributes(), $quiz->questions()->get()->toArray()];
    $before = $snapshot();
    $csv = "type,question_text,correct_answer,options,explanation,audio_url,points\nmultiple_choice,Imported question,A,A|B,Explanation,,1\n";
    $this->post(route('admin.quizzes.questions.import.preview', $quiz), [
        'import_file' => UploadedFile::fake()->createWithContent('quiz.csv', $csv),
    ])->assertOk()->assertJsonPath('valid_count', 1);
    expect($snapshot())->toBe($before);

    foreach (['csv', 'xlsx'] as $format) {
        $this->get(route('admin.quizzes.questions.template', ['quiz' => $quiz, 'format' => $format]))
            ->assertOk()->assertDownload('toku-up-quiz-import-template-v1.'.$format);
        expect($snapshot())->toBe($before);
    }

    $this->post(route('admin.quizzes.questions.import', $quiz), [
        'import_file' => UploadedFile::fake()->createWithContent('quiz.csv', $csv),
    ])->assertRedirect()->assertSessionHasNoErrors();
    expect($quiz->questions()->count())->toBe(2)
        ->and($fixture['question']->fresh()->question_text)->toBe('Updated question')
        ->and($quiz->questions()->where('question_text', 'Imported question')->exists())->toBeTrue()
        ->and($quiz->fresh()->getAttributes())->toBe($before[0]);
})->with(['globalAdmin', 'kloterAdmin', 'sameProgramMentor', 'legacyGlobalAdmin']);

it('rejects quiz authoring scope outside the assigned program without mutations', function (string $actorKey) {
    $fixture = quizAuthoringScopeFixture();
    $quiz = $fixture['quiz'];
    $snapshot = fn () => [$quiz->fresh()->getAttributes(), $quiz->questions()->get()->toArray()];
    $before = $snapshot();
    $this->actingAs($fixture[$actorKey]);
    $this->mock(ImportSpreadsheetService::class)->shouldNotReceive('rows');
    $this->mock(TemplateExcelService::class)->shouldNotReceive('csvResponse', 'xlsxPath');

    foreach ([[], [[
        'id' => $fixture['question']->id, 'type' => 'multiple_choice', 'question_text' => 'Forbidden update',
        'correct_answer' => 'B', 'options' => ['A', 'B'], 'points' => 5,
    ]]] as $questions) {
        $this->postJson(route('admin.quizzes.builder.update', $quiz), [
            'module_id' => $fixture['otherModule']->id, 'passing_score' => 33, 'time_limit' => 30, 'questions' => $questions,
        ])->assertForbidden();
        expect($snapshot())->toBe($before);
    }

    foreach (['admin.quizzes.questions.import', 'admin.quizzes.questions.import.preview'] as $routeName) {
        $this->post(route($routeName, $quiz), [
            'import_file' => UploadedFile::fake()->createWithContent('quiz.csv', "question_text,correct_answer,options\nForbidden import,A,A|B\n"),
        ])->assertForbidden();
        expect($snapshot())->toBe($before);
    }
    foreach (['csv', 'xlsx'] as $format) {
        $this->get(route('admin.quizzes.questions.template', ['quiz' => $quiz, 'format' => $format]))->assertForbidden();
        expect($snapshot())->toBe($before);
    }
})->with(['otherKloterAdmin', 'unassignedMentor', 'studentA']);

it('checks quiz authoring scope before payload validation', function () {
    $fixture = quizAuthoringScopeFixture();
    $this->actingAs($fixture['otherKloterAdmin']);
    foreach (['admin.quizzes.builder.update', 'admin.quizzes.questions.import', 'admin.quizzes.questions.import.preview'] as $routeName) {
        $this->postJson(route($routeName, $fixture['quiz']), [])->assertForbidden();
    }
});

it('keeps shared content routes available to global and kloter admins', function () {
    $fixture = createAdminGlobalKloterFixture();

    $this->actingAs($fixture['globalAdmin'])
        ->get(route('admin.modules.index', ['program_id' => $fixture['programA']->id]))
        ->assertOk();

    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.modules.index', ['program_id' => $fixture['programA']->id]))
        ->assertOk();
});

it('activates a self paced class immediately after successful payment', function () {
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Mandiri Scope A',
        'slug' => 'mandiri-scope-a',
        'scope_type' => 'program',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'price' => 79000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $transaction = Transaksi::create([
        'transaction_code' => 'TRX-MANDIRI-SCOPE-A',
        'user_id' => $student->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'program',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'amount' => 79000,
        'payment_method' => 'midtrans',
        'status' => 'success',
        'processed_at' => now(),
    ]);

    $subscription = app(AksesLanggananService::class)->activateFromTransaction($transaction);

    foreach ([7, 3, 1, 0] as $index => $days) {
        $this->travelTo($subscription->end_date->copy()->subDays($days)->setTime(8, 0));
        $this->artisan('subscriptions:remind')->assertSuccessful();
        $student->unreadNotifications->markAsRead();
        $student->unsetRelation('unreadNotifications');
        $this->artisan('subscriptions:remind')->assertSuccessful();
        expect($student->notifications()->where('data->type', 'subscription_reminder')->count())->toBe($index + 1);
    }
    $this->travelBack();

    expect($subscription)->not->toBeNull()
        ->and($subscription->scope_type)->toBe('program')
        ->and($transaction->fresh()->subscription_id)->toBe($subscription->id)
        ->and($student->fresh()->subscription_status)->toBe('premium');
});

it('keeps lifetime access after plan edits and skips reminders', function () {
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Mandiri Scope A',
        'slug' => 'mandiri-scope-a',
        'scope_type' => 'program',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'price' => 79000,
        'duration_days' => 30,
        'is_lifetime' => true,
        'is_active' => true,
    ]);
    $transaction = Transaksi::create([
        'transaction_code' => 'TRX-MANDIRI-SCOPE-A',
        'user_id' => $student->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'program',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'amount' => 79000,
        'payment_method' => 'midtrans',
        'status' => 'success',
        'processed_at' => now(),
    ]);

    $subscription = app(AksesLanggananService::class)->activateFromTransaction($transaction);

    $plan->update(['is_lifetime' => false]);
    $this->artisan('subscriptions:expire')->assertSuccessful();
    $this->artisan('subscriptions:remind')->assertSuccessful();
    $access = app(\App\Services\AksesPremiumService::class)->statusAkses($student->fresh());
    expect($subscription->fresh()->end_date)->toBeNull()
        ->and($access['is_premium'])->toBeTrue()
        ->and($access['premium_days_left'])->toBeNull()
        ->and($access['should_show_upgrade'])->toBeFalse()
        ->and($student->notifications()->count())->toBe(0);

    expect($subscription)->not->toBeNull()
        ->and($subscription->scope_type)->toBe('program')
        ->and($transaction->fresh()->subscription_id)->toBe($subscription->id)
        ->and($student->fresh()->subscription_status)->toBe('premium');
});

it('keeps mentor access pending until its assigned admin approves it idempotently', function (bool $lifetime) {
    Notification::fake();
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Mentor Scope A',
        'is_lifetime' => $lifetime,
        'slug' => 'mentor-scope-a',
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'price' => 99000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $transaction = Transaksi::create([
        'transaction_code' => 'TRX-MENTOR-SCOPE-A',
        'user_id' => $student->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'kloter_belajar_id' => $fixture['kloterA']->id,
        'amount' => 99000,
        'payment_method' => 'midtrans',
        'status' => 'success',
        'processed_at' => now(),
    ]);
    $plan->update(['duration_days' => 1, 'is_lifetime' => ! $lifetime]);
    $fixture['kloterA']->update(['tanggal_mulai' => today()->addWeek(), 'tanggal_selesai' => today()->addDays(60)]);
    $membership = app(KloterBelajarService::class)->reservePaymentSeat(
        $student,
        $fixture['kloterA'],
        $transaction
    );

    $subscription = app(AksesLanggananService::class)->activateFromTransaction($transaction);
    $membership->refresh();

    expect($subscription)->toBeNull()
        ->and($membership->status)->toBe('paid_pending_approval')
        ->and($transaction->fresh()->subscription_id)->toBeNull();

    $this->actingAs($fixture['otherKloterAdmin'])
        ->patch(route('admin.kloters.enrollments.approve', [$fixture['kloterA'], $membership]))
        ->assertForbidden();

    $this->actingAs($fixture['kloterAdmin'])
        ->patch(route('admin.kloters.enrollments.approve', [$fixture['kloterA'], $membership]))
        ->assertRedirect();
    $this->actingAs($fixture['kloterAdmin'])
        ->patch(route('admin.kloters.enrollments.approve', [$fixture['kloterA'], $membership]))
        ->assertRedirect();

    expect($membership->fresh()->status)->toBe('active')
        ->and($transaction->fresh()->subscription->start_date->toDateString())->toBe(today()->addWeek()->toDateString())
        ->and($transaction->fresh()->subscription->end_date?->toDateString())->toBe($lifetime ? null : today()->addDays(90)->toDateString())
        ->and($transaction->fresh()->subscription_id)->not->toBeNull()
        ->and(Langganan::where('user_id', $student->id)
            ->where('program_pembelajaran_id', $fixture['programA']->id)
            ->count())->toBe(1);
    $access = app(\App\Services\AksesPremiumService::class);
    expect($access->statusAkses($student)['state'])->toBe('upcoming')
        ->and($access->isPremium($student))->toBeFalse();
    $fixture['kloterA']->update(['tanggal_selesai' => today()->addDays(64)]);
    $fixture['kloterA']->update(['tanggal_selesai' => today()->addDays(62)]);
    $fixture['kloterA']->update(['tanggal_selesai' => today()->addDays(64)]);
    expect($transaction->fresh()->subscription->end_date?->toDateString())->toBe($lifetime ? null : today()->addDays(94)->toDateString());
    $membership->update(['status' => 'removed']);
    $this->travel(100)->days();
    $this->artisan('subscriptions:expire')->assertSuccessful();
    expect(app(\App\Services\AksesPremiumService::class)->punyaAksesKelas($student, $fixture['programA']->id))->toBe($lifetime);
    $this->travelBack();
})->with([false, true]);

it('preserves permanent access when another key grants temporary access', function () {
    Notification::fake();
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    foreach ([true, false] as $lifetime) {
        $key = $fixture['programA']->accessKeys()->create([
            'scope_type' => 'program',
            'code' => $lifetime ? 'FOREVER' : 'TEMP',
            'is_lifetime' => $lifetime,
            'duration_days' => 7,
        ]);
        $grant = app(AksesLanggananService::class)->activateFromAccessKey($student, $key);
        expect($grant->end_date === null)->toBe($lifetime);
    }
    $this->artisan('subscriptions:remind')->assertSuccessful();
    Notification::assertNotSentTo($student, \App\Notifications\NotifikasiPengguna::class,
        fn ($notification) => $notification->toArray($student)['type'] === 'subscription_reminder');
    $this->travel(10)->days();
    $this->artisan('subscriptions:expire')->assertSuccessful();
    expect($student->fresh()->subscription_status)->toBe('premium')
        ->and(app(\App\Services\AksesPremiumService::class)->punyaAksesKelas($student, $fixture['programA']->id))->toBeTrue();
    $this->travelBack();
});

it('allows global admin to approve enrollment from any active cohort', function () {
    Notification::fake();
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Mentor Global Approval',
        'slug' => 'mentor-global-approval',
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programB']->id,
        'price' => 99000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $transaction = Transaksi::create([
        'transaction_code' => 'TRX-GLOBAL-APPROVAL',
        'user_id' => $student->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programB']->id,
        'kloter_belajar_id' => $fixture['kloterB']->id,
        'amount' => 99000,
        'payment_method' => 'midtrans',
        'status' => 'success',
        'processed_at' => now(),
    ]);
    $membership = AnggotaKloter::create([
        'kloter_belajar_id' => $fixture['kloterB']->id,
        'user_id' => $student->id,
        'transaction_id' => $transaction->id,
        'joined_at' => now(),
        'status' => 'paid_pending_approval',
    ]);

    $this->actingAs($fixture['globalAdmin'])
        ->patch(route('admin.kloters.enrollments.approve', [$fixture['kloterB'], $membership]))
        ->assertRedirect();

    expect($membership->fresh()->status)->toBe('active')
        ->and($transaction->fresh()->subscription_id)->not->toBeNull();
});

it('does not recreate a missing mentor reservation after payment succeeds', function () {
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Mentor Missing Reservation',
        'slug' => 'mentor-missing-reservation',
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'price' => 99000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $transaction = Transaksi::create([
        'transaction_code' => 'TRX-MISSING-RESERVATION',
        'user_id' => $student->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'kloter_belajar_id' => $fixture['kloterA']->id,
        'amount' => 99000,
        'payment_method' => 'midtrans',
        'status' => 'success',
        'processed_at' => now(),
    ]);

    expect(fn () => app(AksesLanggananService::class)->activateFromTransaction($transaction))
        ->toThrow(ValidationException::class);

    expect(AnggotaKloter::where('transaction_id', $transaction->id)->exists())->toBeFalse()
        ->and($transaction->fresh()->subscription_id)->toBeNull();
});

it('shows every student to global admin and only assigned students to kloter admin', function () {
    $fixture = createAdminGlobalKloterFixture();

    $this->actingAs($fixture['globalAdmin'])
        ->get(route('admin.users'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/DataUser/DataUser')
            ->where('adminScope', Pengguna::ADMIN_SCOPE_GLOBAL)
            ->has('students.data', 2)
            ->has('kloters', 2));

    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.users'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/DataUser/DataUser')
            ->where('adminScope', Pengguna::ADMIN_SCOPE_KLOTER)
            ->has('students.data', 1)
            ->where('students.data.0.id', $fixture['studentA']->id)
            ->has('kloters', 1));
});

it('shows pending approvals from every managed cohort without requiring a cohort filter', function () {
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Mentor Approval Scope A',
        'slug' => 'mentor-approval-scope-a',
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'price' => 99000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $transaction = Transaksi::create([
        'transaction_code' => 'TRX-PENDING-APPROVAL-SCOPE-A',
        'user_id' => $student->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'kloter_belajar_id' => $fixture['kloterA']->id,
        'amount' => 99000,
        'payment_method' => 'midtrans',
        'status' => 'success',
        'processed_at' => now(),
    ]);
    AnggotaKloter::create([
        'kloter_belajar_id' => $fixture['kloterA']->id,
        'user_id' => $student->id,
        'transaction_id' => $transaction->id,
        'joined_at' => now(),
        'status' => 'paid_pending_approval',
    ]);

    $unpaidTransaction = Transaksi::create([
        'transaction_code' => 'TRX-NOT-PAID-APPROVAL',
        'user_id' => $fixture['studentB']->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'kloter',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'kloter_belajar_id' => $fixture['kloterA']->id,
        'amount' => 99000,
        'payment_method' => 'midtrans',
        'status' => 'pending',
    ]);
    AnggotaKloter::create([
        'kloter_belajar_id' => $fixture['kloterA']->id,
        'user_id' => $fixture['studentB']->id,
        'transaction_id' => $unpaidTransaction->id,
        'joined_at' => now(),
        'status' => 'paid_pending_approval',
    ]);

    $this->actingAs($fixture['globalAdmin'])
        ->get(route('admin.users'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/DataUser/DataUser')
            ->has('pendingEnrollments', 1)
            ->where('pendingEnrollments.0.kloter.id', $fixture['kloterA']->id)
            ->where('pendingEnrollments.0.kloter.mentor.id', $fixture['kloterAdmin']->id)
            ->where('pendingEnrollments.0.user.id', $student->id));
});

it('rejects student and cohort access outside a kloter admin assignment', function () {
    $fixture = createAdminGlobalKloterFixture();

    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.users.show', $fixture['studentB']))
        ->assertForbidden();

    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.users', ['kloter' => $fixture['kloterB']->id]))
        ->assertNotFound();

    $this->actingAs($fixture['kloterAdmin'])
        ->patch(route('admin.kloters.schedule.update', $fixture['kloterB']), [
            'tanggal_mulai' => now()->toDateString(),
            'tanggal_selesai' => now()->addMonth()->toDateString(),
        ])
        ->assertForbidden();
});

it('renders a content workspace for global admin and an intervention workspace for kloter admin', function () {
    $fixture = createAdminGlobalKloterFixture();

    $this->actingAs($fixture['globalAdmin'])
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Beranda/Beranda')
            ->where('workspace', 'content')
            ->where('adminScope', Pengguna::ADMIN_SCOPE_GLOBAL)
            ->has('stats', 4)
            ->has('actionItems', 3));

    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.dashboard', ['kloter' => $fixture['kloterA']->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Beranda/Beranda')
            ->where('workspace', 'kloter')
            ->where('adminScope', Pengguna::ADMIN_SCOPE_KLOTER)
            ->where('cohorts.0.id', $fixture['kloterA']->id)
            ->has('stats', 4)
            ->has('actionItems', 3));
});

it('links global admin priorities to the affected items and keeps day progress scoped', function () {
    $fixture = quizAuthoringScopeFixture();
    $day = $fixture['quiz']->day;
    $foreignDay = HariModul::create(['module_id' => $fixture['otherModule']->id, 'day_number' => 1, 'title' => 'Other day', 'status' => 'published']);
    foreach ([$day, $foreignDay] as $completedDay) {
        ProgresHariModul::create(['user_id' => $fixture['studentA']->id, 'module_day_id' => $completedDay->id, 'completed_at' => now()]);
    }

    $emptyQuiz = Kuis::create(['module_id' => $fixture['module']->id, 'module_day_id' => $day->id, 'type' => 'multiple_choice', 'status' => 'draft']);
    $this->actingAs($fixture['globalAdmin'])
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('actionItems.0.href', route('admin.modules.index', ['program_id' => $fixture['programA']->id, 'week_id' => $fixture['module']->id, 'focus' => 'roadmap']))
            ->where('actionItems.1.href', route('admin.quizzes.builder', $emptyQuiz))
            ->where('actionItems.2.href', route('admin.modules.presentations.builder', $fixture['module'])));
    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.users', ['kloter' => $fixture['kloterA']->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('students.data.0.id', $fixture['studentA']->id)
            ->where('students.data.0.days_done', 1)
            ->where('students.data.0.lessons_done', 0));
});

it('returns an empty student scope when a kloter admin has no assignment', function () {
    createAdminGlobalKloterFixture();
    $unassigned = Pengguna::factory()->create([
        'role' => 'admin',
        'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER,
        'status' => 'active',
    ]);

    $this->actingAs($unassigned)
        ->get(route('admin.users'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/DataUser/DataUser')
            ->has('students.data', 0)
            ->has('kloters', 0));
});

it('lets an assigned admin update schedule and manage roster without deleting access', function () {
    $fixture = createAdminGlobalKloterFixture();
    $candidate = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $plan = PaketPembayaran::create([
        'name' => 'Program Scope A',
        'slug' => 'program-scope-a-plan',
        'scope_type' => 'program',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'price' => 10000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $subscription = Langganan::create([
        'user_id' => $candidate->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'program',
        'program_pembelajaran_id' => $fixture['programA']->id,
        'status' => 'active',
        'start_date' => now()->toDateString(),
        'end_date' => now()->addMonth()->toDateString(),
        'auto_renew' => false,
    ]);

    $this->actingAs($fixture['kloterAdmin'])
        ->patch(route('admin.kloters.schedule.update', $fixture['kloterA']), [
            'tanggal_mulai' => now()->addDay()->toDateString(),
            'tanggal_selesai' => now()->addMonths(2)->toDateString(),
        ])
        ->assertRedirect();

    $this->actingAs($fixture['kloterAdmin'])
        ->post(route('admin.kloters.users.store', $fixture['kloterA']), [
            'user_id' => $candidate->id,
        ])
        ->assertRedirect();

    $membership = AnggotaKloter::where('kloter_belajar_id', $fixture['kloterA']->id)
        ->where('user_id', $candidate->id)
        ->firstOrFail();

    expect($membership->status)->toBe('active')
        ->and($subscription->fresh()->kloter_belajar_id)->toBe($fixture['kloterA']->id);

    $this->actingAs($fixture['kloterAdmin'])
        ->delete(route('admin.kloters.users.destroy', [$fixture['kloterA'], $candidate]))
        ->assertRedirect();

    expect($membership->fresh()->status)->toBe('removed')
        ->and($subscription->fresh()->status)->toBe('active');
});

it('allows superadmin to provision scoped admins and lists active admins as instructors', function () {
    $fixture = createAdminGlobalKloterFixture();
    $superadmin = Pengguna::factory()->create([
        'role' => 'superadmin',
        'admin_scope' => null,
        'status' => 'active',
    ]);

    $this->actingAs($superadmin)
        ->post(route('superadmin.admins.store'), [
            'username' => 'Mentor Kelas Baru',
            'email' => 'admin-kloter-baru@example.com',
            'password' => 'password1234',
            'role' => 'admin',
            'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER,
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('users', [
        'email' => 'admin-kloter-baru@example.com',
        'role' => 'admin',
        'admin_scope' => Pengguna::ADMIN_SCOPE_KLOTER,
    ]);
    $newKloterAdmin = Pengguna::where('email', 'admin-kloter-baru@example.com')->firstOrFail();

    $this->actingAs($superadmin)
        ->get(route('superadmin.kloters'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('SuperAdmin/Kloter/Kloter')
            ->has('admins', 4)
            ->where('admins', fn ($admins) => collect($admins)->pluck('id')->contains($newKloterAdmin->id)
                && collect($admins)->pluck('id')->contains($fixture['globalAdmin']->id)));
});

it('opens live classroom setup with assigned cohorts for kloter admin and all cohorts for global admin', function () {
    $fixture = createAdminGlobalKloterFixture();

    $this->actingAs($fixture['kloterAdmin'])
        ->get(route('admin.live-classes.create', ['program_id' => $fixture['programA']->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/RuangKelas/Show')
            ->where('setup.program.id', $fixture['programA']->id)
            ->has('setup.kloters', 1)
            ->where('setup.kloters.0.id', $fixture['kloterA']->id));

    $this->actingAs($fixture['globalAdmin'])
        ->get(route('admin.live-classes.create', ['program_id' => $fixture['programA']->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/RuangKelas/Show')
            ->has('setup.kloters', 1)
            ->where('setup.kloters.0.id', $fixture['kloterA']->id));
});

it('prevents removing kloter scope while an admin still owns a cohort', function () {
    $fixture = createAdminGlobalKloterFixture();
    $superadmin = Pengguna::factory()->create([
        'role' => 'superadmin',
        'admin_scope' => null,
        'status' => 'active',
    ]);

    $this->actingAs($superadmin)
        ->patch(route('superadmin.admins.scope', $fixture['kloterAdmin']), [
            'admin_scope' => Pengguna::ADMIN_SCOPE_GLOBAL,
        ])
        ->assertSessionHasErrors('admin_scope');

    expect($fixture['kloterAdmin']->fresh()->admin_scope)->toBe(Pengguna::ADMIN_SCOPE_KLOTER);
});

it('prevents a superadmin from resetting their own password', function () {
    $superadmin = Pengguna::factory()->create([
        'role' => 'superadmin',
        'admin_scope' => null,
        'status' => 'active',
    ]);
    $passwordHash = $superadmin->password;

    $this->actingAs($superadmin)
        ->post(route('superadmin.admins.reset-password', $superadmin))
        ->assertUnprocessable();

    expect($superadmin->fresh()->password)->toBe($passwordHash);
});

it('seeds global and kloter admins and assigns demo cohorts to the kloter admin', function () {
    Pengguna::factory()->unverified()->create([
        'email' => 'admin@toku-up.com',
        'password' => Hash::make('password-client'),
        'role' => 'admin',
        'status' => 'active',
    ]);

    $this->seed(DemoDataSeeder::class);
    $this->seed(DemoDataSeeder::class);

    $globalAdmin = Pengguna::where('email', 'admin@toku-up.com')->firstOrFail();
    $kloterAdmin = Pengguna::where('email', 'admin.kloter@toku-up.com')->firstOrFail();

    expect($globalAdmin->admin_scope)->toBe(Pengguna::ADMIN_SCOPE_GLOBAL)
        ->and($kloterAdmin->admin_scope)->toBe(Pengguna::ADMIN_SCOPE_KLOTER)
        ->and($globalAdmin->hasVerifiedEmail())->toBeTrue()
        ->and($kloterAdmin->hasVerifiedEmail())->toBeTrue()
        ->and(Hash::check(PenggunaSeeder::DEMO_PASSWORD, $globalAdmin->password))->toBeTrue()
        ->and(Pengguna::where('email', 'admin.kloter@toku-up.com')->count())->toBe(1);

    expect(KloterBelajar::where('admin_id', $kloterAdmin->id)->count())->toBe(1)
        ->and(KloterBelajar::where('admin_id', $globalAdmin->id)->count())->toBe(0);
});

it('stacks paid time and honors Jakarta midnight for a renewal', function () {
    $this->travelTo(\Illuminate\Support\Carbon::parse('2027-03-09 17:05:00', 'UTC'));
    $fixture = createAdminGlobalKloterFixture();
    $student = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);
    $service = app(AksesLanggananService::class);
    foreach ([21, 30] as $days) {
        $key = $fixture['programA']->accessKeys()->create([
            'scope_type' => 'program', 'code' => 'EXTEND-'.$days, 'duration_days' => $days,
        ]);
        $grant = $service->activateFromAccessKey($student, $key);
    }
    expect($grant->end_date->toDateString())->toBe('2027-04-30');
    $this->travelTo(\Illuminate\Support\Carbon::parse('2027-04-30 16:59:59', 'UTC'));
    $access = app(\App\Services\AksesPremiumService::class);
    expect($access->isPremium($student))->toBeTrue();
    $this->travelTo(\Illuminate\Support\Carbon::parse('2027-04-30 17:00:00', 'UTC'));
    expect($access->isPremium($student))->toBeFalse();
    $this->artisan('subscriptions:expire')->assertSuccessful();
    $this->artisan('subscriptions:remind')->assertSuccessful();
    expect($student->notifications()->where('data->type', 'subscription_reminder')->count())->toBe(1);
    $this->travelBack();
});

it('allows audited recovery only for the right student without shortening or reviving cancelled grants', function () {
    $f = createAdminGlobalKloterFixture();
    $user = $f['studentA'];
    $admin = Pengguna::factory()->create(['role' => 'superadmin', 'status' => 'active']);
    $grant = $user->subscriptions()->create([
        'payment_plan_id' => app(AksesLanggananService::class)->accessKeyPlanForProgram($f['programA'])->id,
        'scope_type' => 'program', 'program_pembelajaran_id' => $f['programA']->id,
        'status' => 'expired', 'start_date' => today()->subMonth(), 'end_date' => today()->subDay(),
    ]);
    $url = route('superadmin.users.restore-access', [$user, $grant]);
    $data = ['reason' => 'Restore confirmed access', 'is_lifetime' => false, 'end_date' => today()->addMonth()->toDateString()];
    $this->actingAs($admin)->patch(route('superadmin.users.restore-access', [$f['studentB'], $grant]), $data)->assertNotFound();
    $this->patch($url, $data)->assertSessionHasNoErrors();
    expect($grant->fresh()->status)->toBe('active');
    $this->patch($url, $data)->assertSessionHasErrors('end_date');
    $this->patch($url, ['reason' => 'Permanent upgrade', 'is_lifetime' => true])->assertSessionHasNoErrors();
    expect($grant->fresh()->is_lifetime)->toBeTrue()
        ->and(\App\Models\LogAktivitas::where('action', 'subscription.restored')->count())->toBe(2);
    $grant->update(['status' => 'cancelled', 'is_lifetime' => false, 'end_date' => today()]);
    $this->patch($url, $data)->assertSessionHasErrors('reason');
});

it('notifies members once for each cohort milestone', function () {
    $f = createAdminGlobalKloterFixture();
    $today = Langganan::hariIni();
    $f['kloterA']->update(['tanggal_mulai' => $today->copy()->addDays(7), 'tanggal_selesai' => $today->copy()->addDays(30)]);
    foreach ([0, 6, 27, 31] as $index => $days) {
        $this->travelTo($today->copy()->addDays($days)->setTime(5, 0));
        $this->artisan('subscriptions:remind')->assertSuccessful();
        $this->artisan('subscriptions:remind')->assertSuccessful();
        expect($f['studentA']->notifications()->where('data->type', 'cohort_reminder')->count())->toBe($index + 1);
    }
    $this->travelBack();
});

it('preserves paid mentor access when moving a student or when the last seat is reserved', function (bool $reserved) {
    Notification::fake();
    $fixture = createAdminGlobalKloterFixture();
    $student = $fixture['studentA'];
    $origin = $fixture['kloterA'];
    $target = $origin->replicate();
    $target->kode = 'TRANSFER-N3';
    $target->max_siswa = 1;
    $target->save();
    $plan = PaketPembayaran::create([
        'name' => 'Mentor N3', 'slug' => 'mentor-transfer', 'price' => 99000,
        'scope_type' => 'kloter', 'program_pembelajaran_id' => $fixture['programA']->id,
    ]);
    $grant = $student->subscriptions()->create([
        'payment_plan_id' => $plan->id, 'kloter_belajar_id' => $origin->id,
        'scope_type' => 'kloter', 'program_pembelajaran_id' => $fixture['programA']->id,
        'status' => 'active', 'start_date' => today()->subWeek(), 'end_date' => today()->addMonth(),
    ]);
    $membership = $origin->anggota()->where('user_id', $student->id)->firstOrFail();
    $membership->update(['subscription_id' => $grant->id]);
    if ($reserved) {
        $target->anggota()->create([
            'user_id' => $fixture['studentB']->id, 'status' => 'paid_pending_approval', 'joined_at' => now(),
        ]);
    }

    $admin = Pengguna::factory()->create(['role' => 'superadmin', 'status' => 'active']);
    $this->actingAs($admin)->get(route('superadmin.kloters', ['selected' => $target->id]))
        ->assertInertia(fn (Assert $page) => $page->where('selectedKloter.remaining_seats', $reserved ? 0 : 1));
    $response = $this->post(route('superadmin.kloters.users.store', $target), ['user_id' => $student->id]);
    $destination = $target->anggota()->where('user_id', $student->id)->first();
    if ($reserved) {
        $response->assertSessionHasErrors('kloter');
        expect($destination)->toBeNull()
            ->and($membership->fresh()->status)->toBe('active')
            ->and($membership->fresh()->subscription_id)->toBe($grant->id);
    } else {
        $response->assertSessionHasNoErrors();
        expect($destination->status)->toBe('active')
            ->and($destination->subscription_id)->toBe($grant->id)
            ->and($membership->fresh()->status)->toBe('transferred')
            ->and($membership->fresh()->subscription_id)->toBeNull();
    }
    expect($grant->fresh()->kloter_belajar_id)->toBe($reserved ? $origin->id : $target->id)
        ->and($grant->fresh()->end_date->toDateString())->toBe($grant->end_date->toDateString())
        ->and(app(\App\Services\AksesPremiumService::class)->punyaAksesKelas($student, $fixture['programA']->id))->toBeTrue();
})->with([false, true]);
