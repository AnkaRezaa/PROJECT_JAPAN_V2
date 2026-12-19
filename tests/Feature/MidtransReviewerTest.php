<?php

use App\Models\Pengguna;
use App\Services\BetaAccessService;
use Illuminate\Support\Str;

it('provisions a verified free reviewer once and accepts the supplied login', function () {
    $email = 'verifikator@tokuup.com';
    $password = Str::password(20);
    $this->artisan('midtrans:create-reviewer')
        ->expectsConfirmation("Pastikan alamat $email dikelola TOKU-UP. Buat akun siswa terverifikasi di testing?", 'yes')
        ->expectsQuestion('Kata sandi sementara dari PDF', $password)
        ->expectsQuestion('Ulangi kata sandi', $password)
        ->assertSuccessful();

    $user = Pengguna::where('email', $email)->sole();
    expect($user->role)->toBe('user')
        ->and($user->subscription_status)->toBe('free')
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->beta_registered_at)->toBeNull()
        ->and(app(BetaAccessService::class)->pending($user))->toBeFalse();

    $this->artisan('midtrans:create-reviewer')->assertFailed();
    config(['beta.prelaunch_enabled' => true]);
    $this->post('/login', compact('email', 'password'))->assertRedirect(route('user.dashboard'));
    $this->assertAuthenticatedAs($user);
    $this->get(route('user.kelas.index'))->assertOk();
});

it('does not provision a reviewer when the passwords differ', function () {
    $this->artisan('midtrans:create-reviewer')
        ->expectsConfirmation('Pastikan alamat verifikator@tokuup.com dikelola TOKU-UP. Buat akun siswa terverifikasi di testing?', 'yes')
        ->expectsQuestion('Kata sandi sementara dari PDF', Str::password(20))
        ->expectsQuestion('Ulangi kata sandi', Str::password(20))
        ->assertFailed();
    $this->assertDatabaseMissing('users', ['email' => 'verifikator@tokuup.com']);
});
