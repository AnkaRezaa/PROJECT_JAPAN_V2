<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('program_pembelajaran', function (Blueprint $table) {
            // Null preserves the original free week. Zero disables new claims.
            $table->unsignedSmallInteger('trial_day_limit')->nullable();
            $table->timestamp('trial_enabled_at')->nullable();
        });
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('trial_offer_seen_at')->nullable();
        });
        Schema::create('class_trial_claims', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('program_pembelajaran_id')->constrained('program_pembelajaran')->cascadeOnDelete();
            // A null limit records an existing student's right to the entire first week.
            $table->unsignedSmallInteger('day_limit')->nullable();
            $table->timestamp('claimed_at');
            $table->unique(['user_id', 'program_pembelajaran_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_trial_claims');
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('trial_offer_seen_at'));
        Schema::table('program_pembelajaran', fn (Blueprint $table) => $table->dropColumn(['trial_day_limit', 'trial_enabled_at']));
    }
};
