<?php

use App\Models\Pengguna;
use App\Services\TokuId;
use Illuminate\Support\Facades\DB;

test('public ids are generated once and cannot be assigned by the user', function () {
    $user = Pengguna::factory()->create(['toku_id' => 'TKU-000000']);
    $code = $user->toku_id;
    expect($code)->toMatch('/^TKU-[A-HJ-NP-Z2-9]{6}$/')
        ->not->toBe(Pengguna::factory()->create()->toku_id);
    $user->update(['username' => 'Nama Baru']);
    expect($user->fresh()->toku_id)->toBe($code);
    $user->toku_id = 'TKU-222222';
    expect(fn () => $user->save())->toThrow(LogicException::class);
});

test('backfill only changes empty public ids and preserves existing columns', function () {
    $user = Pengguna::factory()->create(['xp' => 1234, 'referral_code' => 'ABCDEFGH']);
    $existing = Pengguna::factory()->create();
    $before = $user->fresh()->getAttributes();
    unset($before['toku_id']);
    DB::table('users')->where('id', $user->id)->update(['toku_id' => null]);
    TokuId::backfill();
    $code = $user->fresh()->toku_id;
    TokuId::backfill();
    $after = $user->fresh()->getAttributes();
    expect($code)->not->toBeNull()
        ->and($after['toku_id'])->toBe($code)
        ->and($existing->fresh()->toku_id)->toBe($existing->toku_id);
    unset($after['toku_id']);
    expect($after)->toBe($before);
});

test('database rejects duplicate TokuUp IDs', function () {
    $first = Pengguna::factory()->create();
    $second = Pengguna::factory()->create();
    DB::table('users')->where('id', $second->id)->update(['toku_id' => $first->toku_id]);
})->throws(\Illuminate\Database\UniqueConstraintViolationException::class);
