<?php

namespace App\Services;

use App\Models\Flashcard;
use App\Models\HariModul;
use App\Models\Kuis;
use App\Models\PengerjaanKuis;
use App\Models\Pengguna;
use App\Models\ReviewFlashcard;
use App\Models\SetFlashcard;
use App\Models\Soal;
use App\Models\UmpanBalikPembelajaran;
use Illuminate\Support\Collection;

class MojiGoiSessionService
{
    public const KIND_MEANING = 'meaning';

    public const KIND_READING = 'reading';

    public const KIND_SENTENCE_KANJI = 'sentence_kanji';

    /**
     * Match a single quiz question to the best-fitting Flashcard from a Day's cards.
     * Priority:
     *   1. Explicit source_type === 'flashcard' & source_id
     *   2. Explicit source_type === 'vocabulary' & source_id
     *   3. Longest-word / highlight / reading / meaning match across Day cards
     *
     * @param  Collection<int, Flashcard>  $dayCards
     * @return array{card: Flashcard, match_source: string}|null
     */
    public static function matchQuestionToCard(Soal $question, Collection $dayCards): ?array
    {
        if ($dayCards->isEmpty()) {
            return null;
        }

        if ($question->source_type === 'flashcard' && $question->source_id) {
            $direct = $dayCards->firstWhere('id', (int) $question->source_id);
            if ($direct) {
                return ['card' => $direct, 'match_source' => 'source_flashcard'];
            }
        }

        if ($question->source_type === 'vocabulary' && $question->source_id) {
            $byVocab = $dayCards->firstWhere('vocabulary_id', (int) $question->source_id);
            if ($byVocab) {
                return ['card' => $byVocab, 'match_source' => 'source_vocabulary'];
            }
        }

        $sortedCards = $dayCards
            ->map(function (Flashcard $card) {
                $word = trim((string) ($card->vocabulary?->word ?: $card->front_text));
                $reading = trim((string) ($card->vocabulary?->reading ?: $card->reading));
                $meaning = trim((string) ($card->vocabulary?->meaning_id ?: $card->back_text));

                return [
                    'card' => $card,
                    'word' => $word,
                    'reading' => $reading,
                    'meaning' => $meaning,
                    'len' => mb_strlen($word),
                ];
            })
            ->filter(fn (array $entry) => $entry['word'] !== '')
            ->sortByDesc('len')
            ->values();

        $highlight = trim((string) ($question->highlight_text ?? ''));
        $text = trim((string) ($question->question_text ?? ''));
        $answer = trim((string) ($question->correct_answer ?? ''));
        $reading = trim((string) ($question->question_reading ?? ''));

        if ($highlight !== '') {
            foreach ($sortedCards as $entry) {
                if ($highlight === $entry['word'] || str_contains($highlight, $entry['word'])) {
                    return ['card' => $entry['card'], 'match_source' => 'highlight'];
                }
            }
        }

        if ($text !== '') {
            foreach ($sortedCards as $entry) {
                if (str_contains($text, $entry['word'])) {
                    return ['card' => $entry['card'], 'match_source' => 'question_text'];
                }
            }
        }

        foreach ($sortedCards as $entry) {
            if ($answer !== '' && (
                $answer === $entry['word']
                || ($entry['reading'] !== '' && $answer === $entry['reading'])
                || ($entry['meaning'] !== '' && mb_strtolower($answer) === mb_strtolower($entry['meaning']))
            )) {
                return ['card' => $entry['card'], 'match_source' => 'correct_answer'];
            }

            if ($reading !== '' && $entry['reading'] !== '' && $reading === $entry['reading']) {
                return ['card' => $entry['card'], 'match_source' => 'question_reading'];
            }
        }

        return null;
    }

    /**
     * Resolve card links for a collection of questions against a Day's flashcards.
     *
     * @param  Collection<int, Soal>  $questions
     * @param  Collection<int, Flashcard>  $dayCards
     * @return array<int, array<string, mixed>>
     */
    public static function resolveCardLinks(Collection $questions, Collection $dayCards): array
    {
        $links = [];

        foreach ($questions as $question) {
            $matched = self::matchQuestionToCard($question, $dayCards);
            if (! $matched) {
                continue;
            }

            /** @var Flashcard $card */
            $card = $matched['card'];
            $contentType = $card->vocabulary?->content_type ?: 'kosakata';

            $links[$question->id] = [
                'flashcard_id' => $card->id,
                'vocabulary_id' => $card->vocabulary_id,
                'word' => trim((string) ($card->vocabulary?->word ?: $card->front_text)),
                'reading' => trim((string) ($card->vocabulary?->reading ?: $card->reading)),
                'content_type' => $contentType === 'kanji' ? 'kanji' : 'kosakata',
                'question_kind' => self::detectQuestionKind($question, $card),
                'match_source' => $matched['match_source'],
            ];
        }

        return $links;
    }

