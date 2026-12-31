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

    public function scopeBerlangsung(\Illuminate\Database\Eloquent\Builder $query)
    {
        return $query->where('status', 'active')
            ->whereDate('tanggal_mulai', '<=', today())
            ->where(fn ($q) => $q->whereNull('tanggal_selesai')->orWhereDate('tanggal_selesai', '>=', today()));
    }

    public function dalamPeriode(\DateTimeInterface $waktu): bool
    {
        $tanggal = $waktu->format('Y-m-d');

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
