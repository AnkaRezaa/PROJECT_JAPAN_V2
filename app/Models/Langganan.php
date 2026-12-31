<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Langganan extends Model
{
    protected $table = 'subscriptions';

    use HasFactory;

    protected $fillable = [
        'cohort_end_basis',
        'is_lifetime',
        'user_id',
        'payment_plan_id',
        'scope_type',
        'program_pembelajaran_id',
        'kloter_belajar_id',
        'status',
        'start_date',
        'end_date',
        'auto_renew',
    ];

    protected $casts = [
        'cohort_end_basis' => 'date',
        'is_lifetime' => 'boolean',
        'start_date' => 'date',
        'end_date' => 'date',
        'auto_renew' => 'boolean',
    ];

    // Compare SQL DATE fields as calendar dates, without shifting midnight.
    public static function hariIni(): \Illuminate\Support\Carbon
    {
        return \Illuminate\Support\Carbon::parse(now('Asia/Jakarta')->toDateString());
    }

    public function scopeLayakPremium($query)
    {
        return $query->where('status', 'active')->masihBerlaku()
            ->whereDate('start_date', '<=', self::hariIni())
            ->where(function ($q) {
                $q->whereNull('scope_type')->orWhere('scope_type', 'global')
                    ->orWhere(fn ($class) => $class
                        ->whereHas('programPembelajaran', fn ($p) => $p->where('status', 'published'))
                        ->where(fn ($mode) => $mode->where('scope_type', 'program')
                            ->orWhere(fn ($mentor) => $mentor->where('scope_type', 'kloter')
                                ->where(fn ($grant) => $grant->where('is_lifetime', true)
                                    ->orWhereHas('anggotaKloter', fn ($a) => $a->where('status', 'active'))))));
            });
    }

    public function scopeMasihBerlaku($query)
    {
        return $query->where(fn ($q) => $q->where('is_lifetime', true)
            ->orWhereDate('end_date', '>=', self::hariIni()));
    }

    public function user()
    {
        return $this->belongsTo(Pengguna::class, 'user_id');
    }

    public function paymentPlan()
    {
        return $this->belongsTo(PaketPembayaran::class, 'payment_plan_id');
    }

    public function transactions()
    {
        return $this->hasMany(Transaksi::class, 'subscription_id');
    }

    public function programPembelajaran()
    {
        return $this->belongsTo(ProgramPembelajaran::class, 'program_pembelajaran_id');
    }

    public function kloterBelajar()
    {
        return $this->belongsTo(KloterBelajar::class, 'kloter_belajar_id');
    }

    public function anggotaKloter()
    {
        return $this->hasOne(AnggotaKloter::class, 'subscription_id');
    }
}
