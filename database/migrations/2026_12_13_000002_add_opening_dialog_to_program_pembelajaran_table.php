<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('program_pembelajaran', function (Blueprint $table) {
            $table->json('opening_dialog')->nullable()->after('description');
        });

        Schema::create('user_program_dialog_views', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('program_pembelajaran_id')->constrained('program_pembelajaran')->cascadeOnDelete();
            $table->timestamp('seen_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'program_pembelajaran_id'], 'user_program_dialog_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_program_dialog_views');

        Schema::table('program_pembelajaran', function (Blueprint $table) {
            $table->dropColumn('opening_dialog');
        });
    }
};