    public static function detectQuestionKind(Soal $question, ?Flashcard $card = null): string
    {
        if ($question->shouldDisableQuestionNarration()) {
            return self::KIND_READING;
        }

        $cardWord = trim((string) ($card?->vocabulary?->word ?: $card?->front_text ?: ''));
        $answer = trim((string) ($question->correct_answer ?? ''));
        $text = trim((string) ($question->question_text ?? ''));

        if (
            $question->generation_mode === 'reading_to_word'
            || ($cardWord !== '' && $answer === $cardWord && preg_match('/\p{Han}/u', $cardWord) && mb_strlen($text) > mb_strlen($cardWord) + 3)
        ) {
            return self::KIND_SENTENCE_KANJI;
        }

        return self::KIND_MEANING;
    }

    /**
     * Dynamically construct a Type 3 (Sentence Mode — Tebak Kanji) question from
     * a card's existing example_sentence, using same-day cards as distractors.
     *
     * @param  Collection<int, Flashcard>  $sameDayCards
     * @return array<string, mixed>|null
     */
    public static function buildSentenceKanjiQuestion(Flashcard $card, Collection $sameDayCards): ?array
    {
        $word = trim((string) ($card->vocabulary?->word ?: $card->front_text));
        $reading = trim((string) ($card->vocabulary?->reading ?: $card->reading));
        $sentence = trim((string) ($card->example_sentence ?: $card->vocabulary?->example_sentence ?: ''));

        if ($word === '' || $reading === '' || $sentence === '') {
            return null;
        }

        if (! preg_match('/\p{Han}/u', $word) || ! str_contains($sentence, $word)) {
            return null;
        }

        $cardType = $card->vocabulary?->content_type === 'kanji' ? 'kanji' : 'kosakata';

        $distractors = $sameDayCards
            ->filter(fn (Flashcard $other) => $other->id !== $card->id)
            ->map(fn (Flashcard $other) => [
                'word' => trim((string) ($other->vocabulary?->word ?: $other->front_text)),
                'same_type' => ($other->vocabulary?->content_type === 'kanji' ? 'kanji' : 'kosakata') === $cardType,
            ])
            ->filter(fn (array $item) => $item['word'] !== '' && $item['word'] !== $word)
            ->unique('word')
            ->sortByDesc('same_type')
            ->pluck('word')
            ->take(3)
            ->values();

        if ($distractors->isEmpty()) {
            return null;
        }

        $highlight = "（{$reading}）";
        $maskedSentence = preg_replace('/'.preg_quote($word, '/').'/u', $highlight, $sentence, 1);
        $options = collect([$word])->concat($distractors)->values()->all();

        return [
            'id' => "sentence-card-{$card->id}",
            'db_question_id' => null,
            'is_synthetic' => true,
            'flashcard_id' => $card->id,
            'card_word' => $word,
            'question_kind' => self::KIND_SENTENCE_KANJI,
            'type' => 'multiple_choice',
            'stage' => 'sentence_kanji',
            'question_text' => $maskedSentence,
            'highlight_text' => $highlight,
            'question_reading' => null,
            'disable_question_narration' => false,
            'options' => $options,
            'option_readings' => [],
            'correct_answer' => $word,
            'explanation' => trim((string) ($card->example_meaning ?: $card->vocabulary?->example_meaning ?: $card->back_text)) ?: null,
            'points' => 1,
        ];
    }

    /**
     * Resolve the active published checkpoint (or fallback non-grammar/dokkai) quiz for a Day.
     */
    public static function resolveDayQuiz(HariModul $moduleDay): ?Kuis
    {
        $moduleDay->loadMissing(['checkpointQuiz.questions']);

        $quiz = $moduleDay->checkpointQuiz && $moduleDay->checkpointQuiz->status === 'published'
            ? $moduleDay->checkpointQuiz
            : null;

        if (! $quiz) {
            $quiz = $moduleDay->quizzes()
                ->with('questions')
                ->whereNotIn('type', ['grammar', 'dokkai'])
                ->where('status', 'published')
                ->whereHas('questions')
                ->orderBy('id')
                ->first();
        }

        return $quiz;
    }

