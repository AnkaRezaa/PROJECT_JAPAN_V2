<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

final class TokuId
{
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public static function generate(): string
    {
        do {
            $code = 'TKU-';
            for ($i = 0; $i < 6; $i++) {
                $code .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
            }
        } while (DB::table('users')->where('toku_id', $code)->exists());

        return $code;
    }

    public static function backfill(): void
    {
        DB::table('users')->whereNull('toku_id')->select('id')->chunkById(500, function ($users) {
            foreach ($users as $user) {
                DB::table('users')->where('id', $user->id)->whereNull('toku_id')
                    ->update(['toku_id' => self::generate()]);
            }
        });
    }
}
