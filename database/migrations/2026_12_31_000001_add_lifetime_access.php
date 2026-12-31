<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['payment_plans', 'access_keys', 'subscriptions'] as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->boolean('is_lifetime')->default(false));
        }
        Schema::table('subscriptions', fn (Blueprint $table) => $table->date('end_date')->nullable()->change());
    }

    public function down(): void
    {
        foreach (['payment_plans', 'access_keys', 'subscriptions'] as $name) {
            if (DB::table($name)->where('is_lifetime', true)->exists()) {
                throw new RuntimeException('Tinjau akses permanen sebelum rollback.');
            }
        }
        Schema::table('subscriptions', fn (Blueprint $table) => $table->date('end_date')->nullable(false)->change());
        foreach (['payment_plans', 'access_keys', 'subscriptions'] as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn('is_lifetime'));
        }
    }
};