    /**
     * Build the unified Inertia payload for SesiMojiGoi (both Kanji and Kotoba).
     */
    public function buildSessionPayload(
        Pengguna $user,
        HariModul $moduleDay,
        Collection $allCards,
        string $focus,
        string $roadmapUrl
    ): array {
        $isKanji = $focus === 'kanji';
        $mappedQuizFocus = $isKanji ? 'kanji' : 'kosakata';

        $cards = $allCards
            ->filter(fn (Flashcard $card) => $isKanji
                ? $card->vocabulary?->content_type === 'kanji'
                : $card->vocabulary?->content_type !== 'kanji')
            ->values();

        $reviews = $cards->isEmpty()
            ? collect()
            : ReviewFlashcard::query()
                ->where('user_id', $user->id)
                ->where('skill', 'recognition')
                ->whereIn('flashcard_id', $cards->pluck('id'))
                ->get()
                ->keyBy('flashcard_id');

        $checkpointQuiz = self::resolveDayQuiz($moduleDay);
        $nonHandwriting = $checkpointQuiz
            ? $checkpointQuiz->questions->where('type', '!=', 'handwriting')->values()
            : collect();

        $cardLinks = self::resolveCardLinks($nonHandwriting, $allCards);

        // Filter DB questions belonging to this session's focus (strict: true uses card-first resolver)
        $focusDbQuestions = $nonHandwriting->isNotEmpty()
            ? PembelajaranPenggunaService::filterQuestionsByFocus($nonHandwriting, $mappedQuizFocus, true)
            : collect();

        // Legacy fallback: if neither focus matched any question, keep all non-handwriting questions
        if ($focusDbQuestions->isEmpty() && $nonHandwriting->isNotEmpty()) {
            $otherFocus = $isKanji ? 'kosakata' : 'kanji';
            $otherCount = PembelajaranPenggunaService::filterQuestionsByFocus($nonHandwriting, $otherFocus, true)->count();
            if ($otherCount === 0) {
                $focusDbQuestions = $nonHandwriting;
            }
        }

        $kindRank = [
            self::KIND_MEANING => 1,
            self::KIND_READING => 2,
            self::KIND_SENTENCE_KANJI => 3,
        ];

        $questionsByCardId = collect();
        $unmatchedQuestions = collect();

        foreach ($focusDbQuestions as $question) {
            $link = $cardLinks[$question->id] ?? null;
            $serialized = $this->serializeDbQuestion($question, $link);

            if ($link && $cards->contains('id', $link['flashcard_id'])) {
                $bucket = $questionsByCardId->get($link['flashcard_id'], collect());
                $bucket->push($serialized);
                $questionsByCardId->put($link['flashcard_id'], $bucket);
            } else {
                $unmatchedQuestions->push($serialized);
            }
        }

        $cardPayloads = $cards->map(function (Flashcard $card) use ($reviews, $questionsByCardId, $allCards, $isKanji, $kindRank) {
            $review = $reviews->get($card->id);
            $vocabulary = $card->vocabulary;
            $metadata = is_array($vocabulary?->metadata) ? $vocabulary->metadata : [];

            $cardQuestions = $questionsByCardId->get($card->id, collect())
                ->sortBy(fn (array $q) => $kindRank[$q['question_kind']] ?? 99)
                ->values();

            $hasSentenceQuestion = $cardQuestions->contains('question_kind', self::KIND_SENTENCE_KANJI);
            if (! $hasSentenceQuestion) {
                $syntheticSentence = self::buildSentenceKanjiQuestion($card, $allCards);
                if ($syntheticSentence) {
                    $cardQuestions->push($syntheticSentence);
                }
            }

            $base = [
                'id' => $card->id,
                'vocabulary_id' => $card->vocabulary_id,
                'front_text' => $card->front_text,
                'reading' => $card->reading,
                'audio_reading_override' => $metadata['audio_reading_override'] ?? null,
                'back_text' => $card->back_text,
                'meaning_en' => $vocabulary?->meaning_en,
                'hint' => $card->hint,
                'example_sentence' => $card->example_sentence,
                'example_reading' => $vocabulary?->example_reading,
                'example_meaning' => $card->example_meaning,
                'audio_url' => $card->audio_url,
                'content_type' => $isKanji ? 'kanji' : ($vocabulary?->content_type ?? 'kosakata'),
                'notes' => $metadata['notes'] ?? null,
                'review_status' => $review?->status ?? 'new',
                'is_known' => (bool) $review?->isCompleted(),
                'questions' => $cardQuestions->values()->all(),
            ];

            if ($isKanji) {
                $base['onyomi'] = $metadata['onyomi'] ?? null;
                $base['kunyomi'] = $metadata['kunyomi'] ?? null;
                $base['radicals'] = array_values(array_filter((array) ($metadata['radicals'] ?? [])));
                $base['stroke_count'] = isset($metadata['stroke_count']) ? (int) $metadata['stroke_count'] : null;
            }

            return $base;
        })->values();

        $dbQuestionCount = $focusDbQuestions->count();
        $quizUrl = ($checkpointQuiz && $dbQuestionCount > 0)
            ? route('user.quizzes.show', [
                'quiz' => $checkpointQuiz->id,
                'focus' => $mappedQuizFocus,
                'standalone' => 1,
            ])
            : null;

        $attemptsUsed = $checkpointQuiz
            ? PengerjaanKuis::query()
                ->where('user_id', $user->id)
                ->where('quiz_id', $checkpointQuiz->id)
                ->where('focus', $mappedQuizFocus)
                ->where('status', 'completed')
                ->count()
            : 0;

        $attemptsRemaining = ($checkpointQuiz && $checkpointQuiz->max_attempts !== null)
            ? max(0, (int) $checkpointQuiz->max_attempts - $attemptsUsed)
            : null;
        $learningFeedback = $checkpointQuiz
            ? UmpanBalikPembelajaran::query()
                ->where('user_id', $user->id)
                ->where('quiz_id', $checkpointQuiz->id)
                ->whereDate('feedback_date', today())
                ->first(['rating', 'continue_learning'])
            : null;

        $dayPayload = [
            'id' => $moduleDay->id,
            'day_number' => $moduleDay->day_number,
            'title' => $moduleDay->title,
            'description' => $moduleDay->description,
            'handwriting_enabled' => $isKanji ? ($moduleDay->handwriting_enabled ?? true) : false,
            'module_title' => $moduleDay->module?->title,
            'week_number' => $moduleDay->module?->week_number,
        ];

        if ($isKanji) {
            $dayPayload['handwriting_mode'] = $moduleDay->handwriting_mode ?: 'guided_then_blank';
        } else {
            $dayPayload['kotoba_intro_title'] = $moduleDay->kotoba_intro_title;
            $dayPayload['kotoba_intro_body'] = $moduleDay->kotoba_intro_body;
        }

        return [
            'focus' => $focus,
            'mapped_quiz_focus' => $mappedQuizFocus,
            'day' => $dayPayload,
            'cards' => $cardPayloads,
            'unmatched_questions' => $unmatchedQuestions->values()->all(),
            'quiz' => ($checkpointQuiz && $dbQuestionCount > 0) ? [
                'id' => $checkpointQuiz->id,
                'title' => 'Kuis '.($moduleDay->title ?: ($moduleDay->module?->title ?: '')),
                'focus' => $mappedQuizFocus,
                'passing_score' => (int) ($checkpointQuiz->passing_score ?? 70),
                'time_limit' => $checkpointQuiz->time_limit ? (int) $checkpointQuiz->time_limit : null,
                'max_attempts' => $checkpointQuiz->max_attempts !== null ? (int) $checkpointQuiz->max_attempts : null,
                'attempts_used' => $attemptsUsed,
                'attempts_remaining' => $attemptsRemaining,
                'explanation_display' => $checkpointQuiz->explanation_display ?: 'after_answer',
                'shuffle_options' => (bool) ($checkpointQuiz->shuffle_options ?? true),
                'db_question_count' => $dbQuestionCount,
            ] : null,
            'learning_feedback' => $learningFeedback,
            'quiz_url' => $quizUrl,
            'quiz_question_count' => $dbQuestionCount,
            'back_url' => $roadmapUrl,
        ];
    }

