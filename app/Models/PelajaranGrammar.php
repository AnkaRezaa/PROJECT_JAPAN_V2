<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PelajaranGrammar extends Model
{
    protected $table = 'grammar_lessons';

    protected $fillable = [
        'quiz_id',
        'grammar_bank_id',
        'lesson_key',
        'level',
        'pattern',
        'title',
        'meaning',
        'formula',
        'explanation',
        'examples',
        'settings',
        'explanation_dialog',
    ];

    protected $casts = [
        'examples' => 'array',
        'settings' => 'array',
        'explanation_dialog' => 'array',
    ];

    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Kuis::class, 'quiz_id');
    }

    public function grammarBank(): BelongsTo
    {
        return $this->belongsTo(GrammarBank::class, 'grammar_bank_id');
    }
}

