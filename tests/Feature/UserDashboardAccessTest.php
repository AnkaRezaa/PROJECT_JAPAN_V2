<?php

use App\Models\Langganan;
use App\Models\LevelPembelajaran;
use App\Models\PaketPembayaran;
use App\Models\Pengguna;
use App\Models\ProgramPembelajaran;
use App\Services\AksesPremiumService;
use Database\Seeders\DemoDataSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('separates an expired class from an active subscription to a draft mentor class', function () {
    $this->travelTo(now()->setDate(2026, 12, 31)->setTime(12, 0));
    $this->seed(DemoDataSeeder::class);
    $student = Pengguna::where('email', 'student2@toku-up.com')->sole();
    $mentor = $student->subscriptions()->sole();
    $mentor->programPembelajaran->update(['status' => 'draft']);
    $mandiri = Langganan::where('scope_type', 'program')->sole();
    $program = $mandiri->programPembelajaran;
    $mandiri->update(['user_id' => $student->id, 'start_date' => '2026-11-26', 'end_date' => '2026-12-26', 'status' => 'expired']);
    $student->progress()->create(['module_id' => $program->modules()->firstOrFail()->id, 'completed_at' => now()->subWeek(), 'score' => 90]);

    $this->actingAs($student)->get(route('user.kelas.index'))->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.access_status.state', 'expired')
            ->where('auth.user.access_status.is_premium', false)
            ->where('auth.user.access_status.active_until_label', null)
            ->where('auth.user.access_status.classes.0.state', 'unavailable')
            ->where('programs.0.access_state', 'expired')
            ->where('programs.0.access_date_label', '26 Desember 2026')
            ->where('programs.0.is_trial_active', false)
            ->where('programs.0.completed_lessons', 1));
    $this->get(route('user.dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.access_status.state', 'expired')
        ->has('learningDashboard.programs', 0)
        ->has('recentProgress', 1));

    $this->get(route('user.modul.program', $program->slug))->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('program.access_state', 'expired')
            ->where('weeks.0.status', 'done')
            ->where('weeks.1.lock_reason', 'Akses kelas berakhir pada 26 Desember 2026. Progres tetap tersimpan.'));
});

it('uses the actual last day of access, even before the expiry scheduler runs', function () {
    $this->seed(DemoDataSeeder::class);
    $subscription = Langganan::where('scope_type', 'program')->sole();
    $student = $subscription->user;
    $service = app(AksesPremiumService::class);
    $subscription->update(['end_date' => today()]);
    expect($service->statusAkses($student)['state'])->toBe('active');
    $this->travel(1)->day();
    expect($service->statusAkses($student)['state'])->toBe('expired');
    $new = $subscription->replicate();
    $new->end_date = today()->addMonth();
    $new->save();
    expect($service->statusAkses($student)['active_program_count'])->toBe(1)
        ->and($service->statusAkses($student)['classes'])->toHaveCount(1);
});

it('keeps independent expiry dates for active classes and checks mentor membership', function () {
    $this->seed(DemoDataSeeder::class);
    $mentor = Langganan::where('scope_type', 'kloter')->sole();
    $student = $mentor->user;
    $mandiri = Langganan::where('scope_type', 'program')->sole();
    $mandiri->update(['user_id' => $student->id]);
    $service = app(AksesPremiumService::class);
    $status = $service->statusAkses($student);
    expect($status['active_program_count'])->toBe(2)
        ->and($status['active_until_label'])->toBeNull()
        ->and(array_column($status['classes'], 'end_date'))->toBe([$mentor->end_date->toDateString(), $mandiri->end_date->toDateString()]);
    $mentor->anggotaKloter()->update(['status' => 'removed']);
    expect($service->statusAkses($student)['active_program_ids'])->toBe([$mandiri->program_pembelajaran_id]);
});

it('does not show a self-paced class as waiting for a cohort schedule', function () {
    $level = LevelPembelajaran::create([
        'level_name' => 'N3 DA',
        'stage' => 93,
        'is_premium' => true,
    ]);
    $program = ProgramPembelajaran::create([
        'level_id' => $level->id,
        'title' => 'Kelas Mandiri Dashboard',
        'slug' => 'kelas-mandiri-dashboard',
        'status' => 'published',
        'sort_order' => 1,
    ]);
    $plan = PaketPembayaran::create([
        'name' => 'Paket Mandiri Dashboard',
        'slug' => 'paket-mandiri-dashboard',
        'scope_type' => 'program',
        'program_pembelajaran_id' => $program->id,
        'price' => 79000,
        'duration_days' => 30,
        'is_active' => true,
    ]);
    $user = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);

    Langganan::create([
        'user_id' => $user->id,
        'payment_plan_id' => $plan->id,
        'scope_type' => 'program',
        'program_pembelajaran_id' => $program->id,
        'status' => 'active',
        'start_date' => today(),
        'end_date' => today()->addDays(30),
    ]);

    $this->actingAs($user)
        ->get(route('user.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('User/Beranda/Beranda')
            ->where('learningDashboard.programs.0.id', $program->id)
            ->where('learningDashboard.programs.0.waiting_for_kloter', false));
});

it('displays published programs as trial on user kelas page for unsubscribed user', function () {
    $level = LevelPembelajaran::create([
        'level_name' => 'N4 Test',
        'stage' => 94,
        'is_premium' => true,
    ]);
    $program = ProgramPembelajaran::create([
        'level_id' => $level->id,
        'title' => 'Kelas Trial Test',
        'slug' => 'kelas-trial-test',
        'status' => 'published',
        'sort_order' => 1,
    ]);
    $user = Pengguna::factory()->create(['role' => 'user', 'status' => 'active']);

    $this->actingAs($user)
        ->get(route('user.kelas.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('User/Kelas/KelasPage')
            ->has('programs')
            ->where('programs', fn ($items) => collect($items)->contains(fn ($item) => $item['id'] === $program->id && $item['has_class_access'] === false)));
});

it('distinguishes a future cohort from permanent material access after membership ends', function () {
    $this->seed(DemoDataSeeder::class);
    $grant = Langganan::where('scope_type', 'kloter')->sole();
    $member = $grant->anggotaKloter()->firstOrFail();
    $member->kloterBelajar->update(['tanggal_mulai' => today()->addWeek(), 'tanggal_selesai' => today()->addMonths(2)]);
    $this->actingAs($grant->user)->get(route('user.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('learningDashboard.programs.0.waiting_for_kloter', true)
            ->where('learningDashboard.next_module', null));

    $member->update(['status' => 'removed']);
    $grant->update(['is_lifetime' => true, 'end_date' => null]);
    $this->get(route('user.dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('learningDashboard.programs.0.is_lifetime', true)
        ->where('learningDashboard.programs.0.waiting_for_kloter', false));
});
