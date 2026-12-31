<?php

namespace App\Console\Commands;

use App\Models\Langganan;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class KadaluarsaLangganan extends Command
{
    protected $signature = 'subscriptions:expire';

    protected $description = 'Expire premium subscriptions that have passed their end date.';

    public function handle(): int
    {
        $expiredSubscriptions = Langganan::with('user')
            ->where('status', 'active')
            ->whereDate('end_date', '<', Langganan::hariIni()->toDateString())
            ->get();

        DB::transaction(function () use ($expiredSubscriptions) {
            foreach ($expiredSubscriptions as $subscription) {
                $changed = Langganan::whereKey($subscription->id)
                    ->where('status', 'active')->where('is_lifetime', false)
                    ->whereDate('end_date', '<', Langganan::hariIni())
                    ->update(['status' => 'expired']);
                if (! $changed) {
                    continue;
                }

                $hasOtherActiveSubscription = Langganan::where('user_id', $subscription->user_id)
                    ->where('id', '!=', $subscription->id)
                    ->where('status', 'active')
                    ->layakPremium()
                    ->exists();

                if (! $hasOtherActiveSubscription) {
                    $subscription->user?->update(['subscription_status' => 'free']);
                }
            }
        });

        $this->info($expiredSubscriptions->count() . ' subscription(s) expired.');

        return self::SUCCESS;
    }
}
