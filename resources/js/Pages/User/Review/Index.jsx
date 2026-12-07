import React, { useMemo, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineRounded';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';

const stateCards = (stats) => {
    const total = Math.max(1, stats.total_count || 0);
    const percentage = (value) => Math.round(((value || 0) / total) * 100);

    return [
        { label: 'Baru', value: stats.new_count || 0, percentage: percentage(stats.new_count), tone: 'border-sky-200 bg-white text-sky-800 shadow-[0_5px_0_0_#bae6fd] dark:border-sky-800/70 dark:bg-gray-900 dark:text-sky-200 dark:shadow-[0_5px_0_0_rgba(14,165,233,0.2)]', badge: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' },
        { label: 'Dipelajari', value: stats.learning_count || 0, percentage: percentage(stats.learning_count), tone: 'border-amber-200 bg-white text-amber-800 shadow-[0_5px_0_0_#fde68a] dark:border-amber-800/70 dark:bg-gray-900 dark:text-amber-200 dark:shadow-[0_5px_0_0_rgba(245,158,11,0.2)]', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
        { label: 'Review', value: stats.review_count || 0, percentage: percentage(stats.review_count), tone: 'border-green-200 bg-white text-[#46A302] shadow-[0_5px_0_0_#bbf7d0] dark:border-green-800/70 dark:bg-gray-900 dark:text-[#7ce030] dark:shadow-[0_5px_0_0_rgba(88,204,2,0.2)]', badge: 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]' },
    ];
};

const resultConfig = {
    correct: { label: 'Benar', Icon: CheckCircleIcon, className: 'border-[#58CC02]/40 bg-[#58CC02]/10 text-[#46A302] dark:border-green-800 dark:bg-green-950/40 dark:text-[#7ce030]' },
    wrong: { label: 'Salah', Icon: ErrorOutlineIcon, className: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-300' },
    skipped: { label: 'Dilewati', Icon: RemoveCircleOutlineIcon, className: 'border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200' },
};

const paginationLabel = (label) => label
    .replace('&laquo; Previous', 'Sebelumnya')
    .replace('Next &raquo;', 'Berikutnya')
    .replace(/&laquo;|&raquo;/g, '');

export default function ReviewIndex({
    reviewStats,
    reviewEvents,
    filters,
    filterOptions,
    purgeUrl,
    resetUrl,
}) {
    const menuRef = useRef(null);
    const { confirmState, openConfirm, closeConfirm, setConfirmProcessing } = useConfirmAction();
    const groupedEvents = useMemo(() => (reviewEvents.data || []).reduce((groups, event) => {
        (groups[event.date_group] ||= []).push(event);
        return groups;
    }, {}), [reviewEvents.data]);

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value };
        Object.keys(next).forEach((name) => {
            if (!next[name]) delete next[name];
        });

        router.get(route('user.review.index'), next, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    };

    const submitAction = (url) => {
        setConfirmProcessing(true);
        router.delete(url, {
            preserveScroll: true,
            onFinish: closeConfirm,
        });
    };

    const confirmPurge = () => {
        menuRef.current?.removeAttribute('open');
        openConfirm({
            variant: 'warning',
            title: 'Hapus riwayat Review?',
            message: 'Daftar aktivitas Review akan dikosongkan. Status belajar dan progres Anda tetap tersimpan.',
            confirmLabel: 'Hapus riwayat',
            onConfirm: () => submitAction(purgeUrl),
        });
    };

    const confirmReset = () => {
        menuRef.current?.removeAttribute('open');
        openConfirm({
            variant: 'danger',
            title: 'Reset status Review?',
            message: 'Riwayat akan dihapus dan semua status Review kembali menjadi Baru. Nilai, XP, akses kelas, dan progres roadmap tidak berubah.',
            confirmLabel: 'Reset Review',
            onConfirm: () => submitAction(resetUrl),
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Review" />

            <div className="min-h-screen bg-[#f7f9f8] font-sans dark:bg-gray-950">
            <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
                <header className="flex items-start justify-between gap-4 rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-6">
                    <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-violet-800 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                            復習 Memory Lab
                        </span>
                        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-gray-950 dark:text-white sm:text-3xl">Review</h1>
                        <p className="mt-1.5 max-w-2xl text-sm font-medium leading-6 text-gray-600 dark:text-gray-300">
                            Lihat latihan yang sudah kamu kerjakan dan pantau perkembangan belajarmu.
                        </p>
                    </div>

                    <details ref={menuRef} className="relative">
                        <summary aria-label="Buka menu Review" title="Menu Review" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-2xl border-2 border-gray-200 bg-white text-gray-600 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:shadow-[0_3px_0_0_#111827] dark:hover:bg-gray-800">
                            <MoreVertIcon />
                        </summary>
                        <div className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white p-1.5 shadow-[0_8px_0_0_rgba(229,231,235,0.9)] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_8px_0_0_rgba(17,24,39,0.9)]">
                            <button type="button" onClick={confirmPurge} className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">
                                <DeleteSweepIcon sx={{ fontSize: 20 }} className="mt-0.5" />
                                <span><strong className="block text-sm font-extrabold">Hapus riwayat</strong><span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">Mastery tetap tersimpan</span></span>
                            </button>
                            <button type="button" onClick={confirmReset} className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-red-700 transition hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30">
                                <RestartAltIcon sx={{ fontSize: 20 }} className="mt-0.5" />
                                <span><strong className="block text-sm font-extrabold">Reset Review</strong><span className="mt-0.5 block text-xs text-red-600/75 dark:text-red-300/75">Status kembali menjadi Baru</span></span>
                            </button>
                        </div>
                    </details>
                </header>

                <section data-tour="review-stats" aria-labelledby="review-stats" className="py-6">
                    <div className="flex items-center justify-between gap-3">
                        <h2 id="review-stats" className="text-base font-black text-gray-950 dark:text-white">Ringkasan {filters.range} Hari</h2>
                        <select value={filters.range} onChange={(event) => updateFilter('range', event.target.value)} aria-label="Rentang statistik" className="rounded-2xl border-2 border-gray-200 bg-white py-2 pl-3 pr-8 text-sm font-extrabold text-gray-700 focus:border-violet-400 focus:ring-0 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                            <option value="7">7 hari</option>
                            <option value="30">30 hari</option>
                        </select>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                        {stateCards(reviewStats).map((card) => (
                            <article key={card.label} className={`rounded-3xl border-2 p-4 sm:p-5 ${card.tone}`}>
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-black uppercase tracking-wide ${card.badge}`}>{card.label}</span>
                                    <span className="text-2xl font-black tabular-nums">{card.percentage}%</span>
                                </div>
                                <p className="mt-2.5 text-xs font-extrabold text-gray-600 dark:text-gray-400">{card.value} aktivitas</p>
                            </article>
                        ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-extrabold shadow-[0_3px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_3px_0_0_#111827]">
                        <span className="text-[#46A302] dark:text-[#7ce030]">{reviewStats.correct_count} benar</span>
                        <span className="text-red-600 dark:text-red-400">{reviewStats.wrong_count} salah</span>
                        <span className="text-gray-600 dark:text-gray-300">{reviewStats.skipped_count} dilewati</span>
                        <span className="ml-auto rounded-full bg-violet-100 px-3 py-0.5 text-xs font-black text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">Akurasi {reviewStats.accuracy}%</span>
                    </div>
                </section>

                <section data-tour="review-history" aria-labelledby="review-history" className="pt-2">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <h2 id="review-history" className="text-base font-black text-gray-950 dark:text-white">Aktivitas Terbaru</h2>
                        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                            <select value={filters.program} onChange={(event) => updateFilter('program', event.target.value)} aria-label="Filter kelas" className="min-w-0 rounded-2xl border-2 border-gray-200 bg-white py-2 pl-2.5 pr-7 text-xs font-extrabold text-gray-700 focus:border-violet-400 focus:ring-0 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                                <option value="">Semua kelas</option>
                                {(filterOptions.programs || []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                            <select value={filters.activity} onChange={(event) => updateFilter('activity', event.target.value)} aria-label="Filter jenis latihan" className="min-w-0 rounded-2xl border-2 border-gray-200 bg-white py-2 pl-2.5 pr-7 text-xs font-extrabold text-gray-700 focus:border-violet-400 focus:ring-0 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                                <option value="">Semua latihan</option>
                                {filterOptions.activities.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                            <select value={filters.state} onChange={(event) => updateFilter('state', event.target.value)} aria-label="Filter status belajar" className="min-w-0 rounded-2xl border-2 border-gray-200 bg-white py-2 pl-2.5 pr-7 text-xs font-extrabold text-gray-700 focus:border-violet-400 focus:ring-0 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                                <option value="">Semua status</option>
                                {filterOptions.states.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                            <select value={filters.result} onChange={(event) => updateFilter('result', event.target.value)} aria-label="Filter hasil" className="min-w-0 rounded-2xl border-2 border-gray-200 bg-white py-2 pl-2.5 pr-7 text-xs font-extrabold text-gray-700 focus:border-violet-400 focus:ring-0 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                                <option value="">Semua hasil</option>
                                {filterOptions.results.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </div>
                    </div>

                    {Object.keys(groupedEvents).length > 0 ? (
                        <div className="mt-5 space-y-6">
                            {Object.entries(groupedEvents).map(([date, events]) => (
                                <div key={date}>
                                    <h3 className="mb-2.5 text-[11px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-300">{date}</h3>
                                    <div className="space-y-2.5">
                                        {events.map((event) => {
                                            const config = resultConfig[event.result] || resultConfig.skipped;
                                            const Icon = config.Icon;
                                            return (
                                                <article key={event.id} className="flex items-center gap-3.5 rounded-2xl border-2 border-gray-200 bg-white px-4 py-3.5 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
                                                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 ${config.className}`}><Icon sx={{ fontSize: 21 }} /></span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-black text-gray-950 dark:text-white">{event.label}</p>
                                                        {event.reading && <p className="truncate text-xs font-bold text-gray-500 dark:text-gray-400">{event.reading}</p>}
                                                        <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                            {[event.program_title, event.activity_label, event.state_label].filter(Boolean).join(' · ')}
                                                        </p>
                                                    </div>
                                                    <div className="shrink-0 text-right">
                                                        <p className="text-xs font-extrabold text-gray-500 dark:text-gray-400">{event.occurred_at}</p>
                                                        <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-black ${event.result === 'correct' ? 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]' : event.result === 'wrong' ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>{config.label}</p>
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-5 rounded-3xl border-2 border-dashed border-gray-300 bg-white px-4 py-12 text-center text-sm font-bold text-gray-500 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:shadow-[0_4px_0_0_#111827]">
                            Belum ada aktivitas yang sesuai dengan filter ini.
                        </p>
                    )}

                    {reviewEvents.links?.length > 3 && (
                        <nav aria-label="Halaman riwayat Review" className="mt-6 flex flex-wrap gap-2">
                            {reviewEvents.links.map((link, index) => link.url ? (
                                <Link key={`${link.label}-${index}`} href={link.url} preserveScroll className={`rounded-2xl border-2 px-3.5 py-2 text-xs font-black transition active:translate-y-[1px] active:shadow-none ${link.active ? 'border-violet-600 bg-violet-600 text-white shadow-[0_3px_0_0_#5b21b6]' : 'border-gray-200 bg-white text-gray-700 shadow-[0_3px_0_0_#e5e7eb] hover:border-violet-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827]'}`}>{paginationLabel(link.label)}</Link>
                            ) : null)}
                        </nav>
                    )}
                </section>
            </main>
            </div>

            <ConfirmActionDialog
                {...confirmState}
                onCancel={closeConfirm}
                onConfirm={confirmState.onConfirm}
            />
        </AuthenticatedLayout>
    );
}
