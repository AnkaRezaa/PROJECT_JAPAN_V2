<?php

namespace App\Console\Commands;

use App\Models\PengerjaanKuis;
use Illuminate\Console\Command;

class AuditMixedAttempts extends Command
{
    protected $signature = 'quiz:audit-mixed-attempts';

    protected $description = 'Periksa asal percobaan kuis lama tanpa mengubah nilai atau XP';

    public function handle(): int
    {
        $legacy = PengerjaanKuis::query()->whereNull('focus')->where('status', 'completed');
        $candidates = (clone $legacy)->whereNotIn('id', (clone $legacy)->regularQuiz()->select('id'));
        $total = (clone $candidates)->count();
        $confirmed = (clone $candidates)->dayMixed()->count();
        $this->info("Campuran Hari terkonfirmasi: {$confirmed}");
        $this->line('Asal belum pasti: '.($total - $confirmed));
        $this->line('Hanya pemeriksaan. Nilai, progres, dan XP tidak diubah.');

        return self::SUCCESS;
    }
}
