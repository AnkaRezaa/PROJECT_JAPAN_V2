<?php

namespace App\Console\Commands;

use App\Models\Pengguna;
use Illuminate\Console\Command;
use Illuminate\Database\UniqueConstraintViolationException;

class CreateMidtransReviewer extends Command
{
    protected $signature = 'midtrans:create-reviewer';

    protected $description = 'Buat akun siswa khusus verifikasi Midtrans tanpa mengubah akun lain';

    public function handle(): int
    {
        $email = 'verifikator@tokuup.com';
        if (Pengguna::where('email', $email)->exists()) {
            $this->error('Email sudah digunakan. Akun lama tidak diubah.');

            return self::FAILURE;
        }

        if (! $this->confirm("Pastikan alamat $email dikelola TOKU-UP. Buat akun siswa terverifikasi di ".$this->laravel->environment().'?')) {
            return self::FAILURE;
        }

        $password = $this->secret('Kata sandi sementara dari PDF', false);
        if (! is_string($password) || strlen($password) < 16 || strlen($password) > 72
            || $password !== trim($password) || $password !== $this->secret('Ulangi kata sandi', false)) {
            $this->error('Kata sandi harus sama, 16-72 byte, tanpa spasi di awal atau akhir.');

            return self::FAILURE;
        }

        try {
            Pengguna::create([
                'username' => 'Verifikator Midtrans',
                'email' => $email,
                'email_verified_at' => now(),
                'password' => $password,
                'password_login_enabled' => true,
                'auth_provider' => 'email',
                'role' => 'user',
                'status' => 'active',
                'subscription_status' => 'free',
            ]);
        } catch (UniqueConstraintViolationException) {
            $this->error('Email atau nama pengguna sudah digunakan. Akun lama tidak diubah.');

            return self::FAILURE;
        }

        $this->info("Akun siswa $email dibuat. Nonaktifkan setelah verifikasi selesai.");

        return self::SUCCESS;
    }
}
