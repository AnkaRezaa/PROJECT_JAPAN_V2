import React, { useMemo, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { motion } from 'framer-motion';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ReplayIcon from '@mui/icons-material/Replay';
import JapaneseSpeechButton from '@/Components/UI/JapaneseSpeechButton';
import QuizSoundToggle, { useQuizSoundPreference } from '@/Components/UI/QuizNarration';
import { QuizSurface } from '@/Components/UI/QuizUI';
import { playSoundEffect } from '@/Components/UI/SoundEffects';
import { resolveAvailableCharacters } from '@/Components/Features/Handwriting/strokeData';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import KanjiStrokeGuide from '@/Components/Features/MojiGoi/KanjiStrokeGuide';
import KanjiWritingStage from '@/Components/Features/MojiGoi/KanjiWritingStage';
import KotobaIntroScreen from '@/Components/Features/MojiGoi/KotobaIntroScreen';
import MojiGoiQuizCard from '@/Components/Features/MojiGoi/MojiGoiQuizCard';

function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function generateUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

/**
 * Build recall rounds (Putaran 2, and Putaran 3 if any card has 3+ question types)
 * for Putaran Ulang Terarah:
 * - Every card with questions is tested again from memory (NO flashcard shown).
 * - Question type rotates across rounds (Putaran 1: index 0 -> Putaran 2: index 1 -> Putaran 3: index 2).
 * - Order is shuffled each round so students cannot memorize answer order.
 */
function buildRecallRounds(cards, unmatchedQuestions = []) {
    const cardsWithQuestions = cards.filter((c) => Array.isArray(c.questions) && c.questions.length > 0);
    if (cardsWithQuestions.length === 0 && unmatchedQuestions.length === 0) {
        return [];
    }

    const maxTypes = cardsWithQuestions.reduce((max, c) => Math.max(max, c.questions.length), 0);
    const totalRecallRounds = maxTypes >= 3 ? 2 : 1; // Putaran 2, plus Putaran 3 when 3+ types exist
    const rounds = [];

    for (let r = 0; r < totalRecallRounds; r += 1) {
        const slotIndex = r + 1; // 1 for Putaran 2, 2 for Putaran 3
        const roundItems = cardsWithQuestions.map((card) => {
            const picked = card.questions[slotIndex] || card.questions[slotIndex % card.questions.length];
            return { ...picked };
        });

        // On Putaran 2, also recall unmatched DB questions if any
        if (r === 0 && unmatchedQuestions.length > 0) {
            unmatchedQuestions.forEach((q) => roundItems.push({ ...q }));
        }

        if (roundItems.length > 0) {
            rounds.push(shuffleArray(roundItems));
        }
    }

    return rounds;
}

export default function SesiMojiGoi({
    focus = 'kanji',
    mapped_quiz_focus = null,
    day,
    cards = [],
    unmatched_questions = [],
    quiz = null,
    quiz_url = null,
    quiz_question_count = 0,
    back_url = '/user/kelas',
}) {
    const isKanjiSession = focus === 'kanji';
    const effectiveQuizFocus = mapped_quiz_focus || (isKanjiSession ? 'kanji' : 'kosakata');
    const handwritingMode = day?.handwriting_mode || 'guided_then_blank';

    const hasAnyQuizQuestions = useMemo(() => (
        cards.some((c) => Array.isArray(c.questions) && c.questions.length > 0) || unmatched_questions.length > 0
    ), [cards, unmatched_questions]);

    const recallRoundsTemplate = useMemo(
        () => (hasAnyQuizQuestions ? buildRecallRounds(cards, unmatched_questions) : []),
        [cards, unmatched_questions, hasAnyQuizQuestions],
    );
    const totalMainRounds = hasAnyQuizQuestions ? 1 + recallRoundsTemplate.length : 1;

    const [soundEnabled, setSoundEnabled] = useQuizSoundPreference();
    const [showIntro, setShowIntro] = useState(!isKanjiSession && cards.length > 0);

    // Putaran 1 state (Card -> [Writing] -> Card's Putaran 1 quiz question(s) -> Next Card)
    const [cardIndex, setCardIndex] = useState(0);
    const [knownIds, setKnownIds] = useState(() => new Set(cards.filter((c) => c.is_known).map((c) => c.id)));
    const [submitting, setSubmitting] = useState(false);
    const [handwritingPractice, setHandwritingPractice] = useState(null);
    const [handwritingStrokeWidth, setHandwritingStrokeWidth] = useState(5);

    // Inline quiz state (both Putaran 1 per-card questions & Putaran 2+ recall/retry rounds)
    // phase: 'card' | 'card_quiz' | 'recall_quiz' | 'completed'
    const [phase, setPhase] = useState(cards.length === 0 ? 'completed' : 'card');
    const [roundNumber, setRoundNumber] = useState(1);
    const [isRetryRound, setIsRetryRound] = useState(false);
    const [activeQuizQueue, setActiveQuizQueue] = useState([]);
    const [activeQuizIndex, setActiveQuizIndex] = useState(0);
    const [roundTransitionNotice, setRoundTransitionNotice] = useState(null);

    // Tracking wrong answers in current round & DB answers for final submission
    const wrongInRoundRef = useRef([]);
    const finalDbAnswersRef = useRef(new Map());
    const submissionTokenRef = useRef(generateUuid());
    const [stats, setStats] = useState({ totalAnswered: 0, correctAnswered: 0, roundsCompleted: 0 });
    const [attemptResult, setAttemptResult] = useState(null);
    const [attemptSubmitting, setAttemptSubmitting] = useState(false);
    const [attemptError, setAttemptError] = useState('');

    const activeCard = cards[cardIndex] || null;
    const activeQuestion = activeQuizQueue[activeQuizIndex] || null;
    const totalUnique = cards.length;
    const masteredCount = knownIds.size;

    const progressPercent = useMemo(() => {
        if (phase === 'completed') return 100;
        if (!hasAnyQuizQuestions) {
            return totalUnique > 0 ? Math.min(100, Math.round((masteredCount / totalUnique) * 100)) : 100;
        }
        if (roundNumber === 1) {
            const cardFraction = totalUnique > 0 ? (cardIndex + (phase === 'card_quiz' ? 0.5 : 0)) / totalUnique : 1;
            return Math.min(95, Math.round((cardFraction / totalMainRounds) * 100));
        }
        if (isRetryRound) {
            const retryFrac = activeQuizQueue.length > 0 ? activeQuizIndex / activeQuizQueue.length : 0;
            return Math.min(99, Math.round(90 + retryFrac * 9));
        }
        const completedRoundsFrac = (roundNumber - 1) / totalMainRounds;
        const currentRoundFrac = activeQuizQueue.length > 0
            ? (activeQuizIndex / activeQuizQueue.length) / totalMainRounds
            : 0;
        return Math.min(98, Math.round((completedRoundsFrac + currentRoundFrac) * 100));
    }, [phase, hasAnyQuizQuestions, totalUnique, masteredCount, roundNumber, cardIndex, totalMainRounds, isRetryRound, activeQuizQueue.length, activeQuizIndex]);

    const resolveInitialWritingPhase = () => (handwritingMode === 'blank_only' ? 'blank' : 'guided');

    const submitQuizAttemptAndFinish = async (completedRoundsCount) => {
        setStats((prev) => ({ ...prev, roundsCompleted: completedRoundsCount }));
        playSoundEffect('complete');
        setPhase('completed');

        if (!quiz?.id || finalDbAnswersRef.current.size === 0) {
            return;
        }

        const answersPayload = Array.from(finalDbAnswersRef.current.entries()).map(([questionId, answerText]) => ({
            question_id: Number(questionId),
            answer_text: String(answerText ?? ''),
        }));

        setAttemptSubmitting(true);
        setAttemptError('');
        try {
            const response = await window.axios.post(route('user.attempts.store'), {
                quiz_id: quiz.id,
                focus: effectiveQuizFocus,
                submission_token: submissionTokenRef.current,
                answers: answersPayload,
                finished_by_timeout: false,
            });
            setAttemptResult(response.data || null);
        } catch (err) {
            setAttemptError(err.response?.data?.message || 'Skor kuis belum tersimpan. Kamu dapat mencoba menyimpan ulang.');
        } finally {
            setAttemptSubmitting(false);
        }
    };

    const startNextRecallOrFinish = (finishedRoundNumber) => {
        const nextRecallIdx = finishedRoundNumber - 1; // after Round 1 -> idx 0 (Putaran 2); after Round 2 -> idx 1 (Putaran 3)

        // If there is another scheduled main recall round (Putaran 2 or Putaran 3)
        if (!isRetryRound && nextRecallIdx < recallRoundsTemplate.length) {
            const nextQueue = shuffleArray(recallRoundsTemplate[nextRecallIdx]);
            const nextRoundNum = finishedRoundNumber + 1;
            wrongInRoundRef.current = [];
            setRoundNumber(nextRoundNum);
            setIsRetryRound(false);
            setActiveQuizQueue(nextQueue);
            setActiveQuizIndex(0);
            setPhase('recall_quiz');
            setRoundTransitionNotice({
                title: `Putaran ${nextRoundNum} — Pengulangan Ingatan`,
                subtitle: 'Semua kartu diuji kembali dari ingatan tanpa menampilkan kartu, dengan tipe soal berganti & urutan acak.',
            });
            return;
        }

        // Otherwise, check if any questions were answered wrong in the just-finished round
        if (wrongInRoundRef.current.length > 0) {
            const retryQueue = shuffleArray(wrongInRoundRef.current);
            const nextRoundNum = finishedRoundNumber + 1;
            wrongInRoundRef.current = [];
            setRoundNumber(nextRoundNum);
            setIsRetryRound(true);
            setActiveQuizQueue(retryQueue);
            setActiveQuizIndex(0);
            setPhase('recall_quiz');
            setRoundTransitionNotice({
                title: `Putaran Tambahan — Perbaiki ${retryQueue.length} Soal`,
                subtitle: 'Soal yang masih salah berputar kembali sampai semuanya dijawab benar.',
            });
            return;
        }

        // All main rounds & retry rounds cleared!
        submitQuizAttemptAndFinish(finishedRoundNumber);
    };

    const advanceAfterCardStep = (nextKnownSet) => {
        const nextIdx = cardIndex + 1;
        if (nextIdx < cards.length) {
            setCardIndex(nextIdx);
            setPhase('card');
            return;
        }

        // End of Putaran 1 cards: if unmatched DB questions exist, run them before Putaran 2
        if (unmatched_questions.length > 0 && phase !== 'card_quiz') {
            setActiveQuizQueue(unmatched_questions);
            setActiveQuizIndex(0);
            setPhase('card_quiz');
            return;
        }

        if (hasAnyQuizQuestions) {
            startNextRecallOrFinish(1);
            return;
        }

        playSoundEffect(nextKnownSet.size >= totalUnique ? 'complete' : 'select');
        setPhase('completed');
    };

    const launchCardQuestionsOrAdvance = (card, nextKnownSet) => {
        const cardQuestions = Array.isArray(card?.questions) ? card.questions : [];
        if (!hasAnyQuizQuestions || cardQuestions.length === 0) {
            advanceAfterCardStep(nextKnownSet);
            return;
        }

        // Putaran 1 per-card slice: 1st question (index 0) + any overflow beyond 3 types
        const putaran1Slice = [cardQuestions[0], ...cardQuestions.slice(3)];
        setActiveQuizQueue(putaran1Slice);
        setActiveQuizIndex(0);
        setPhase('card_quiz');
    };

    const persistCardReview = (card, finalAction, nextKnownSet, onDone) => {
        const isLastStepWithoutQuiz = !hasAnyQuizQuestions
            && cardIndex + 1 >= cards.length
            && nextKnownSet.size >= totalUnique;

        setSubmitting(true);
        router.post(
            route('user.flashcards.review', card.id),
            {
                action: finalAction,
                skill: 'recognition',
                completed: isLastStepWithoutQuiz,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onFinish: () => {
                    setSubmitting(false);
                    onDone?.();
                },
            },
        );
    };

    const handleCardReview = async (action) => {
        if (!activeCard || submitting) return;

        playSoundEffect(action === 'known' ? 'correct' : 'select');

        if (isKanjiSession && day?.handwriting_enabled) {
            try {
                const chars = await resolveAvailableCharacters(activeCard.front_text, activeCard.reading);
                const kanjiChars = chars.filter(({ character }) => /\p{Script=Han}/u.test(character));
                if (kanjiChars.length > 0) {
                    setHandwritingPractice({
                        characters: kanjiChars,
                        character_index: 0,
                        phase: resolveInitialWritingPhase(),
                        card: activeCard,
                        flashcard_id: activeCard.id,
                        intendedAction: action,
                        hasSkipped: false,
                        title: activeCard.front_text,
                        reading: activeCard.reading,
                        audio_reading_override: activeCard.audio_reading_override || null,
                        meaning: activeCard.back_text,
                        audio_url: activeCard.audio_url,
                    });
                    return;
                }
            } catch {
                // Fall back when stroke data is unavailable.
            }
        }

        const nextKnown = new Set(knownIds);
        if (action === 'known') {
            nextKnown.add(activeCard.id);
        } else {
            nextKnown.delete(activeCard.id);
        }
        setKnownIds(nextKnown);

        persistCardReview(activeCard, action, nextKnown, () => {
            launchCardQuestionsOrAdvance(activeCard, nextKnown);
        });
    };

    const finishHandwritingStep = (result = {}) => {
        if (!handwritingPractice) return;
        const isSkipped = result?.outcome === 'skipped';
        const nextHasSkipped = handwritingPractice.hasSkipped || isSkipped;

        if (!isSkipped && handwritingMode === 'guided_then_blank' && handwritingPractice.phase === 'guided') {
            playSoundEffect('correct');
            setHandwritingPractice((prev) => (prev ? { ...prev, phase: 'blank', hasSkipped: nextHasSkipped } : prev));
            return;
        }

        const nextCharIdx = handwritingPractice.character_index + 1;
        if (nextCharIdx < handwritingPractice.characters.length) {
            setHandwritingPractice((prev) => (prev ? {
                ...prev,
                character_index: nextCharIdx,
                phase: resolveInitialWritingPhase(),
                hasSkipped: nextHasSkipped,
            } : prev));
            return;
        }

        // Only count as `known` if the user clicked Sudah Paham AND did NOT skip writing.
        const finalAction = handwritingPractice.intendedAction === 'known' && !nextHasSkipped ? 'known' : 'learning';
        const nextKnown = new Set(knownIds);
        if (finalAction === 'known') {
            nextKnown.add(handwritingPractice.flashcard_id);
        } else {
            nextKnown.delete(handwritingPractice.flashcard_id);
        }
        setKnownIds(nextKnown);

        const targetCard = handwritingPractice.card;
        setHandwritingPractice(null);

        persistCardReview(targetCard, finalAction, nextKnown, () => {
            launchCardQuestionsOrAdvance(targetCard, nextKnown);
        });
    };

    const handleQuizAnswer = ({ isCorrect, selectedAnswer, question }) => {
        setStats((prev) => ({
            ...prev,
            totalAnswered: prev.totalAnswered + 1,
            correctAnswered: prev.correctAnswered + (isCorrect ? 1 : 0),
        }));

        if (question.db_question_id) {
            finalDbAnswersRef.current.set(question.db_question_id, selectedAnswer);
        }

        if (!isCorrect && phase === 'recall_quiz') {
            const alreadyQueued = wrongInRoundRef.current.some((item) => item.id === question.id);
            if (!alreadyQueued) {
                wrongInRoundRef.current.push(question);
            }
        }
    };

    const handleQuizContinue = () => {
        if (activeQuizIndex + 1 < activeQuizQueue.length) {
            setActiveQuizIndex((prev) => prev + 1);
            return;
        }

        if (phase === 'card_quiz') {
            // Finished this card's Putaran 1 questions -> move to next card (or Putaran 2)
            if (cardIndex + 1 < cards.length) {
                setCardIndex((prev) => prev + 1);
                setPhase('card');
            } else if (
                unmatched_questions.length > 0
                && activeQuizQueue !== unmatched_questions
            ) {
                setActiveQuizQueue(unmatched_questions);
                setActiveQuizIndex(0);
            } else {
                startNextRecallOrFinish(1);
            }
            return;
        }

        if (phase === 'recall_quiz') {
            startNextRecallOrFinish(roundNumber);
        }
    };

    if (showIntro && !isKanjiSession) {
        return (
            <KotobaIntroScreen
                day={day}
                cards={cards}
                backUrl={back_url}
                quizUrl={quiz_url}
                quizQuestionCount={quiz_question_count}
                onStart={() => setShowIntro(false)}
            />
        );
    }

    if (phase === 'completed') {
        const unmasteredCards = cards.filter((card) => !knownIds.has(card.id));
        const hasUnmastered = unmasteredCards.length > 0 && !hasAnyQuizQuestions;
        const accuracy = stats.totalAnswered > 0
            ? Math.round((stats.correctAnswered / stats.totalAnswered) * 100)
            : 100;

        const restartSession = () => {
            setCardIndex(0);
            setRoundNumber(1);
            setIsRetryRound(false);
            setActiveQuizQueue([]);
            setActiveQuizIndex(0);
            setRoundTransitionNotice(null);
            wrongInRoundRef.current = [];
            finalDbAnswersRef.current = new Map();
            submissionTokenRef.current = generateUuid();
            setStats({ totalAnswered: 0, correctAnswered: 0, roundsCompleted: 0 });
            setAttemptResult(null);
            setAttemptError('');
            setPhase('card');
        };

        return (
            <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-violet-50 px-4 py-8 font-sans dark:from-gray-950 dark:via-gray-950 dark:to-slate-900">
                <Head title={`Sesi ${isKanjiSession ? 'Kanji' : 'Kotoba'} Selesai`} />
                <QuizSurface className="w-full max-w-md p-6 text-center sm:p-8">
                    <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                        hasUnmastered
                            ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}>
                        {hasUnmastered ? <ReplayIcon sx={{ fontSize: 36 }} /> : <CheckCircleIcon sx={{ fontSize: 38 }} />}
                    </div>
                    <h1 className="mt-4 text-2xl font-black text-gray-950 dark:text-white">
                        {hasUnmastered
                            ? `Sesi ${isKanjiSession ? '漢字 Kanji' : '言葉 Kotoba'} Belum Tuntas`
                            : `Sesi ${isKanjiSession ? '漢字 Kanji' : '言葉 Kotoba'} Selesai!`}
                    </h1>
                    <p className="mt-2 text-sm font-semibold text-gray-600 dark:text-gray-300">
                        {totalUnique === 0
                            ? `Belum ada kartu ${isKanjiSession ? 'Kanji' : 'Kotoba'} pada hari ini.`
                            : hasAnyQuizQuestions
                                ? `Seluruh ${totalUnique} kartu & ${stats.roundsCompleted || totalMainRounds} putaran latihan berhasil dituntaskan sampai semua benar.`
                                : hasUnmastered
                                    ? `${masteredCount} dari ${totalUnique} kartu tuntas • ${unmasteredCards.length} kartu masih perlu diselesaikan.`
                                    : `Kamu sudah menuntaskan seluruh ${totalUnique} kartu ${isKanjiSession ? 'Kanji' : 'Kotoba'} Hari ${day?.day_number}.`}
                    </p>

                    {hasAnyQuizQuestions && (
                        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-2xl bg-gray-50 p-3 dark:bg-gray-800/70">
                                <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Putaran</p>
                                <p className="mt-1 text-xl font-black text-gray-900 dark:text-white">{stats.roundsCompleted || totalMainRounds}</p>
                            </div>
                            <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-950/30">
                                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Akurasi</p>
                                <p className="mt-1 text-xl font-black text-emerald-700 dark:text-emerald-300">{accuracy}%</p>
                            </div>
                            <div className="rounded-2xl bg-violet-50 p-3 dark:bg-violet-950/30">
                                <p className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">Skor Kuis</p>
                                <p className="mt-1 text-xl font-black text-violet-700 dark:text-violet-300">
                                    {attemptSubmitting ? '...' : (attemptResult?.score ?? 100)}
                                </p>
                            </div>
                        </div>
                    )}

                    {attemptError && (
                        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                            <p>{attemptError}</p>
                            <button
                                type="button"
                                onClick={() => submitQuizAttemptAndFinish(stats.roundsCompleted || totalMainRounds)}
                                className="mt-1.5 underline"
                            >
                                Coba simpan ulang
                            </button>
                        </div>
                    )}

                    <div className="mt-6 space-y-2.5">
                        {totalUnique === 0 && quiz_url && quiz_question_count > 0 && (
                            <Link
                                href={quiz_url}
                                className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-black text-white shadow-sm transition ${
                                    isKanjiSession ? 'bg-violet-600 hover:bg-violet-700' : 'bg-pink-600 hover:bg-pink-700'
                                }`}
                            >
                                Mulai Kuis {isKanjiSession ? 'Kanji' : 'Kotoba'} ({quiz_question_count} Soal)
                                <ArrowForwardIcon sx={{ fontSize: 18 }} />
                            </Link>
                        )}
                        {totalUnique > 0 && (
                            <button
                                type="button"
                                onClick={restartSession}
                                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                            >
                                <ReplayIcon sx={{ fontSize: 18 }} />
                                Ulangi Sesi {isKanjiSession ? 'Kanji' : 'Kotoba'}
                            </button>
                        )}
                        <Link
                            href={back_url}
                            className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700"
                        >
                            Kembali ke Roadmap
                        </Link>
                    </div>
                </QuizSurface>
            </div>
        );
    }

    if (handwritingPractice && isKanjiSession) {
        return (
            <KanjiWritingStage
                practice={handwritingPractice}
                handwritingMode={handwritingMode}
                strokeWidth={handwritingStrokeWidth}
                onStrokeWidthChange={setHandwritingStrokeWidth}
                soundEnabled={soundEnabled}
                onToggleSound={() => setSoundEnabled((v) => !v)}
                backUrl={back_url}
                onJumpToBlank={() => setHandwritingPractice((prev) => (prev ? { ...prev, phase: 'blank' } : prev))}
                onSkip={() => finishHandwritingStep({ outcome: 'skipped' })}
                onComplete={finishHandwritingStep}
            />
        );
    }

    if (roundTransitionNotice) {
        return (
            <div className={`flex min-h-[100dvh] flex-col items-center justify-center px-4 py-8 font-sans ${
                isKanjiSession
                    ? 'bg-gradient-to-br from-violet-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-950 dark:to-slate-900'
                    : 'bg-gradient-to-br from-pink-50 via-white to-rose-50 dark:from-gray-950 dark:via-gray-950 dark:to-slate-900'
            }`}>
                <Head title={`${roundTransitionNotice.title} — Hari ${day?.day_number}`} />
                <QuizSurface className="w-full max-w-md p-6 text-center sm:p-8">
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider ${
                        isRetryRound
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : isKanjiSession
                                ? 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                                : 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300'
                    }`}>
                        Putaran Ulang Terarah
                    </span>
                    <h1 className="mt-4 text-2xl font-black text-gray-950 dark:text-white">
                        {roundTransitionNotice.title}
                    </h1>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-gray-600 dark:text-gray-300">
                        {roundTransitionNotice.subtitle}
                    </p>
                    <p className="mt-3 text-xs font-bold text-gray-500 dark:text-gray-400">
                        {activeQuizQueue.length} soal siap dikerjakan dari ingatan
                    </p>
                    <button
                        type="button"
                        onClick={() => setRoundTransitionNotice(null)}
                        className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700"
                    >
                        Mulai Putaran {roundNumber}
                        <ArrowForwardIcon sx={{ fontSize: 18 }} />
                    </button>
                </QuizSurface>
            </div>
        );
    }

    const headerRoundText = isRetryRound
        ? `Putaran Tambahan`
        : hasAnyQuizQuestions
            ? `Putaran ${roundNumber}/${totalMainRounds}`
            : `${masteredCount}/${totalUnique}`;

    return (
        <div className={`flex min-h-[100dvh] flex-col items-center px-4 pb-8 pt-4 font-sans ${isKanjiSession ? 'bg-gradient-to-br from-violet-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-950 dark:to-slate-900' : 'bg-gradient-to-br from-pink-50 via-white to-rose-50 dark:from-gray-950 dark:via-gray-950 dark:to-slate-900'}`}>
            <Head title={`${isKanjiSession ? 'Kanji' : 'Kotoba'} — Hari ${day?.day_number}`} />
            <header className="mb-4 flex w-full max-w-4xl items-center gap-3">
                <Link href={back_url} aria-label="Kembali ke roadmap" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-white dark:text-gray-300 dark:hover:bg-gray-800">
                    <CloseIcon />
                </Link>
                <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: isKanjiSession ? '#7C3AED' : '#DB2777' }}
                        initial={false}
                        animate={{ width: `${progressPercent}%` }}
                        transition={{ duration: 0.4 }}
                    />
                </div>
                <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-black text-gray-800 shadow-xs dark:bg-gray-900 dark:text-gray-200">
                    {headerRoundText}
                </span>
                <QuizSoundToggle enabled={soundEnabled} onToggle={() => setSoundEnabled((v) => !v)} />
            </header>

            {(phase === 'card_quiz' || phase === 'recall_quiz') && activeQuestion ? (
                <main className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center">
                    <MojiGoiQuizCard
                        question={activeQuestion}
                        instanceKey={`r${roundNumber}-p${phase}-q${activeQuestion.id}-i${activeQuizIndex}`}
                        focus={focus}
                        roundLabel={
                            isRetryRound
                                ? `Putaran Tambahan · Ulang Salah`
                                : phase === 'recall_quiz'
                                    ? `Putaran ${roundNumber} · Ingatan (Tanpa Kartu)`
                                    : `Putaran 1 · Soal Kartu`
                        }
                        stepCounter={
                            phase === 'recall_quiz'
                                ? `${activeQuizIndex + 1}/${activeQuizQueue.length}`
                                : `Kartu ${cardIndex + 1}/${totalUnique}`
                        }
                        soundEnabled={soundEnabled}
                        explanationDisplay={quiz?.explanation_display || 'after_answer'}
                        onAnswer={handleQuizAnswer}
                        onContinue={handleQuizContinue}
                    />
                </main>
            ) : activeCard && (
                <main className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center">
                    <motion.div
                        key={`card-${activeCard.id}-${cardIndex}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full overflow-hidden rounded-[2rem] border-2 border-gray-100 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
                    >
                        <div className={`flex items-center justify-between border-b px-6 py-4 dark:border-gray-800 ${isKanjiSession ? 'bg-violet-50/80 dark:bg-violet-950/30' : 'bg-pink-50/80 dark:bg-pink-950/30'}`}>
                            <div>
                                <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${isKanjiSession ? 'text-violet-700 dark:text-violet-300' : 'text-pink-700 dark:text-pink-300'}`}>
                                    {isKanjiSession ? '漢字 • Sesi Kanji' : '言葉 • Sesi Kotoba'}
                                </p>
                                <h1 className="mt-1 text-lg font-black text-gray-900 dark:text-white">Hari {day?.day_number} — {day?.title}</h1>
                            </div>
                            <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-gray-700 shadow-xs dark:bg-gray-900 dark:text-gray-200">
                                Kartu {cardIndex + 1} dari {totalUnique}
                            </span>
                        </div>

                        <div className="px-6 py-6 text-center sm:px-8 sm:py-7">
                            <JapaneseReading
                                japanese={activeCard.front_text}
                                reading={activeCard.reading}
                                className="items-center text-5xl font-black leading-tight text-gray-950 dark:text-white sm:text-6xl"
                            />

                            <div className="mt-4 flex items-center justify-center gap-2">
                                <JapaneseSpeechButton
                                    text={activeCard.audio_reading_override || activeCard.reading || activeCard.front_text}
                                    audioUrl={activeCard.audio_url}
                                    autoPlay
                                    autoPlayEnabled={soundEnabled}
                                    playbackKey={`moji-card-${activeCard.id}-${cardIndex}`}
                                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>

                            <h2 className="mt-4 text-xl font-black text-gray-900 dark:text-white sm:text-2xl">{activeCard.back_text || 'Belum ada arti'}</h2>

                            {isKanjiSession && (activeCard.onyomi || activeCard.kunyomi || activeCard.radicals?.length > 0 || activeCard.stroke_count) && (
                                <div className="mx-auto mt-5 flex max-w-xl flex-wrap items-stretch justify-center gap-2.5 text-left">
                                    {activeCard.onyomi && <div className="min-w-[115px] flex-1 rounded-xl bg-sky-50 px-3.5 py-2.5 dark:bg-sky-950/50"><span className="block text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">Onyomi</span><span className="mt-0.5 block text-sm font-bold text-gray-900 dark:text-gray-100">{activeCard.onyomi}</span></div>}
                                    {activeCard.kunyomi && <div className="min-w-[115px] flex-1 rounded-xl bg-orange-50 px-3.5 py-2.5 dark:bg-orange-950/50"><span className="block text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-300">Kunyomi</span><span className="mt-0.5 block text-sm font-bold text-gray-900 dark:text-gray-100">{activeCard.kunyomi}</span></div>}
                                    {activeCard.radicals?.length > 0 && <div className="min-w-[115px] flex-1 rounded-xl bg-lime-50 px-3.5 py-2.5 dark:bg-lime-950/40"><span className="block text-[10px] font-black uppercase tracking-wider text-lime-700 dark:text-lime-300">Radical</span><span className="mt-0.5 block text-sm font-bold text-gray-900 dark:text-gray-100">{activeCard.radicals.join(', ')}</span></div>}
                                    {activeCard.stroke_count && <div className="min-w-[115px] flex-1 rounded-xl bg-violet-50 px-3.5 py-2.5 dark:bg-violet-950/50"><span className="block text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">Stroke</span><span className="mt-0.5 block text-sm font-bold text-gray-900 dark:text-gray-100">{activeCard.stroke_count}</span></div>}
                                </div>
                            )}

                            {isKanjiSession && <KanjiStrokeGuide text={activeCard.front_text} />}

                            {(activeCard.example_sentence || activeCard.example_meaning) && (
                                <div className="mx-auto mt-5 max-w-2xl rounded-2xl bg-gray-50 p-4 text-left dark:bg-gray-800">
                                    <p className="text-base font-bold text-gray-800 dark:text-gray-100">
                                        <HighlightedLearningText text={activeCard.example_sentence} term={activeCard.front_text} />
                                    </p>
                                    {activeCard.example_reading && (
                                        <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-300">
                                            <HighlightedLearningText text={activeCard.example_reading} term={activeCard.reading} />
                                        </p>
                                    )}
                                    <p className="mt-2 text-sm italic text-gray-500 dark:text-gray-300">
                                        <HighlightedLearningText text={activeCard.example_meaning} term={activeCard.back_text} />
                                    </p>
                                </div>
                            )}
                        </div>
                    </motion.div>

                    <div className="mt-5 w-full max-w-2xl">
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleCardReview('learning')}
                                className="flex min-h-[56px] items-center justify-center rounded-2xl bg-orange-500 px-4 py-3 text-sm font-black text-gray-950 shadow-[0_5px_0_#C2410C] transition hover:bg-orange-400 active:translate-y-1 active:shadow-none disabled:opacity-60 sm:text-base"
                            >
                                ? Belum Paham
                            </button>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleCardReview('known')}
                                className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-[0_5px_0_#047857] transition hover:bg-emerald-500 active:translate-y-1 active:shadow-none disabled:opacity-60 sm:text-base"
                            >
                                Lanjut
                                <ArrowForwardIcon sx={{ fontSize: 18 }} />
                            </button>
                        </div>
                        {activeCard.questions?.length > 0 && (
                            <p className="mt-2.5 text-center text-xs font-bold text-gray-500 dark:text-gray-400">
                                Sesudah kartu ini: {isKanjiSession && day?.handwriting_enabled ? 'latihan menulis & ' : ''}soal langsung muncul ({activeCard.questions.length} tipe soal).
                            </p>
                        )}
                    </div>
                </main>
            )}
        </div>
    );
}
