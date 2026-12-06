import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import JapaneseSpeechButton, { isStreamableAudio } from '@/Components/UI/JapaneseSpeechButton';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import { playSoundEffect } from '@/Components/UI/SoundEffects';

function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function youtubeEmbedUrl(url) {
    if (!url || (!url.includes('youtube.com') && !url.includes('youtu.be'))) return null;
    if (url.includes('watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'www.youtube.com/embed/');
    return url;
}

export default function MojiGoiQuizCard({
    question,
    instanceKey,
    focus = 'kanji',
    roundLabel = 'Putaran 1 · Per Kartu',
    stepCounter = '',
    soundEnabled = true,
    shuffleOptions = true,
    explanationDisplay = 'after_answer',
    onAnswer,
    onContinue,
}) {
    const isKanji = focus === 'kanji';
    const isListening = question.type === 'listening';
    const isFillBlank = question.type === 'fill_blank' || question.type === 'typing' || !Array.isArray(question.options) || question.options.length === 0;
    const isSentenceMode = question.question_kind === 'sentence_kanji';
    const hideNarrationBeforeAnswer = Boolean(question.disable_question_narration || question.question_kind === 'reading');

    const preparedOptions = useMemo(() => {
        if (isFillBlank) return [];
        const paired = (question.options || []).map((opt, idx) => ({
            text: opt,
            reading: question.option_readings?.[idx] || null,
        }));
        return shuffleOptions ? shuffleArray(paired) : paired;
    }, [instanceKey, shuffleOptions]);

    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [typedAnswer, setTypedAnswer] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [checking, setChecking] = useState(false);
    const [checkError, setCheckError] = useState('');
    const [serverEvaluation, setServerEvaluation] = useState(null);

    useEffect(() => {
        setSelectedAnswer(null);
        setTypedAnswer('');
        setSubmitted(false);
        setChecking(false);
        setCheckError('');
        setServerEvaluation(null);
    }, [instanceKey]);

    const normalize = (val) => String(val ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
    const effectiveCorrectAnswer = serverEvaluation?.correctAnswer ?? question.correct_answer ?? '';
    const effectiveExplanation = serverEvaluation?.explanation ?? question.explanation ?? '';
    const effectiveExplanationReading = serverEvaluation?.explanationReading ?? question.explanation_reading ?? '';
    const isCorrect = submitted && (
        serverEvaluation !== null
            ? Boolean(serverEvaluation.isCorrect)
            : normalize(selectedAnswer) === normalize(effectiveCorrectAnswer)
    );
    const ytEmbed = youtubeEmbedUrl(question.audio_url);
    const streamAudio = !ytEmbed && isStreamableAudio(question.audio_url) ? question.audio_url : null;

    const finishEvaluation = (correct, choiceText, resolvedPayload = {}) => {
        setSubmitted(true);
        playSoundEffect(correct ? 'correct' : 'incorrect');
        onAnswer?.({
            isCorrect: correct,
            selectedAnswer: choiceText,
            question: {
                ...question,
                ...resolvedPayload,
            },
        });
    };

    const evaluateChoice = async (choiceText) => {
        if (submitted || checking) return;
        const hasLocalCorrectAnswer = question.correct_answer !== undefined
            && question.correct_answer !== null
            && String(question.correct_answer).trim() !== '';

        setSelectedAnswer(choiceText);
        setCheckError('');

        if (hasLocalCorrectAnswer || !question.db_question_id) {
            const correct = normalize(choiceText) === normalize(question.correct_answer);
            finishEvaluation(correct, choiceText);
            return;
        }

        setChecking(true);
        try {
            const response = await window.axios.post(route('user.questions.check', question.db_question_id), {
                answer: choiceText,
            });
            const data = response.data || {};
            const correct = Boolean(data.is_correct);
            const resolved = {
                isCorrect: correct,
                correctAnswer: data.correct_answer ?? '',
                correctAnswerReading: data.correct_answer_reading ?? '',
                explanation: data.explanation ?? '',
                explanationReading: data.explanation_reading ?? '',
            };
            setServerEvaluation(resolved);
            finishEvaluation(correct, choiceText, {
                correct_answer: resolved.correctAnswer,
                correct_answer_reading: resolved.correctAnswerReading,
                explanation: resolved.explanation || question.explanation,
                explanation_reading: resolved.explanationReading || question.explanation_reading,
            });
        } catch (err) {
            setSelectedAnswer(null);
            setCheckError(err?.response?.data?.message || 'Gagal memeriksa jawaban. Silakan coba lagi.');
        } finally {
            setChecking(false);
        }
    };

    const submitTyped = (event) => {
        event.preventDefault();
        if (submitted || checking || !typedAnswer.trim()) return;
        evaluateChoice(typedAnswer.trim());
    };

    useEffect(() => {
        const onKeyDown = (event) => {
            if (checking) return;
            if (submitted) {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    onContinue?.();
                }
                return;
            }
            if (!isFillBlank && preparedOptions.length > 0 && ['1', '2', '3', '4'].includes(event.key)) {
                const target = preparedOptions[Number(event.key) - 1];
                if (target) {
                    event.preventDefault();
                    evaluateChoice(target.text);
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [submitted, checking, isFillBlank, preparedOptions, onContinue]);

    const speechText = question.question_tts_reading || question.question_reading || question.card_word || question.question_text;
    const useTwoColumnOptions = preparedOptions.length > 1 && preparedOptions.length <= 4 && preparedOptions.every((opt) => String(opt.text || '').length <= 28);

    return (
        <>
            <motion.div
                key={instanceKey}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="w-full max-w-2xl pb-44 sm:pb-36"
            >
                {/* Question Prompt Area (Clean Open Duolingo Canvas) */}
                <div data-tour="quiz-answer-area">
                    {ytEmbed && (
                        <div className="mx-auto mb-5 max-w-xl overflow-hidden rounded-2xl border-2 border-gray-200 bg-white shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#1f2937]">
                            <iframe
                                src={ytEmbed}
                                title="Audio / Video Soal"
                                className="aspect-video w-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        </div>
                    )}

                    {isSentenceMode ? (
                        <div className="text-center">
                            <div className="mx-auto max-w-2xl rounded-3xl border-2 border-gray-200 bg-white px-5 py-6 shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_5px_0_0_#1f2937]">
                                <p lang="ja" className="text-xl font-black leading-relaxed text-gray-950 dark:text-white sm:text-2xl">
                                    <HighlightedLearningText
                                        text={question.question_text}
                                        term={question.highlight_text}
                                        highlightClassName="rounded-lg bg-amber-200/90 px-2 py-0.5 text-amber-950 dark:bg-amber-400/30 dark:text-amber-200"
                                    />
                                </p>
                            </div>
                            <p className="mt-3 text-xs font-bold text-gray-500 dark:text-gray-400">
                                Pilih kanji yang benar untuk kata yang ditulis hiragana:
                            </p>
                        </div>
                    ) : (
                        <div className="text-center">
                            <h2 lang="ja" className="text-2xl font-black leading-snug text-gray-950 dark:text-white sm:text-3xl">
                                {question.highlight_text ? (
                                    <HighlightedLearningText
                                        text={question.question_text}
                                        term={question.highlight_text}
                                        highlightClassName="rounded-lg bg-amber-200/90 px-2 py-0.5 text-amber-950 dark:bg-amber-400/30 dark:text-amber-200"
                                    />
                                ) : (
                                    question.question_text
                                )}
                            </h2>
                            {!hideNarrationBeforeAnswer && question.question_reading && (
                                <p lang="ja" className="mt-1.5 text-sm font-bold text-gray-500 dark:text-gray-400">
                                    {question.question_reading}
                                </p>
                            )}
                            {!hideNarrationBeforeAnswer && (streamAudio || question.card_word || isListening) && (
                                <div className="mt-4 flex justify-center">
                                    <JapaneseSpeechButton
                                        text={speechText}
                                        audioUrl={streamAudio}
                                        autoPlay={isListening}
                                        autoPlayEnabled={soundEnabled}
                                        playbackKey={`moji-q-${instanceKey}`}
                                        className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-gray-200 bg-white text-sky-600 shadow-[0_4px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50/50 active:translate-y-0.5 active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-sky-400 dark:shadow-[0_4px_0_0_#374151]"
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Options / Typed Answer */}
                    {isFillBlank ? (
                        <form onSubmit={submitTyped} className="mx-auto mt-7 max-w-md space-y-3.5">
                            {Array.isArray(question.options) && question.options[0] && (
                                <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-extrabold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                                    Hint: {question.options[0]}
                                </div>
                            )}
                            <input
                                type="text"
                                value={typedAnswer}
                                disabled={submitted || checking}
                                onChange={(e) => setTypedAnswer(e.target.value)}
                                placeholder="Ketik jawaban di sini..."
                                className="h-14 w-full rounded-2xl border-2 border-gray-200 bg-white px-4 text-center text-lg font-black text-gray-900 shadow-2xs outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100 disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-sky-500 dark:focus:ring-sky-950/40"
                            />
                            {!submitted && (
                                <button
                                    type="submit"
                                    disabled={!typedAnswer.trim() || checking}
                                    className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-[#58CC02] px-5 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
                                >
                                    {checking ? 'Memeriksa...' : 'Periksa'}
                                </button>
                            )}
                        </form>
                    ) : (
                        <div className={`mx-auto mt-7 grid grid-cols-1 gap-3 ${useTwoColumnOptions ? 'sm:grid-cols-2' : 'max-w-xl'}`}>
                            {preparedOptions.map((opt, idx) => {
                                const isPicked = normalize(selectedAnswer) === normalize(opt.text);
                                const isRightOpt = submitted && (
                                    effectiveCorrectAnswer
                                        ? normalize(opt.text) === normalize(effectiveCorrectAnswer)
                                        : (isPicked && isCorrect)
                                );

                                let stateClass = 'border-gray-200 bg-white text-gray-900 shadow-[0_4px_0_0_#e5e7eb] hover:border-sky-300 hover:bg-sky-50/40 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:shadow-[0_4px_0_0_#374151] dark:hover:border-sky-600';
                                let badgeClass = 'border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300';

                                if (!submitted && checking && isPicked) {
                                    stateClass = 'border-sky-400 bg-sky-50 text-sky-950 shadow-[0_4px_0_0_#38bdf8] dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100';
                                    badgeClass = 'border-sky-400 bg-sky-500 text-white';
                                } else if (submitted) {
                                    if (isRightOpt) {
                                        stateClass = 'border-green-500 bg-green-100 text-green-950 shadow-[0_4px_0_0_#22c55e] dark:border-green-500 dark:bg-green-950/60 dark:text-green-100 dark:shadow-[0_4px_0_0_#166534]';
                                        badgeClass = 'border-green-500 bg-green-600 text-white';
                                    } else if (isPicked && !isRightOpt) {
                                        stateClass = 'border-red-500 bg-red-100 text-red-950 shadow-[0_4px_0_0_#ef4444] dark:border-red-500 dark:bg-red-950/60 dark:text-red-100 dark:shadow-[0_4px_0_0_#991b1b]';
                                        badgeClass = 'border-red-500 bg-red-600 text-white';
                                    } else {
                                        stateClass = 'border-gray-200 bg-white/60 text-gray-400 opacity-60 shadow-none dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-500';
                                    }
                                }

                                return (
                                    <button
                                        key={`${instanceKey}-opt-${idx}`}
                                        type="button"
                                        disabled={submitted || checking}
                                        onClick={() => evaluateChoice(opt.text)}
                                        className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition active:translate-y-1 active:shadow-none disabled:active:translate-y-0 ${stateClass}`}
                                    >
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-black ${badgeClass}`}>
                                                {idx + 1}
                                            </span>
                                            <span className="min-w-0">
                                                <span lang="ja" className="block text-base font-black leading-snug">
                                                    {opt.text}
                                                </span>
                                                {(!hideNarrationBeforeAnswer || submitted) && opt.reading && (
                                                    <span lang="ja" className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                        {opt.reading}
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                        {isRightOpt && <CheckCircleIcon className="shrink-0 text-green-600 dark:text-green-400" sx={{ fontSize: 22 }} />}
                                        {isPicked && !isRightOpt && <CancelIcon className="shrink-0 text-red-500 dark:text-red-400" sx={{ fontSize: 22 }} />}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {checkError && !submitted && (
                        <p role="alert" className="mx-auto mt-5 max-w-xl rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-center text-xs font-black text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                            {checkError}
                        </p>
                    )}
                </div>
            </motion.div>

            {/* Full-Width Sticky Bottom Duolingo Feedback Bar */}
            <AnimatePresence>
                {submitted && (
                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                        role="status"
                        aria-live="polite"
                        className={`fixed inset-x-0 bottom-0 z-50 border-t-2 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 ${
                            isCorrect
                                ? 'border-green-300 bg-green-100 dark:border-green-800 dark:bg-green-950'
                                : 'border-red-300 bg-red-100 dark:border-red-800 dark:bg-red-950'
                        }`}
                    >
                        <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                            <div className="flex min-w-0 items-start gap-3">
                                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-xs dark:bg-gray-900 ${
                                    isCorrect ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                                }`}>
                                    {isCorrect ? <CheckCircleIcon sx={{ fontSize: 28 }} /> : <CancelIcon sx={{ fontSize: 28 }} />}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className={`text-base font-black sm:text-lg ${
                                            isCorrect ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'
                                        }`}>
                                            {isCorrect
                                                ? 'Benar! Lanjut ke langkah berikutnya.'
                                                : `Kurang tepat — jawaban benar: ${effectiveCorrectAnswer || '-'}. Soal ini akan diulang pada putaran berikutnya.`}
                                        </p>
                                        {(streamAudio || question.card_word || question.question_reading) && (
                                            <JapaneseSpeechButton
                                                text={question.question_tts_reading || question.question_reading || question.card_word || effectiveCorrectAnswer}
                                                audioUrl={streamAudio}
                                                label="Dengarkan pelafalan"
                                                className="inline-flex h-8 items-center gap-1 rounded-full border border-current/20 bg-white/90 px-2.5 text-[11px] font-black text-gray-800 dark:bg-gray-900 dark:text-gray-100"
                                            />
                                        )}
                                    </div>
                                    {explanationDisplay === 'after_answer' && effectiveExplanation && (
                                        <div className={`mt-1 text-xs font-bold sm:text-sm ${
                                            isCorrect ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'
                                        }`}>
                                            <JapaneseReading japanese={effectiveExplanation} reading={effectiveExplanationReading} />
                                        </div>
                                    )}
                                    {explanationDisplay === 'after_finish' && effectiveExplanation && (
                                        <p className="mt-1 text-xs font-semibold opacity-80">
                                            Pembahasan lengkap akan ditampilkan setelah sesi selesai.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onContinue}
                                className={`flex min-h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-black uppercase tracking-wider text-white transition active:translate-y-1 active:shadow-none sm:w-auto sm:min-w-[180px] ${
                                    isCorrect
                                        ? 'bg-[#58CC02] shadow-[0_5px_0_#46A302] hover:bg-[#61E002]'
                                        : 'bg-red-500 shadow-[0_5px_0_#b91c1c] hover:bg-red-400'
                                }`}
                            >
                                Lanjut
                                <ArrowForwardIcon sx={{ fontSize: 18 }} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
