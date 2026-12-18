<?php

namespace App\Events;

use App\Models\Pengguna;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class KuisSelesai
{
    use Dispatchable, SerializesModels;

    public $user;
    public $quizId;
    public $score;
    public $xpEarned;
    public ?string $focus;

    public function __construct(
        Pengguna $user,
        int $quizId,
        int $score,
        int $xpEarned,
        ?string $focus = null,
        public readonly bool $xpAlreadyAwarded = false,
    ) {
        $this->user = $user;
        $this->quizId = $quizId;
        $this->score = $score;
        $this->xpEarned = $xpEarned;
        $this->focus = $focus;
    }
}
