<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('toku_mascots', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('character_key', 40)->default('toku_sensei')->index();
            $table->string('category', 60)->nullable()->index();
            $table->string('file_path', 255);
            $table->string('mime_type', 80)->nullable();
            $table->unsignedInteger('file_size')->default(0);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('user_module_dialog_views', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('module_id')->constrained('modules')->cascadeOnDelete();
            $table->timestamp('seen_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'module_id']);
        });

        Schema::table('modules', function (Blueprint $table) {
            $table->json('opening_dialog')->nullable()->after('description');
        });

        Schema::table('grammar_lessons', function (Blueprint $table) {
            $table->json('explanation_dialog')->nullable()->after('settings');
        });
    }

    public function down(): void
    {
        Schema::table('grammar_lessons', function (Blueprint $table) {
            $table->dropColumn('explanation_dialog');
        });

        Schema::table('modules', function (Blueprint $table) {
            $table->dropColumn('opening_dialog');
        });

        Schema::dropIfExists('user_module_dialog_views');
        Schema::dropIfExists('toku_mascots');
    }
};
