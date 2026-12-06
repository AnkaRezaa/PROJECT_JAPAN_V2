import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import JapaneseSpeechButton, { isStreamableAudio } from '@/Components/UI/JapaneseSpeechButton';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import { playSoundEffect } from '@/Components/UI/SoundEffects';

const KIND_LABELS = {
    meaning: 'Tipe 1 — Arti',
    reading: 'Tipe 2 — Cara Baca',
    sentence_kanji: 'Tipe 3 — Kalimat: Tebak Kanji',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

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

    useEffect(() => {
        setSelectedAnswer(null);
        setTypedAnswer('');
        setSubmitted(false);
    }, [instanceKey]);

    const normalize = (val) => String(val ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
    const isCorrect = submitted && normalize(selectedAnswer) === normalize(question.correct_answer);
    const ytEmbed = youtubeEmbedUrl(question.audio_url);
    const streamAudio = !ytEmbed && isStreamableAudio(question.audio_url) ? question.audio_url : null;

    const evaluateChoice = (choiceText) => {
        if (submitted) return;
        const correct = normalize(choiceText) === normalize(question.correct_answer);
        setSelectedAnswer(choiceText);
        setSubmitted(true);
        playSoundEffect(correct ? 'correct' : 'incorrect');
        onAnswer?.({
            isCorrect: correct,
            selectedAnswer: choiceText,
            question,
        });
    };

    const submitTyped = (event) => {
        event.preventDefault();
        if (submitted || !typedAnswer.trim()) return;
        evaluateChoice(typedAnswer.trim());
    };

    useEffect(() => {
        const onKeyDown = (event) => {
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
    }, [submitted, isFillBlank, preparedOptions, onContinue]);

    const speechText = question.question_tts_reading || question.question_reading || question.card_word || question.question_text;

    return (
        <motion.div
            key={instanceKey}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full overflow-hidden rounded-[2rem] border-2 border-gray-100 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
        >
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-6 py-4 dark:border-gray-800 ${
                isKanji
                    ? 'bg-violet-600 text-white dark:bg-violet-900/80'
                    : 'bg-pink-600 text-white dark:bg-pink-900/80'
            }`}>
                <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80">
                        {roundLabel}
                    </p>
                    <h2 className="mt-0.5 text-base font-black text-white sm:text-lg">
                        SOAL{question.card_word ? ` · Kartu ${question.card_word}` : ''}
                    </h2>
                </div>
                <div className="flex items-center gap-2">
                    <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-black text-white backdrop-blur-xs">
                        {KIND_LABELS[question.question_kind] || 'Pilihan Ganda'}
                    </span>
                    {stepCounter && (
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-gray-800 shadow-xs">
                            {stepCounter}
                        </span>
                    )}
                </div>
            </div>

            <div className="px-6 py-6 sm:px-8 sm:py-7" data-tour="quiz-answer-area">
                {ytEmbed && (
                    <div className="mx-auto mb-5 max-w-xl overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700">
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
                        <div className="mx-auto max-w-2xl rounded-2xl border-2 border-sky-200 bg-sky-50/70 px-5 py-5 dark:border-sky-900/60 dark:bg-sky-950/30">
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
                        <p lang="ja" className="text-2xl font-black leading-snug text-gray-950 dark:text-white sm:text-3xl">
                            {question.highlight_text ? (
                                <HighlightedLearningText
                                    text={question.question_text}
                                    term={question.highlight_text}
                                    highlightClassName="rounded-lg bg-amber-200/90 px-2 py-0.5 text-amber-950 dark:bg-amber-400/30 dark:text-amber-200"
                                />
                            ) : (
                                question.question_text
                            )}
                        </p>
                        {!hideNarrationBeforeAnswer && question.question_reading && (
                            <p lang="ja" className="mt-1.5 text-sm font-bold text-gray-500 dark:text-gray-400">
                                {question.question_reading}
                            </p>
                        )}
                        {!hideNarrationBeforeAnswer && (streamAudio || question.card_word || isListening) && (
                            <div className="mt-3 flex justify-center">
                                <JapaneseSpeechButton
                                    text={speechText}
                                    audioUrl={streamAudio}
                                    autoPlay={isListening}
                                    autoPlayEnabled={soundEnabled}
                                    playbackKey={`moji-q-${instanceKey}`}
                                    className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                        )}
                    </div>
                )}

                {isFillBlank ? (
                    <form onSubmit={submitTyped} className="mx-auto mt-6 max-w-md space-y-3">
                        {Array.isArray(question.options) && question.options[0] && (
                            <p className="text-center text-xs font-bold text-gray-500 dark:text-gray-400">
                                Hint: {question.options[0]}
                            </p>
                        )}
                        <input
                            type="text"
                            value={typedAnswer}
                            disabled={submitted}
                            onChange={(e) => setTypedAnswer(e.target.value)}
                            placeholder="Ketik jawaban di sini..."
                            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-gray-50 px-4 text-center text-base font-bold text-gray-900 outline-none focus:border-violet-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                        {!submitted && (
                            <button
                                type="submit"
                                disabled={!typedAnswer.trim()}
                                className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                                Periksa Jawaban
                            </button>
                        )}
                    </form>
                ) : (
                    <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2.5">
                        {preparedOptions.map((opt, idx) => {
                            const isPicked = submitted && normalize(selectedAnswer) === normalize(opt.text);
                            const isRightOpt = submitted && normalize(opt.text) === normalize(question.correct_answer);

                            let stateClass = 'border-gray-200 bg-gray-50/70 text-gray-900 hover:border-violet-300 hover:bg-violet-50/40 dark:border-gray-700 dark:bg-gray-800/60 dark:text-white dark:hover:border-violet-700';
                            if (submitted) {
                                if (isRightOpt) {
                                    stateClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100 dark:ring-emerald-900';
                                } else if (isPicked && !isRightOpt) {
                                    stateClass = 'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/40 dark:text-rose-100';
                                } else {
                                    stateClass = 'border-gray-100 bg-gray-50/40 text-gray-400 opacity-70 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-500';
                                }
                            }

                            return (
                                <button
                                    key={`${instanceKey}-opt-${idx}`}
                                    type="button"
                                    disabled={submitted}
                                    onClick={() => evaluateChoice(opt.text)}
                                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition ${stateClass}`}
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                                            isRightOpt
                                                ? 'bg-emerald-600 text-white'
                                                : isPicked
                                                    ? 'bg-rose-600 text-white'
                                                    : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                                        }`}>
                                            {OPTION_LETTERS[idx] || idx + 1}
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
                                    {isRightOpt && <CheckCircleIcon className="shrink-0 text-emerald-600 dark:text-emerald-400" sx={{ fontSize: 22 }} />}
                                    {isPicked && !isRightOpt && <CancelIcon className="shrink-0 text-rose-500 dark:text-rose-400" sx={{ fontSize: 22 }} />}
                                </button>
                            );
                        })}
                    </div>
                )}

                {submitted && (
                    <div className="mx-auto mt-5 max-w-xl space-y-3">
                        <div className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
                            isCorrect
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                        }`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-black">
                                    {isCorrect
                                        ? 'Benar! Lanjut ke langkah berikutnya.'
                                        : `Kurang tepat — jawaban benar: ${question.correct_answer}. Soal ini akan diulang pada putaran berikutnya.`}
                                </p>
                                {(streamAudio || question.card_word || question.question_reading) && (
                                    <JapaneseSpeechButton
                                        text={question.question_tts_reading || question.question_reading || question.card_word || question.correct_answer}
                                        audioUrl={streamAudio}
                                        label="Dengarkan pelafalan"
                                        className="inline-flex h-8 items-center gap-1 rounded-full border border-current/20 bg-white/80 px-2.5 text-[11px] font-black text-gray-800 dark:bg-gray-900/80 dark:text-gray-100"
                                    />
                                )}
                            </div>
                            {explanationDisplay === 'after_answer' && question.explanation && (
                                <div className="mt-1.5 text-xs font-semibold opacity-90">
                                    <JapaneseReading japanese={question.explanation} reading={question.explanation_reading} />
                                </div>
                            )}
                            {explanationDisplay === 'after_finish' && question.explanation && (
                                <p className="mt-1 text-xs font-semibold opacity-80">
                                    Pembahasan lengkap akan ditampilkan setelah sesi selesai.
                                </p>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={onContinue}
                            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700"
                        >
                            Lanjut
                            <ArrowForwardIcon sx={{ fontSize: 18 }} />
                        </button>
                    </div>
                )}
            </div>
        </motion.div>
    );
}
