import React from 'react';
import Badge from '@/Components/UI/Badge';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ReplayIcon from '@mui/icons-material/Replay';
import MenuBookIcon from '@mui/icons-material/MenuBook';

export default function DokkaiResultView({
    quiz,
    result = {},
    onReviewAnswers,
    onProceedToGlossary,
    onFinish,
    onRetry,
    nextDokkai = null,
    onNextDokkai = null,
    loadingNextDokkai = false,
    preview = false,
}) {
    const score = Number(result?.score ?? 0);
    const correctCount = Number(result?.correct_count ?? 0);
    const totalQuestions = Number(result?.total_questions ?? 0);
    const xpEarned = Number(result?.xp_earned ?? quiz?.xp_reward ?? 0);
    const isPassed = result?.is_passed ?? score >= 70;

    return (
        <div className="mx-auto max-w-2xl w-full">
            <div className="rounded-3xl border-2 border-gray-200 bg-white p-6 text-center shadow-[0_6px_0_0_#e5e7eb] transition-all animate-in fade-in duration-300 dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#1f2937] sm:p-10">
                <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border transition-colors ${
                    isPassed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400'
                }`}>
                    <EmojiEventsIcon sx={{ fontSize: 44 }} />
                </div>

                <div className="mb-2 inline-flex items-center gap-2">
                    <Badge color={isPassed ? 'green' : 'gray'} className="text-xs font-bold py-1 px-3">
                        {preview ? 'Pratinjau selesai' : isPassed ? 'Selesai & Lulus' : 'Selesai'}
                    </Badge>
                    {quiz?.jlpt_level && (
                        <Badge color="brand" className="text-xs font-bold py-1 px-3">
                            {quiz.jlpt_level}
                        </Badge>
                    )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950 dark:text-white tracking-tight mb-2">
                    {isPassed ? 'Luar Biasa! Pemahaman Sangat Baik' : 'Tetap Semangat! Pelajari Eviden Jawaban'}
                </h2>
                <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 max-w-md mx-auto mb-8 font-normal leading-relaxed">
                    Kamu telah menyelesaikan seluruh pertanyaan untuk wacana <span className="font-bold font-japanese text-gray-950 dark:text-white">{quiz?.title}</span>.
                </p>

                <div className="mb-8 grid grid-cols-3 gap-3 sm:gap-4 animate-in slide-in-from-bottom-2 duration-300">
                    <div className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#1f2937]">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                            Skor Akhir
                        </div>
                        <div className="text-3xl sm:text-4xl font-black text-gray-950 dark:text-white">
                            {score}
                        </div>
                    </div>

                    <div className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#1f2937]">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                            Akurasi
                        </div>
                        <div className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400">
                            {correctCount}/{totalQuestions}
                        </div>
                    </div>

                    <div className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#1f2937]">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400 mb-1">
                            {preview ? 'Penyimpanan' : 'XP Reward'}
                        </div>
                        <div className={preview ? 'text-sm font-bold text-gray-700 dark:text-gray-200' : 'text-3xl font-black text-amber-500 dark:text-amber-400 sm:text-4xl'}>
                            {preview ? 'Tidak disimpan' : `+${xpEarned}`}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-center justify-center gap-3">
                    {nextDokkai && onNextDokkai && (
                        <button
                            type="button"
                            disabled={loadingNextDokkai}
                            onClick={onNextDokkai}
                            title={nextDokkai.title}
                            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition hover:bg-[#61E002] active:translate-y-1 active:shadow-none disabled:opacity-60 sm:w-auto"
                        >
                            <span>{loadingNextDokkai ? 'Memuat Dokkai...' : 'Lanjut ke Dokkai Berikutnya'}</span>
                            <ArrowForwardIcon sx={{ fontSize: 16 }} />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onReviewAnswers}
                        className={`inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-black uppercase tracking-wider transition active:translate-y-1 active:shadow-none sm:w-auto ${
                            nextDokkai && onNextDokkai
                                ? 'border-2 border-emerald-300 bg-emerald-50 text-emerald-900 shadow-[0_4px_0_0_#a7f3d0] hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
                                : 'bg-[#58CC02] text-white shadow-[0_5px_0_#46A302] hover:bg-[#61E002]'
                        }`}
                    >
                        <span>Lihat Pembahasan & Eviden</span>
                        <ArrowForwardIcon sx={{ fontSize: 16 }} />
                    </button>

                    <button
                        type="button"
                        onClick={onFinish || onProceedToGlossary}
                        className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-6 py-3 text-xs font-black text-gray-700 shadow-[0_4px_0_0_#e5e7eb] transition hover:bg-gray-50 active:translate-y-1 active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_4px_0_0_#374151] dark:hover:bg-gray-800 sm:w-auto"
                    >
                        <CheckCircleIcon sx={{ fontSize: 16 }} className="text-emerald-600" />
                        <span>Selesai & Kembali</span>
                    </button>

                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className={`inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 px-5 py-3 text-xs font-black transition active:translate-y-1 active:shadow-none sm:w-auto ${
                                !isPassed
                                    ? 'border-amber-300 bg-amber-100 text-amber-950 shadow-[0_4px_0_0_#f59e0b] hover:bg-amber-200 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                                    : 'border-gray-200 bg-white text-gray-700 shadow-[0_4px_0_0_#e5e7eb] hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:shadow-[0_4px_0_0_#374151]'
                            }`}
                        >
                            <ReplayIcon sx={{ fontSize: 16 }} />
                            <span>Ulangi Kuis</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
