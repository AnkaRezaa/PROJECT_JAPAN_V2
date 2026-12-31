<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KloterBelajar extends Model
{
    use HasFactory;

    protected $table = 'kloter_belajar';

    protected $fillable = [
        'program_pembelajaran_id',
        'admin_id',
        'nama',
        'kode',
        'tanggal_mulai',
        'tanggal_selesai',
        'max_siswa',
        'is_default',
        'status',
        'catatan',
    ];

    protected $casts = [
        'tanggal_mulai' => 'date',
        'tanggal_selesai' => 'date',
        'is_default' => 'boolean',
    ];

    protected static function booted(): void
    {
        static::updated(function (self $cohort) {
            if (! $cohort->wasChanged(['tanggal_mulai', 'tanggal_selesai'])) {
                return;
            }
            $oldEnd = $cohort->getOriginal('tanggal_selesai');
            $oldStart = $cohort->getOriginal('tanggal_mulai');
            Langganan::where('kloter_belajar_id', $cohort->id)
                ->where('status', 'active')->masihBerlaku()
                ->lockForUpdate()->chunkById(100, function ($grants) use ($cohort, $oldEnd, $oldStart) {
                    foreach ($grants as $grant) {
                        if ($oldStart && $grant->start_date?->isSameDay($oldStart) && $oldStart->gt(Langganan::hariIni())) {
                            $grant->start_date = $cohort->tanggal_mulai;
                        }
                        $basis = $grant->cohort_end_basis ?? $oldEnd;
                        if (! $grant->is_lifetime && $cohort->tanggal_selesai && $basis) {
                            $extra = (int) $basis->diffInDays($cohort->tanggal_selesai, false);
                            $grant->cohort_end_basis = $extra > 0 ? $cohort->tanggal_selesai : $basis;
                            $grant->end_date = $grant->end_date->copy()->addDays(max(0, $extra));
                        }
                        if ($grant->isDirty()) {
                            $grant->save();
                        }
                    }
                });
        });
    }

    public function scopeBerlangsung(\Illuminate\Database\Eloquent\Builder $query)
    {
        return $query->where('status', 'active')
            ->whereDate('tanggal_mulai', '<=', Langganan::hariIni())
            ->where(fn ($q) => $q->whereNull('tanggal_selesai')->orWhereDate('tanggal_selesai', '>=', Langganan::hariIni()));
    }

    public function dalamPeriode(\DateTimeInterface $waktu): bool
    {
        $tanggal = \Illuminate\Support\Carbon::instance($waktu)->setTimezone('Asia/Jakarta')->format('Y-m-d');

        return $this->status === 'active'
            && (! $this->tanggal_mulai || $tanggal >= $this->tanggal_mulai->toDateString())
            && (! $this->tanggal_selesai || $tanggal <= $this->tanggal_selesai->toDateString());
    }

    public function programPembelajaran(): BelongsTo
    {
        return $this->belongsTo(ProgramPembelajaran::class, 'program_pembelajaran_id');
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(Pengguna::class, 'admin_id');
    }

    public function anggota(): HasMany
    {
        return $this->hasMany(AnggotaKloter::class, 'kloter_belajar_id');
    }

    public function accessKeys(): HasMany
    {
        return $this->hasMany(KodeAkses::class, 'kloter_belajar_id');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Langganan::class, 'kloter_belajar_id');
    }
}
