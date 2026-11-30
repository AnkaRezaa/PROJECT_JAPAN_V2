import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Confetti from 'react-confetti';
import theme from '@/Components/theme/themes';
import { FloatingLearningDecor, RewardSummary } from '@/Components/User/UserVisuals';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import JapaneseSpeechButton, { isStreamableAudio, preloadNarrationAudio } from '@/Components/UI/JapaneseSpeechButton';
import QuizSoundToggle, { japaneseSpeechText, useQuizSoundPreference } from '@/Components/UI/QuizNarration';
import { QuizActionButton, QuizErrorMessage, QuizOptionButton, QuizSurface } from '@/Components/UI/QuizUI';
import { playSoundEffect } from '@/Components/UI/SoundEffects';
import KanjiHandwritingCanvas from '@/Components/Features/Handwriting/KanjiHandwritingCanvas';
import StrokeCharacterPreview from '@/Components/Features/Handwriting/StrokeCharacterPreview';
import { loadStrokeCharacter, resolveAvailableCharacters } from '@/Components/Features/Handwriting/strokeData';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import ContextualFeedbackPrompt from '@/Components/Features/Feedback/ContextualFeedbackPrompt';
import { UniversalFeedbackWidget } from '@/Components/Features/UniversalFeedback';
import { pushAnalyticsEvent } from '@/lib/analytics';
import { questionDisplayText } from '@/lib/questionMarkup';
import useQuizCheckpoint from '@/Hooks/useQuizCheckpoint';
import ResumeQuizModal from '@/Components/Features/Quiz/ResumeQuizModal';
import GuidedTour from '@/Components/Features/Onboarding/GuidedTour';

// MUI Icons
import CloseIcon from '@mui/icons-material/Close';
import FavoriteIcon from '@mui/icons-material/Favorite';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import StarIcon from '@mui/icons-material/Star';

const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
    const remainingSeconds = String(safeSeconds % 60).padStart(2, '0');

    return `${minutes}:${remainingSeconds}`;
};

const reviewPriority = (question) => {
    if (question.review_due) return 0;
    if (question.review_status === 'learning') return 1;
    if (question.review_status === 'review') return 2;
    if (question.review_status === 'new') return 3;
    return 4;
};

function normalizeQuestionType(type) {
    if (type === 'fill_blank' || type === 'typing') return 'fill_blank';
    if (type === 'listening') return 'listening';
    return 'multiple_choice';
}

const getJapaneseSpeechText = (question, { includeCorrectAnswer = true } = {}) => {
    const preferredReading = question?.question_tts_reading || question?.question_reading;
    if (preferredReading && String(preferredReading).trim().length > 0) {
        return japaneseSpeechText(preferredReading);
    }

    return japaneseSpeechText(
        question?.kanji,
        questionDisplayText(question?.question),
        includeCorrectAnswer ? question?.correct_answer : null,
    );
};

const QUIZ_COLORS = {
    success: '#22C55E',
};

function StrokeGuideGallery({ text }) {
    const [characters, setCharacters] = useState([]);
    const [previewCharacter, setPreviewCharacter] = useState(null);

    useEffect(() => {
        let active = true;

        resolveAvailableCharacters(text)
            .then((availableCharacters) => Promise.all(
                availableCharacters
                    .filter(({ character }) => /\p{Script=Han}/u.test(character))
                    .map(({ character }) => loadStrokeCharacter(character)),
            ))
            .then((items) => {
                if (active) setCharacters(items);
            })
            .catch(() => {
                if (active) setCharacters([]);
            });

        return () => {
            active = false;
        };
    }, [text]);

    if (characters.length === 0) return null;

    return (
        <section className="mx-auto mt-5 max-w-2xl text-left sm:mt-7">
            <div className="mb-2">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-orange-600 dark:text-orange-300">Cara Menulis</p>
                <p className="mt-0.5 text-xs font-semibold text-gray-700 dark:text-gray-300">Lihat bentuk dan urutan stroke setiap kanji.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {characters.map((item) => (
                    <article key={item.character} className="flex min-w-0 items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/60 p-2.5 dark:border-orange-900/60 dark:bg-orange-950/25 sm:p-3">
                        <svg viewBox="0 0 109 109" className="h-16 w-16 shrink-0 rounded-xl border border-orange-100 bg-white dark:border-gray-700 dark:bg-gray-950" aria-label={`Panduan menulis ${item.character}`}>
                            <path d="M 54.5 0 V 109 M 0 54.5 H 109 M 0 0 L 109 109 M 109 0 L 0 109" fill="none" className="stroke-gray-200 dark:stroke-gray-700" strokeWidth="0.7" strokeDasharray="3 3" />
                            {item.paths.map((pathData, index) => (
                                <path key={`${item.character}-${index}`} d={pathData} fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
                            ))}
                        </svg>
                        <div className="min-w-0 flex-1">
                            <p className="text-xl font-black text-gray-900 dark:text-white">{item.character}</p>
                            <p className="text-[11px] font-bold text-gray-700 dark:text-gray-300">{item.stroke_count} stroke</p>
                            <button type="button" onClick={() => setPreviewCharacter(item.character)} className="mt-1.5 rounded-lg px-2 py-1 text-xs font-black text-orange-600 transition fine-pointer:hover:bg-orange-100 fine-pointer:hover:text-orange-700 dark:text-orange-300 dark:fine-pointer:hover:bg-orange-950/70">
                                Lihat Urutan
                            </button>
                        </div>
                    </article>
                ))}
            </div>
            <StrokeCharacterPreview
                character={previewCharacter}
                title={`Urutan stroke ${previewCharacter || ''}`}
                open={Boolean(previewCharacter)}
                onClose={() => setPreviewCharacter(null)}
            />
        </section>
    );
}