    /**
     * @param  array<string, mixed>|null  $link
     * @return array<string, mixed>
     */
    private function serializeDbQuestion(Soal $question, ?array $link): array
    {
        $disableNarration = $question->shouldDisableQuestionNarration();
        $kind = $link['question_kind'] ?? self::detectQuestionKind($question);

        return [
            'id' => $question->id,
            'db_question_id' => $question->id,
            'is_synthetic' => false,
            'flashcard_id' => $link['flashcard_id'] ?? null,
            'card_word' => $link['word'] ?? null,
            'question_kind' => $kind,
            'type' => $question->type ?: 'multiple_choice',
            'stage' => $question->stage,
            'question_text' => $question->question_text,
            'highlight_text' => $question->highlight_text,
            'question_reading' => $disableNarration ? null : $question->questionReadingForStudent(),
            'question_tts_reading' => $disableNarration
                ? null
                : ($link['audio_reading_override'] ?? $question->questionReadingForStudent()),
            'disable_question_narration' => $disableNarration,
            'audio_url' => $question->audio_url,
            'options' => is_array($question->options) ? array_values($question->options) : [],
            'option_readings' => is_array($question->option_readings) ? array_values($question->option_readings) : [],
            'correct_answer' => $question->correct_answer,
            'explanation' => $question->explanation,
            'explanation_reading' => $question->explanation_reading,
            'points' => max(1, (int) ($question->points ?? 1)),
        ];
    }
}
