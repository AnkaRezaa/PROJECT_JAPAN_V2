<?php

namespace App\Services;

use App\Models\TokuMascot;

class TokuDialogService
{
    public const SPEAKERS = ['toku_sensei', 'toku_san', 'narrator'];

    public const CHARACTER_ROLES = ['toku_sensei', 'toku_san', 'other'];

    public const SPEAKER_LABELS = [
        'toku_sensei' => 'Toku-Sensei',
        'toku_san' => 'Toku-san',
        'narrator' => 'Narator',
    ];

    /**
     * Normalisasi dan sanitasi struktur dialog beserta koordinat multi-maskot (0..100%).
     */
    public function normalize(?array $dialog, bool $allowBoard = false, bool $allowFeatureCards = false): ?array
    {
        if (! is_array($dialog)) {
            return null;
        }

        $rawLines = $dialog['lines'] ?? [];
        if (! is_array($rawLines) || count($rawLines) === 0) {
            return null;
        }

        $title = isset($dialog['title']) ? trim((string) $dialog['title']) : '';
        $title = $title !== '' ? mb_substr($title, 0, 160) : null;

        $normalizedLines = [];
        foreach (array_slice($rawLines, 0, 60) as $rawLine) {
            if (! is_array($rawLine)) {
                continue;
            }

            $text = trim((string) ($rawLine['text'] ?? ''));
            if ($text === '') {
                continue;
            }

            $speaker = (string) ($rawLine['speaker'] ?? 'toku_sensei');
            if (! in_array($speaker, self::SPEAKERS, true)) {
                $speaker = 'toku_sensei';
            }

            $speakerLabel = trim((string) ($rawLine['speaker_label'] ?? ''));
            if ($speakerLabel === '') {
                $speakerLabel = self::SPEAKER_LABELS[$speaker] ?? 'Toku-Sensei';
            }

            $characters = [];
            $rawChars = $rawLine['characters'] ?? [];
            if (is_array($rawChars)) {
                foreach (array_slice($rawChars, 0, 4) as $char) {
                    if (! is_array($char)) {
                        continue;
                    }

                    $role = (string) ($char['role'] ?? 'toku_sensei');
                    if (! in_array($role, self::CHARACTER_ROLES, true)) {
                        $role = 'toku_sensei';
                    }

                    $defaultX = match ($role) {
                        'toku_sensei' => 22.0,
                        'toku_san' => 78.0,
                        default => 50.0,
                    };

                    $mascotId = isset($char['mascot_id']) && is_numeric($char['mascot_id']) && (int) $char['mascot_id'] > 0
                        ? (int) $char['mascot_id']
                        : null;

                    $characters[] = [
                        'mascot_id' => $mascotId,
                        'role' => $role,
                        'x' => $this->clampFloat($char['x'] ?? $defaultX, 0.0, 100.0, 1),
                        'y' => $this->clampFloat($char['y'] ?? 100.0, 0.0, 100.0, 1),
                        'scale' => $this->clampFloat($char['scale'] ?? 1.0, 0.4, 1.8, 2),
                        'flip' => (bool) ($char['flip'] ?? false),
                        'z_index' => $this->clampInt($char['z_index'] ?? 2, 1, 10),
                    ];
                }
            }

            $line = [
                'speaker' => $speaker,
                'speaker_label' => mb_substr($speakerLabel, 0, 60),
                'text' => mb_substr($text, 0, 2000),
                'characters' => $characters,
            ];

            if ($allowBoard) {
                $board = isset($rawLine['board']) ? trim((string) $rawLine['board']) : '';
                $line['board'] = $board !== '' ? mb_substr($board, 0, 2000) : null;
            }

            if ($allowFeatureCards) {
                $highlightKey = isset($rawLine['highlight_key']) ? trim((string) $rawLine['highlight_key']) : '';
                $line['highlight_key'] = $highlightKey !== '' ? mb_substr($highlightKey, 0, 40) : null;
            }

            $normalizedLines[] = $line;
        }

        if ($normalizedLines === []) {
            return null;
        }

        $result = [
            'title' => $title,
            'lines' => $normalizedLines,
        ];

        if ($allowFeatureCards) {
            $featureCards = [];
            $rawCards = $dialog['feature_cards'] ?? [];
            if (is_array($rawCards)) {
                foreach (array_slice($rawCards, 0, 10) as $idx => $card) {
                    if (! is_array($card)) {
                        continue;
                    }
                    $cardTitle = trim((string) ($card['title'] ?? ''));
                    if ($cardTitle === '') {
                        continue;
                    }
                    $rawKey = trim((string) ($card['key'] ?? ''));
                    $color = trim((string) ($card['color'] ?? '#4F46E5'));
                    if (! preg_match('/^#[0-9a-fA-F]{3,8}$/', $color)) {
                        $color = '#4F46E5';
                    }

                    $featureCards[] = [
                        'key' => mb_substr($rawKey !== '' ? $rawKey : 'card_' . ($idx + 1), 0, 40),
                        'icon' => mb_substr(trim((string) ($card['icon'] ?? '★')) ?: '★', 0, 12),
                        'title' => mb_substr($cardTitle, 0, 80),
                        'subtitle' => mb_substr(trim((string) ($card['subtitle'] ?? '')), 0, 120),
                        'color' => $color,
                    ];
                }
            }
            $result['feature_cards'] = $featureCards;
        }

        return $result;
    }