export default function Quiz({
    quiz,
    questions: rawQuestions = [],
    flashcards = [],
    module_flow = false,
    back_url = null,
    finish_url = null,
    learning_feedback = null,
    preview = false,
    onClose = null,
}) {
    const prefersReducedMotion = useReducedMotion();
    const [soundEnabled, setSoundEnabled] = useQuizSoundPreference();
    const [sessionFlashcards] = useState(() => flashcards);
    const explanationDisplay = quiz?.explanation_display || 'after_answer';
    const explanationLogRef = useRef({});
    const [questions, setQuestions] = useState(() => {
        const mapped = rawQuestions.map((q, index) => ({
            ...q,
            id: q.id || index + 1,
            question: q.question || q.question_text || '',
            question_text: q.question_text || q.question || '',
            originalIndex: index,
            originalQuestionId: q.originalQuestionId ?? (q.id || index + 1),
            type: normalizeQuestionType(q.type),
            options: Array.isArray(q.options) ? q.options : [],
            attemptKey: `${q.id || index + 1}-${index}-0`,
            repeatCount: 0,
        }));

        if (quiz?.shuffle_questions) {
            return mapped;
        }

        return mapped.sort((a, b) => reviewPriority(a) - reviewPriority(b) || a.originalIndex - b.originalIndex);
    });
    const [currentIndex, setCurrentIndex] = useState(0);
    const questionScrollRef = useRef(null);
    useEffect(() => {
        if (questionScrollRef.current) questionScrollRef.current.scrollTop = 0;
    }, [currentIndex]);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [textAnswer, setTextAnswer] = useState('');
    const [answerFeedback, setAnswerFeedback] = useState(null);
    
    // Status Quiz
    const [lives, setLives] = useState(5);
    const [score, setScore] = useState(0);
    const [completedOriginalQuestionIds, setCompletedOriginalQuestionIds] = useState(() => new Set());
    const [showResult, setShowResult] = useState(false);
    const [showFlashcard, setShowFlashcard] = useState(false);
    const [handwritingPractice, setHandwritingPractice] = useState(null);
    const [flashcardIndex, setFlashcardIndex] = useState(0);
    const [flashcardReviewing, setFlashcardReviewing] = useState(false);
    const [handwritingStrokeWidth, setHandwritingStrokeWidth] = useState(5);
    const [handwritingReviewError, setHandwritingReviewError] = useState('');
    const quizHandwritingMode = quiz?.handwriting_mode || 'guided_then_blank';
    const hasTimeLimit = Number(quiz?.time_limit || 0) > 0;
    const [secondsLeft, setSecondsLeft] = useState(Number(quiz?.time_limit || 0));
    const [finishedByTimeout, setFinishedByTimeout] = useState(false);
    const [attemptResult, setAttemptResult] = useState(null);
    const [attemptError, setAttemptError] = useState(null);
    const [isSubmittingAttempt, setIsSubmittingAttempt] = useState(false);
    const [attemptSession, setAttemptSession] = useState(null);
    const [attemptStarting, setAttemptStarting] = useState(false);
    const [learningFeedback, setLearningFeedback] = useState(learning_feedback);
    const [feedbackRating, setFeedbackRating] = useState(learning_feedback?.rating || null);
    const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
    const [feedbackError, setFeedbackError] = useState(null);
    
    const submitted = useRef(false);
    const answerPendingRef = useRef(false);
    const answerLogRef = useRef({});
    const answerEventsRef = useRef([]);
    const correctMapRef = useRef({});
    const practiceResumeRef = useRef('next');
    const handwritingReviewRecordedRef = useRef(false);
    const handwritingReviewPendingRef = useRef(false);
    const handwritingTransitionRef = useRef(false);

    useEffect(() => {
        handwritingTransitionRef.current = false;
    }, [handwritingPractice?.flashcard_id, handwritingPractice?.character_index]);

    const isWeakspotQuiz = Boolean(quiz?.is_weakspot || quiz?.quiz_kind === 'weakspot');

    const {
        hasCheckpoint,
        initialCheckpointData,
        saveCheckpoint,
        clearCheckpoint,
        dismissResume,
        formattedSavedTime,
    } = useQuizCheckpoint({
        quizType: 'vocab',
        quizId: isWeakspotQuiz || preview ? null : quiz?.id,
        enabled: !preview && Boolean(quiz?.id) && !isWeakspotQuiz,
    });

    const [isResumeModalOpen, setIsResumeModalOpen] = useState(() => {
        if (isWeakspotQuiz || !hasCheckpoint) return false;
        return Boolean(initialCheckpointData?.currentIndex > 0 || (initialCheckpointData?.answerEvents && initialCheckpointData.answerEvents.length > 0));
    });

    const [sessionHandwritingEnabled, setSessionHandwritingEnabled] = useState(() => {
        const resumable = !isWeakspotQuiz && hasCheckpoint && (
            initialCheckpointData?.currentIndex > 0 || initialCheckpointData?.answerEvents?.length > 0
        );
        return resumable ? (initialCheckpointData.handwriting_enabled ?? true) : (quiz?.handwriting_enabled ?? true);
    });

    const handleResumeCheckpoint = () => {
        if (initialCheckpointData) {
            if (typeof initialCheckpointData.currentIndex === 'number') {
                setCurrentIndex(initialCheckpointData.currentIndex);
            }
            if (typeof initialCheckpointData.lives === 'number') {
                setLives(initialCheckpointData.lives);
            }
            if (typeof initialCheckpointData.score === 'number') {
                setScore(initialCheckpointData.score);
            }
            if (Array.isArray(initialCheckpointData.completedIds)) {
                setCompletedOriginalQuestionIds(new Set(initialCheckpointData.completedIds));
            }
            if (Array.isArray(initialCheckpointData.answerEvents)) {
                answerEventsRef.current = initialCheckpointData.answerEvents;
            }
            if (initialCheckpointData.answerLog) {
                answerLogRef.current = initialCheckpointData.answerLog;
            }
            if (initialCheckpointData.correctMap) {
                correctMapRef.current = initialCheckpointData.correctMap;
            }
        }
        setIsResumeModalOpen(false);
        dismissResume();
    };

    const handleRestartCheckpoint = () => {
        clearCheckpoint();
        setSessionHandwritingEnabled(quiz?.handwriting_enabled ?? true);
        setIsResumeModalOpen(false);
    };

    // Animasi state
    const [shakeKey, setShakeKey] = useState(0); // Trigger shake animation
    const { confirmState, openConfirm, closeConfirm } = useConfirmAction();

    // Window size for Confetti
    const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);



    const currentQ = questions[currentIndex];
    const currentType = currentQ?.type || 'multiple_choice';
    const isReadingQuestion = Boolean(
        currentQ?.disable_question_narration || currentQ?.stage === 'word_to_reading'
    );
    const isNarrationBlocked = Boolean(isReadingQuestion && selectedAnswer === null);
    const rawSpeechText = getJapaneseSpeechText(currentQ, {
        includeCorrectAnswer: currentType !== 'multiple_choice',
    });
    const currentSpeechText = isNarrationBlocked ? null : rawSpeechText;
    const hasQuestionAudio = Boolean(!isNarrationBlocked && (currentQ?.audio_url || rawSpeechText));
    const narrationAudioUrl = (!isNarrationBlocked && isStreamableAudio(currentQ?.audio_url)) ? currentQ.audio_url : null;
    const totalQuestionCount = rawQuestions.length || questions.length;
    const scoredQuestionCount = rawQuestions.length || questions.filter((question) => !question.isRepeat).length;
    const originalQuestionCount = rawQuestions.length || questions.filter((question) => !question.isRepeat).length || questions.length;

    useEffect(() => {
        const nextQuestion = questions[currentIndex + 1];
        const isNextNarrationBlocked = Boolean(
            nextQuestion?.disable_question_narration || nextQuestion?.stage === 'word_to_reading'
        );
        if (!isNextNarrationBlocked && isStreamableAudio(nextQuestion?.audio_url)) {
            preloadNarrationAudio(nextQuestion.audio_url);
        }
    }, [currentIndex, questions]);
    const answeredCount = Object.keys(answerLogRef.current).length;
    const correctCount = Object.values(correctMapRef.current).filter(Boolean).length;
    const passingScore = Number(quiz?.passing_score || 70);
    const progressPercentage = originalQuestionCount > 0
        ? Math.min(100, (completedOriginalQuestionIds.size / originalQuestionCount) * 100)
        : 0;
    const flashcardSchedule = useMemo(() => {
        if (scoredQuestionCount <= 0) return [];

        const cardCount = Math.min(sessionFlashcards.length, scoredQuestionCount);

        return sessionFlashcards.slice(0, cardCount).map((card, index) => ({
            ...card,
            show_after_completed: Math.max(
                1,
                Math.ceil(((index + 1) * scoredQuestionCount) / (cardCount + 1)),
            ),
        }));
    }, [scoredQuestionCount, sessionFlashcards]);
    const activeFlashcard = flashcardSchedule[flashcardIndex] || null;
    const shouldShowScheduledFlashcard = (gameOver) => (
        !gameOver
        && activeFlashcard
        && completedOriginalQuestionIds.size >= activeFlashcard.show_after_completed
    );

    const repeatWrongQuestion = (question) => {
        const repeatCount = Number(question.repeatCount || 0);

        if (repeatCount >= 2) return;

        setQuestions((items) => [
            ...items,
            {
                ...question,
                attemptKey: `${question.id}-${items.length}-${repeatCount + 1}`,
                repeatCount: repeatCount + 1,
                isRepeat: true,
            },
        ]);
    };

    const checkAnswer = async ({ answerValue, selectedIndex = null, answerPayload }) => {
        if (!currentQ || selectedAnswer !== null || answerPendingRef.current) return;

        answerPendingRef.current = true;

        if (preview) {
            const normalizedAnswer = String(answerValue ?? '').trim().toLowerCase();
            const normalizedCorrect = String(currentQ.correct_answer ?? '').trim().toLowerCase();
            const isCorrect = normalizedAnswer === normalizedCorrect;
            const explanation = currentQ.explanation || (isCorrect ? 'Jawaban Anda benar!' : `Jawaban yang benar: ${currentQ.correct_answer || '-'}`);
            const explanationReading = currentQ.explanation_reading || null;

            const answerEvent = {
                question_id: currentQ.id,
                answer_text: answerValue,
                answer_payload: {
                    ...answerPayload,
                    is_correct: isCorrect,
                    attempt_key: currentQ.attemptKey,
                    repeat_count: currentQ.repeatCount || 0,
                },
            };
            answerLogRef.current[currentQ.id] = answerEvent;
            answerEventsRef.current.push(answerEvent);
            correctMapRef.current[currentQ.id] = isCorrect;
            setSelectedAnswer(selectedIndex ?? answerValue);

            if (isCorrect) {
                playSoundEffect('correct');
                setScore(Object.values({ ...correctMapRef.current, [currentQ.id]: true }).filter(Boolean).length);
                setCompletedOriginalQuestionIds((items) => {
                    const next = new Set(items);
                    next.add(currentQ.originalQuestionId ?? currentQ.id);
                    return next;
                });
                setAnswerFeedback({
                    status: 'correct',
                    title: currentQ.isRepeat ? 'Mantap, sudah membaik!' : 'Benar!',
                    message: currentQ.isRepeat ? 'Soal yang tadi sulit sudah berhasil kamu jawab.' : 'Jawaban ini masuk ke progres pratinjau.',
                    reading: null,
                });
            } else {
                playSoundEffect('incorrect');
                setLives((value) => Math.max(0, value - 1));
                setShakeKey((value) => value + 1);
                repeatWrongQuestion(currentQ);
                setAnswerFeedback({
                    status: 'wrong',
                    title: 'Belum tepat',
                    message: explanation,
                    reading: explanationReading,
                });
            }
            answerPendingRef.current = false;
            return;
        }

        try {
            const response = await window.axios.post(route('user.questions.check', currentQ.id), {
                answer: answerValue,
                answer_payload: answerPayload,
            });
            const isCorrect = Boolean(response.data?.is_correct);
            const explanation = response.data?.explanation;
            const explanationReading = response.data?.explanation_reading;

            const answerEvent = {
                question_id: currentQ.id,
                answer_text: answerValue,
                answer_payload: {
                    ...answerPayload,
                    is_correct: isCorrect,
                    attempt_key: currentQ.attemptKey,
                    repeat_count: currentQ.repeatCount || 0,
                },
            };
            answerLogRef.current[currentQ.id] = answerEvent;
            answerEventsRef.current.push(answerEvent);
            correctMapRef.current[currentQ.id] = isCorrect;
            setSelectedAnswer(selectedIndex ?? answerValue);

            if (isCorrect) {
                playSoundEffect('correct');
                setScore(Object.values({ ...correctMapRef.current, [currentQ.id]: true }).filter(Boolean).length);
                setCompletedOriginalQuestionIds((items) => {
                    const next = new Set(items);
                    next.add(currentQ.originalQuestionId ?? currentQ.id);
                    return next;
                });
                setAnswerFeedback({
                    status: 'correct',
                    title: currentQ.isRepeat ? 'Mantap, sudah membaik!' : 'Benar!',
                    message: currentQ.isRepeat ? 'Soal yang tadi sulit sudah berhasil kamu jawab.' : 'Jawaban ini masuk ke progres mastery.',
                    reading: null,
                });
            } else {
                playSoundEffect('incorrect');
                setLives((value) => Math.max(0, value - 1));
                setShakeKey((value) => value + 1);
                repeatWrongQuestion(currentQ);
                if (explanation) {
                    explanationLogRef.current[currentQ.originalQuestionId ?? currentQ.id] = {
                        question: currentQ.question,
                        explanation,
                        reading: explanationReading,
                    };
                }
                const wrongMessage = explanationDisplay === 'after_answer'
                    ? (explanation || 'Soal ini akan muncul lagi di akhir sesi untuk repetisi.')
                    : explanationDisplay === 'after_finish'
                        ? 'Pembahasan lengkap akan ditampilkan setelah kuis selesai.'
                        : 'Soal ini akan muncul lagi di akhir sesi untuk repetisi.';
                setAnswerFeedback({
                    status: 'wrong',
                    title: 'Belum tepat',
                    message: wrongMessage,
                    reading: explanationDisplay === 'after_answer' ? explanationReading : null,
                });
            }
        } catch (error) {
            setSelectedAnswer(null);
            setAnswerFeedback({
                status: 'error',
                title: 'Gagal mengecek jawaban',
                message: 'Coba kirim ulang jawaban. Jika masih gagal, cek koneksi atau login.',
            });
        } finally {
            answerPendingRef.current = false;
        }
    };

    const handleAnswerClick = (index) => {
        if (selectedAnswer !== null || answerPendingRef.current) return;

        const answerValue = currentQ.options[index] || '';
        if (!answerValue) return;

        checkAnswer({
            answerValue,
            selectedIndex: index,
            answerPayload: {
                selected_index: index,
                selected_option: answerValue,
                question_type: currentType,
            },
        });
    };

    const handleTypedAnswerSubmit = (event) => {
        event.preventDefault();
        if (selectedAnswer !== null || answerPendingRef.current) return;

        const answer = textAnswer.trim();
        if (!answer) return;

        checkAnswer({
            answerValue: answer,
            selectedIndex: null,
            answerPayload: {
                typed_answer: answer,
                question_type: currentType,
            },
        });
    };

    const submitAttempt = async ({ timeout = false } = {}) => {
        if (submitted.current || (!quiz?.id && !preview)) return;
        submitted.current = true;
        setIsSubmittingAttempt(true);
        setAttemptError(null);

        if (preview) {
            const finalCorrectCount = Object.values(correctMapRef.current).filter(Boolean).length;
            const finalScore = scoredQuestionCount > 0 ? Math.round((finalCorrectCount / scoredQuestionCount) * 100) : 0;
            const passed = (!timeout && lives > 0 && finalScore >= passingScore);

            setAttemptResult({
                score: finalScore,
                passed,
                total_questions: scoredQuestionCount,
                correct_answers: finalCorrectCount,
                wrong_answers: scoredQuestionCount - finalCorrectCount,
                xp_earned: 0,
                is_preview: true,
                message: passed
                    ? 'Pratinjau tuntas: skor memenuhi target kuis.'
                    : `Pratinjau selesai: skor belum mencapai passing score (${passingScore}%).`,
            });
            setIsSubmittingAttempt(false);
            return;
        }

        try {
            const response = await window.axios.post(route('user.attempts.store'), {
                quiz_id: quiz.id,
                focus: quiz?.focus || null,
                module_flow,
                finished_by_timeout: timeout,
                attempt_id: attemptSession?.attempt_id || null,
                submission_token: attemptSession?.submission_token || null,
                answers: answerEventsRef.current,
            });

            setAttemptResult(response.data || null);
            clearCheckpoint();
            pushAnalyticsEvent('quiz_completed', {
                quiz_type: quiz?.quiz_kind || quiz?.type || 'standard',
                passed: response.data?.passed === true,
            });
            if (response.data?.completed_day) {
                pushAnalyticsEvent('lesson_completed', { completion_type: 'day' });
            }
        } catch (error) {
            submitted.current = false;
            setAttemptError('Hasil kuis belum tersimpan. Coba kirim ulang sebelum keluar dari halaman ini.');
        } finally {
            setIsSubmittingAttempt(false);
        }
    };

    useEffect(() => {
        if (
            !hasTimeLimit
            || questions.length === 0
            || showResult
            || showFlashcard
            || handwritingPractice
        ) return undefined;

        const timer = window.setInterval(() => {
            setSecondsLeft((value) => {
                if (value <= 1) {
                    window.clearInterval(timer);
                    setFinishedByTimeout(true);
                    submitAttempt({ timeout: true });
                    setShowResult(true);
                    return 0;
                }

                return value - 1;
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [handwritingPractice, hasTimeLimit, questions.length, showResult, showFlashcard, score]);

    const handleNext = () => {
        const gameOver = lives <= 0;
        const lastQuestion = currentIndex >= questions.length - 1;

        if (shouldShowScheduledFlashcard(gameOver)) {
            practiceResumeRef.current = lastQuestion ? 'finish' : 'next';
            setShowFlashcard(true);
            setSelectedAnswer(null);
            setTextAnswer('');
            setAnswerFeedback(null);
            return;
        }

        if (gameOver || lastQuestion) {
            submitAttempt({ timeout: false });
            playSoundEffect(gameOver ? 'incorrect' : 'complete');
            setShowResult(true);
            return;
        }

        const nextIdx = currentIndex + 1;
        setCurrentIndex(nextIdx);
        if (!preview) {
            saveCheckpoint({
                handwriting_enabled: sessionHandwritingEnabled,
                currentIndex: nextIdx,
                lives,
                score,
                completedIds: Array.from(completedOriginalQuestionIds),
                answerEvents: answerEventsRef.current,
                answerLog: answerLogRef.current,
                correctMap: correctMapRef.current,
            });
        }
        setSelectedAnswer(null);
        setTextAnswer('');
        setAnswerFeedback(null);
    };

    const continueAfterFlashcard = () => {
        setShowFlashcard(false);
        setHandwritingPractice(null);
        setFlashcardIndex((prev) => prev + 1);
        setSelectedAnswer(null);
        setTextAnswer('');
        setAnswerFeedback(null);

        if (practiceResumeRef.current === 'finish') {
            submitAttempt({ timeout: false });
            playSoundEffect('complete');
            setShowResult(true);
            return;
        }

        const nextIdx = Math.min(currentIndex + 1, questions.length - 1);
        setCurrentIndex(nextIdx);
        if (!preview) {
            saveCheckpoint({
                handwriting_enabled: sessionHandwritingEnabled,
                currentIndex: nextIdx,
                lives,
                score,
                completedIds: Array.from(completedOriginalQuestionIds),
                answerEvents: answerEventsRef.current,
                answerLog: answerLogRef.current,
                correctMap: correctMapRef.current,
            });
        }
    };

    const continueWithHandwriting = async () => {
        if (!sessionHandwritingEnabled || activeFlashcard?.content_type !== 'kanji') {
            continueAfterFlashcard();
            return;
        }
        try {
            const characters = await resolveAvailableCharacters(
                activeFlashcard?.front_text,
                activeFlashcard?.reading,
            );
            const kanjiCharacters = characters.filter(({ character }) => /\p{Script=Han}/u.test(character));
            const targets = kanjiCharacters.length > 0 ? kanjiCharacters : characters;

            if (targets.length > 0) {
                handwritingReviewRecordedRef.current = false;
                handwritingReviewPendingRef.current = false;
                setHandwritingReviewError('');
                setShowFlashcard(false);
                const initialPhase = quizHandwritingMode === 'blank_only' ? 'blank' : 'guided';
                setHandwritingPractice({
                    characters: targets,
                    character_index: 0,
                    phase: initialPhase,
                    flashcard_id: activeFlashcard?.id,
                    title: activeFlashcard?.front_text,
                    reading: activeFlashcard?.reading,
                    audio_reading_override: activeFlashcard?.audio_reading_override || null,
                    meaning: activeFlashcard?.back_text,
                    audio_url: activeFlashcard?.audio_url,
                });
                return;
            }
        } catch {
            // The normal quiz flow remains available when a stroke asset is missing.
        }

        continueAfterFlashcard();
    };

    const recordHandwritingReview = (isKnown, onSuccess) => {
        if (preview || handwritingReviewRecordedRef.current || !handwritingPractice?.flashcard_id) {
            onSuccess?.();
            return;
        }

        if (handwritingReviewPendingRef.current) return;
        handwritingReviewPendingRef.current = true;
        setHandwritingReviewError('');
        setFlashcardReviewing(true);
        router.post(route('user.flashcards.review', handwritingPractice.flashcard_id), {
            action: isKnown ? 'known' : 'learning',
            skill: 'writing',
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                handwritingReviewRecordedRef.current = true;
                onSuccess?.();
            },
            onError: () => {
                handwritingReviewRecordedRef.current = false;
                handwritingTransitionRef.current = false;
                setHandwritingReviewError('Review tulisan belum tersimpan. Coba lanjutkan atau lewati karakter ini lagi.');
            },
            onFinish: () => {
                handwritingReviewPendingRef.current = false;
                handwritingTransitionRef.current = false;
                setFlashcardReviewing(false);
                if (!handwritingReviewRecordedRef.current) {
                    setHandwritingReviewError('Review tulisan belum tersimpan. Coba lanjutkan atau lewati karakter ini lagi.');
                }
            },
        });
    };

    const trackHandwritingMistake = (result = {}) => {
        if (Number(result.mistakes || 0) > 0 || result.revealed) {
            recordHandwritingReview(false);
        }
    };

    const finishHandwritingPractice = (result = {}) => {
        if (flashcardReviewing || handwritingReviewPendingRef.current || handwritingTransitionRef.current) return;

        if (
            result?.outcome !== 'skipped'
            && quizHandwritingMode === 'guided_then_blank'
            && handwritingPractice?.phase === 'guided'
        ) {
            playSoundEffect('correct');
            setHandwritingPractice((current) => (current ? { ...current, phase: 'blank' } : current));
            return;
        }

        handwritingTransitionRef.current = true;
        setHandwritingReviewError('');

        const nextIndex = (handwritingPractice?.character_index ?? 0) + 1;
        const currentOutcome = {
            character: result.character || handwritingPractice?.characters?.[handwritingPractice.character_index]?.character,
            outcome: result.outcome === 'skipped' ? 'skipped' : 'completed',
            correct: result.outcome !== 'skipped' && Number(result.mistakes || 0) === 0 && !result.revealed,
        };
        const outcomes = [...(handwritingPractice?.outcomes || []), currentOutcome];

        if (nextIndex < (handwritingPractice?.characters?.length ?? 0)) {
            playSoundEffect(currentOutcome.outcome === 'completed' ? 'correct' : 'select');
            setHandwritingPractice((current) => ({
                ...current,
                character_index: nextIndex,
                phase: quizHandwritingMode === 'blank_only' ? 'blank' : 'guided',
                outcomes,
            }));
            return;
        }

        if (!handwritingPractice?.flashcard_id) {
            continueAfterFlashcard();
            return;
        }

        const anySkipped = outcomes.some((outcome) => outcome.outcome === 'skipped');
        const allCorrect = !anySkipped && outcomes.every((outcome) => outcome.correct);

        recordHandwritingReview(
            allCorrect,
            () => {
                if (anySkipped && !preview) {
                    router.post(route('user.flashcards.review', handwritingPractice.flashcard_id), {
                        action: 'learning',
                        skill: 'recognition',
                        completed: false,
                    }, {
                        preserveScroll: true,
                        preserveState: true,
                        onFinish: continueAfterFlashcard,
                    });
                    return;
                }
                continueAfterFlashcard();
            },
        );
    };

    const handleFlashcardReview = (action) => {
        if (flashcardReviewing) return;

        playSoundEffect(action === 'known' ? 'correct' : 'select');

        if (preview || !activeFlashcard?.id) {
            continueWithHandwriting();
            return;
        }

        setFlashcardReviewing(true);
        router.post(route('user.flashcards.review', activeFlashcard.id), {
            action,
            completed: false,
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: continueWithHandwriting,
            onFinish: () => setFlashcardReviewing(false),
        });
    };

    const confirmExit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (preview) {
            onClose?.();
            return;
        }

        openConfirm({
            variant: 'warning',
            presentation: 'quiz-exit',
            title: 'Mau jeda dulu?',
            message: 'Jawaban yang belum dikirim tidak akan tersimpan. Kamu bisa lanjutkan sesi ini kapan saja sebelum keluar.',
            cancelLabel: 'Lanjutkan kuis',
            confirmLabel: 'Keluar sesi',
            details: [
                { label: 'Kuis', value: quiz?.title || quiz?.module?.title || 'Kuis aktif' },
                { label: 'Progress', value: `${answeredCount}/${totalQuestionCount} soal dijawab` },
                { label: 'Nyawa tersisa', value: `${lives} nyawa` },
            ],
            onConfirm: () => router.get(back_url || '/user/dashboard'),
        });
    };

    const exitConfirmation = (
        <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
    );

    const continueAfterResult = async (continueLearning = true) => {
        if (preview) {
            onClose?.();
            return;
        }

        if (!learningFeedback && feedbackRating) {
            setFeedbackSubmitting(true);
            setFeedbackError(null);

            try {
                const response = await window.axios.post(route('user.quizzes.feedback.store', quiz.id), {
                    rating: feedbackRating,
                    continue_learning: continueLearning,
                });

                setLearningFeedback(response.data?.feedback || {
                    rating: feedbackRating,
                    continue_learning: continueLearning,
                });
            } catch (error) {
                setFeedbackError(error.response?.data?.message || 'Feedback belum tersimpan. Coba lagi sebelum melanjutkan.');
                return;
            } finally {
                setFeedbackSubmitting(false);
            }
        }

        router.get(attemptResult?.next_url || finish_url || route('user.dashboard'));
    };

    if (!preview && quiz?.max_attempts && quiz?.attempts_remaining === 0) {
        return (
            <div className="relative flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-brand-50 via-white to-learning-50 px-4 py-8 dark:from-gray-950 dark:via-gray-950 dark:to-gray-900 sm:p-6">
                <Head title="Batas Percobaan Tercapai" />
                <FloatingLearningDecor />
                <div className="relative z-10 max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm dark:border-amber-900/60 dark:bg-gray-900">
                    <p className="mb-2 text-xl font-black text-gray-900 dark:text-white">Batas Percobaan Tercapai</p>
                    <p className="mb-6 text-sm font-medium text-gray-600 dark:text-gray-300">
                        Kamu sudah menyelesaikan {quiz.attempts_used} dari {quiz.max_attempts} percobaan maksimal untuk kuis ini.
                    </p>
                    <Link href={back_url || route('user.dashboard')} className="inline-flex min-h-11 items-center rounded-xl bg-action-primary px-6 py-3 font-black text-ink-900 no-underline shadow-sm transition fine-pointer:hover:bg-action-primary-hover">
                        Kembali ke Roadmap
                    </Link>
                </div>
            </div>
        );
    }

    if (questions.length === 0) {
        return (
            <div className="relative flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-brand-50 via-white to-learning-50 px-4 py-8 dark:from-gray-950 dark:via-gray-950 dark:to-gray-900 sm:p-6">
                <Head title="Quiz" />
                <FloatingLearningDecor />
                <div className="relative z-10 max-w-md text-center">
                    <p className="mb-4 text-2xl font-black text-gray-700 dark:text-white">Belum Ada Soal</p>
                    <p className="mb-6 text-gray-700 dark:text-gray-300">Admin belum menambahkan soal untuk kuis ini.</p>
                    <Link href={back_url || route('user.dashboard')} className="inline-flex min-h-11 items-center rounded-lg bg-action-primary px-6 py-3 font-black text-ink-900 no-underline shadow-sm transition fine-pointer:hover:bg-action-primary-hover">
                        Kembali
                    </Link>
                </div>
            </div>
        );
    }

    if (showResult) {
        const answeredCount = Object.keys(answerLogRef.current).length;
        const finalCorrectCount = Object.values(correctMapRef.current).filter(Boolean).length;
        const fallbackScore = scoredQuestionCount > 0 ? Math.round((finalCorrectCount / scoredQuestionCount) * 100) : 0;
        const finalScore = Number(attemptResult?.score ?? fallbackScore);
        const hasAnsweredAll = answeredCount >= totalQuestionCount;
        const isSuccess = typeof attemptResult?.passed === 'boolean'
            ? attemptResult.passed
            : (!finishedByTimeout && lives > 0 && hasAnsweredAll && finalScore >= passingScore);
        const resultTotalQuestions = attemptResult?.total_questions ?? totalQuestionCount;
        const retryQuiz = () => {
            if (preview) {
                submitted.current = false;
                answerLogRef.current = {};
                answerEventsRef.current = [];
                correctMapRef.current = {};
                setCurrentIndex(0);
                setSessionHandwritingEnabled(quiz?.handwriting_enabled ?? true);
                setSelectedAnswer(null);
                setTextAnswer('');
                setAnswerFeedback(null);
                setLives(5);
                setScore(0);
                setCompletedOriginalQuestionIds(new Set());
                setSecondsLeft(Number(quiz?.time_limit || 0));
                setFinishedByTimeout(false);
                setAttemptResult(null);
                setShowResult(false);
                return;
            }

            clearCheckpoint();
            if (typeof window !== 'undefined') {
                router.get(window.location.href);
            }
        };
        const retrySubmit = () => submitAttempt({ timeout: finishedByTimeout });

        return (
            <div className={`relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-8 font-sans dark:bg-gray-950 sm:p-6 ${theme.sectionBg}`}>
                <Head title="Hasil Kuis" />
                
                {isSuccess && !prefersReducedMotion && <Confetti width={windowSize.width} height={windowSize.height} recycle={false} numberOfPieces={180} />}

                <motion.div 
                    initial={prefersReducedMotion ? false : { scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={prefersReducedMotion ? { duration: 0 } : { type: "spring", bounce: 0.25, duration: 0.5 }}
                    className="relative z-10 w-full max-w-xl"
                >
                    <RewardSummary
                        status={isSuccess ? 'success' : 'review'}
                        title={finishedByTimeout ? 'Waktu Habis!' : (isSuccess ? (preview ? 'Pratinjau Selesai - Target Tercapai!' : 'Quest Kuis Selesai!') : 'Belum Lulus')}
                        message={finishedByTimeout
                            ? 'Waktu pengerjaan telah habis.'
                            : isSuccess
                                ? (attemptResult?.message || 'Skor mencukupi target passing score.')
                                : (attemptResult?.message || `Target lulus ${passingScore}%. Silakan ulangi untuk melatih pemahaman.`)}
                        stats={[
                            { label: 'Skor', value: `${finalScore}%` },
                            { label: 'Benar', value: `${finalCorrectCount}/${resultTotalQuestions}` },
                            { label: 'Target', value: `${passingScore}%` },
                        ]}
                    />
                    <QuizErrorMessage className="mt-4">{attemptError}</QuizErrorMessage>
                    {explanationDisplay === 'after_finish' && Object.keys(explanationLogRef.current).length > 0 && (
                        <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm dark:border-gray-800 dark:bg-gray-900">
                            <p className="text-xs font-black uppercase tracking-widest text-brand-700 dark:text-brand-300">
                                Pembahasan Soal
                            </p>
                            <div className="mt-3 space-y-2.5 max-h-60 overflow-y-auto pr-1">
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
                    {!preview && isSuccess && !attemptError && (
                        <div className="mt-4">
                            <UniversalFeedbackWidget
                                mode="pedagogic"
                                contextType="quiz"
                                contextId={quiz?.id}
                                initialRating={feedbackRating}
                                onRatingSelect={(val) => setFeedbackRating(val)}
                                disabled={Boolean(learningFeedback)}
                            />
                            {learningFeedback && <p className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">Feedback hari ini sudah tersimpan.</p>}
                            <QuizErrorMessage className="mt-2 text-xs">{feedbackError}</QuizErrorMessage>
                        </div>
                    )}
                    {!preview && !attemptError && attemptResult?.attempt_id && (
                        <ContextualFeedbackPrompt
                            feature="quiz"
                            contextId={attemptResult.attempt_id}
                            collapsibleLabel={isSuccess ? 'Ada kritik atau kendala soal kuis ini?' : null}
                            className="mt-4 rounded-2xl"
                        />
                    )}
                    <button 
                        onClick={() => {
                            if (preview) {
                                if (!isSuccess) {
                                    retryQuiz();
                                } else {
                                    onClose?.();
                                }
                                return;
                            }

                            if (attemptError) {
                                retrySubmit();
                                return;
                            }

                            if (!isSuccess) {
                                retryQuiz();
                                return;
                            }

                            if (!learningFeedback && !feedbackRating) {
                                setFeedbackError('Pilih feedback singkat sebelum melanjutkan.');
                                return;
                            }

                            continueAfterResult(true);
                        }}
                        disabled={isSubmittingAttempt || feedbackSubmitting}
                        className="mt-4 w-full rounded-2xl py-4 text-lg font-black uppercase tracking-wide text-gray-950 shadow-lg transition-all fine-pointer:hover:brightness-110 active:translate-y-1 active:shadow-none"
                        style={{ backgroundColor: theme.doneColor, boxShadow: `0 4px 0 0 ${theme.doneShadow}` }}
                    >
                        {preview
                            ? (isSuccess ? 'TUTUP PRATINJAU' : 'ULANGI PRATINJAU')
                            : (isSubmittingAttempt || feedbackSubmitting ? 'MENYIMPAN...' : (attemptError ? 'KIRIM ULANG HASIL' : (isSuccess ? 'SIMPAN & LANJUTKAN' : 'ULANGI KUIS')))}
                    </button>
                    {!preview && isSuccess && !attemptError && !learningFeedback && feedbackRating && (
                        <button
                            type="button"
                            onClick={() => continueAfterResult(false)}
                            disabled={feedbackSubmitting}
                            className="mt-3 w-full py-3 text-sm font-black text-gray-700 transition fine-pointer:hover:text-gray-950 dark:text-gray-300 dark:fine-pointer:hover:text-white"
                        >
                            Simpan untuk nanti
                        </button>
                    )}
                </motion.div>
            </div>
        );
    }

    if (handwritingPractice) {
        const activeWritingCharacter = handwritingPractice.characters?.[handwritingPractice.character_index];
        const handwritingStep = (handwritingPractice.character_index ?? 0) + 1;
        const handwritingTotal = handwritingPractice.characters?.length ?? 1;
        const isBlankPhase = handwritingPractice.phase === 'blank';

        return (
            <div className="flex min-h-[100dvh] flex-col items-center bg-orange-50 px-4 py-4 font-sans dark:bg-gray-950 sm:py-6">
                <Head title={isBlankPhase ? 'Uji Menulis Kanji dari Ingatan' : 'Latihan Menulis'} />
                <header className="mb-3 flex w-full max-w-4xl items-start gap-3 sm:mb-4">
                    <button type="button" onClick={confirmExit} aria-label="Keluar dari kuis" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-600 transition fine-pointer:hover:bg-white fine-pointer:hover:text-gray-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300/50 dark:text-gray-300 dark:fine-pointer:hover:bg-gray-800 dark:fine-pointer:hover:text-white">
                        <CloseIcon />
                    </button>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-orange-100 dark:bg-gray-800">
                                <motion.div
                                    className="h-full rounded-full"
                                    style={{ backgroundColor: 'var(--toku-progress-active)' }}
                                    initial={false}
                                    animate={{ width: `${progressPercentage}%` }}
                                    transition={{ duration: 0.5, ease: 'easeOut' }}
                                />
                            </div>
                            <div className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-white px-2.5 text-sm font-black text-brand-600 shadow-sm ring-1 ring-brand-100 dark:bg-gray-900 dark:ring-brand-900/60">
                                <FavoriteIcon sx={{ fontSize: 19, color: lives > 0 ? '#EF4444' : '#D1D5DB' }} />
                                <span className="tabular-nums">{lives}</span>
                            </div>
                        </div>
                        <p className="mt-2 text-[10px] font-black uppercase tracking-[0.22em] text-orange-600 dark:text-orange-300">
                            {isBlankPhase ? 'Uji menulis dari ingatan' : 'Penguatan setelah flashcard'}
                        </p>
                        <h1 className="truncate text-lg font-black text-gray-900 dark:text-white">
                            {isBlankPhase ? 'Tulis Kanji dari Ingatan' : `Tulis ${activeWritingCharacter.character}`}
                        </h1>
                        {handwritingTotal > 1 && <p className="text-xs font-bold text-gray-700 dark:text-gray-300">Karakter {handwritingStep} dari {handwritingTotal}</p>}
                    </div>
                    <QuizSoundToggle enabled={soundEnabled} onToggle={() => setSoundEnabled((value) => !value)} />
                </header>
                <main className="w-full max-w-4xl rounded-xl border border-orange-100 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:shadow-black/30 sm:rounded-3xl sm:p-5 sm:shadow-xl sm:shadow-orange-200/40 md:grid md:grid-cols-[minmax(200px,0.72fr)_minmax(0,1fr)] md:items-start md:gap-6">
                    <div className="mb-3 text-center md:mb-0 md:pt-3 md:text-left">
                        <div className="max-sm:flex max-sm:items-center max-sm:justify-center max-sm:gap-2">
                        <div className="min-w-0">
                        {isBlankPhase ? (
                            handwritingPractice.reading && (
                                <p className="text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">{handwritingPractice.reading}</p>
                            )
                        ) : (
                            <JapaneseReading
                                japanese={handwritingPractice.title}
                                reading={handwritingPractice.reading}
                                className="items-center text-xl font-black text-gray-900 dark:text-white sm:text-3xl md:items-start"
                            />
                        )}
                        {handwritingPractice.meaning && <p className="mt-1 text-sm font-bold text-gray-700 dark:text-gray-300">{handwritingPractice.meaning}</p>}
                        </div>
                        <JapaneseSpeechButton
                            text={handwritingPractice.audio_reading_override || handwritingPractice.reading || handwritingPractice.title}
                            audioUrl={handwritingPractice.audio_url}
                            autoPlay
                            autoPlayEnabled={soundEnabled}
                            playbackKey={`handwriting-${handwritingPractice.flashcard_id}-${handwritingPractice.phase}`}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-orange-200 bg-orange-50 text-orange-600 transition fine-pointer:hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/60 dark:text-orange-300 dark:fine-pointer:hover:bg-orange-900/70 sm:mx-auto sm:mt-3 sm:h-10 sm:w-10 md:mx-0"
                        />
                        </div>
                        <p className="mt-3 hidden text-xs font-semibold leading-5 text-gray-600 dark:text-gray-300 sm:block">
                            {isBlankPhase
                                ? 'Karakter kanji disembunyikan. Tulis bentuk kanji dari ingatan berdasarkan bacaan & artinya.'
                                : 'Tulis seluruh karakter mengikuti panduan transparan, lalu lanjut ke uji kosongan.'}
                        </p>
                    </div>
                    <KanjiHandwritingCanvas
                        key={`${handwritingPractice.flashcard_id}-${handwritingPractice.character_index}-${handwritingPractice.phase}-${activeWritingCharacter.character}`}
                        character={activeWritingCharacter.character}
                        mode="quiz"
                        selfEvaluation
                        forcedBlankMode={isBlankPhase}
                        onJumpToBlank={quizHandwritingMode === 'guided_then_blank' && !isBlankPhase
                            ? () => setHandwritingPractice((current) => (current ? { ...current, phase: 'blank' } : current))
                            : null}
                        strokeWidth={handwritingStrokeWidth}
                        onStrokeWidthChange={setHandwritingStrokeWidth}
                        onSkip={() => finishHandwritingPractice({ outcome: 'skipped' })}
                        disabled={flashcardReviewing}
                        errorMessage={handwritingReviewError}
                        onChange={trackHandwritingMistake}
                        onComplete={finishHandwritingPractice}
                    />
                </main>
                {exitConfirmation}
            </div>
        );
    }

    if (showFlashcard && activeFlashcard) {
        return (
            <div className="flex min-h-[100dvh] flex-col items-center overflow-x-hidden bg-gradient-to-br from-orange-50 via-white to-lime-50 px-4 pb-6 pt-4 font-sans dark:from-gray-950 dark:via-gray-950 dark:to-gray-900 sm:pb-8 sm:pt-5">
                <Head title="Kosakata Baru" />
                <header className="relative z-10 mb-3 flex w-full max-w-4xl items-center gap-3 px-2 sm:mb-4 md:gap-4 md:px-4">
                    <button type="button" onClick={confirmExit} aria-label="Keluar dari kuis" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors fine-pointer:hover:bg-gray-100 fine-pointer:hover:text-gray-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300/50 dark:fine-pointer:hover:bg-gray-800 dark:fine-pointer:hover:text-white">
                        <CloseIcon />
                    </button>
                    <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                        <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: 'var(--toku-progress-active)' }}
                            initial={false}
                            animate={{ width: `${progressPercentage}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                        />
                    </div>
                    <div className="flex h-10 min-w-[58px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-3 text-base font-black text-brand-600 shadow-sm ring-1 ring-brand-100 dark:bg-gray-900 dark:ring-brand-900/60">
                        <FavoriteIcon sx={{ fontSize: 22, color: lives > 0 ? '#EF4444' : '#D1D5DB' }} />
                        <span className="tabular-nums">{lives}</span>
                    </div>
                    {hasTimeLimit && (
                        <div className={`hidden rounded-full px-3 py-1 text-xs font-black tabular-nums sm:block ${secondsLeft <= 10 ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-200'}`}>
                            {formatTime(secondsLeft)}
                        </div>
                    )}
                    <QuizSoundToggle enabled={soundEnabled} onToggle={() => setSoundEnabled((value) => !value)} />
                </header>

                <main className="relative z-10 flex w-full max-w-3xl flex-1 flex-col items-center sm:justify-center">
                    <motion.div
                        key={`flashcard-${activeFlashcard.id}`}
                        initial={{ opacity: 0, y: 30, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -30 }}
                        transition={{ duration: 0.35 }}
                        className="relative w-full overflow-hidden rounded-[1.25rem] border-2 border-orange-100 bg-white shadow-[0_30px_80px_-35px_rgba(234,88,12,0.65)] dark:border-gray-800 dark:bg-gray-900 dark:shadow-black/50 sm:rounded-[2.5rem]"
                    >
                        <div className="relative border-b border-orange-100 bg-gradient-to-r from-orange-50 to-lime-50 px-4 py-3 dark:border-gray-800 dark:from-orange-950/40 dark:to-lime-950/30 sm:px-8 sm:py-5">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-600 dark:text-orange-300 sm:text-xs sm:tracking-[0.3em]">Latihan Repetisi</p>
                                    <h1 className="mt-1 text-lg font-black text-gray-900 dark:text-white sm:mt-2 sm:text-2xl">Penguatan materi dari Hari ini</h1>
                                </div>
                                <span className="w-fit rounded-full bg-white px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-orange-700 shadow-sm dark:bg-gray-900 dark:text-orange-300 dark:ring-1 dark:ring-orange-900/60 sm:px-4 sm:py-2 sm:text-xs">
                                    {flashcardIndex + 1}/{flashcardSchedule.length}
                                </span>
                            </div>
                        </div>

                        <div className="relative max-h-[48dvh] overflow-y-auto overscroll-contain px-4 py-5 text-center sm:max-h-[50dvh] sm:px-8 sm:py-7">
                            <JapaneseReading
                                japanese={activeFlashcard.front_text}
                                reading={activeFlashcard.reading}
                                className="items-center text-3xl font-black tracking-tight text-gray-950 dark:text-white sm:text-5xl md:text-6xl"
                            />
                            <div className="mx-auto mt-3 h-px max-w-md bg-orange-200 dark:bg-orange-900/70 sm:mt-5" />

                            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:mt-5 sm:gap-3">
                                <JapaneseSpeechButton
                                    text={activeFlashcard.audio_reading_override || activeFlashcard.reading || activeFlashcard.front_text}
                                    audioUrl={activeFlashcard.audio_url}
                                    autoPlay
                                    autoPlayEnabled={soundEnabled}
                                    playbackKey={`flashcard-${activeFlashcard.id}`}
                                    className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition fine-pointer:hover:border-orange-300 fine-pointer:hover:bg-orange-50 fine-pointer:hover:text-orange-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:fine-pointer:hover:border-orange-700 dark:fine-pointer:hover:bg-orange-950/60 dark:fine-pointer:hover:text-orange-300"
                                />
                                {activeFlashcard.hint && (
                                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black text-gray-500 dark:bg-gray-800 dark:text-gray-300">{activeFlashcard.hint}</span>
                                )}
                            </div>

                            <h2 className="mt-4 break-words text-xl font-black text-gray-900 dark:text-white sm:mt-5 sm:text-2xl">{activeFlashcard.back_text || 'Belum ada arti'}</h2>
                            {activeFlashcard.meaning_en && activeFlashcard.meaning_en !== activeFlashcard.back_text && (
                                <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">{activeFlashcard.meaning_en}</p>
                            )}

                            {activeFlashcard.content_type === 'kanji' && (
                                <div className="mx-auto mt-4 grid max-w-xl grid-cols-2 gap-2 text-left sm:mt-5 sm:grid-cols-4">
                                    {activeFlashcard.onyomi && <div className="rounded-lg bg-learning-50 px-3 py-2 dark:bg-sky-950/50"><span className="block text-[10px] font-black uppercase text-learning-700 dark:text-sky-300">Onyomi</span><span className="text-sm font-bold text-gray-800 dark:text-gray-100">{activeFlashcard.onyomi}</span></div>}
                                    {activeFlashcard.kunyomi && <div className="rounded-xl bg-orange-50 px-3 py-2 dark:bg-orange-950/50"><span className="block text-[10px] font-black uppercase text-orange-600 dark:text-orange-300">Kunyomi</span><span className="text-sm font-bold text-gray-800 dark:text-gray-100">{activeFlashcard.kunyomi}</span></div>}
                                    {activeFlashcard.radicals?.length > 0 && <div className="rounded-xl bg-lime-50 px-3 py-2 dark:bg-lime-950/40"><span className="block text-[10px] font-black uppercase text-lime-700 dark:text-lime-300">Radical</span><span className="text-sm font-bold text-gray-800 dark:text-gray-100">{activeFlashcard.radicals.join(', ')}</span></div>}
                                    {activeFlashcard.stroke_count && <div className="rounded-xl bg-sky-50 px-3 py-2 dark:bg-sky-950/50"><span className="block text-[10px] font-black uppercase text-sky-600 dark:text-sky-300">Stroke</span><span className="text-sm font-bold text-gray-800 dark:text-gray-100">{activeFlashcard.stroke_count}</span></div>}
                                </div>
                            )}

                            {activeFlashcard.content_type === 'kanji' && (
                                <StrokeGuideGallery text={activeFlashcard.front_text} />
                            )}

                            {(activeFlashcard.example_sentence || activeFlashcard.example_meaning) && (
                                <div className="mx-auto mt-4 max-w-2xl rounded-2xl bg-gray-50 p-3 text-left dark:bg-gray-800 sm:mt-5 sm:p-4">
                                    <p className="break-words text-base font-bold text-gray-700 dark:text-gray-100">
                                        <HighlightedLearningText text={activeFlashcard.example_sentence} term={activeFlashcard.front_text} />
                                    </p>
                                    {activeFlashcard.example_reading && (
                                        <p className="mt-1 break-words text-sm font-semibold text-gray-500 dark:text-gray-300">
                                            <HighlightedLearningText text={activeFlashcard.example_reading} term={activeFlashcard.reading} />
                                        </p>
                                    )}
                                    <p className="mt-2 break-words text-sm italic text-gray-500 dark:text-gray-300">
                                        <HighlightedLearningText text={activeFlashcard.example_meaning} term={activeFlashcard.back_text} />
                                    </p>
                                </div>
                            )}
                            {activeFlashcard.notes && <p className="mx-auto mt-3 max-w-2xl text-left text-xs font-semibold text-gray-500 dark:text-gray-400">{activeFlashcard.notes}</p>}
                        </div>
                    </motion.div>

                    <div className="mt-4 grid w-full max-w-2xl grid-cols-2 gap-2 sm:mt-5 sm:gap-3" aria-busy={flashcardReviewing}>
                        <button
                            onClick={() => handleFlashcardReview('learning')}
                            aria-label="Belum paham"
                            disabled={flashcardReviewing}
                            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-2 py-3 text-center text-sm font-black text-gray-950 shadow-[0_5px_0_#C2410C] transition fine-pointer:hover:bg-orange-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300/60 active:translate-y-1 active:shadow-[0_3px_0_#C2410C] disabled:cursor-wait disabled:opacity-60 dark:bg-orange-500 dark:shadow-[0_5px_0_#9A3412] dark:fine-pointer:hover:bg-orange-400 sm:min-h-[60px] sm:rounded-2xl sm:px-5 sm:text-base"
                        >
                            <span aria-hidden="true" className="hidden text-xl leading-none sm:inline">?</span>
                            <span>Belum Paham</span>
                        </button>
                        <button
                            onClick={() => handleFlashcardReview('known')}
                            aria-label="Sudah paham"
                            disabled={flashcardReviewing}
                            className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-lime-400 px-2 py-3 text-center text-sm font-black text-gray-950 shadow-[0_5px_0_#65A30D] transition fine-pointer:hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-300/60 active:translate-y-1 active:shadow-[0_3px_0_#65A30D] disabled:cursor-wait disabled:opacity-60 dark:bg-lime-500 dark:shadow-[0_5px_0_#3F6212] dark:fine-pointer:hover:bg-lime-400 sm:min-h-[60px] sm:rounded-2xl sm:px-5 sm:text-base"
                        >
                            <CheckCircleIcon aria-hidden="true" className="sm:!hidden" sx={{ fontSize: 17 }} />
                            <span aria-hidden="true" className="hidden text-base leading-none sm:inline">OK</span>
                            <span><span className="hidden sm:inline">Sudah </span>Paham</span>
                        </button>
                    </div>
                </main>
                {exitConfirmation}
            </div>
        );
    }

    if (isResumeModalOpen && initialCheckpointData) {
        return (
            <div className="flex min-h-[100dvh] flex-col items-center justify-center p-4 font-sans bg-gray-50 dark:bg-gray-950">
                <Head title={`Lanjutkan ${quiz?.title || 'Kuis'}`} />
                <ResumeQuizModal
                    isOpen={true}
                    onResume={handleResumeCheckpoint}
                    onRestart={handleRestartCheckpoint}
                    savedTimeFormatted={formattedSavedTime}
                    quizTitle={quiz?.title || 'Kuis Harian'}
                    currentStepDescription={`Soal ${(initialCheckpointData.currentIndex || 0) + 1} dari ${totalQuestionCount}`}
                />
                {exitConfirmation}
            </div>
        );
    }

    // === TAMPILAN KUIS AKTIF ===
    return (
        <div className={`flex h-dvh flex-col items-center overflow-hidden pt-2 font-sans dark:bg-gray-950 sm:h-auto sm:min-h-dvh sm:overflow-x-hidden sm:px-4 sm:pt-5 md:pt-7 ${theme.landingHeroBg} ${selectedAnswer !== null ? 'sm:pb-36' : 'sm:pb-10'}`}>
            <Head title={`Quiz - Level 2`} />

            {/* Top Progress & Lives */}
            <header data-tour="quiz-header" className="relative z-10 mb-2 flex w-full max-w-4xl shrink-0 items-center gap-2 px-3 sm:mb-4 sm:gap-3 sm:px-2 md:mb-6 md:gap-4 md:px-4">
                <button type="button" onClick={confirmExit} aria-label="Keluar dari kuis" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors fine-pointer:hover:bg-gray-100 fine-pointer:hover:text-gray-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300/50 dark:fine-pointer:hover:bg-gray-800 dark:fine-pointer:hover:text-white">
                    <CloseIcon />
                </button>
                <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <motion.div 
                        className="h-full rounded-full" 
                        style={{ backgroundColor: 'var(--toku-progress-active)' }}
                        initial={false}
                        animate={{ width: `${progressPercentage}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                </div>
                {preview && (
                    <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
                        Pratinjau
                    </span>
                )}
                {hasTimeLimit ? (
                    <div className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-black tabular-nums ${secondsLeft <= 10 ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-200'}`}>
                        {formatTime(secondsLeft)}
                    </div>
                ) : (
                    <div className="flex h-10 min-w-[58px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-3 text-base font-black text-brand-600 shadow-sm ring-1 ring-brand-100 dark:bg-gray-900 dark:ring-brand-900/60">
                        <FavoriteIcon sx={{ fontSize: 22, color: lives > 0 ? '#EF4444' : '#D1D5DB' }} />
                        <span className="tabular-nums">{lives}</span>
                    </div>
                )}
                <QuizSoundToggle enabled={soundEnabled} onToggle={() => setSoundEnabled((value) => !value)} />
            </header>

            {/* Quiz Content Area */}
            <main ref={questionScrollRef} className="relative z-10 flex min-h-0 w-full max-w-3xl flex-1 flex-col items-center max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:px-3 max-sm:pb-4">
                <JapaneseSpeechButton
                    text={isNarrationBlocked ? null : (currentSpeechText || currentQ?.kanji || questionDisplayText(currentQ?.question))}
                    audioUrl={narrationAudioUrl}
                    autoPlay={!isNarrationBlocked && Boolean(narrationAudioUrl || currentSpeechText)}
                    autoPlayEnabled={!isNarrationBlocked && soundEnabled}
                    playbackKey={`question-${currentQ?.attemptKey}`}
                    renderButton={false}
                    usePreloadedAudio
                />
                
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={currentIndex}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ duration: 0.3 }}
                        className="w-full flex flex-col items-center"
                    >
                        {/* Question Info */}
                        <div className="mb-3 w-full max-w-[500px] text-center sm:mb-4 md:mb-5">
                            <h2 className="mb-1.5 px-1 text-lg font-black text-gray-900 dark:text-white sm:text-xl md:text-2xl">
                                <JapaneseReading
                                    japanese={currentQ.question}
                                    highlightTerms={{ japanese: currentQ.highlight_text }}
                                    highlightVariant="question"
                                    reading={currentQ.show_question_reading === false ? null : currentQ.question_reading}
                                    className="items-center"
                                />
                            </h2>
                            <p className="text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">
                                {currentQ.isRepeat ? 'Penguatan' : `Soal ${Math.min((currentQ.originalIndex ?? 0) + 1, originalQuestionCount)} dari ${originalQuestionCount}`}
                            </p>
                        </div>

                        {/* Flashcard Canvas / Media */}
                        {(() => {
                            const cardDisplayText = currentQ.kanji || currentQ.highlight_text || questionDisplayText(currentQ.question);
                            if (!(currentQ.kanji || currentQ.audio_url || currentSpeechText || isReadingQuestion)) return null;

                            return (
                            <QuizSurface media className={`relative mb-3 flex w-full max-w-[500px] items-center justify-center overflow-hidden max-sm:gap-2 max-sm:rounded-xl max-sm:px-3 sm:mb-4 ${currentQ.audio_url?.includes('youtu') ? 'aspect-video' : 'min-h-24 py-3 sm:min-h-44 sm:py-6 md:min-h-48'}`}>
                                {isReadingQuestion ? (
                                    <span className="min-w-0 max-w-full [overflow-wrap:anywhere] text-center text-5xl font-medium leading-tight text-gray-900 select-none dark:text-white sm:px-4 sm:text-[80px] md:text-[96px]">
                                        {cardDisplayText}
                                    </span>
                                ) : currentQ.kanji ? (
                                    <span className="min-w-0 max-w-full [overflow-wrap:anywhere] text-center text-5xl font-medium leading-tight text-gray-900 select-none dark:text-white sm:px-4 sm:text-[80px] md:text-[96px]">{currentQ.kanji}</span>
                                ) : !currentQ.audio_url ? (
                                    <div className="min-w-0 px-2 text-center sm:max-h-[72%] sm:overflow-y-auto sm:overscroll-contain sm:px-8">
                                        <p className="[overflow-wrap:anywhere] text-lg font-black text-gray-700 dark:text-gray-100 sm:text-3xl md:text-4xl">{cardDisplayText}</p>
                                    </div>
                                ) : null}
                                
                                {!isNarrationBlocked && currentQ.audio_url && (
                                    (currentQ.audio_url.includes('youtube.com') || currentQ.audio_url.includes('youtu.be')) ? (
                                        <iframe
                                            src={currentQ.audio_url.includes('watch?v=') ? currentQ.audio_url.replace('watch?v=', 'embed/') : currentQ.audio_url}
                                            className="w-full h-full"
                                            allowFullScreen
                                            title="Audio Question"
                                        />
                                    ) : (
                                        <>
                                            {!currentQ.kanji && <span className="text-gray-600 dark:text-gray-300 font-bold tracking-widest uppercase">Pesan Suara</span>}
                                            <JapaneseSpeechButton
                                                audioUrl={currentQ.audio_url}
                                                text={currentSpeechText || currentQ.kanji || questionDisplayText(currentQ.question)}
                                                autoPlay={false}
                                                autoPlayEnabled={soundEnabled}
                                                playbackKey={`question-${currentQ.attemptKey}`}
                                                className="flex size-11 shrink-0 items-center justify-center rounded-xl border-b-4 border-[#B77900] bg-[#F2B705] text-[#2D3742] shadow-md transition-all fine-pointer:hover:bg-[#FFC928] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 active:translate-y-1 active:border-b-0 sm:absolute sm:bottom-4 sm:right-4 sm:size-12 sm:rounded-2xl md:bottom-6 md:right-6"
                                            />
                                        </>
                                    )
                                )}
                                {!isNarrationBlocked && !currentQ.audio_url && hasQuestionAudio && (
                                    <JapaneseSpeechButton
                                        text={currentSpeechText || currentQ.kanji || questionDisplayText(currentQ.question)}
                                        autoPlay={false}
                                        autoPlayEnabled={soundEnabled}
                                        playbackKey={`question-${currentQ.attemptKey}`}
                                        className="flex size-11 shrink-0 items-center justify-center rounded-xl border-b-4 border-[#B77900] bg-[#F2B705] text-[#2D3742] shadow-md transition-all fine-pointer:hover:bg-[#FFC928] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 active:translate-y-1 active:border-b-0 sm:absolute sm:bottom-4 sm:right-4 sm:size-12 sm:rounded-2xl md:bottom-6 md:right-6"
                                    />
                                )}
                            </QuizSurface>
                            );
                        })()}

                        {/* Answer Area */}
                        <motion.div
                            data-tour="quiz-answer-area"
                            className="w-full max-w-[500px]"
                            animate={shakeKey > 0 ? { x: [0, -10, 10, -10, 10, 0] } : {}}
                            transition={{ duration: 0.4 }}
                        >
                            {currentType === 'multiple_choice' && currentQ.options.length > 0 ? (
                                <div className="grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2">
                                    {currentQ.options.map((option, index) => {
                                        const isSelected = selectedAnswer === index;
                                        const optionState = !isSelected ? 'idle' :
                                            answerFeedback?.status === 'correct' ? 'correct' :
                                                answerFeedback?.status === 'wrong' ? 'wrong' : 'selected';

                                        return (
                                            <QuizOptionButton
                                                key={index}
                                                state={optionState}
                                                className="max-sm:min-h-12 max-sm:rounded-xl max-sm:py-2.5"
                                                aria-pressed={isSelected}
                                                disabled={selectedAnswer !== null}
                                                onClick={() => handleAnswerClick(index)}
                                            >
                                                <JapaneseReading
                                                    japanese={option}
                                                    reading={currentQ.option_readings?.[index]}
                                                    className="items-center"
                                                />
                                            </QuizOptionButton>
                                        );
                                    })}
                                </div>
                            ) : (
                                <form onSubmit={handleTypedAnswerSubmit} className="space-y-4">
                                    {currentType === 'fill_blank' && currentQ.options?.[0] && (
                                        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm font-bold text-yellow-700 dark:border-yellow-900 dark:bg-yellow-950/50 dark:text-yellow-200">
                                            Hint: {currentQ.options[0]}
                                        </div>
                                    )}
                                    <input
                                        type="text"
                                        value={textAnswer}
                                        onChange={(e) => setTextAnswer(e.target.value)}
                                        disabled={selectedAnswer !== null}
                                        placeholder={currentType === 'listening' ? 'Ketik jawaban dari audio...' : 'Ketik jawaban yang tepat...'}
                                        className="w-full rounded-lg border-2 border-gray-200 bg-white px-4 py-4 text-center text-lg font-black text-gray-800 shadow-sm outline-none transition-all focus:border-focus focus:ring-4 focus:ring-focus/10 disabled:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-500 dark:disabled:bg-gray-800 sm:px-5 sm:py-5"
                                    />
                                    <QuizActionButton
                                        type="submit"
                                        disabled={selectedAnswer !== null || textAnswer.trim() === ''}
                                        className="w-full rounded-lg py-4 text-lg"
                                    >
                                        Cek Jawaban
                                    </QuizActionButton>
                                </form>
                            )}
                        </motion.div>

                        {answerFeedback?.status === 'error' && selectedAnswer === null && (
                            <QuizErrorMessage className="mt-5 w-full max-w-[500px]">{answerFeedback.message}</QuizErrorMessage>
                        )}
                    </motion.div>
                </AnimatePresence>
            </main>

            {/* Bottom Floating Success/Action Bar */}
            <AnimatePresence>
                {selectedAnswer !== null && (
                    <motion.div 
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className={`z-50 w-full shrink-0 border-t-2 pb-[env(safe-area-inset-bottom)] sm:fixed sm:inset-x-0 sm:bottom-0 sm:max-h-[45dvh] sm:overflow-y-auto ${answerFeedback?.status === 'wrong'
                            ? 'border-red-500 bg-red-50 dark:border-red-700 dark:bg-red-950'
                            : 'border-green-500 bg-green-50 dark:border-green-700 dark:bg-green-950'}`}
                        role="status"
                        aria-live="polite"
                    >
                        <div className="mx-auto flex max-w-4xl flex-col items-stretch justify-between gap-2 px-3 py-2 sm:flex-row sm:items-center sm:gap-4 sm:px-8 sm:py-3">
                            
                            {/* Feedback Message */}
                            <div className="flex w-full min-w-0 items-start gap-2 max-sm:max-h-[22dvh] max-sm:overflow-y-auto max-sm:overscroll-contain sm:w-auto sm:items-center sm:gap-4">
                                <motion.div 
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={prefersReducedMotion ? { duration: 0 } : { type: "spring", bounce: 0.25, delay: 0.05 }}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm dark:bg-gray-900 sm:h-12 sm:w-12"
                                    style={{ color: answerFeedback?.status === 'wrong' ? '#ef4444' : QUIZ_COLORS.success }}
                                >
                                    {answerFeedback?.status === 'wrong' ? <CloseIcon sx={{ fontSize: 30 }} /> : <CheckCircleIcon sx={{ fontSize: 30 }} />}
                                </motion.div>
                                <div className="min-w-0 [overflow-wrap:anywhere]">
                                    <h3 className={`mb-0.5 break-words text-lg font-black sm:text-xl ${answerFeedback?.status === 'wrong' ? 'text-red-800 dark:text-red-200' : 'text-green-800 dark:text-green-200'}`}>
                                        {answerFeedback?.title || 'Jawaban direkam'}
                                    </h3>
                                    <div className={`break-words text-xs font-medium sm:text-sm ${answerFeedback?.status === 'wrong' ? 'text-red-700 dark:text-red-200' : 'text-green-800 dark:text-green-200'}`}>
                                        <JapaneseReading
                                            japanese={answerFeedback?.message || 'Koreksi dan XP dihitung oleh server.'}
                                            reading={answerFeedback?.reading}
                                        />
                                    </div>
                                    {(currentQ?.audio_url || rawSpeechText) && (
                                        <div className="mt-1.5 flex items-center gap-2">
                                            <JapaneseSpeechButton
                                                text={rawSpeechText || currentQ?.question_tts_reading || currentQ?.kanji || questionDisplayText(currentQ?.question)}
                                                audioUrl={isStreamableAudio(currentQ?.audio_url) ? currentQ.audio_url : null}
                                                autoPlay={false}
                                                autoPlayEnabled={soundEnabled}
                                                playbackKey={`feedback-${currentQ?.attemptKey}`}
                                                title="Dengarkan pelafalan di pembahasan"
                                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-black/10 bg-white/90 px-2.5 text-xs font-extrabold text-gray-800 shadow-xs transition fine-pointer:hover:bg-white dark:border-white/15 dark:bg-gray-900 dark:text-gray-100"
                                            >
                                                <span>Dengarkan pelafalan</span>
                                            </JapaneseSpeechButton>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Action Button */}
                            <button 
                                onClick={handleNext}
                                className="min-h-11 w-full rounded-xl px-6 py-2 text-base font-black uppercase text-gray-950 shadow-lg transition-all active:translate-y-1 active:shadow-none fine-pointer:hover:brightness-110 disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-10 sm:py-3 sm:tracking-wide"
                                style={{ 
                                    backgroundColor: theme.doneColor, 
                                    boxShadow: `0 4px 0 0 ${theme.doneShadow}` 
                                }}
                            >
                                {lives === 0 ? "SELESAI" : "LANJUT"}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            {exitConfirmation}
            {!preview && <GuidedTour pageKey="quiz_runner" />}
        </div>
    );
}
