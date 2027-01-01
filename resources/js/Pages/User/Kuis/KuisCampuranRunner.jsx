import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { quizRequestError } from '@/Utils/quizRequestError';
import axios from 'axios';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReplayIcon from '@mui/icons-material/Replay';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import TranslateIcon from '@mui/icons-material/Translate';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import useQuizCheckpoint from '@/Hooks/useQuizCheckpoint';
import ResumeQuizModal from '@/Components/Features/Quiz/ResumeQuizModal';
import SentenceBuilder from '@/Components/Features/Quiz/SentenceBuilder';
import HighlightedLearningText from '@/Components/Features/Learning/HighlightedLearningText';
import { UniversalFeedbackWidget } from '@/Components/Features/UniversalFeedback';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import { GuideButton } from '@/Components/Features/Onboarding/StudentGuide';

const PILLAR_CONFIG = {
    kosakata: {
        label: 'Kanji & Kosakata',
        kanji: '漢',
        badge: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 border-violet-200 dark:border-violet-800/60',
        pipActive: 'bg-violet-500 ring-2 ring-violet-300 dark:ring-violet-700',
        pipDone: 'bg-violet-500',
        pipBorder: 'border-violet-300 dark:border-violet-800',
        icon: TranslateIcon,
    },
    bunpo: {
        label: 'Tata Bahasa (Bunpo)',
        kanji: '文',
        badge: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-200 dark:border-sky-800/60',
        pipActive: 'bg-sky-500 ring-2 ring-sky-300 dark:ring-sky-700',
        pipDone: 'bg-sky-500',
        pipBorder: 'border-sky-300 dark:border-sky-800',
        icon: AutoStoriesIcon,
    },
    dokkai: {
        label: 'Wacana (Dokkai)',
        kanji: '読',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
        pipActive: 'bg-emerald-500 ring-2 ring-emerald-300 dark:ring-emerald-700',
        pipDone: 'bg-emerald-500',
        pipBorder: 'border-emerald-300 dark:border-emerald-800',
        icon: MenuBookIcon,
    },
};

