<?php

use App\Models\Soal;
use App\Services\PembelajaranPenggunaService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('questions') || ! Schema::hasColumn('questions', 'content_type')) {
            return;
        }

        $unlabeled = Soal::query()
            ->whereNull('content_type')
            ->where('type', '!=', 'handwriting')
            ->get(['id', 'quiz_id', 'type', 'content_type', 'source_type', 'source_id', 'question_text', 'highlight_text', 'question_reading', 'correct_answer']);

        if ($unlabeled->isEmpty()) {
            return;
        }

        $resolved = PembelajaranPenggunaService::inferQuestionContentTypes($unlabeled);

        foreach ($resolved as $questionId => $contentType) {
            $normalized = $contentType === 'kanji' ? 'kanji' : 'kosakata';
            DB::table('questions')
                ->where('id', $questionId)
                ->whereNull('content_type')
                ->update(['content_type' => $normalized]);
        }
    }

    public function down(): void
    {
        // Data-only backfill migration; keep resolved labels intact on rollback.
    }
};
