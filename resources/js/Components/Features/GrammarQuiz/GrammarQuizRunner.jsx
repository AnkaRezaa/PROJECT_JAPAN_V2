import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import JapaneseSpeechButton, { isStreamableAudio } from '@/Components/UI/JapaneseSpeechButton';
import QuizSoundToggle, { japaneseSpeechText, useQuizSoundPreference } from '@/Components/UI/QuizNarration';
import { QuizErrorMessage, QuizSurface } from '@/Components/UI/QuizUI';
import { playSoundEffect } from '@/Components/UI/SoundEffects';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import useQuizCheckpoint from '@/Hooks/useQuizCheckpoint';
import ResumeQuizModal from '@/Components/Features/Quiz/ResumeQuizModal';
import SentenceBuilder from '@/Components/Features/Quiz/SentenceBuilder';
import TokuSenseiDialog from '@/Components/Features/TokuDialog/TokuSenseiDialog';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';

const STAGE_META = {
    transformation: { short: '1', color: '#22c55e', soft: 'bg-emerald-50 dark:bg-emerald-950/30', text: 'text-emerald-700 dark:text-emerald-300' },
    sentence_builder: { short: '2', color: '#38bdf8', soft: 'bg-sky-50 dark:bg-sky-950/30', text: 'text-sky-700 dark:text-sky-300' },
    context_choice: { short: '3', color: '#fbbf24', soft: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-700 dark:text-amber-300' },
};

const arraysEqual = (left, right) => (
    left.length === right.length && left.every((value, index) => value === right[index])
);

function ProgressHeader({ quiz, stageIndex, questionIndex, totalAnswered, totalQuestions, onClose, persist, soundEnabled, onToggleSound }) {
    const progress = totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;
    const currentStage = quiz?.stages?.[stageIndex] || quiz?.stages?.[0];

    return (
        <header className="shrink-0 bg-[#f7f9f8] px-4 py-4 dark:bg-gray-950">
            <div className="mx-auto flex w-full max-w-4xl items-center gap-3">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={persist ? 'Keluar dari kuis Grammar' : 'Tutup pratinjau Grammar'}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-white hover:text-gray-800 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                    <CloseIcon />
                </button>
                <div className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                    <div
                        className="relative h-full rounded-full bg-[#58CC02] transition-[width] duration-300 ease-out"
                        style={{ width: `${Math.max(4, progress)}%` }}
                    >
                        <div className="mx-2 mt-1 h-1 rounded-full bg-white/35" />
                    </div>
                </div>
                <span className="hidden shrink-0 rounded-full border border-indigo-200 bg-indigo-100 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 sm:inline-flex">
                    文法 Grammar
                </span>
                <span className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-black text-gray-800 shadow-2xs dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                    {questionIndex + 1}/{currentStage?.questions?.length ?? 0}
                </span>
                <QuizSoundToggle enabled={soundEnabled} onToggle={onToggleSound} />
            </div>
        </header>
    );
}

function GrammarFormulaDisplay({ formula, meaning }) {
    if (!formula && !meaning) return null;

    // Memecah baris rumus berdasarkan delimiter Excel: baris baru, '/', atau ';'
    const lines = formula
        ? formula
            .split(/[\r\n/;\\]+/)
            .map((line) => line.trim())
            .filter(Boolean)
        : [];

    return (
        <div className="mt-5 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/60 shadow-2xs">
            <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Rumus Pola Kalimat</span>
                </div>
                {lines.length > 1 && (
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {lines.length} Variasi Pola
                    </span>
                )}
            </div>

            {lines.length > 0 && (
                <div className="space-y-2">
                    {lines.map((line, idx) => {
                        const tokens = line.includes('+')
                            ? line.split('+').map((t) => t.trim()).filter(Boolean)
                            : [line];

                        return (
                            <div
                                key={idx}
                                className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-2.5 sm:px-3 sm:py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-800"
                            >
                                {tokens.map((token, tIdx) => (
                                    <React.Fragment key={tIdx}>
                                        <span
                                            lang="ja"
                                            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/90 px-2.5 py-1 text-xs sm:text-sm font-black font-japanese text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-50"
                                        >
                                            {token}
                                        </span>
                                        {tIdx < tokens.length - 1 && (
                                            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 select-none px-0.5">
                                                +
                                            </span>
                                        )}
                                    </React.Fragment>
                                ))}
                            </div>
                        );
                    })}
                </div>
            )}

            {meaning && (
                <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-baseline gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
                        Arti:
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                        {meaning}
                    </p>
                </div>
            )}
        </div>
    );
}

function IntroScreen({ quiz, onStart, onClose, hasDialog = false, onReplayDialog }) {
    const examples = quiz?.intro?.examples || [];

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-5 sm:px-7 sm:py-8">
                <div className="flex items-center justify-between gap-3">
                    <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-2 rounded-xl px-2 text-sm font-extrabold text-gray-600 hover:bg-white hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
                        <ArrowBackIcon sx={{ fontSize: 19 }} /> Kembali
                    </button>
                    <div className="flex items-center gap-2">
                        <span className="rounded-full border border-indigo-200 bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                            文法 • Grammar
                        </span>
                        {quiz?.level && <span className="rounded-full border border-gray-200 bg-white px-3 py-1 text-[11px] font-black uppercase text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">{quiz.level}</span>}
                    </div>
                </div>

                <div className="mt-6 grid flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center">
                    <QuizSurface as="section" className="rounded-3xl border-2 border-gray-200 p-5 shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-800 dark:shadow-[0_5px_0_0_#1f2937] sm:p-7">
                        {quiz?.pattern && <><p className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Pola hari ini</p><h1 lang="ja" className="mt-2 text-3xl font-black font-japanese tracking-normal text-gray-950 dark:text-white sm:text-4xl">{quiz.pattern}</h1></>}
                        {quiz?.title && <h2 className="mt-2 text-lg font-black text-gray-800 dark:text-gray-100">{quiz.title}</h2>}
                        {quiz?.intro?.explanation && (
                            <p className="mt-2 max-w-xl text-sm font-medium leading-6 text-gray-600 dark:text-gray-300">{quiz.intro.explanation}</p>
                        )}

                        <GrammarFormulaDisplay formula={quiz?.intro?.formula} meaning={quiz?.intro?.meaning} />
                    </QuizSurface>

                    <QuizSurface as="aside" className="rounded-3xl border-2 border-gray-200 p-5 shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-800 dark:shadow-[0_5px_0_0_#1f2937]">
                        <div className="flex items-center gap-2 text-sm font-black text-gray-900 dark:text-white">
                            <AutoStoriesIcon className="text-indigo-600 dark:text-indigo-400" sx={{ fontSize: 20 }} /> Contoh Kalimat
                        </div>
                        <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto pr-1">
                            {examples.length > 0 ? (
                                examples.map((example, idx) => (
                                    <div key={idx} className="flex items-start justify-between gap-2 rounded-xl border border-gray-200/80 bg-gray-50/80 p-3 dark:border-gray-800 dark:bg-gray-800/60">
                                        <JapaneseReading {...example} className="text-sm font-extrabold leading-6 text-gray-900 dark:text-white" />
                                        {(example.reading || example.japanese) && (
                                            <JapaneseSpeechButton text={example.reading || example.japanese} size="small" className="mt-0.5 shrink-0 text-gray-400 fine-pointer:hover:text-indigo-600 dark:fine-pointer:hover:text-indigo-400" />
                                        )}
                                    </div>
                                ))
                            ) : (
                                <p className="py-4 text-center text-xs text-gray-400">Belum ada contoh kalimat</p>
                            )}
                        </div>
                    </QuizSurface>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    {hasDialog ? (
                        <button
                            type="button"
                            onClick={onReplayDialog}
                            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-4 text-xs font-black text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
                        >
                            <AutoAwesomeIcon sx={{ fontSize: 17 }} />
                            <span>Putar Ulang Penjelasan</span>
                        </button>
                    ) : <span />}
                    <button
                        type="button"
                        onClick={onStart}
                        className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-6 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none sm:w-auto"
                    >
                        Mulai Lesson <ArrowForwardIcon sx={{ fontSize: 19 }} />
                    </button>
                </div>
            </div>
        </div>
    );
}

