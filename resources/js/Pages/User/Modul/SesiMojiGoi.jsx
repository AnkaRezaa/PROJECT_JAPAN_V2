import { quizRequestError } from '@/Utils/quizRequestError';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { motion, useReducedMotion } from 'framer-motion';
import Confetti from 'react-confetti';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import ReplayIcon from '@mui/icons-material/Replay';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import JapaneseSpeechButton from '@/Components/UI/JapaneseSpeechButton';
import QuizSoundToggle, { useQuizSoundPreference } from '@/Components/UI/QuizNarration';
import { QuizErrorMessage, QuizSurface } from '@/Components/UI/QuizUI';
import { RewardSummary } from '@/Components/User/UserVisuals';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import { playSoundEffect } from '@/Components/UI/SoundEffects';
import { resolveAvailableCharacters } from '@/Components/Features/Handwriting/strokeData';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import KanjiStrokeGuide from '@/Components/Features/MojiGoi/KanjiStrokeGuide';
import KanjiWritingStage from '@/Components/Features/MojiGoi/KanjiWritingStage';
import KotobaIntroScreen from '@/Components/Features/MojiGoi/KotobaIntroScreen';
import MojiGoiQuizCard from '@/Components/Features/MojiGoi/MojiGoiQuizCard';
import ContextualFeedbackPrompt from '@/Components/Features/Feedback/ContextualFeedbackPrompt';
import { UniversalFeedbackWidget } from '@/Components/Features/UniversalFeedback';
import ResumeQuizModal from '@/Components/Features/Quiz/ResumeQuizModal';
import { GuideButton } from '@/Components/Features/Onboarding/StudentGuide';
import useQuizCheckpoint from '@/Hooks/useQuizCheckpoint';
import { pushAnalyticsEvent } from '@/lib/analytics';