function DonutScoreGauge({ score = 0, correctCount = 0, totalQuestions = 10 }) {
    const size = 150;
    const strokeWidth = 14;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    const ringColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

    return (
        <div className="relative flex items-center justify-center mx-auto" style={{ width: size, height: size }}>
            <svg className="-rotate-90 transform" width={size} height={size}>
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    className="text-slate-100 dark:text-slate-800"
                />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke={ringColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-[stroke-dashoffset] duration-1000 ease-out"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-black tabular-nums text-slate-900 dark:text-white">
                    {correctCount}/{totalQuestions}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Benar ({score}%)
                </span>
            </div>
        </div>
    );
}

export default function KuisCampuranRunner({ quiz, submitUrl, restartUrl, backUrl, isWeakspot = false, isDashboard = false }) {
    const surveysEnabled = usePage().props.featureFlags?.contextualFeedback;
    const questions = useMemo(() => quiz?.questions || [], [quiz]);
    const totalQuestions = questions.length || 10;

    const [currentIndex, setCurrentIndex] = useState(0);
    const [userAnswers, setUserAnswers] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const [resultData, setResultData] = useState(null);
    const [fontSize, setFontSize] = useState('base');
    const [sessionExpired, setSessionExpired] = useState(false);
    const isSelectingRef = useRef(false);
    const isWeakspotQuiz = Boolean(quiz?.is_weakspot);

    const {
        hasCheckpoint,
        initialCheckpointData,
        formattedSavedTime,
        saveCheckpoint,
        clearCheckpoint,
        dismissResume,
    } = useQuizCheckpoint({
        quizType: 'mixed',
        quizId: isWeakspotQuiz ? null : (isDashboard ? `dashboard:${quiz?.program_id ?? 'all'}` : quiz?.day_id || quiz?.quiz_id),
        maxAgeDays: 3,
        enabled: !isWeakspotQuiz,
    });

    const [showResumeModal, setShowResumeModal] = useState(() => {
        if (isWeakspotQuiz || !hasCheckpoint) return false;
        return Boolean(initialCheckpointData?.currentIndex > 0 || Object.keys(initialCheckpointData?.answers || {}).length > 0);
    });
    const checkpointMatches = initialCheckpointData?.session_token === quiz?.session_token;

    const handleResume = () => {
        if (initialCheckpointData && checkpointMatches) {
            setUserAnswers(initialCheckpointData.answers || {});
            setCurrentIndex(Math.max(0, Math.min(initialCheckpointData.currentIndex ?? 0, questions.length - 1)));
        }
        setShowResumeModal(false);
        dismissResume();
    };

    const handleRestart = async () => {
        if (isSubmitting) return;
        if (isWeakspotQuiz) { router.reload(); return; }
        setIsSubmitting(true);
        try {
            const { data } = await axios.post(restartUrl, isDashboard ? { program_id: quiz?.program_id } : {});
            clearCheckpoint();
            router.get(data.redirect_url, {}, { preserveState: false });
        } catch (error) {
            setSubmitError(quizRequestError(error, 'Sesi baru gagal dibuat. Coba lagi.'));
        } finally {
            setIsSubmitting(false);
        }
    };

    useEffect(() => {
        if (isWeakspotQuiz || showResumeModal || resultData || sessionExpired) return;
        saveCheckpoint({ answers: userAnswers, currentIndex, session_token: quiz.session_token, expiresAt: Date.parse(quiz.expires_at) });
    }, [currentIndex, userAnswers, showResumeModal, resultData, sessionExpired, isWeakspotQuiz, quiz.session_token, quiz.expires_at, saveCheckpoint]);

    const { confirmState, openConfirm, closeConfirm } = useConfirmAction();

    const handleRequestExit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (resultData) {
            router.get(backUrl || route('user.dashboard'));
            return;
        }

        const answeredCount = Object.keys(userAnswers).length;
        openConfirm({
            variant: 'warning',
            presentation: 'quiz-exit',
            title: 'Mau jeda dulu?',
            message: 'Jawaban yang sudah kamu isi akan tersimpan otomatis di checkpoint. Kamu bisa melanjutkan latihan ini kapan saja.',
            cancelLabel: 'Lanjutkan kuis',
            confirmLabel: 'Keluar sesi',
            details: [
                { label: 'Kuis', value: quiz?.title || 'Kuis Campuran 10 Soal' },
                { label: 'Progres', value: `${answeredCount}/${totalQuestions} soal dijawab` },
            ],
            onConfirm: () => {
                closeConfirm();
                router.get(backUrl || route('user.dashboard'));
            },
        });
    };

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.defaultPrevented || event.target.closest?.('[data-student-guide]')) return;
            if (event.key === 'Escape' && !resultData && !showResumeModal) {
                event.preventDefault();
                handleRequestExit();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [resultData, showResumeModal, userAnswers]);

    // Validasi checkpoint SEBELUM masuk ke antarmuka soal kuis
    if (!isWeakspotQuiz && showResumeModal && !checkpointMatches) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-white">
                <div role="alert" className="max-w-md space-y-4">
                    <h1 className="text-xl font-bold">Sesi sebelumnya tidak tersedia</h1>
                    <p>Jawaban lama tidak dapat dipasang ke soal yang berbeda. Mulai sesi baru untuk melanjutkan.</p>
                    <button type="button" onClick={handleRestart} disabled={isSubmitting} className="rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-50">{isSubmitting ? 'Memulai...' : 'Mulai Ulang Kuis'}</button>
                    {submitError && <p>{submitError}</p>}
                </div>
            </div>
        );
    }

    if (!isWeakspotQuiz && showResumeModal && initialCheckpointData?.answers) {
        return (
            <div className="min-h-screen bg-[#f7f9f8] dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col font-sans transition-colors items-center justify-center p-4">
                <Head title={`Lanjutkan ${quiz?.title || 'Kuis'}`} />
                <ResumeQuizModal
                    isOpen={true}
                    title={quiz?.title || 'Kuis Campuran 10 Soal'}
                    savedQuestionNumber={(initialCheckpointData?.currentIndex ?? 0) + 1}
                    totalQuestions={totalQuestions}
                    savedTimeText={formattedSavedTime}
                    onResume={handleResume}
                    onRestart={handleRestart}
                />
            </div>
        );
    }

    if (quiz?.has_weakspot === false || questions.length === 0) {
        return (
            <div className="min-h-screen bg-[#f7f9f8] font-sans dark:bg-gray-950 flex flex-col items-center justify-center p-4">
                <Head title={quiz?.title || 'Kuis Titik Lemah'} />
                <div className="w-full max-w-md rounded-3xl border-2 border-gray-200 bg-white p-8 text-center shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#1f2937]">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <CheckCircleIcon sx={{ fontSize: 36 }} />
                    </div>
                    <h2 className="mt-4 text-xl font-black text-gray-900 dark:text-white">
                        {quiz?.title || 'Kuis Titik Lemah'}
                    </h2>
                    <p className="mt-2 text-sm font-medium text-gray-600 dark:text-gray-300 leading-relaxed">
                        {quiz?.message || 'Luar biasa! Belum ada titik lemah yang perlu dilatih. Kuis ini khusus untuk melatih kembali materi dan soal yang pernah kamu jawab salah.'}
                    </p>
                    <div className="mt-6">
                        <Link
                            href={backUrl || route('user.progress')}
                            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] py-3 px-4 text-sm font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] hover:bg-[#61E002] active:translate-y-1 active:shadow-none transition"
                        >
                            <ArrowBackIcon sx={{ fontSize: 18 }} />
                            <span>{backUrl?.includes('beranda') ? 'Kembali ke Beranda' : 'Kembali ke Progres'}</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentIndex] || null;
    const currentCategory = currentQuestion?.category_key || 'kosakata';
    const config = PILLAR_CONFIG[currentCategory] || PILLAR_CONFIG.kosakata;
    const isSentenceBuilder = currentQuestion?.type === 'sentence_builder' || Boolean(currentQuestion?.tokens?.length);

    const handleSelectOption = (optionText) => {
        if (isSelectingRef.current || isSubmitting || resultData || sessionExpired) return;
        isSelectingRef.current = true;

        const updated = {
            ...userAnswers,
            [currentQuestion.id]: {
                raw_id: currentQuestion.raw_id,
                source_type: currentQuestion.source_type,
                answer: optionText,
            },
        };
        setUserAnswers(updated);

        setTimeout(() => {
            isSelectingRef.current = false;
        }, 350);
    };

    const handleSentenceBuilderChange = (newSelectedIds) => {
        if (isSubmitting || resultData || sessionExpired) return;

        const tokenMap = new Map((currentQuestion.tokens || []).map((t) => [t.id, t.text]));
        const assembledText = newSelectedIds.map((id) => tokenMap.get(id) || '').join('');

        const updated = {
            ...userAnswers,
            [currentQuestion.id]: {
                raw_id: currentQuestion.raw_id,
                source_type: currentQuestion.source_type,
                answer: assembledText,
                ordered_token_ids: newSelectedIds,
            },
        };
        setUserAnswers(updated);

    };

    const handleNext = () => {
        if (currentIndex < totalQuestions - 1) {
            setCurrentIndex((prev) => prev + 1);
        } else {
            handleSubmit();
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1);
        }
    };

    const handleSubmit = async () => {
        if (isSubmitting || sessionExpired) return;
        setIsSubmitting(true);
        setSubmitError(null);

        const formattedAnswers = questions.map((q) => {
            const recorded = userAnswers[q.id];
            return {
                raw_id: q.raw_id,
                source_type: q.source_type,
                answer: recorded ? recorded.answer : null,
                ordered_token_ids: recorded?.ordered_token_ids || null,
            };
        });

        try {
            const response = await axios.post(submitUrl, {
                submission_token: quiz.session_token,
                answers: formattedAnswers,
            });

            if (!Number.isFinite(response.data?.score)) {
                setSubmitError('Nilai belum tersimpan. Coba kirim lagi.');
                return;
            }
            clearCheckpoint();
            setResultData(response.data);
        } catch (err) {
            if (err?.response?.status === 409) setSessionExpired(true);
            setSubmitError(quizRequestError(err, 'Nilai belum tersimpan. Coba kirim lagi.'));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f7f9f8] dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col font-sans transition-colors">
            <Head title={quiz?.title || 'Kuis Campuran 10 Soal'} />

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-[#f7f9f8]/95 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-950/95 px-4 py-3">
                <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={handleRequestExit}
                        className="flex h-10 w-10 -ml-1 items-center justify-center rounded-full text-gray-500 hover:text-gray-800 hover:bg-white dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-800 transition"
                        title="Kembali"
                    >
                        <ArrowBackIcon sx={{ fontSize: 22 }} />
                    </button>

                    <div className="text-center flex-1 min-w-0">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            {quiz?.is_weakspot ? (
                                <>
                                    <span className="text-rose-600 dark:text-rose-400">Titik Lemah</span>
                                    <span>·</span>
                                    <span className="text-rose-600 dark:text-rose-400">Remedial</span>
                                </>
                            ) : (quiz?.is_dashboard || isDashboard) ? (
                                <>
                                    <span>Dashboard</span>
                                    <span>·</span>
                                    <span>Latihan Harian</span>
                                </>
                            ) : (
                                <>
                                    <span>Hari {quiz?.day_number || '1'}</span>
                                    <span>·</span>
                                    <span>Kuis Campuran</span>
                                </>
                            )}
                        </div>
                        <h1 className="text-sm font-extrabold text-gray-900 dark:text-white truncate">
                            {quiz?.title || '10 Soal Campuran'}
                        </h1>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <span className="hidden rounded-full border border-amber-200 bg-amber-100 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 sm:inline-flex">
                            混合 Campuran
                        </span>
                        <span className={`text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1 border ${
                            quiz?.is_weakspot
                                ? 'border-rose-200 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                                : 'border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                        }`}>
                            <FlashOnIcon sx={{ fontSize: 14 }} />
                            <span>{quiz?.is_weakspot ? '+20 XP' : '+30 XP'}</span>
                        </span>
                    </div>
                    <GuideButton pageKey="mixed_quiz" />
                </div>

                {/* 10-Pip Segmented Glossy Duolingo Progress Bar */}
                {!resultData && (
                    <div className="max-w-3xl mx-auto mt-3">
                        <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
                            {questions.map((q, idx) => {
                                const isCurrent = idx === currentIndex;
                                const isAnswered = Boolean(userAnswers[q.id]?.answer || userAnswers[q.id]?.ordered_token_ids?.length);
                                const qCat = q.category_key || 'kosakata';
                                const qConf = PILLAR_CONFIG[qCat] || PILLAR_CONFIG.kosakata;

                                return (
                                    <button
                                        key={q.id || idx}
                                        type="button"
                                        onClick={() => setCurrentIndex(idx)}
                                        title={`Soal ${idx + 1} (${qConf.label})`}
                                        className={`h-3 rounded-full transition-all duration-300 relative overflow-hidden ${
                                            isCurrent
                                                ? 'bg-[#58CC02] ring-2 ring-offset-2 ring-[#58CC02] scale-105'
                                                : isAnswered
                                                ? 'bg-[#58CC02]'
                                                : 'bg-gray-200 dark:bg-gray-800 border border-gray-300/70 dark:border-gray-700'
                                        }`}
                                    />
                                );
                            })}
                        </div>
                    </div>
                )}
            </header>

            {/* Error Banner jika Submit Gagal */}
            {submitError && (
                <div className="max-w-3xl mx-auto w-full px-4 pt-4">
                    <div className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                            <WarningAmberIcon sx={{ fontSize: 18 }} />
                            <span>{submitError}</span>
                        </div>
                        <button
                            type="button"
                            onClick={sessionExpired ? handleRestart : handleSubmit}
                            disabled={isSubmitting}
                            className="font-bold underline hover:no-underline shrink-0"
                        >
                            {sessionExpired ? 'Mulai Ulang Kuis' : 'Coba Lagi'}
                        </button>
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 flex flex-col justify-between">
                {resultData ? (
                    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300 py-4">
                        <div className="text-center space-y-2">
                            <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                                Selesai
                            </span>
                            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                                {quiz?.is_weakspot || resultData?.is_weakspot
                                    ? (resultData.passed ? 'Pemulihan Titik Lemah Berhasil! 🎉' : 'Sesi Remedial Selesai 💪')
                                    : (resultData.passed ? 'Luar Biasa! Kuis Lulus 🎉' : 'Latihan Selesai! Tetap Semangat 💪')}
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                {quiz?.is_weakspot || resultData?.is_weakspot
                                    ? 'Hasil perbaikan dari butir-butir soal yang sebelumnya dijawab salah.'
                                    : 'Evaluasi 3 pilar JLPT dari sesi kuis campuran hari ini.'}
                            </p>
                        </div>

                        {/* Donut Gauge */}
                        <div className="p-6 rounded-3xl border-2 border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-[0_6px_0_0_#e5e7eb] dark:shadow-[0_6px_0_0_#1f2937] text-center">
                            <DonutScoreGauge
                                score={resultData.score || 0}
                                correctCount={resultData.correct_count || 0}
                                totalQuestions={resultData.total_questions || 10}
                            />

                            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-extrabold text-xs">
                                <FlashOnIcon sx={{ fontSize: 16 }} />
                                <span>+{resultData.xp_earned || 0} XP Diperoleh</span>
                            </div>
                        </div>

                        {/* Breakdown 3 Pilar */}
                        <div className="space-y-3">
                            <h3 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 px-1">
                                Rincian Perolehan per Pilar
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {Object.entries(resultData.breakdown || {}).map(([key, item]) => {
                                    const conf = PILLAR_CONFIG[key] || PILLAR_CONFIG.kosakata;
                                    const IconComponent = conf.icon;

                                    return (
                                        <div
                                            key={key}
                                            className="p-4 rounded-2xl border-2 border-gray-200 bg-white shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#1f2937] flex flex-col justify-between"
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center border ${conf.badge}`}>
                                                        <IconComponent sx={{ fontSize: 16 }} />
                                                    </div>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {conf.label}
                                                    </span>
                                                </div>
                                                <span className="text-xs font-black text-slate-600 dark:text-slate-300">
                                                    {item.correct}/{item.total}
                                                </span>
                                            </div>

                                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-1">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${conf.pipDone}`}
                                                    style={{ width: `${item.percentage || 0}%` }}
                                                />
                                            </div>
                                            <div className="text-right mt-1.5">
                                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                                    {item.percentage}% Akurasi
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {surveysEnabled && <UniversalFeedbackWidget
                            variant="inline"
                            mode="experience"
                            contextType="quiz"
                            contextId={resultData?.attempt_id || quiz?.id}
                            collapsibleLabel="Ada masukan untuk materi kuis ini?"
                        />}

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            {resultData.weakspot_category && (
                                <Link
                                    href={typeof route !== 'undefined' && route().has('user.weakspot.show') ? route('user.weakspot.show', { category: resultData.weakspot_category }) : route('user.progress')}
                                    className="flex-1 flex min-h-[50px] items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-amber-500 text-white font-black text-sm uppercase tracking-wider shadow-[0_5px_0_#d97706] hover:bg-amber-400 active:translate-y-1 active:shadow-none transition"
                                >
                                    <span>Latih Titik Lemah ({PILLAR_CONFIG[resultData.weakspot_category]?.label || 'Kategori'})</span>
                                </Link>
                            )}

                            <Link
                                href={backUrl || route('user.dashboard')}
                                className="flex-1 flex min-h-[50px] items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#58CC02] text-white font-black text-sm uppercase tracking-wider shadow-[0_5px_0_#46A302] hover:bg-[#61E002] active:translate-y-1 active:shadow-none transition"
                            >
                                <span>{(isDashboard || quiz?.is_dashboard || backUrl?.includes('beranda')) ? 'Kembali ke Beranda' : (isWeakspot || quiz?.is_weakspot) ? 'Selesai' : 'Kembali ke Modul'}</span>
                            </Link>

                            <button
                                type="button"
                                onClick={handleRestart}
                                className="min-h-[50px] px-4 py-3 rounded-2xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 shadow-[0_4px_0_0_#e5e7eb] dark:shadow-[0_4px_0_0_#374151] hover:bg-gray-50 dark:hover:bg-gray-800 active:translate-y-1 active:shadow-none transition flex items-center justify-center"
                                title="Ulangi Kuis"
                            >
                                <ReplayIcon sx={{ fontSize: 20 }} />
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {/* Pre-Header Morphing Pill */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${config.badge}`}>
                                    <span>{config.kanji}</span>
                                    <span>{config.label}</span>
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <UniversalFeedbackWidget
                                    key={currentQuestion.id}
                                    questionSource={currentQuestion.source_type}
                                    sessionToken={quiz.session_token}
                                    variant="trigger_button"
                                    mode="issue"
                                    contextType="question"
                                    contextId={currentQuestion?.raw_id || currentQuestion?.id}
                                    title="Lapor"
                                />
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                    Soal {currentIndex + 1} dari {totalQuestions}
                                </span>
                            </div>
                        </div>

                        {/* Sticky Mini-Passage View (Khusus Dokkai) */}
                        {currentQuestion?.source_type === 'dokkai' && currentQuestion?.passage_text && (
                            <div className="p-4 rounded-2xl border border-amber-200/80 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 backdrop-blur-xs space-y-2 max-h-[30vh] overflow-y-auto">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
                                        <MenuBookIcon sx={{ fontSize: 14 }} />
                                        <span>Kutipan Wacana</span>
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setFontSize(fontSize === 'sm' ? 'base' : 'sm')}
                                            className="text-[11px] font-bold px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:bg-amber-100 transition"
                                        >
                                            {fontSize === 'sm' ? 'A+' : 'A-'}
                                        </button>
                                    </div>
                                </div>
                                <p className={`leading-relaxed text-slate-800 dark:text-slate-200 ${fontSize === 'sm' ? 'text-xs' : 'text-sm'}`}>
                                    {currentQuestion.passage_text}
                                </p>
                            </div>
                        )}

                        {/* Question Card */}
                        <div className="p-6 sm:p-7 rounded-3xl border-2 border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-[0_5px_0_0_#e5e7eb] dark:shadow-[0_5px_0_0_#1f2937] space-y-3">
                            {currentQuestion?.show_question_reading !== false && currentQuestion?.question_reading && (
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                    {currentQuestion.question_reading}
                                </p>
                            )}
                            <h2 className="text-lg sm:text-xl font-black text-gray-950 dark:text-white leading-relaxed">
                                <HighlightedLearningText text={currentQuestion?.question_text || 'Pertanyaan tidak ditemukan'} term={currentQuestion?.highlight_text} variant="question" />
                            </h2>
                            {currentQuestion?.context && (
                                <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
                                    {currentQuestion.context}
                                </p>
                            )}
                        </div>

                        {/* Interactive Area: SentenceBuilder vs MCQ */}
                        {isSentenceBuilder ? (
                            <SentenceBuilder
                                tokens={currentQuestion?.tokens || []}
                                selectedIds={userAnswers[currentQuestion?.id]?.ordered_token_ids || []}
                                onChange={handleSentenceBuilderChange}
                                disabled={isSubmitting || sessionExpired || Boolean(resultData)}
                                theme={currentCategory === 'bunpo' ? 'sky' : 'amber'}
                            />
                        ) : (() => {
                            const opts = currentQuestion?.options || [];
                            const useTwoColumnOptions = opts.length > 1 && opts.length <= 4 && opts.every((o) => String(o?.text ?? o ?? '').length <= 28);

                            return (
                                <div className={`grid grid-cols-1 gap-3 ${useTwoColumnOptions ? 'sm:grid-cols-2' : ''}`}>
                                    {opts.map((option, idx) => {
                                        const optionText = option.text || option;
                                        const isSelected = userAnswers[currentQuestion?.id]?.answer === optionText;

                                        return (
                                            <button
                                                key={option.id || idx}
                                                type="button"
                                                onClick={() => handleSelectOption(optionText)}
                                                disabled={isSubmitting || sessionExpired}
                                                className={`min-h-[60px] w-full flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-black text-sm sm:text-base transition active:translate-y-1 active:shadow-none disabled:active:translate-y-0 ${
                                                    isSelected
                                                        ? 'border-sky-400 bg-sky-50 text-sky-950 shadow-[0_4px_0_0_#38bdf8] dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100 dark:shadow-[0_4px_0_0_#0284c7]'
                                                        : 'border-gray-200 bg-white text-gray-900 shadow-[0_4px_0_0_#e5e7eb] hover:border-sky-300 hover:bg-sky-50/40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:shadow-[0_4px_0_0_#374151] dark:hover:border-sky-600'
                                                }`}
                                            >
                                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-black transition-colors ${
                                                    isSelected
                                                        ? 'border-sky-400 bg-sky-500 text-white'
                                                        : 'border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                                }`}>
                                                    {idx + 1}
                                                </span>
                                                <span className="flex-1 leading-snug font-japanese">{optionText}</span>
                                                {isSelected && (
                                                    <CheckCircleIcon sx={{ fontSize: 20 }} className="text-sky-500 shrink-0" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            );
                        })()}
                    </div>
                )}
            </main>

            {/* Bottom Sticky Action Dock (Saat Mengerjakan) */}
            {!resultData && (
                <footer className="sticky bottom-0 z-30 border-t-2 border-gray-200 bg-white/95 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/95 px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
                    <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={handlePrev}
                            disabled={currentIndex === 0}
                            className={`min-h-[46px] px-4 py-2 rounded-2xl border-2 text-xs font-black transition ${
                                currentIndex === 0
                                    ? 'border-gray-100 bg-gray-50 text-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-700 cursor-not-allowed'
                                    : 'border-gray-200 bg-white text-gray-700 shadow-[0_3px_0_0_#e5e7eb] hover:bg-gray-50 active:translate-y-0.5 active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#374151]'
                            }`}
                        >
                            Sebelumnya
                        </button>

                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={handleNext}
                                className="px-3.5 py-2.5 rounded-xl text-xs font-black text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white transition"
                            >
                                Lewati
                            </button>

                            <button
                                type="button"
                                onClick={handleNext}
                                disabled={isSubmitting}
                                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#58CC02] hover:bg-[#61E002] text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_5px_0_#46A302] active:translate-y-1 active:shadow-none transition disabled:opacity-50"
                            >
                                {isSubmitting ? (
                                    'Mengirim...'
                                ) : currentIndex === totalQuestions - 1 ? (
                                    'Selesai & Kirim'
                                ) : (
                                    'Selanjutnya →'
                                )}
                            </button>
                        </div>
                    </div>
                </footer>
            )}
            <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
        </div>
    );
}
