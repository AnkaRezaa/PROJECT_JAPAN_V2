<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('subscriptions:remind')->hourly()->timezone('Asia/Jakarta')->between('08:00', '20:00')->withoutOverlapping();
Schedule::command('subscriptions:expire')->dailyAt('00:10')->timezone('Asia/Jakarta');
Artisan::command('classes:audit-types', function () {
    foreach (app(\App\Services\ProgramLearningTypeBackfill::class)->mapping() as $id => $type) {
        $this->line("{$id}: {$type}");
    }
})->purpose('Read-only legacy class type preflight; fails on ambiguous data');
Schedule::command('presentations:cleanup-imports --days=14')->dailyAt('00:30');
Schedule::command('logs:prune --days=90')->dailyAt('00:45');
Schedule::command('payments:reconcile-pending --hours=48')->everyTenMinutes()->withoutOverlapping();
Schedule::command('news:publish-scheduled')->everyMinute()->withoutOverlapping();
Schedule::command('auth:clear-resets')->everyFifteenMinutes()->withoutOverlapping();
Schedule::command('live-classes:cleanup-snapshots --days=30')->dailyAt('01:00')->withoutOverlapping();
Schedule::command('accounts:anonymize-suspended')->dailyAt('01:15')->withoutOverlapping();
Schedule::command('reviews:prune --days=30 --limit=100 --chunk=1000')->dailyAt('01:30')->withoutOverlapping();
Schedule::command('exams:finalize-expired --limit=500')->everyMinute()->withoutOverlapping();
Schedule::command('exams:release-scheduled')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('exams:prune-answers --days=365 --limit=10000')->dailyAt('02:00')->withoutOverlapping();
Schedule::command('support:prune')->dailyAt('02:15')->withoutOverlapping();
