<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TokuMascot extends Model
{
    protected $table = 'toku_mascots';

    protected $fillable = [
        'name',
        'character_key',
        'category',
        'file_path',
        'mime_type',
        'file_size',
        'is_default',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'file_size' => 'integer',
        'is_default' => 'boolean',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    protected $appends = ['url'];

    public function getUrlAttribute(): string
    {
        $path = (string) ($this->file_path ?? '');
        if ($path === '') {
            return '';
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/')) {
            return $path;
        }

        return '/storage/' . ltrim($path, '/');
    }
}
