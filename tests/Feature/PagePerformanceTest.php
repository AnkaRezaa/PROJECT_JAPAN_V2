<?php

use App\Models\Pengguna;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

it('bounds shared dashboard data and skips it on partial visits', function (string $role) {
    $user = Pengguna::factory()->create([
        'role' => $role,
        'status' => 'active',
        'admin_scope' => $role === 'admin' ? 'global' : null,
    ]);
    foreach (range(1, 12) as $index) {
        $user->notifications()->create([
            'id' => Str::uuid()->toString(),
            'type' => 'TestNotification',
            'data' => ['title' => "Item $index"],
            'created_at' => now()->subMinutes($index),
        ]);
    }

    $url = route($role.'.dashboard');
    DB::enableQueryLog();
    try {
        $response = $this->actingAs($user)->get($url)->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->missing('instagramFeed')
            ->has('auth.user.notifications', 10)
            ->where('auth.user.notifications.0.data.title', 'Item 1')
            ->where('auth.user.notifications.9.data.title', 'Item 10'));
        $queries = collect(DB::getQueryLog());
        expect($queries->contains(fn ($q) => preg_match('/from .notifications. .*read_at.*limit 10/i', $q['query']) === 1))->toBeTrue();

        $page = $response->viewData('page');
        DB::flushQueryLog();
        $this->get($url, [
            'X-Inertia' => 'true',
            'X-Inertia-Version' => (string) $page['version'],
            'X-Inertia-Partial-Component' => $page['component'],
            'X-Inertia-Partial-Data' => 'featureFlags',
        ])->assertOk()->assertJsonMissingPath('props.auth');
        expect(collect(DB::getQueryLog())->contains(fn ($q) => str_contains($q['query'], 'notifications')))->toBeFalse();
    } finally {
        DB::disableQueryLog();
        DB::flushQueryLog();
    }
})->with(['user', 'admin', 'superadmin']);
