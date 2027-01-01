<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KlaimUjiCoba extends Model
{
    protected $table = 'class_trial_claims';
    public $timestamps = false;
    protected $fillable = ['user_id', 'program_pembelajaran_id', 'day_limit', 'claimed_at'];
    protected $casts = ['day_limit' => 'integer', 'claimed_at' => 'datetime'];
}
