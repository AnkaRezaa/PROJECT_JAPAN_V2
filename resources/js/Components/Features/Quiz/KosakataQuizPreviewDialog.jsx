import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useScrollLock } from '@/lib/scrollLock';
import Quiz from '@/Pages/User/Kuis/KerjakanKuis';
import SesiMojiGoi from '@/Pages/User/Modul/SesiMojiGoi';
import {
    buildMojiGoiPreviewSession,
    normalizePreviewFlashcards,
} from '@/Components/Features/Quiz/Shared/mojiGoiPreviewMapper';

export default function KosakataQuizPreviewDialog({
    open,
    onClose,
    quiz,
    day = null,
    questions = [],
    flashcards = [],
}) {
    useScrollLock(open);

    const normalizedFlashcards = useMemo(
        () => normalizePreviewFlashcards(flashcards),
        [flashcards],
    );

    const kanjiCount = useMemo(
        () => normalizedFlashcards.filter((card) => card.content_type === 'kanji').length,
        [normalizedFlashcards],
    );
    const kotobaCount = useMemo(
        () => normalizedFlashcards.filter((card) => card.content_type !== 'kanji').length,
        [normalizedFlashcards],
    );

    const [previewMode, setPreviewMode] = useState('legacy');

    useEffect(() => {
        if (!open) return;
        if (kanjiCount > 0) {
            setPreviewMode('kanji');
        } else if (kotobaCount > 0) {
            setPreviewMode('kotoba');
        } else {
            setPreviewMode('legacy');
        }
    }, [open, kanjiCount, kotobaCount]);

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

    const previewQuiz = useMemo(() => ({
        id: quiz?.id || 'preview-draft',
        title: quiz?.title || 'Pratinjau Kuis Kosakata',
        passing_score: Number(quiz?.passing_score || 70),
        time_limit: quiz?.time_limit ? Number(quiz.time_limit) : null,
        shuffle_questions: Boolean(quiz?.shuffle_questions),
        shuffle_options: Boolean(quiz?.shuffle_options),
        explanation_display: quiz?.explanation_display || 'after_answer',
        handwriting_enabled: quiz?.handwriting_enabled ?? true,
        handwriting_mode: quiz?.handwriting_mode || 'guided_then_blank',
    }), [quiz?.id, quiz?.title, quiz?.passing_score, quiz?.time_limit, quiz?.shuffle_questions, quiz?.shuffle_options, quiz?.explanation_display, quiz?.handwriting_enabled, quiz?.handwriting_mode]);

    const kanjiSession = useMemo(() => buildMojiGoiPreviewSession({
        focus: 'kanji',
        quiz: previewQuiz,
        day,
        questions: normalizedQuestions,
        flashcards: normalizedFlashcards,
    }), [previewQuiz, day, normalizedQuestions, normalizedFlashcards]);

    const kotobaSession = useMemo(() => buildMojiGoiPreviewSession({
        focus: 'kotoba',
        quiz: previewQuiz,
        day,
        questions: normalizedQuestions,
        flashcards: normalizedFlashcards,
    }), [previewQuiz, day, normalizedQuestions, normalizedFlashcards]);

    if (!open || typeof document === 'undefined') return null;

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau Kuis Kosakata"
            className="fixed inset-0 z-[10000] flex flex-col overflow-y-auto bg-[#f5f8f6] text-gray-900 antialiased dark:bg-gray-950 dark:text-white"
        >
            <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setPreviewMode('kanji')}
                        disabled={kanjiCount === 0}
                        className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                            previewMode === 'kanji'
                                ? 'bg-brand-600 text-white shadow-xs'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                    >
                        Sesi Kanji (Selang-Seling) · {kanjiCount}
                    </button>
                    <button
                        type="button"
                        onClick={() => setPreviewMode('kotoba')}
                        disabled={kotobaCount === 0}
                        className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                            previewMode === 'kotoba'
                                ? 'bg-brand-600 text-white shadow-xs'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                    >
                        Sesi Kotoba (Selang-Seling) · {kotobaCount}
                    </button>
                    <button
                        type="button"
                        onClick={() => setPreviewMode('legacy')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                            previewMode === 'legacy'
                                ? 'bg-gray-900 text-white shadow-xs dark:bg-white dark:text-gray-900'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                    >
                        Kuis Standalone (Legacy)
                    </button>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-black text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                    Tutup Pratinjau (Esc)
                </button>
            </div>

            {previewMode === 'kanji' && (
                <SesiMojiGoi
                    key={`preview-kanji-${previewQuiz.id}-${kanjiSession.cards.length}-${normalizedQuestions.length}`}
                    {...kanjiSession}
                    preview={true}
                    onClose={onClose}
                />
            )}

            {previewMode === 'kotoba' && (
                <SesiMojiGoi
                    key={`preview-kotoba-${previewQuiz.id}-${kotobaSession.cards.length}-${normalizedQuestions.length}`}
                    {...kotobaSession}
                    preview={true}
                    onClose={onClose}
                />
            )}

            {previewMode === 'legacy' && (
                <Quiz
                    key={`preview-legacy-${previewQuiz.id}`}
                    quiz={previewQuiz}
                    questions={normalizedQuestions}
                    flashcards={normalizedFlashcards}
                    preview={true}
                    onClose={onClose}
                />
            )}
        </div>,
        document.body,
    );
}
