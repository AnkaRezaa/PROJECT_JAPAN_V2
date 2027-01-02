<?php

use App\Services\TokuId;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'toku_id')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('toku_id', 10)->nullable()->unique();
            });
        }

        TokuId::backfill();
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['toku_id']);
            $table->dropColumn('toku_id');
        });
    }
};
