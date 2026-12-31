<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', fn (Blueprint $t) => $t->json('access_terms')->nullable());
        Schema::table('subscriptions', fn (Blueprint $t) => $t->date('cohort_end_basis')->nullable());
    }

    public function down(): void
    {
        Schema::table('subscriptions', fn (Blueprint $t) => $t->dropColumn('cohort_end_basis'));
        Schema::table('transactions', fn (Blueprint $t) => $t->dropColumn('access_terms'));
    }
};
