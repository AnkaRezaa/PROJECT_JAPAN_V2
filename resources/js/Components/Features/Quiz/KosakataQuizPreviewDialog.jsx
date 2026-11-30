import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useScrollLock } from '@/lib/scrollLock';
import Quiz from '@/Pages/User/Kuis/KerjakanKuis';

export default function KosakataQuizPreviewDialog({
    open,
    onClose,
    quiz,
    questions = [],
    flashcards = [],
}) {
    useScrollLock(open);

    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, onClose]);

    const normalizedQuestions = useMemo(() => {
        const shouldShuffleOptions = Boolean(quiz?.shuffle_options);
        const mapped = (questions || []).map((q, idx) => {
            let options = Array.isArray(q.options) ? [...q.options] : [];
            let optionReadings = Array.isArray(q.option_readings) ? [...q.option_readings] : [];

            if (shouldShuffleOptions && (!q.type || q.type === 'multiple_choice') && options.length > 1) {
                const indices = options.map((_, i) => i);
                for (let i = indices.length - 1; i > 0; i -= 1) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [indices[i], indices[j]] = [indices[j], indices[i]];
                }
                options = indices.map((i) => options[i]);
                if (optionReadings.length > 0) {
                    optionReadings = indices.map((i) => optionReadings[i] ?? '');
                }
            }

            return {
                ...q,
                id: q.id || idx + 1,
                question: q.question || q.question_text || '',
                question_text: q.question_text || q.question || '',
                question_reading: q.question_reading || '',
                question_tts_reading: q.question_tts_reading || q.question_reading || '',
                correct_answer: q.correct_answer || '',
                correct_answer_reading: q.correct_answer_reading || '',
                options,
                option_readings: optionReadings,
                explanation: q.explanation || '',
                explanation_reading: q.explanation_reading || '',
                audio_url: q.audio_url || '',
                stage: q.stage || null,
                disable_question_narration: Boolean(
                    q.disable_question_narration
                    || q.stage === 'word_to_reading'
                    || (q.type !== 'listening' && /cara\s*baca|yomikata|bacaan|読み方/i.test(String(q.question_text || q.question || ''))),
                ),
                points: Number(q.points || 1),
            };
        });

        if (quiz?.shuffle_questions && mapped.length > 1) {
            for (let i = mapped.length - 1; i > 0; i -= 1) {
                const j = Math.floor(Math.random() * (i + 1));
                [mapped[i], mapped[j]] = [mapped[j], mapped[i]];
            }
        }

        return mapped;
    }, [open, questions, quiz?.shuffle_options, quiz?.shuffle_questions]);

    const normalizedFlashcards = useMemo(() => {
        return (flashcards || []).map((card) => {
            const vocab = card?.vocabulary || null;
            const metadata = vocab?.metadata && typeof vocab.metadata === 'object' ? vocab.metadata : {};
            const resolvedType = card?.content_type || vocab?.content_type || metadata?.content_type || 'kosakata';

            return {
                ...card,
                content_type: resolvedType,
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
            };
        });
    }, [flashcards]);

    const previewQuiz = useMemo(() => ({
        id: quiz?.id || 'preview-draft',
        title: quiz?.title || 'Pratinjau Kuis Kosakata',
        passing_score: Number(quiz?.passing_score || 70),
        time_limit: quiz?.time_limit ? Number(quiz.time_limit) : null,
        shuffle_questions: Boolean(quiz?.shuffle_questions),
        shuffle_options: Boolean(quiz?.shuffle_options),
        handwriting_enabled: quiz?.handwriting_enabled ?? true,
        handwriting_mode: quiz?.handwriting_mode || 'guided_then_blank',
    }), [quiz?.id, quiz?.title, quiz?.passing_score, quiz?.time_limit, quiz?.shuffle_questions, quiz?.shuffle_options, quiz?.handwriting_enabled, quiz?.handwriting_mode]);

    if (!open || typeof document === 'undefined') return null;

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau Kuis Kosakata"
            className="fixed inset-0 z-[10000] flex flex-col overflow-y-auto bg-[#f5f8f6] text-gray-900 antialiased dark:bg-gray-950 dark:text-white"
        >
            <Quiz
                key={previewQuiz.id}
                quiz={previewQuiz}
                questions={normalizedQuestions}
                flashcards={normalizedFlashcards}
                preview={true}
                onClose={onClose}
            />
        </div>,
        document.body,
    );
}