function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function formatTime(seconds) {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
    const remainingSeconds = String(safeSeconds % 60).padStart(2, '0');
    return `${minutes}:${remainingSeconds}`;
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

function buildRecallRounds(cards, unmatchedQuestions = []) {
    const cardsWithQuestions = cards.filter((c) => Array.isArray(c.questions) && c.questions.length > 0);
    if (cardsWithQuestions.length === 0 && unmatchedQuestions.length === 0) {
        return [];
    }

    const maxTypes = cardsWithQuestions.reduce((max, c) => Math.max(max, c.questions.length), 0);
    const totalRecallRounds = maxTypes >= 3 ? 2 : 1;
    const rounds = [];

    for (let r = 0; r < totalRecallRounds; r += 1) {
        const slotIndex = r + 1;
        const roundItems = cardsWithQuestions.map((card) => {
            const picked = card.questions[slotIndex] || card.questions[slotIndex % card.questions.length];
            return { ...picked };
        });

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
    mapped_quiz_focus = undefined,
    session_label = null,
    day,
    cards = [],
    unmatched_questions = [],
    quiz = null,
    learning_feedback: initialLearningFeedback = null,
    quiz_url = null,
    quiz_question_count = 0,
    back_url = '/user/kelas',
    preview = false,
    onClose = null,
}) {
    const prefersReducedMotion = useReducedMotion();
    const isKanjiSession = focus === 'kanji';
    const sessionTitle = session_label || (isKanjiSession ? 'Kanji' : 'Kotoba');
    const effectiveQuizFocus = mapped_quiz_focus === undefined
        ? (isKanjiSession ? 'kanji' : 'kosakata')
        : mapped_quiz_focus;
    const hasOnlyUnmatchedQuestions = cards.length === 0 && unmatched_questions.length > 0;
    const handwritingMode = day?.handwriting_mode || 'guided_then_blank';
    const hasDbQuiz = Boolean(quiz?.id && Number(quiz?.db_question_count ?? quiz_question_count) > 0);
    const isAttemptBlocked = !preview && Boolean(quiz?.max_attempts && quiz?.attempts_remaining === 0);

    const hasAnyQuizQuestions = useMemo(() => (
        cards.some((c) => Array.isArray(c.questions) && c.questions.length > 0) || unmatched_questions.length > 0
    ), [cards, unmatched_questions]);

    const recallRoundsTemplate = useMemo(
        () => (hasAnyQuizQuestions && !hasOnlyUnmatchedQuestions ? buildRecallRounds(cards, unmatched_questions) : []),
        [cards, unmatched_questions, hasAnyQuizQuestions, hasOnlyUnmatchedQuestions],
    );
    const totalMainRounds = hasAnyQuizQuestions ? 1 + recallRoundsTemplate.length : 1;

    const [soundEnabled, setSoundEnabled] = useQuizSoundPreference();
    const [showIntro, setShowIntro] = useState(!isKanjiSession && !session_label && cards.length > 0);

    const [cardIndex, setCardIndex] = useState(0);
    const [knownIds, setKnownIds] = useState(() => new Set(cards.filter((c) => c.is_known).map((c) => c.id)));
    const [submitting, setSubmitting] = useState(false);
    const [handwritingPractice, setHandwritingPractice] = useState(null);
    const [handwritingStrokeWidth, setHandwritingStrokeWidth] = useState(5);
    const [handwritingReviewError, setHandwritingReviewError] = useState('');

    // phase: 'card' | 'card_quiz' | 'recall_quiz' | 'completed'
    const [phase, setPhase] = useState(
        hasOnlyUnmatchedQuestions ? 'recall_quiz' : (cards.length === 0 ? 'completed' : 'card'),
    );
    const [roundNumber, setRoundNumber] = useState(1);
    const [isRetryRound, setIsRetryRound] = useState(false);
    const [activeQuizQueue, setActiveQuizQueue] = useState(
        hasOnlyUnmatchedQuestions ? unmatched_questions : [],
    );
    const [activeQuizIndex, setActiveQuizIndex] = useState(0);
    const [roundTransitionNotice, setRoundTransitionNotice] = useState(null);

    const hasTimeLimit = Number(quiz?.time_limit || 0) > 0;
    const [secondsLeft, setSecondsLeft] = useState(() => Number(quiz?.time_limit || 0));
    const [finishedByTimeout, setFinishedByTimeout] = useState(false);

    const wrongInRoundRef = useRef([]);
    const finalDbAnswersRef = useRef(new Map());
    const firstTryResultsRef = useRef(new Map());
    const explanationLogRef = useRef({});
    const submissionTokenRef = useRef(generateUuid());
    const handwritingReviewRecordedRef = useRef(false);
    const submittedRef = useRef(false);

    const [stats, setStats] = useState({ totalAnswered: 0, correctAnswered: 0, roundsCompleted: 0 });
    const [attemptResult, setAttemptResult] = useState(null);
    const [attemptSubmitting, setAttemptSubmitting] = useState(false);
    const [reviewError, setReviewError] = useState('');
    const [attemptError, setAttemptError] = useState('');

    const [learningFeedback, setLearningFeedback] = useState(initialLearningFeedback);
    const [feedbackRating, setFeedbackRating] = useState(initialLearningFeedback?.rating || null);
    const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
    const [feedbackError, setFeedbackError] = useState('');

    const { confirmState, openConfirm, closeConfirm } = useConfirmAction();
    const [windowSize, setWindowSize] = useState({
        width: typeof window !== 'undefined' ? window.innerWidth : 1200,
        height: typeof window !== 'undefined' ? window.innerHeight : 800,
    });

    const {
        hasCheckpoint,
        initialCheckpointData,
        formattedSavedTime,
        saveCheckpoint,
        clearCheckpoint,
        dismissResume,
    } = useQuizCheckpoint({
        quizType: effectiveQuizFocus ? `moji_goi_${focus}` : 'moji_goi_standalone',
        quizId: day?.id || quiz?.id,
        enabled: !preview && Boolean(day?.id || quiz?.id) && (cards.length > 0 || unmatched_questions.length > 0) && !isAttemptBlocked,
    });

    const isResumeModalOpen = hasCheckpoint && phase !== 'completed';
    const activeCard = cards[cardIndex] || null;
    const activeQuestion = activeQuizQueue[activeQuizIndex] || null;
    const totalUnique = cards.length;
    const masteredCount = knownIds.size;

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const progressPercent = useMemo(() => {
        if (phase === 'completed') return 100;
        if (!hasAnyQuizQuestions) {
            return totalUnique > 0 ? Math.min(100, Math.round((masteredCount / totalUnique) * 100)) : 100;
        }
        if (hasOnlyUnmatchedQuestions) {
            if (isRetryRound) {
                const retryFrac = activeQuizQueue.length > 0 ? activeQuizIndex / activeQuizQueue.length : 0;
                return Math.min(99, Math.round(90 + retryFrac * 9));
            }
            return activeQuizQueue.length > 0
                ? Math.min(98, Math.round((activeQuizIndex / activeQuizQueue.length) * 100))
                : 0;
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
    }, [phase, hasAnyQuizQuestions, hasOnlyUnmatchedQuestions, totalUnique, masteredCount, roundNumber, cardIndex, totalMainRounds, isRetryRound, activeQuizQueue.length, activeQuizIndex]);

    const persistCheckpointState = (overrides = {}) => {
        if (preview || !(day?.id || quiz?.id) || (cards.length === 0 && unmatched_questions.length === 0)) return;
        saveCheckpoint({
            submissionToken: submissionTokenRef.current,
            showIntro,
            phase,
            cardIndex,
            roundNumber,
            isRetryRound,
            activeQuizQueue,
            activeQuizIndex,
            knownIds: Array.from(knownIds),
            wrongInRound: wrongInRoundRef.current,
            finalDbAnswers: Array.from(finalDbAnswersRef.current.entries()),
            firstTryResults: Array.from(firstTryResultsRef.current.entries()),
            explanationLog: explanationLogRef.current,
            stats,
            secondsLeft,
            ...overrides,
        });
    };

    const handleResumeSession = () => {
        const cp = initialCheckpointData;
        if (!cp) {
            dismissResume();
            return;
        }
        if (cp.submissionToken) submissionTokenRef.current = cp.submissionToken;
        if (typeof cp.showIntro === 'boolean') setShowIntro(cp.showIntro);
        if (cp.phase && cp.phase !== 'completed') setPhase(cp.phase);
        if (Number.isInteger(cp.cardIndex)) setCardIndex(Math.min(cp.cardIndex, Math.max(0, cards.length - 1)));
        if (Number.isInteger(cp.roundNumber)) setRoundNumber(cp.roundNumber);
        if (typeof cp.isRetryRound === 'boolean') setIsRetryRound(cp.isRetryRound);
        if (Array.isArray(cp.activeQuizQueue)) setActiveQuizQueue(cp.activeQuizQueue);
        if (Number.isInteger(cp.activeQuizIndex)) setActiveQuizIndex(cp.activeQuizIndex);
        if (Array.isArray(cp.knownIds)) setKnownIds(new Set(cp.knownIds));
        if (Array.isArray(cp.wrongInRound)) wrongInRoundRef.current = cp.wrongInRound;
        if (Array.isArray(cp.finalDbAnswers)) finalDbAnswersRef.current = new Map(cp.finalDbAnswers);
        if (Array.isArray(cp.firstTryResults)) firstTryResultsRef.current = new Map(cp.firstTryResults);
        if (cp.explanationLog && typeof cp.explanationLog === 'object') explanationLogRef.current = cp.explanationLog;
        if (cp.stats) setStats(cp.stats);
        if (Number.isFinite(cp.secondsLeft) && cp.secondsLeft > 0) setSecondsLeft(cp.secondsLeft);
        dismissResume();
    };

    const handleRestartFromScratch = () => {
        clearCheckpoint();
        dismissResume();
        setShowIntro(!isKanjiSession && !session_label && cards.length > 0);
        setCardIndex(0);
        setRoundNumber(1);
        setIsRetryRound(false);
        setActiveQuizQueue(hasOnlyUnmatchedQuestions ? unmatched_questions : []);
        setActiveQuizIndex(0);
        setRoundTransitionNotice(null);
        wrongInRoundRef.current = [];
        finalDbAnswersRef.current = new Map();
        firstTryResultsRef.current = new Map();
        explanationLogRef.current = {};
        submissionTokenRef.current = generateUuid();
        submittedRef.current = false;
        setStats({ totalAnswered: 0, correctAnswered: 0, roundsCompleted: 0 });
        setSecondsLeft(Number(quiz?.time_limit || 0));
        setFinishedByTimeout(false);
        setAttemptResult(null);
        setAttemptError('');
        setPhase(hasOnlyUnmatchedQuestions ? 'recall_quiz' : (cards.length === 0 ? 'completed' : 'card'));
    };

    const resolveInitialWritingPhase = () => (handwritingMode === 'blank_only' ? 'blank' : 'guided');

    const submitQuizAttemptAndFinish = async (completedRoundsCount, { timeout = false } = {}) => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setStats((prev) => ({ ...prev, roundsCompleted: completedRoundsCount }));
        playSoundEffect('complete');
        setPhase('completed');
        if (preview) clearCheckpoint();

        if (preview) {
            const firstTryEntries = Array.from(firstTryResultsRef.current.values());
            const firstTryCorrect = firstTryEntries.filter(Boolean).length;
            const totalFirst = firstTryEntries.length;
            const fallbackAcc = stats.totalAnswered > 0 ? Math.round((stats.correctAnswered / stats.totalAnswered) * 100) : 100;
            const acc = totalFirst > 0 ? Math.round((firstTryCorrect / totalFirst) * 100) : fallbackAcc;
            const passScore = Number(quiz?.passing_score || 70);
            setAttemptResult({
                score: timeout ? acc : Math.max(passScore, acc),
                accuracy: acc,
                xp_earned: 0,
                passed: !timeout,
                message: 'Pratinjau Sesi Selang-Seling selesai!',
            });
            return;
        }

        // Synthetic-only or no DB quiz: finalize flashcard completion & award flashcard XP
        if (!hasDbQuiz) {
            const lastKnownCard = cards.find((c) => knownIds.has(c.id)) || cards[cards.length - 1];
            if (lastKnownCard && knownIds.size >= totalUnique) {
                setAttemptSubmitting(true);
                setAttemptError('');
                router.post(
                    route('user.flashcards.review', lastKnownCard.id),
                    {
                        action: 'known',
                        skill: 'recognition',
                        completed: true,
                        focus: effectiveQuizFocus,
                    },
                    {
                        preserveScroll: true, preserveState: true,
                        onSuccess: () => {
                            clearCheckpoint();
                            pushAnalyticsEvent('quiz_completed', { quiz_type: effectiveQuizFocus, passed: true });
                        },
                        onError: () => {
                            submittedRef.current = false;
                            setAttemptError('Progres kartu belum tersimpan. Coba lagi.');
                        },
                        onFinish: () => setAttemptSubmitting(false),
                    },
                );
            } else {
                clearCheckpoint();
            }
            return;
        }

        const answersPayload = Array.from(finalDbAnswersRef.current.entries()).map(([questionId, answerText]) => ({
            question_id: Number(questionId),
            answer_text: String(answerText ?? ''),
        }));
        const firstTryPayload = Array.from(firstTryResultsRef.current.entries()).map(([questionId, isCorrect]) => ({
            question_id: Number(questionId),
            is_correct: Boolean(isCorrect),
        }));

        setAttemptSubmitting(true);
        setAttemptError('');
        try {
            const response = await window.axios.post(route('user.attempts.store'), {
                quiz_id: quiz.id,
                ...(effectiveQuizFocus ? { focus: effectiveQuizFocus } : {}),
                submission_token: submissionTokenRef.current,
                answers: answersPayload,
                first_try_results: firstTryPayload,
                interleaved_mastery: !timeout,
                finished_by_timeout: timeout,
            });
            if (!response.data?.attempt_id) {
                submittedRef.current = false;
                setAttemptError('Nilai belum tersimpan. Coba kirim lagi.');
                return;
            }
            clearCheckpoint();
            setAttemptResult(response.data);
            pushAnalyticsEvent('quiz_completed', {
                quiz_type: effectiveQuizFocus || 'standalone',
                passed: Boolean(response.data?.passed),
            });
            if (response.data?.completed_module || response.data?.completed_day) {
                pushAnalyticsEvent('lesson_completed', {
                    completion_type: response.data?.completed_module ? 'module' : 'day',
                });
            }
        } catch (err) {
            submittedRef.current = false;
            setAttemptError(quizRequestError(err, 'Nilai belum tersimpan. Coba kirim lagi.'));
        } finally {
            setAttemptSubmitting(false);
        }
    };

    useEffect(() => {
        if (!hasTimeLimit || !hasDbQuiz || phase === 'completed' || showIntro || handwritingPractice || roundTransitionNotice || isResumeModalOpen) {
            return undefined;
        }

        const timer = window.setInterval(() => {
            setSecondsLeft((value) => {
                if (value <= 1) {
                    window.clearInterval(timer);
                    setFinishedByTimeout(true);
                    submitQuizAttemptAndFinish(roundNumber, { timeout: true });
                    return 0;
                }
                return value - 1;
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [hasTimeLimit, hasDbQuiz, phase, showIntro, handwritingPractice, roundTransitionNotice, isResumeModalOpen, roundNumber]);

    const startNextRecallOrFinish = (finishedRoundNumber) => {
        const nextRecallIdx = finishedRoundNumber - 1;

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
            persistCheckpointState({
                phase: 'recall_quiz',
                roundNumber: nextRoundNum,
                isRetryRound: false,
                activeQuizQueue: nextQueue,
                activeQuizIndex: 0,
                wrongInRound: [],
            });
            return;
        }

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
            persistCheckpointState({
                phase: 'recall_quiz',
                roundNumber: nextRoundNum,
                isRetryRound: true,
                activeQuizQueue: retryQueue,
                activeQuizIndex: 0,
                wrongInRound: [],
            });
            return;
        }

        submitQuizAttemptAndFinish(finishedRoundNumber);
    };

    const advanceAfterCardStep = (nextKnownSet) => {
        const nextIdx = cardIndex + 1;
        if (nextIdx < cards.length) {
            setCardIndex(nextIdx);
            setPhase('card');
            persistCheckpointState({ phase: 'card', cardIndex: nextIdx, knownIds: Array.from(nextKnownSet) });
            return;
        }

        if (unmatched_questions.length > 0 && phase !== 'card_quiz') {
            setActiveQuizQueue(unmatched_questions);
            setActiveQuizIndex(0);
            setPhase('card_quiz');
            persistCheckpointState({ phase: 'card_quiz', activeQuizQueue: unmatched_questions, activeQuizIndex: 0, knownIds: Array.from(nextKnownSet) });
            return;
        }

        if (hasAnyQuizQuestions) {
            startNextRecallOrFinish(1);
            return;
        }

        playSoundEffect(nextKnownSet.size >= totalUnique ? 'complete' : 'select');
        clearCheckpoint();
        setPhase('completed');
    };

    const launchCardQuestionsOrAdvance = (card, nextKnownSet) => {
        const cardQuestions = Array.isArray(card?.questions) ? card.questions : [];
        if (!hasAnyQuizQuestions || cardQuestions.length === 0) {
            advanceAfterCardStep(nextKnownSet);
            return;
        }

        const putaran1Slice = [cardQuestions[0], ...cardQuestions.slice(3)];
        setActiveQuizQueue(putaran1Slice);
        setActiveQuizIndex(0);
        setPhase('card_quiz');
        persistCheckpointState({
            phase: 'card_quiz',
            activeQuizQueue: putaran1Slice,
            activeQuizIndex: 0,
            knownIds: Array.from(nextKnownSet),
        });
    };

    const persistCardReview = (card, finalAction, nextKnownSet, onDone) => {
        const saved = () => {
            setKnownIds(nextKnownSet);
            onDone?.();
        };
        setReviewError('');
        if (preview) {
            saved();
            return;
        }

        const isLastStepWithoutQuiz = !hasDbQuiz
            && !hasAnyQuizQuestions
            && cardIndex + 1 >= cards.length
            && nextKnownSet.size >= totalUnique;

        setSubmitting(true);
        router.post(
            route('user.flashcards.review', card.id),
            {
                action: finalAction,
                skill: 'recognition',
                completed: isLastStepWithoutQuiz,
                focus: effectiveQuizFocus,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: saved,
                onError: () => setReviewError('Progres kartu belum tersimpan. Coba lagi.'),
                onFinish: () => setSubmitting(false),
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
                    handwritingReviewRecordedRef.current = false;
                    setHandwritingReviewError('');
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
        persistCardReview(activeCard, action, nextKnown, () => {
            launchCardQuestionsOrAdvance(activeCard, nextKnown);
        });
    };

    const recordWritingSkillReview = (flashcardId, isKnown, onSuccess) => {
        if (preview || handwritingReviewRecordedRef.current) {
            onSuccess?.();
            return;
        }
        handwritingReviewRecordedRef.current = true;
        setSubmitting(true);
        setHandwritingReviewError('');
        router.post(
            route('user.flashcards.review', flashcardId),
            {
                action: isKnown ? 'known' : 'learning',
                skill: 'writing',
                completed: false,
                focus: effectiveQuizFocus,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => onSuccess?.(),
                onError: () => {
                    handwritingReviewRecordedRef.current = false;
                    setHandwritingReviewError('Gagal menyimpan progres menulis. Silakan coba lagi.');
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const trackHandwritingMistake = (result) => {
        if (preview || !handwritingPractice?.flashcard_id) return;
        if (!result?.mistake || handwritingReviewRecordedRef.current) return;
        recordWritingSkillReview(handwritingPractice.flashcard_id, false);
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

        const finalAction = handwritingPractice.intendedAction === 'known' && !nextHasSkipped ? 'known' : 'learning';
        const nextKnown = new Set(knownIds);
        if (finalAction === 'known') {
            nextKnown.add(handwritingPractice.flashcard_id);
        } else {
            nextKnown.delete(handwritingPractice.flashcard_id);
        }
        const targetCard = handwritingPractice.card;
        recordWritingSkillReview(handwritingPractice.flashcard_id, !nextHasSkipped, () => {
            persistCardReview(targetCard, finalAction, nextKnown, () => {
                setHandwritingPractice(null);
                launchCardQuestionsOrAdvance(targetCard, nextKnown);
            });
        });
    };

    const handleQuizAnswer = ({ isCorrect, selectedAnswer, question }) => {
        const nextStats = {
            ...stats,
            totalAnswered: stats.totalAnswered + 1,
            correctAnswered: stats.correctAnswered + (isCorrect ? 1 : 0),
        };
        setStats(nextStats);

        if (question.db_question_id) {
            if (!firstTryResultsRef.current.has(question.db_question_id)) {
                firstTryResultsRef.current.set(question.db_question_id, Boolean(isCorrect));
            }
            finalDbAnswersRef.current.set(question.db_question_id, selectedAnswer);
        }

        if (question.explanation) {
            const logKey = question.db_question_id || question.id;
            explanationLogRef.current[logKey] = {
                question: question.question_text,
                explanation: question.explanation,
                reading: question.explanation_reading || null,
            };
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
            const nextQIdx = activeQuizIndex + 1;
            setActiveQuizIndex(nextQIdx);
            persistCheckpointState({ activeQuizIndex: nextQIdx });
            return;
        }

        if (phase === 'card_quiz') {
            if (cardIndex + 1 < cards.length) {
                const nextCardIdx = cardIndex + 1;
                setCardIndex(nextCardIdx);
                setPhase('card');
                persistCheckpointState({ phase: 'card', cardIndex: nextCardIdx });
            } else if (
                unmatched_questions.length > 0
                && activeQuizQueue !== unmatched_questions
            ) {
                setActiveQuizQueue(unmatched_questions);
                setActiveQuizIndex(0);
                persistCheckpointState({ activeQuizQueue: unmatched_questions, activeQuizIndex: 0 });
            } else {
                startNextRecallOrFinish(1);
            }
            return;
        }

        if (phase === 'recall_quiz') {
            startNextRecallOrFinish(roundNumber);
        }
    };

    const confirmExit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (preview && onClose) {
            onClose();
            return;
        }
        openConfirm({
            variant: 'warning',
            presentation: 'quiz-exit',
            title: 'Mau jeda dulu?',
            message: 'Progres sesi ini tersimpan sementara di perangkatmu sehingga bisa dilanjutkan lagi nanti.',
            cancelLabel: 'Lanjutkan sesi',
            confirmLabel: 'Keluar sesi',
            details: [
                { label: 'Sesi', value: day?.day_number ? `${sessionTitle} · Hari ${day.day_number}` : sessionTitle },
                { label: 'Putaran', value: `${roundNumber}/${totalMainRounds}` },
                totalUnique > 0
                    ? { label: 'Kartu', value: `${Math.min(cardIndex + 1, totalUnique)}/${totalUnique}` }
                    : { label: 'Soal', value: `${Math.min(activeQuizIndex + 1, Math.max(1, activeQuizQueue.length))}/${activeQuizQueue.length}` },
            ],
            onConfirm: () => {
                if (onClose) {
                    onClose();
                } else {
                    router.get(back_url || '/user/dashboard');
                }
            },
        });
    };

    const continueAfterResult = async (continueLearning = true) => {
        if (preview && onClose) {
            onClose();
            return;
        }

        if (hasDbQuiz && !learningFeedback && feedbackRating) {
            setFeedbackSubmitting(true);
            setFeedbackError('');
            try {
                const response = await window.axios.post(route('user.quizzes.feedback.store', quiz.id), {
                    rating: feedbackRating,
                    continue_learning: continueLearning,
                });
                setLearningFeedback(response.data?.feedback || {
                    rating: feedbackRating,
                    continue_learning: continueLearning,
                });
            } catch (err) {
                setFeedbackError(err.response?.data?.message || 'Feedback belum tersimpan. Coba lagi sebelum melanjutkan.');
                return;
            } finally {
                setFeedbackSubmitting(false);
            }
        }

        router.get(attemptResult?.next_url || back_url || route('user.dashboard'));
    };

    if (isAttemptBlocked) {
        return (
            <div className="flex min-h-[100dvh] items-center justify-center bg-[#f7f9f8] px-4 py-8 dark:bg-gray-950">
                {!preview && <Head title="Batas Percobaan Tercapai" />}
                <div className="max-w-md rounded-3xl border-2 border-amber-200 bg-white p-6 text-center shadow-[0_6px_0_0_#fde68a] dark:border-amber-900/60 dark:bg-gray-900 dark:shadow-none">
                    <p className="mb-2 text-xl font-black text-gray-900 dark:text-white">Batas Percobaan Tercapai</p>
                    <p className="mb-6 text-sm font-medium text-gray-600 dark:text-gray-300">
                        Kamu sudah menyelesaikan {quiz.attempts_used} dari {quiz.max_attempts} percobaan maksimal untuk sesi {isKanjiSession ? 'Kanji' : 'Kotoba'} ini.
                    </p>
                    <Link href={back_url} className="inline-flex min-h-12 items-center rounded-2xl bg-[#58CC02] px-6 py-3 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none">
                        Kembali ke Roadmap
                    </Link>
                </div>
            </div>
        );
    }

    if (showIntro && !isKanjiSession) {
        return (
            <KotobaIntroScreen
                day={day}
                cards={cards}
                backUrl={back_url}
                quizQuestionCount={quiz_question_count}
                preview={preview}
                onClose={onClose}
                onStart={() => {
                    setShowIntro(false);
                    persistCheckpointState({ showIntro: false });
                }}
            />
        );
    }

    if (phase === 'completed') {
        const unmasteredCards = cards.filter((card) => !knownIds.has(card.id));
        const hasUnmastered = unmasteredCards.length > 0 && !hasDbQuiz;
        const pendingResult = attemptSubmitting || Boolean(attemptError);
        const firstTryEntries = Array.from(firstTryResultsRef.current.values());
        const fallbackAcc = stats.totalAnswered > 0 ? Math.round((stats.correctAnswered / stats.totalAnswered) * 100) : 100;
        const firstTryAccuracy = attemptResult?.accuracy ?? (firstTryEntries.length > 0
            ? Math.round((firstTryEntries.filter(Boolean).length / firstTryEntries.length) * 100)
            : fallbackAcc);
        const finalScore = Number(attemptResult?.score ?? (hasDbQuiz ? Math.max(Number(quiz?.passing_score || 70), firstTryAccuracy) : 100));
        const xpEarned = Number(attemptResult?.xp_earned ?? 0);
        const isSuccess = !pendingResult && (typeof attemptResult?.passed === 'boolean'
            ? attemptResult.passed
            : (!finishedByTimeout && !hasUnmastered));

        return (
            <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#f7f9f8] px-4 py-8 font-sans dark:bg-gray-950">
                {!preview && <Head title={`Sesi ${isKanjiSession ? 'Kanji' : 'Kotoba'} Selesai`} />}
                {isSuccess && !prefersReducedMotion && <Confetti width={windowSize.width} height={windowSize.height} recycle={false} numberOfPieces={160} />}

                <div className="relative z-10 w-full max-w-xl space-y-4">
                    <RewardSummary
                        status={isSuccess ? 'success' : 'review'}
                        title={pendingResult ? (attemptSubmitting ? 'Menyimpan hasil...' : 'Hasil belum tersimpan') : finishedByTimeout ? 'Waktu Habis!' : (preview ? `Pratinjau ${isKanjiSession ? 'Kanji' : 'Kotoba'} Selesai!` : (hasUnmastered ? `Sesi ${isKanjiSession ? 'Kanji' : 'Kotoba'} Belum Tuntas` : `Sesi ${isKanjiSession ? '漢字 Kanji' : '言葉 Kotoba'} Selesai!`))}
                        message={
                            pendingResult ? '' : finishedByTimeout
                                ? 'Waktu pengerjaan telah habis.'
                                : totalUnique === 0
                                    ? `Belum ada kartu ${isKanjiSession ? 'Kanji' : 'Kotoba'} pada hari ini.`
                                    : hasAnyQuizQuestions
                                        ? (attemptResult?.message || `Seluruh ${totalUnique} kartu & ${stats.roundsCompleted || totalMainRounds} putaran latihan selesai dituntaskan.`)
                                        : hasUnmastered
                                            ? `${masteredCount} dari ${totalUnique} kartu tuntas • ${unmasteredCards.length} kartu masih perlu diselesaikan.`
                                            : `Kamu sudah menuntaskan seluruh ${totalUnique} kartu ${isKanjiSession ? 'Kanji' : 'Kotoba'} Hari ${day?.day_number}.`
                        }
                        stats={hasAnyQuizQuestions ? [
                            { label: 'Skor', value: pendingResult ? '...' : `${finalScore}%` },
                            { label: 'Akurasi', value: `${firstTryAccuracy}%` },
                            { label: 'Putaran', value: `${stats.roundsCompleted || totalMainRounds}` },
                            ...(!preview && xpEarned > 0 ? [{ label: 'Bonus XP', value: `+${xpEarned}` }] : []),
                        ] : [
                            { label: 'Kartu Tuntas', value: `${masteredCount}/${totalUnique}` },
                        ]}
                    />

                    <QuizErrorMessage>{attemptError}</QuizErrorMessage>
                    {attemptError && !preview && (
                        <button
                            type="button"
                            onClick={() => submitQuizAttemptAndFinish(stats.roundsCompleted || totalMainRounds, { timeout: finishedByTimeout })}
                            className="w-full rounded-2xl bg-amber-500 py-3 text-sm font-black text-gray-950 hover:bg-amber-400"
                        >
                            Kirim Ulang Hasil
                        </button>
                    )}

                    {quiz?.explanation_display === 'after_finish' && Object.keys(explanationLogRef.current).length > 0 && (
                        <div className="rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <p className="text-xs font-black uppercase tracking-widest text-violet-700 dark:text-violet-300">
                                Pembahasan Soal
                            </p>
                            <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto pr-1">
                                {Object.entries(explanationLogRef.current).map(([key, item]) => (
                                    <div key={key} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                                        <p className="text-xs font-black text-gray-900 dark:text-white">{item.question}</p>
                                        <div className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                                            <JapaneseReading japanese={item.explanation} reading={item.reading} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {!preview && hasDbQuiz && isSuccess && !attemptError && (
                        <div>
                            <UniversalFeedbackWidget
                                mode="pedagogic"
                                contextType="quiz"
                                contextId={quiz.id}
                                initialRating={feedbackRating}
                                onRatingSelect={(val) => {
                                    setFeedbackRating(val);
                                    setFeedbackError('');
                                }}
                                disabled={Boolean(learningFeedback)}
                            />
                            {learningFeedback && (
                                <p className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                    Feedback hari ini sudah tersimpan.
                                </p>
                            )}
                            <QuizErrorMessage className="mt-2 text-xs">{feedbackError}</QuizErrorMessage>
                        </div>
                    )}

                    {!preview && !attemptError && attemptResult?.attempt_id && (
                        <ContextualFeedbackPrompt
                            feature="quiz"
                            contextId={attemptResult.attempt_id}
                            collapsibleLabel={isSuccess ? 'Ada kritik atau kendala soal sesi ini?' : null}
                            className="rounded-2xl"
                        />
                    )}

                    <div className="space-y-2.5 pt-1">
                        {totalUnique === 0 && quiz_url && quiz_question_count > 0 && !preview && (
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
                        {(totalUnique > 0 || hasOnlyUnmatchedQuestions) && (
                            <button
                                type="button"
                                onClick={handleRestartFromScratch}
                                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-5 text-sm font-black text-gray-700 shadow-[0_4px_0_0_#e5e7eb] transition hover:bg-gray-50 active:translate-y-1 active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_4px_0_0_#374151] dark:hover:bg-gray-800"
                            >
                                <ReplayIcon sx={{ fontSize: 18 }} />
                                Ulangi Sesi {sessionTitle}
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={attemptSubmitting || feedbackSubmitting}
                            onClick={() => continueAfterResult(true)}
                            className="inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#58CC02] px-5 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none disabled:opacity-50"
                        >
                            {preview ? 'Tutup Pratinjau' : (feedbackRating && !learningFeedback ? 'Simpan Feedback & Kembali ke Roadmap' : 'Kembali ke Roadmap')}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (handwritingPractice && isKanjiSession) {
        return (
            <>
                <KanjiWritingStage
                    practice={handwritingPractice}
                    handwritingMode={handwritingMode}
                    strokeWidth={handwritingStrokeWidth}
                    onStrokeWidthChange={setHandwritingStrokeWidth}
                    soundEnabled={soundEnabled}
                    onToggleSound={() => setSoundEnabled((v) => !v)}
                    backUrl={back_url}
                    preview={preview}
                    onExit={confirmExit}
                    disabled={submitting}
                    errorMessage={handwritingReviewError || reviewError}
                    onChange={trackHandwritingMistake}
                    onJumpToBlank={() => setHandwritingPractice((prev) => (prev ? { ...prev, phase: 'blank' } : prev))}
                    onSkip={() => finishHandwritingStep({ outcome: 'skipped' })}
                    onComplete={finishHandwritingStep}
                />
                <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
            </>
        );
    }

    if (roundTransitionNotice) {
        return (
            <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#f7f9f8] px-4 py-8 font-sans dark:bg-gray-950">
                {!preview && <Head title={`${roundTransitionNotice.title} — Hari ${day?.day_number}`} />}
                <QuizSurface className="w-full max-w-md rounded-3xl border-2 border-gray-200 p-6 text-center shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:shadow-[0_6px_0_0_#1f2937] sm:p-8">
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
                        className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-5 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none"
                    >
                        Mulai Putaran {roundNumber}
                        <ArrowForwardIcon sx={{ fontSize: 18 }} />
                    </button>
                </QuizSurface>
            </div>
        );
    }

    const headerRoundText = isRetryRound
        ? 'Putaran Tambahan'
        : hasOnlyUnmatchedQuestions
            ? `Soal ${Math.min(activeQuizIndex + 1, Math.max(1, activeQuizQueue.length))}/${activeQuizQueue.length}`
            : hasAnyQuizQuestions
                ? `Putaran ${roundNumber}/${totalMainRounds}`
                : `${masteredCount}/${totalUnique}`;

    return (
        <div className="flex min-h-[100dvh] flex-col items-center bg-[#f7f9f8] px-4 pb-8 pt-4 font-sans dark:bg-gray-950">
            {!preview && <Head title={day?.day_number ? `${sessionTitle} — Hari ${day.day_number}` : sessionTitle} />}
            <QuizErrorMessage>{reviewError}</QuizErrorMessage>
            <header className="mb-5 flex w-full max-w-4xl items-center gap-1 sm:gap-3" data-tour="quiz-header">
                <button
                    type="button"
                    onClick={confirmExit}
                    aria-label="Keluar dari sesi"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-white hover:text-gray-800 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                    <CloseIcon />
                </button>
                <div className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <motion.div
                        className="relative h-full rounded-full bg-[#58CC02]"
                        initial={false}
                        animate={{ width: `${Math.max(4, progressPercent)}%` }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                    >
                        <div className="mx-2 mt-1 h-1 rounded-full bg-white/35" />
                    </motion.div>
                </div>
                {hasTimeLimit && hasDbQuiz && (
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-black shadow-2xs ${
                        secondsLeft <= 30 ? 'border-red-200 bg-red-100 text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300' : 'border-gray-200 bg-white text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                        <TimerOutlinedIcon sx={{ fontSize: 15 }} />
                        {formatTime(secondsLeft)}
                    </span>
                )}
                <span className={`hidden shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-black uppercase tracking-wider sm:inline-flex ${
                    effectiveQuizFocus === null
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : isKanjiSession
                            ? 'border-violet-200 bg-violet-100 text-violet-800 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                            : 'border-pink-200 bg-pink-100 text-pink-800 dark:border-pink-800 dark:bg-pink-950/60 dark:text-pink-300'
                }`}>
                    {effectiveQuizFocus === null ? 'Kuis' : isKanjiSession ? '漢字 Kanji' : '言葉 Kotoba'}
                </span>
                <span className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-black text-gray-800 shadow-2xs dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                    {headerRoundText}
                </span>
                {!preview && <GuideButton pageKey="quiz_runner" />}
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
                                ? 'Putaran Tambahan · Ulang Salah'
                                : phase === 'recall_quiz'
                                    ? `Putaran ${roundNumber} · Ingatan (Tanpa Kartu)`
                                    : 'Putaran 1 · Soal Kartu'
                        }
                        stepCounter={
                            phase === 'recall_quiz'
                                ? `${activeQuizIndex + 1}/${activeQuizQueue.length}`
                                : `Kartu ${cardIndex + 1}/${totalUnique}`
                        }
                        soundEnabled={soundEnabled}
                        shuffleOptions={quiz?.shuffle_options ?? true}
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
                        className="w-full overflow-hidden rounded-3xl border-2 border-gray-200 bg-white shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#1f2937]"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
                            <div>
                                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] ${
                                    isKanjiSession
                                        ? 'border-violet-200 bg-violet-100 text-violet-800 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                                        : 'border-pink-200 bg-pink-100 text-pink-800 dark:border-pink-800 dark:bg-pink-950/60 dark:text-pink-300'
                                }`}>
                                    {isKanjiSession ? '漢字 • Sesi Kanji' : '言葉 • Sesi Kotoba'}
                                </span>
                                {day?.day_number && <h1 className="mt-1.5 text-lg font-black text-gray-900 dark:text-white">Hari {day.day_number} — {day.title}</h1>}
                            </div>
                            <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-black text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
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
                            {activeCard.meaning_en && (
                                <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{activeCard.meaning_en}</p>
                            )}
                            {activeCard.hint && (
                                <p className="mt-1 text-xs font-bold text-amber-700 dark:text-amber-300">Petunjuk: {activeCard.hint}</p>
                            )}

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

                            {activeCard.notes && (
                                <p className="mx-auto mt-3 max-w-2xl text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                                    Catatan: {activeCard.notes}
                                </p>
                            )}
                        </div>
                    </motion.div>

                    <div className="mt-5 w-full max-w-2xl">
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleCardReview('learning')}
                                className="flex min-h-[56px] items-center justify-center rounded-2xl border-2 border-amber-300 bg-amber-100 px-4 py-3 text-sm font-black text-amber-950 shadow-[0_5px_0_#f59e0b] transition hover:bg-amber-200 active:translate-y-1 active:shadow-none disabled:opacity-60 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200 dark:shadow-[0_5px_0_#b45309] sm:text-base"
                            >
                                ? Belum Paham
                            </button>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleCardReview('known')}
                                className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-4 py-3 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none disabled:opacity-60 sm:text-base"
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

            <ResumeQuizModal
                isOpen={isResumeModalOpen}
                quizTitle={`${isKanjiSession ? 'Sesi Kanji' : 'Sesi Kotoba'} — Hari ${day?.day_number || ''}`}
                currentStepDescription={`Putaran ${initialCheckpointData?.roundNumber || 1} · Kartu ${(initialCheckpointData?.cardIndex ?? 0) + 1}/${totalUnique}`}
                savedTimeFormatted={formattedSavedTime}
                onResume={handleResumeSession}
                onRestart={handleRestartFromScratch}
            />
            <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
        </div>
    );
}
