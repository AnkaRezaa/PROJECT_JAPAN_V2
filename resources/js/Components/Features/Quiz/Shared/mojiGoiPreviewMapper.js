export function normalizePreviewFlashcards(flashcards = []) {
    return (flashcards || []).map((card) => {
        const vocab = card?.vocabulary || null;
        const metadata = vocab?.metadata && typeof vocab.metadata === 'object' ? vocab.metadata : {};
        const resolvedType = card?.content_type || vocab?.content_type || metadata?.content_type || 'kosakata';

        return {
            ...card,
            content_type: resolvedType === 'kanji' ? 'kanji' : 'kosakata',
            audio_reading_override: card?.audio_reading_override ?? metadata?.audio_reading_override ?? null,
            meaning_en: card?.meaning_en ?? vocab?.meaning_en ?? null,
            example_reading: card?.example_reading ?? vocab?.example_reading ?? null,
            onyomi: card?.onyomi ?? metadata?.onyomi ?? null,
            kunyomi: card?.kunyomi ?? metadata?.kunyomi ?? null,
            radicals: Array.isArray(card?.radicals)
                ? card.radicals
                : Array.isArray(metadata?.radicals)
                    ? metadata.radicals.filter(Boolean)
                    : [],
            stroke_count: card?.stroke_count ?? (metadata?.stroke_count ? Number(metadata.stroke_count) : null),
            notes: card?.notes ?? metadata?.notes ?? null,
            is_known: Boolean(card?.is_known),
        };
    });
}

export function matchQuestionToCard(question, flashcards = []) {
    if (!question || !Array.isArray(flashcards) || flashcards.length === 0) {
        return null;
    }

    if (question.source_type === 'flashcard' && question.source_id) {
        const directCard = flashcards.find((card) => Number(card.id) === Number(question.source_id));
        if (directCard) return directCard;
    }

    if (question.source_type === 'vocabulary' && question.source_id) {
        const vocabCard = flashcards.find((card) => Number(card.vocabulary_id) === Number(question.source_id));
        if (vocabCard) return vocabCard;
    }

    const haystack = [
        question.question_text || question.question || '',
        question.highlight_text || '',
        question.correct_answer || '',
    ].join(' ');

    const sortedCards = [...flashcards].sort(
        (a, b) => String(b.front_text || '').length - String(a.front_text || '').length,
    );

    return sortedCards.find((card) => {
        const word = String(card.front_text || '').trim();
        return word !== '' && haystack.includes(word);
    }) || null;
}

export function buildMojiGoiPreviewSession({
    focus = 'kanji',
    quiz = {},
    day = null,
    questions = [],
    flashcards = [],
}) {
    const includeAllFocuses = focus === 'all' || focus === null;
    const isKanji = focus === 'kanji';
    const targetContentType = includeAllFocuses ? null : (isKanji ? 'kanji' : 'kosakata');
    const normalizedCards = normalizePreviewFlashcards(flashcards);
    const focusCards = includeAllFocuses
        ? normalizedCards
        : normalizedCards.filter((card) => (
            isKanji ? card.content_type === 'kanji' : card.content_type !== 'kanji'
        ));

    const questionsByCardId = new Map(focusCards.map((card) => [card.id, []]));
    const unmatchedQuestions = [];

    (questions || []).forEach((q, idx) => {
        const rawId = Number(q.id);
        const dbQuestionId = q.db_question_id
            ?? (!q.is_synthetic && Number.isInteger(rawId) && rawId > 0 ? rawId : null);

        const normalizedQuestion = {
            ...q,
            id: q.id || `preview-${idx + 1}`,
            db_question_id: dbQuestionId,
            question_text: q.question_text || q.question || '',
            question_reading: q.question_reading || '',
            question_tts_reading: q.question_tts_reading || q.question_reading || '',
            correct_answer: q.correct_answer || '',
            correct_answer_reading: q.correct_answer_reading || '',
            options: Array.isArray(q.options) ? q.options : [],
            option_readings: Array.isArray(q.option_readings) ? q.option_readings : [],
            explanation: q.explanation || '',
            explanation_reading: q.explanation_reading || '',
            audio_url: q.audio_url || '',
            stage: q.stage || null,
            points: Number(q.points || 1),
        };

        const matchedCard = matchQuestionToCard(normalizedQuestion, normalizedCards);
        if (matchedCard) {
            if ((includeAllFocuses || matchedCard.content_type === targetContentType) && questionsByCardId.has(matchedCard.id)) {
                questionsByCardId.get(matchedCard.id).push(normalizedQuestion);
            }
            return;
        }

        const explicitType = normalizedQuestion.content_type === 'kanji'
            ? 'kanji'
            : normalizedQuestion.content_type === 'kosakata'
                ? 'kosakata'
                : 'kosakata';

        if (includeAllFocuses || explicitType === targetContentType) {
            unmatchedQuestions.push(normalizedQuestion);
        }
    });

    const cardsWithQuestions = focusCards.map((card) => ({
        ...card,
        questions: questionsByCardId.get(card.id) || [],
    }));

    const dbQuestionCount = (questions || []).filter((q) => {
        const rawId = Number(q.id);
        return !q.is_synthetic && Number.isInteger(rawId) && rawId > 0;
    }).length;

    return {
        focus: includeAllFocuses ? 'kotoba' : focus,
        mapped_quiz_focus: targetContentType,
        session_label: includeAllFocuses ? (quiz?.title || 'Kuis Kosakata') : null,
        day: {
            id: day?.id ?? quiz?.module_day_id ?? null,
            day_number: day?.day_number ?? quiz?.day_number ?? null,
            title: day?.title || quiz?.title || 'Pratinjau Sesi Moji-Goi',
            handwriting_enabled: quiz?.handwriting_enabled ?? day?.handwriting_enabled ?? true,
            handwriting_mode: quiz?.handwriting_mode || day?.handwriting_mode || 'guided_then_blank',
        },
        cards: cardsWithQuestions,
        unmatched_questions: unmatchedQuestions,
        quiz: {
            ...quiz,
            db_question_count: dbQuestionCount,
            explanation_display: quiz?.explanation_display || 'after_answer',
        },
        quiz_question_count: (questions || []).length,
    };
}