    /**
     * Hydrate hanya maskot yang benar-benar dipakai pada dialog ini (plus fallback ke default pose).
     */
    public function hydrateForViewer(?array $dialog): ?array
    {
        if (! is_array($dialog) || empty($dialog['lines']) || ! is_array($dialog['lines'])) {
            return null;
        }

        $mascotIds = [];
        foreach ($dialog['lines'] as $line) {
            foreach (($line['characters'] ?? []) as $char) {
                if (! empty($char['mascot_id'])) {
                    $mascotIds[] = (int) $char['mascot_id'];
                }
            }
        }
        $mascotIds = array_values(array_unique($mascotIds));

        $mascotsById = $mascotIds !== []
            ? TokuMascot::query()->whereIn('id', $mascotIds)->where('is_active', true)->get()->keyBy('id')
            : collect();

        $defaultsByRole = TokuMascot::query()
            ->where('is_active', true)
            ->orderByDesc('is_default')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->groupBy('character_key')
            ->map(fn ($items) => $items->first());

        $hydratedLines = [];
        foreach ($dialog['lines'] as $line) {
            $speaker = (string) ($line['speaker'] ?? 'toku_sensei');
            $chars = is_array($line['characters'] ?? null) ? $line['characters'] : [];

            if ($chars === [] && $speaker !== 'narrator') {
                $defaultRoleMascot = $defaultsByRole->get($speaker);
                if ($defaultRoleMascot) {
                    $chars = [[
                        'mascot_id' => $defaultRoleMascot->id,
                        'role' => $speaker,
                        'x' => $speaker === 'toku_san' ? 78.0 : 22.0,
                        'y' => 100.0,
                        'scale' => 1.0,
                        'flip' => false,
                        'z_index' => 2,
                    ]];
                }
            }

            $hydratedChars = [];
            foreach ($chars as $char) {
                $role = (string) ($char['role'] ?? 'toku_sensei');
                $mascot = ! empty($char['mascot_id']) ? $mascotsById->get((int) $char['mascot_id']) : null;
                if (! $mascot) {
                    $mascot = $defaultsByRole->get($role);
                }

                $hydratedChars[] = [
                    'mascot_id' => $mascot?->id ?? ($char['mascot_id'] ?? null),
                    'role' => $role,
                    'x' => $this->clampFloat($char['x'] ?? 50.0, 0.0, 100.0, 1),
                    'y' => $this->clampFloat($char['y'] ?? 100.0, 0.0, 100.0, 1),
                    'scale' => $this->clampFloat($char['scale'] ?? 1.0, 0.4, 1.8, 2),
                    'flip' => (bool) ($char['flip'] ?? false),
                    'z_index' => $this->clampInt($char['z_index'] ?? 2, 1, 10),
                    'mascot_url' => $mascot?->url ?: null,
                    'mascot_name' => $mascot?->name ?: null,
                ];
            }

            $line['characters'] = $hydratedChars;
            $hydratedLines[] = $line;
        }

        $result = [
            'title' => $dialog['title'] ?? null,
            'lines' => $hydratedLines,
        ];

        if (! empty($dialog['feature_cards']) && is_array($dialog['feature_cards'])) {
            $result['feature_cards'] = $dialog['feature_cards'];
        }

        return $result;
    }

    private function clampFloat(mixed $value, float $min, float $max, int $precision): float
    {
        $num = is_numeric($value) ? (float) $value : $min;

        return round(max($min, min($max, $num)), $precision);
    }

    private function clampInt(mixed $value, int $min, int $max): int
    {
        $num = is_numeric($value) ? (int) $value : $min;

        return max($min, min($max, $num));
    }
}
