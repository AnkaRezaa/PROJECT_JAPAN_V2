import React, { useMemo, useRef } from 'react';
import SesiMojiGoi from '@/Pages/User/Modul/SesiMojiGoi';
import { buildMojiGoiPreviewSession } from '@/Components/Features/Quiz/Shared/mojiGoiPreviewMapper';

export default function Quiz({
    quiz = {},
    questions = [],
    flashcards = [],
    learning_feedback = null,
    back_url = '/user/kelas',
    finish_url = null,
    preview = false,
    onClose = null,
}) {
    const rawFocus = String(quiz?.focus || '').toLowerCase();
    const { sessionFocus, mappedQuizFocus, sessionLabel } = useMemo(() => {
        if (rawFocus === 'kanji') {
            return { sessionFocus: 'kanji', mappedQuizFocus: 'kanji', sessionLabel: null };
        }
        if (rawFocus === 'kosakata' || rawFocus === 'kotoba') {
            return { sessionFocus: 'kotoba', mappedQuizFocus: 'kosakata', sessionLabel: null };
        }

        return {
            sessionFocus: 'all',
            mappedQuizFocus: null,
            sessionLabel: quiz?.title || 'Kuis Kosakata',
        };
    }, [rawFocus, quiz?.title]);

    const snapshotKey = `${quiz?.id || 'quiz'}-${sessionFocus}`;
    const frozenInputsRef = useRef({ key: null, questions: [], flashcards: [] });

    if (!preview && frozenInputsRef.current.key !== snapshotKey) {
        frozenInputsRef.current = {
            key: snapshotKey,
            questions,
            flashcards,
        };
    }

    const effectiveQuestions = preview ? questions : frozenInputsRef.current.questions;
    const effectiveFlashcards = preview ? flashcards : frozenInputsRef.current.flashcards;

    const session = useMemo(() => buildMojiGoiPreviewSession({
        focus: sessionFocus,
        quiz,
        day: {
            id: quiz?.module_day_id ?? null,
            day_number: quiz?.day_number ?? null,
            title: quiz?.title || quiz?.lesson?.title || 'Kuis Kosakata',
            handwriting_enabled: quiz?.handwriting_enabled ?? true,
            handwriting_mode: quiz?.handwriting_mode || 'guided_then_blank',
        },
        questions: effectiveQuestions,
        flashcards: effectiveFlashcards,
    }), [sessionFocus, quiz, effectiveQuestions, effectiveFlashcards]);

    return (
        <SesiMojiGoi
            key={`${snapshotKey}-${effectiveQuestions.length}-${effectiveFlashcards.length}`}
            {...session}
            mapped_quiz_focus={mappedQuizFocus}
            session_label={sessionLabel}
            learning_feedback={learning_feedback}
            back_url={finish_url || back_url}
            preview={preview}
            onClose={onClose}
        />
    );
}