function ChoiceQuestion({ question, answer, feedback, disabled, onAnswer }) {
    const useTwoColumnOptions = Array.isArray(question?.choices)
        && question.choices.length > 1
        && question.choices.length <= 4
        && question.choices.every((c) => String(c || '').length <= 28);

    return (
        <div className={`grid grid-cols-1 gap-3 ${useTwoColumnOptions ? 'sm:grid-cols-2' : ''}`}>
            {question.choices.map((choice, index) => {
                const isSelected = answer === choice;
                const isCorrect = isSelected && feedback?.correct === true;
                const isWrong = isSelected && feedback?.correct === false;

                let stateClass = 'border-gray-200 bg-white text-gray-900 shadow-[0_4px_0_0_#e5e7eb] hover:border-sky-300 hover:bg-sky-50/40 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:shadow-[0_4px_0_0_#374151] dark:hover:border-sky-600';
                let badgeClass = 'border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300';

                if (isCorrect) {
                    stateClass = 'border-green-500 bg-green-100 text-green-950 shadow-[0_4px_0_0_#22c55e] dark:border-green-500 dark:bg-green-950/60 dark:text-green-100 dark:shadow-[0_4px_0_0_#166534]';
                    badgeClass = 'border-green-500 bg-green-600 text-white';
                } else if (isWrong) {
                    stateClass = 'border-red-500 bg-red-100 text-red-950 shadow-[0_4px_0_0_#ef4444] dark:border-red-500 dark:bg-red-950/60 dark:text-red-100 dark:shadow-[0_4px_0_0_#991b1b]';
                    badgeClass = 'border-red-500 bg-red-600 text-white';
                } else if (isSelected) {
                    stateClass = 'border-sky-400 bg-sky-50 text-sky-950 shadow-[0_4px_0_0_#38bdf8] dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100 dark:shadow-[0_4px_0_0_#0284c7]';
                    badgeClass = 'border-sky-400 bg-sky-500 text-white';
                }

                return (
                    <button
                        key={index}
                        type="button"
                        disabled={disabled}
                        aria-pressed={isSelected}
                        onClick={() => onAnswer(choice)}
                        className={`flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition active:translate-y-1 active:shadow-none disabled:active:translate-y-0 ${stateClass}`}
                    >
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-black ${badgeClass}`}>
                            {index + 1}
                        </span>
                        <JapaneseReading japanese={choice} reading={question.choices_reading?.[index]} className="min-w-0 [overflow-wrap:anywhere] leading-6 font-japanese font-black" />
                    </button>
                );
            })}
        </div>
    );
}

function SentenceBuilderQuestion({ question, selectedIds, disabled, onChange }) {
    return (
        <SentenceBuilder
            tokens={question?.tokens || []}
            selectedIds={selectedIds}
            disabled={disabled}
            onChange={onChange}
            theme="sky"
        />
    );
}

function QuestionScreen({ stage, question, answer, feedback, onAnswer, onCheck, onContinue, processing, soundEnabled, narrationRevision, persist }) {
    const meta = STAGE_META[stage?.id] || STAGE_META.transformation;
    const canCheck = question?.type === 'sentence_builder'
        ? Array.isArray(answer) && answer.length > 0 : typeof answer === 'string' && Boolean(answer);
    const narrationText = japaneseSpeechText(question?.reading || question?.japanese || question?.prompt);
    const narrationAudioUrl = isStreamableAudio(question?.audio_url) ? question.audio_url : null;
    const narrationKey = `grammar-question-${stage?.id}-${question?.id || question?.prompt}-${narrationRevision}`;

    const targetSentence = useMemo(() => {
        if (!question) return '';
        if (question.type === 'sentence_builder') {
            const tokenIds = Array.isArray(question.correctOrder)
                ? question.correctOrder : (feedback?.correct && Array.isArray(answer) ? answer : []);
            return tokenIds.map((id) => question.tokens?.find((t) => t.id === id)?.text).filter(Boolean).join('');
        }
        return question.correctAnswer || (feedback?.correct ? answer : '');
    }, [answer, feedback?.correct, question]);

    const targetTranslation = question?.translation || '';

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (processing) return;

            if (e.key === 'Enter') {
                e.preventDefault();
                if (feedback) {
                    onContinue();
                } else if (canCheck) {
                    onCheck();
                }
                return;
            }

            if (!feedback && question?.type !== 'sentence_builder' && Array.isArray(question?.choices)) {
                const key = e.key.toUpperCase();
                let index = -1;
                if (key === 'A' || key === '1') index = 0;
                else if (key === 'B' || key === '2') index = 1;
                else if (key === 'C' || key === '3') index = 2;
                else if (key === 'D' || key === '4') index = 3;

                if (index >= 0 && index < question.choices.length) {
                    e.preventDefault();
                    onAnswer(question.choices[index]);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [canCheck, feedback, onAnswer, onCheck, onContinue, processing, question]);

    if (!question) {
        return (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gray-500">
                Memuat butir pertanyaan...
            </div>
        );
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden sm:overflow-y-auto">
            <JapaneseSpeechButton
                text={narrationText}
                audioUrl={narrationAudioUrl}
                autoPlay={Boolean(narrationText || narrationAudioUrl)}
                autoPlayEnabled={soundEnabled}
                playbackKey={narrationKey}
                renderButton={false}
                usePreloadedAudio
            />
            <AnimatePresence mode="wait">
                <motion.main
                    key={question.id || `${stage?.id}-${question.prompt}`}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-4 py-4 max-sm:overflow-y-auto max-sm:overscroll-contain sm:px-6 sm:py-6"
                >
                    {stage?.instruction && <h1 className="[overflow-wrap:anywhere] text-center text-xl font-black leading-snug text-gray-950 dark:text-white sm:text-2xl sm:leading-8">{stage.instruction}</h1>}
                    <p className="mt-1.5 text-center [overflow-wrap:anywhere] text-sm font-semibold text-gray-600 dark:text-gray-400 sm:text-base"><HighlightedLearningText text={question.prompt} term={question.highlight_text} variant="question" /></p>

                    {(question.japanese || question.context) && (
                        <QuizSurface className="my-4 rounded-3xl border-2 border-gray-200 p-4 text-center shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-800 dark:shadow-[0_5px_0_0_#1f2937] sm:my-5 sm:p-5">
                            {question.japanese ? (
                                <div className="flex items-center justify-center gap-2.5">
                                    <JapaneseReading
                                        japanese={question.japanese}
                                        reading={question.reading}
                                        translation={question.translation}
                                        className="min-w-0 items-center [overflow-wrap:anywhere] text-xl font-black font-japanese text-gray-950 dark:text-white sm:text-2xl"
                                    />
                                    <JapaneseSpeechButton text={question.reading || question.japanese} audioUrl={narrationAudioUrl} playbackKey={narrationKey} size="small" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-gray-200 bg-white text-sky-600 shadow-[0_3px_0_0_#e5e7eb] hover:border-sky-300 active:translate-y-0.5 active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-sky-400" />
                                </div>
                            ) : (
                                <>
                                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Situasi</p>
                                    <p className="mt-2 text-sm font-bold leading-6 text-gray-800 dark:text-gray-100">
                                        <HighlightedLearningText text={question.context} term={question.type === 'context_choice' && !String(question.prompt ?? '').includes(question.highlight_text || '') ? question.highlight_text : null} variant="question" />
                                    </p>
                                </>
                            )}
                        </QuizSurface>
                    )}

                    <div className="pb-4 pt-1">
                        {question.type === 'sentence_builder' ? (
                            <SentenceBuilderQuestion question={question} selectedIds={answer} disabled={Boolean(feedback) || processing} onChange={onAnswer} />
                        ) : (
                            <ChoiceQuestion question={question} answer={answer} feedback={feedback} disabled={Boolean(feedback) || processing} onAnswer={onAnswer} />
                        )}
                    </div>
                </motion.main>
            </AnimatePresence>

            <footer className={`shrink-0 border-t-2 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:sticky sm:bottom-0 sm:px-6 sm:py-4 ${
                feedback?.correct
                    ? 'border-green-300 bg-green-100 dark:border-green-800 dark:bg-green-950'
                    : feedback
                        ? 'border-red-300 bg-red-100 dark:border-red-800 dark:bg-red-950'
                        : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
            }`}>
                <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    {feedback ? (
                        <div className="flex min-w-0 flex-1 items-start gap-3 [overflow-wrap:anywhere] max-sm:max-h-[24dvh] max-sm:overflow-y-auto max-sm:overscroll-contain" aria-live="polite">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-xs dark:bg-gray-900 ${
                                feedback.correct ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                            }`}>
                                {feedback.correct ? <CheckCircleIcon sx={{ fontSize: 28 }} /> : <LightbulbOutlinedIcon sx={{ fontSize: 26 }} />}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className={`text-base font-black sm:text-lg ${feedback.correct ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'}`}>
                                    {feedback.correct ? 'Benar!' : 'Belum tepat'}
                                </p>
                                {!persist && targetSentence && (
                                    <div className="my-1.5 flex items-center justify-between gap-2 rounded-xl border border-current/15 bg-white/90 p-2.5 shadow-2xs dark:bg-black/30">
                                        <div className="min-w-0">
                                            <p lang="ja" className="text-sm font-black font-japanese text-gray-900 dark:text-white">
                                                {targetSentence}
                                            </p>
                                            {targetTranslation && (
                                                <p className="text-xs font-medium text-gray-600 dark:text-gray-300">
                                                    {targetTranslation}
                                                </p>
                                            )}
                                        </div>
                                        <JapaneseSpeechButton text={targetSentence} size="small" className="shrink-0 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400" />
                                    </div>
                                )}
                                {(feedback?.explanation || question.explanation) && (
                                    <p className={`mt-1 text-xs font-bold leading-5 sm:text-sm ${feedback.correct ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'}`}>{feedback?.explanation || question.explanation}</p>
                                )}
                            </div>
                        </div>
                    ) : (
                        <p className="hidden text-xs font-bold text-gray-500 dark:text-gray-400 sm:block">Pilih atau susun jawaban, lalu periksa hasilnya.</p>
                    )}
                    <button
                        type="button"
                        disabled={processing || (!feedback && !canCheck)}
                        onClick={feedback ? onContinue : onCheck}
                        className={`flex min-h-[52px] w-full shrink-0 items-center justify-center rounded-2xl px-6 text-sm font-black uppercase tracking-wider text-white transition active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none dark:disabled:bg-gray-800 dark:disabled:text-gray-500 sm:w-auto sm:min-w-[180px] ${
                            feedback && !feedback.correct
                                ? 'bg-red-500 shadow-[0_5px_0_#b91c1c] hover:bg-red-400'
                                : 'bg-[#58CC02] shadow-[0_5px_0_#46A302] hover:bg-[#61E002]'
                        }`}
                    >
                        {processing ? 'Memproses...' : feedback ? (feedback.correct ? 'Lanjut' : 'Coba Lagi') : 'Periksa'}
                    </button>
                </div>
            </footer>
        </div>
    );
}

function ResultScreen({ quiz, result, correctQuestionIds, onRestart, onClose, persist, sequenceProgress, continuation, onRetryNext }) {
    const [showReview, setShowReview] = useState(false);
    const chainFinished = continuation?.status === 'complete';
    const lessonFailed = persist && result.passed === false;
    const accuracy = Number.isFinite(result.score)
        ? result.score
        : (result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0);

    return (
        <div className="flex min-h-0 flex-1 items-start overflow-y-auto px-4 py-6 sm:items-center">
            <div className="mx-auto w-full max-w-xl text-center">
                <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 text-amber-600 shadow-[0_5px_0_#fbbf24] dark:bg-amber-950/50 dark:text-amber-300">
                    <EmojiEventsIcon sx={{ fontSize: 44 }} />
                </span>
                <p className="mt-6 text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">{lessonFailed ? 'Belum lulus' : 'Lesson selesai'}</p>
                <h1 className="mt-2 text-3xl font-black font-japanese text-gray-950 dark:text-white">{chainFinished ? 'Grammar selesai' : lessonFailed ? 'Coba lagi' : quiz?.pattern ? `${quiz.pattern} selesai!` : 'Lesson selesai!'}</h1>
                <p className="mt-2 text-sm font-medium text-gray-600 dark:text-gray-400">
                    {persist ? 'Hasil, XP, dan progres lesson sudah tersimpan.' : 'Hasil pratinjau ini hanya untuk evaluasi admin.'}
                </p>

                {sequenceProgress && <p className="mt-3 text-sm font-bold">Grammar: {sequenceProgress}</p>}
                {continuation?.status === 'loading' && <p role="status" className="mt-3 text-sm">Memuat lesson berikutnya...</p>}
                {continuation?.status === 'error' && <p role="alert" className="mt-3 text-sm font-semibold text-red-700 dark:text-red-300">Lesson berikutnya gagal dimuat. Hasilmu sudah tersimpan.</p>}

                <div className={`mt-6 grid gap-2 sm:gap-3 ${persist ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    {[
                        ['Akurasi', `${accuracy}%`],
                        ['Benar', result.correct],
                        ...(persist ? [['XP diperoleh', `+${result.xp}`]] : []),
                    ].map(([label, value]) => (
                        <div key={label} className="rounded-2xl border-2 border-gray-200 bg-white p-3 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#1f2937] sm:p-4">
                            <p className="text-xl font-black text-gray-900 dark:text-white sm:text-2xl">{value}</p>
                            <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
                        </div>
                    ))}
                </div>

                <div className="mt-6 text-left">
                    <button
                        type="button"
                        onClick={() => setShowReview((prev) => !prev)}
                        className="flex w-full items-center justify-between rounded-2xl border border-gray-200 bg-white p-3.5 font-black text-gray-800 shadow-sm transition fine-pointer:hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:fine-pointer:hover:bg-gray-800"
                    >
                        <span className="flex items-center gap-2 text-xs font-black uppercase sm:text-sm">
                            <AutoStoriesIcon sx={{ fontSize: 18 }} className="text-emerald-600 dark:text-emerald-400" />
                            Tinjau Rincian Soal ({quiz?.stages?.reduce((acc, s) => acc + (s.questions?.length || 0), 0) || 0} Soal)
                        </span>
                        <ChevronRightIcon sx={{ fontSize: 20 }} className={`transition-transform duration-200 ${showReview ? 'rotate-90' : ''}`} />
                    </button>
                    {showReview && (
                        <div className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                            {quiz?.stages?.map((stg) => (
                                <div key={stg.id} className="space-y-2">
                                    <p className="text-[11px] font-black uppercase tracking-wider text-gray-500">{stg.label}</p>
                                    {(stg.questions || []).map((q, idx) => {
                                        const isCorrect = correctQuestionIds ? correctQuestionIds.has(q.id) : true;
                                        const target = q.type === 'sentence_builder'
                                            ? q.correctOrder?.map((id) => q.tokens?.find((t) => t.id === id)?.text).filter(Boolean).join('')
                                            : q.correctAnswer;
                                        return (
                                            <div key={q.id || idx} className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-gray-800 dark:text-gray-200"><HighlightedLearningText text={q.prompt} term={q.highlight_text} variant="question" /></p>
                                                        {target && (
                                                            <p lang="ja" className="mt-1 text-sm font-black font-japanese text-gray-900 dark:text-white">
                                                                {target}
                                                            </p>
                                                        )}
                                                        {q.context && (
                                                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                                                {q.context}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${isCorrect ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'}`}>
                                                        {isCorrect ? 'Lancar' : 'Perlu Latihan'}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {continuation?.status === 'error' && (
                        <button type="button" onClick={onRetryNext} className="flex min-h-[52px] items-center justify-center rounded-2xl bg-[#58CC02] px-5 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none">
                            Coba lagi
                        </button>
                    )}
                    {!continuation && (
                        <button type="button" onClick={onRestart} className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-5 text-sm font-black text-gray-700 shadow-[0_4px_0_0_#e5e7eb] transition hover:bg-gray-50 active:translate-y-1 active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_4px_0_0_#374151] dark:hover:bg-gray-800">
                            <RefreshIcon sx={{ fontSize: 19 }} /> Ulangi Lesson
                        </button>
                    )}
                    <button type="button" onClick={onClose} className="flex min-h-[52px] items-center justify-center rounded-2xl bg-[#58CC02] px-5 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none">
                        {sequenceProgress ? 'Kembali ke Hari' : persist ? 'Kembali ke Roadmap' : 'Tutup Pratinjau'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function GrammarQuizRunner({ quiz, onClose, persist = false, hasHistoryEntry, onHistoryBack, manageHistory, onLessonSaved, sequenceProgress, continuation, onRetryNext }) {
    const hasExplanationDialog = Boolean(quiz?.explanation_dialog?.lines?.length > 0);
    const [screen, setScreen] = useState(hasExplanationDialog ? 'dialog' : 'intro');
    const [stageIndex, setStageIndex] = useState(0);
    const [questionIndex, setQuestionIndex] = useState(0);
    const [answer, setAnswer] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [result, setResult] = useState({ correct: 0, total: 0, xp: 0 });
    const [session, setSession] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [requestError, setRequestError] = useState('');
    const [soundEnabled, setSoundEnabled] = useQuizSoundPreference();
    const [narrationRevision, setNarrationRevision] = useState(0);
    const correctQuestionIds = useRef(new Set());
    const firstAttemptedIds = useRef(new Set());
    const restoredDraftRef = useRef(null);
    const stages = quiz?.stages || [];
    const totalQuestions = useMemo(() => stages.reduce((total, s) => total + (s?.questions?.length || 0), 0), [stages]);
    const stage = stages[stageIndex];
    const question = stage?.questions?.[questionIndex];
    const answeredBeforeCurrent = stages.slice(0, stageIndex).reduce((total, item) => total + (item?.questions?.length || 0), 0) + questionIndex;

    const {
        hasCheckpoint,
        initialCheckpointData,
        saveCheckpoint,
        clearCheckpoint,
        dismissResume,
        formattedSavedTime,
    } = useQuizCheckpoint({
        quizType: 'grammar',
        quizId: quiz?.id,
        enabled: persist,
    });

    const [isResumeModalOpen, setIsResumeModalOpen] = useState(() => {
        return Boolean(hasCheckpoint && persist && (initialCheckpointData?.stageIndex > 0
            || initialCheckpointData?.questionIndex > 0 || initialCheckpointData?.draft));
    });

    const handleResumeCheckpoint = () => {
        if (initialCheckpointData) {
            setStageIndex(initialCheckpointData.stageIndex || 0);
            setQuestionIndex(initialCheckpointData.questionIndex || 0);
            if (initialCheckpointData.session) setSession(initialCheckpointData.session);
            const savedQuestion = stages[initialCheckpointData.stageIndex || 0]?.questions?.[initialCheckpointData.questionIndex || 0];
            const draft = initialCheckpointData.draft;
            const validDraft = savedQuestion?.type === 'sentence_builder' ? Array.isArray(draft?.answer) : typeof draft?.answer === 'string';
            if (savedQuestion && draft?.questionId === savedQuestion.id && validDraft) {
                restoredDraftRef.current = draft;
                setAnswer(draft.answer);
            }
            setScreen('question');
        }
        setIsResumeModalOpen(false);
        dismissResume();
    };

    const handleRestartCheckpoint = () => {
        clearCheckpoint();
        setStageIndex(0);
        setQuestionIndex(0);
        setScreen('intro');
        setIsResumeModalOpen(false);
    };

    const { confirmState, openConfirm, closeConfirm } = useConfirmAction();
    const finalRequest = useRef(null);

    useEffect(() => () => finalRequest.current?.abort(), []);

    const handleRequestExit = useCallback(() => {
        if (confirmState.show) return;
        if (screen === 'result') {
            onClose();
            return;
        }

        openConfirm({
            variant: 'warning',
            presentation: 'quiz-exit',
            title: 'Mau jeda dulu?',
            message: persist ? 'Jawaban sementara disimpan agar kamu bisa melanjutkan sesi ini.' : 'Hasil pratinjau tidak disimpan. Keluar dari sesi ini?',
            cancelLabel: 'Lanjutkan kuis',
            confirmLabel: 'Keluar sesi',
            details: [
                ...(quiz?.pattern ? [{ label: 'Pola Grammar', value: quiz.pattern }] : []),
                { label: 'Progres', value: screen === 'intro' ? 'Belum dimulai' : `Tahap ${stageIndex + 1} dari ${stages.length}` },
            ],
            onCancel: () => {
                closeConfirm();
                if (manageHistory && !hasHistoryEntry.current) {
                    window.history.pushState({ ...window.history.state, grammarQuiz: true }, '');
                    hasHistoryEntry.current = true;
                }
            },
            onConfirm: () => {
                closeConfirm();
                onClose();
            },
        });
    }, [closeConfirm, confirmState.show, hasHistoryEntry, manageHistory, onClose, openConfirm, persist, quiz?.pattern, screen, stageIndex, stages.length]);

    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                handleRequestExit();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        onHistoryBack.current = handleRequestExit;

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            onHistoryBack.current = null;
        };
    }, [handleRequestExit, onHistoryBack]);

    useEffect(() => {
        const draft = restoredDraftRef.current;
        setAnswer(draft?.questionId === question?.id ? draft.answer : (question?.type === 'sentence_builder' ? [] : ''));
        restoredDraftRef.current = null;
        setFeedback(null);
    }, [question?.id]);

    const handleAnswerChange = (nextAnswer) => {
        setAnswer(nextAnswer);
        if (persist && session && !processing && !feedback) {
            saveCheckpoint({ stageIndex, questionIndex, session, draft: { questionId: question.id, answer: nextAnswer } });
        }
    };

    const startLesson = async () => {
        setRequestError('');
        if (!persist) {
            setScreen('question');
            return;
        }
        setProcessing(true);
        try {
            const submissionToken = crypto.randomUUID();
            const { data } = await window.axios.post(`/user/quizzes/${quiz.id}/attempts/start`, { submission_token: submissionToken });
            setSession(data);
            saveCheckpoint({ stageIndex: 0, questionIndex: 0, session: data });
            setScreen('question');
        } catch (error) {
            setRequestError(error.response?.data?.message || 'Sesi Grammar gagal dimulai.');
        } finally {
            setProcessing(false);
        }
    };

    const checkAnswer = async () => {
        setProcessing(true);
        setRequestError('');
        let correct;
        let explanation = question?.explanation || '';
        let recorded = !firstAttemptedIds.current.has(question.id);
        try {
            if (persist) {
                const payload = question.type === 'sentence_builder'
                    ? { ordered_token_ids: answer }
                    : {};
                const { data } = await window.axios.post(`/user/attempts/${session.attempt_id}/answers/first`, {
                    submission_token: session.submission_token,
                    question_id: question.id,
                    answer_text: question.type === 'sentence_builder' ? null : answer,
                    answer_payload: payload,
                });
                correct = data.correct;
                recorded = data.recorded;
                if (data.explanation) explanation = data.explanation;
            } else {
                correct = question.type === 'sentence_builder'
                    ? arraysEqual(answer, question.correctOrder)
                    : answer === question.correctAnswer;
            }
        } catch (error) {
            setRequestError(error.response?.data?.message || 'Jawaban gagal diperiksa.');
            setProcessing(false);
            return;
        }
        if (recorded) firstAttemptedIds.current.add(question.id);
        const firstCorrect = recorded && correct && !correctQuestionIds.current.has(question.id);

        if (firstCorrect) correctQuestionIds.current.add(question.id);
        setResult((current) => ({
            correct: current.correct + (firstCorrect ? 1 : 0),
            total: current.total + (recorded ? 1 : 0),
            xp: current.xp,
        }));
        setFeedback({ correct, explanation });
        playSoundEffect(correct ? 'correct' : 'incorrect');
        setProcessing(false);
    };

    const continueLesson = async () => {
        if (processing || finalRequest.current) return;
        if (feedback && !feedback.correct) {
            setAnswer(question.type === 'sentence_builder' ? [] : '');
            setFeedback(null);
            setNarrationRevision((revision) => revision + 1);
            return;
        }

        if (questionIndex < stage.questions.length - 1) {
            const nextQ = questionIndex + 1;
            setQuestionIndex(nextQ);
            if (persist) {
                saveCheckpoint({ stageIndex, questionIndex: nextQ, session });
            }
            return;
        }
        if (stageIndex < quiz.stages.length - 1) {
            const nextStage = stageIndex + 1;
            setStageIndex(nextStage);
            setQuestionIndex(0);
            if (persist) {
                saveCheckpoint({ stageIndex: nextStage, questionIndex: 0, session });
            }
            return;
        }
        if (persist) {
            const request = new AbortController();
            finalRequest.current = request;
            setProcessing(true);
            setRequestError('');
            try {
                const { data } = await window.axios.post('/user/attempts', {
                    quiz_id: quiz.id,
                    answers: [],
                    attempt_id: session.attempt_id,
                    submission_token: session.submission_token,
                    module_flow: true,
                }, { signal: request.signal });
                if (request.signal.aborted) return;
                clearCheckpoint();
                setResult({ correct: data.correct_count, total: data.total_questions, xp: data.xp_earned, score: data.score, passed: data.passed });
                onLessonSaved?.({ score: data.score, passed: data.passed === true });
            } catch (error) {
                if (!request.signal.aborted) setRequestError(error.response?.data?.message || 'Hasil Grammar gagal disimpan.');
                return;
            } finally {
                finalRequest.current = null;
                if (!request.signal.aborted) setProcessing(false);
            }
        }
        setScreen('result');
        playSoundEffect('complete');
    };

    const restart = () => {
        clearCheckpoint();
        correctQuestionIds.current = new Set();
        firstAttemptedIds.current = new Set();
        setAnswer(stages[0]?.questions?.[0]?.type === 'sentence_builder' ? [] : '');
        setFeedback(null);
        setRequestError('');
        setResult({ correct: 0, total: 0, xp: 0 });
        setSession(null);
        setStageIndex(0);
        setQuestionIndex(0);
        setScreen('intro');
    };

    if (totalQuestions === 0) {
        return (
            <div className="flex h-full min-h-0 flex-col items-center justify-center bg-[#f7f9f8] px-4 text-center font-sans dark:bg-gray-950">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                    <AutoStoriesIcon sx={{ fontSize: 32 }} />
                </div>
                <h2 className="mt-4 text-lg font-black text-gray-950 dark:text-white">{persist ? 'Kuis Belum Tersedia' : 'Belum Ada Soal pada Draf'}</h2>
                <p className="mt-1 max-w-sm text-xs font-medium text-gray-500 dark:text-gray-400">{persist ? 'Soal untuk kuis ini belum tersedia.' : 'Draf lesson ini belum memiliki butir soal. Silakan tambahkan soal manual atau generate otomatis terlebih dahulu di builder.'}</p>
                <button type="button" onClick={onClose} className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#58CC02] px-5 text-xs font-black uppercase tracking-wider text-white shadow-[0_4px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none">
                    <ArrowBackIcon sx={{ fontSize: 16 }} /> {persist ? 'Kembali ke Roadmap' : 'Kembali ke Builder'}
                </button>
            </div>
        );
    }

    if (isResumeModalOpen && initialCheckpointData) {
        return (
            <div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center bg-[#f7f9f8] p-4 font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
                <ResumeQuizModal
                    isOpen={true}
                    onResume={handleResumeCheckpoint}
                    onRestart={handleRestartCheckpoint}
                    savedTimeFormatted={formattedSavedTime}
                    quizTitle={quiz?.title || (quiz?.pattern ? `Tata Bahasa: ${quiz.pattern}` : 'Kuis Tata Bahasa')}
                    currentStepDescription={`Tahap ${(initialCheckpointData.stageIndex || 0) + 1}, Soal ${(initialCheckpointData.questionIndex || 0) + 1}`}
                />
            </div>
        );
    }

    return (
        <div className="flex h-full min-h-0 flex-col bg-[#f7f9f8] font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
            {screen === 'dialog' && hasExplanationDialog ? (
                <>
                    <IntroScreen
                        quiz={quiz}
                        onStart={startLesson}
                        onClose={handleRequestExit}
                        hasDialog={hasExplanationDialog}
                        onReplayDialog={() => setScreen('dialog')}
                    />
                    <TokuSenseiDialog
                        open={true}
                        dialog={quiz.explanation_dialog}
                        showBoard={true}
                        finishLabel="Lanjut ke Tabel Rumus"
                        onComplete={() => setScreen('intro')}
                        onSkip={() => setScreen('intro')}
                    />
                </>
            ) : screen === 'intro' ? (
                <IntroScreen
                    quiz={quiz}
                    onStart={startLesson}
                    onClose={handleRequestExit}
                    hasDialog={hasExplanationDialog}
                    onReplayDialog={() => setScreen('dialog')}
                />
            ) : screen === 'result' ? (
                <ResultScreen quiz={quiz} result={result} correctQuestionIds={correctQuestionIds.current} onRestart={restart} onClose={onClose} persist={persist} sequenceProgress={sequenceProgress} continuation={continuation} onRetryNext={onRetryNext} />
            ) : (
                <>
                    <ProgressHeader quiz={quiz} stageIndex={stageIndex} questionIndex={questionIndex} totalAnswered={answeredBeforeCurrent + (feedback ? 1 : 0)} totalQuestions={totalQuestions} onClose={handleRequestExit} persist={persist} soundEnabled={soundEnabled} onToggleSound={() => setSoundEnabled((value) => !value)} />
                    <QuestionScreen stage={stage} question={question} answer={answer} feedback={feedback} onAnswer={handleAnswerChange} onCheck={checkAnswer} onContinue={continueLesson} processing={processing} soundEnabled={soundEnabled} narrationRevision={narrationRevision} persist={persist} />
                </>
            )}
            <QuizErrorMessage className="fixed bottom-20 left-1/2 z-[170] w-[min(90vw,28rem)] -translate-x-1/2 shadow-lg">{requestError}</QuizErrorMessage>
            <ConfirmActionDialog {...confirmState} onCancel={confirmState.onCancel || closeConfirm} />
        </div>
    );
}
