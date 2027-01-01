import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import theme from '@/Components/theme/themes';

import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ExploreIcon from '@mui/icons-material/Explore';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import SchoolIcon from '@mui/icons-material/School';
import VideoCameraFrontIcon from '@mui/icons-material/VideoCameraFront';

const clampProgress = (value) => Math.max(0, Math.min(100, Number(value ?? 0)));

const accessMeta = (item) => {
    if (item.refund_required) {
        return {
            key: 'waiting',
            label: 'Refund sedang diproses',
            shortLabel: 'Refund diproses',
            icon: HourglassTopIcon,
            className: 'bg-rose-50 text-rose-700 dark:bg-rose-900/25 dark:text-rose-300',
        };
    }

    if (item.waiting_for_approval) {
        return {
            key: 'waiting',
            label: 'Menunggu persetujuan mentor',
            shortLabel: 'Menunggu mentor',
            icon: HourglassTopIcon,
            className: 'bg-amber-50 text-amber-700 dark:bg-amber-900/25 dark:text-amber-300',
        };
    }

    if (item.waiting_for_kloter) {
        return {
            key: 'waiting',
            label: 'Menunggu kloter',
            icon: HourglassTopIcon,
            className: 'bg-sky-50 text-sky-700 dark:bg-sky-900/25 dark:text-sky-300',
        };
    }

    if (['expired', 'cancelled', 'unavailable'].includes(item.access_state)) {
        return {
            key: 'inactive',
            label: item.status,
            icon: AccessTimeIcon,
            className: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200',
        };
    }

    if (!item.has_class_access) {
        return {
            key: 'trial',
            label: item.trial?.completed ? 'Uji coba selesai'
                : item.trial?.can_claim ? `Gratis Hari 1–${item.trial.day_limit}`
                : item.trial?.claimed && item.trial.day_limit ? 'Uji coba aktif'
                : item.trial ? 'Minggu 1 gratis' : 'Uji coba Minggu 1',
            icon: PlayArrowIcon,
            className: 'bg-sky-50 text-sky-700 dark:bg-sky-900/25 dark:text-sky-300',
        };
    }

    return {
        key: 'active',
        label: item.cohort_phase === 'upcoming' ? 'Menunggu kloter' : item.cohort_phase === 'alumni' ? 'Alumni' : 'Kelas aktif',
        icon: CheckCircleIcon,
        className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-300',
    };
};

function CourseThumbnail({ item, eager = false, compact = false }) {
    const [imageFailed, setImageFailed] = useState(false);
    const thumbnailUrl = item.thumbnail_url && !imageFailed ? item.thumbnail_url : null;

    return (
        <div className={`relative overflow-hidden border-2 border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800 ${compact ? 'aspect-square rounded-2xl sm:aspect-[4/3]' : 'aspect-[16/9] rounded-2xl'}`}>
            {thumbnailUrl ? (
                <img
                    src={thumbnailUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    loading={eager ? 'eager' : 'lazy'}
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#58CC02] text-white">
                    <SchoolIcon sx={{ fontSize: compact ? 28 : 42 }} />
                </div>
            )}
        </div>
    );
}

function ProgressBar({ value }) {
    const progress = clampProgress(value);

    return (
        <div className="flex items-center gap-2 sm:block" role="progressbar" aria-label="Progres kelas" aria-valuenow={progress}>
            <div className="order-last flex items-center justify-between text-xs font-extrabold tabular-nums text-gray-600 dark:text-gray-300 sm:order-none sm:mb-1.5">
                <span className="hidden sm:inline">Progres kelas</span>
                <span className="font-black text-gray-900 dark:text-white">{progress}%</span>
            </div>
            <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                <div className="relative h-full rounded-full bg-[#58CC02] transition-all duration-500" style={{ width: `${progress}%` }}>
                    {progress > 0 && <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/35" />}
                </div>
            </div>
        </div>
    );
}

function courseAction(item) {
    if (item.access_state === 'expired') return 'Perpanjang Akses';
    if (item.trial?.completed && !item.payment_plan) return 'Gunakan Access Key';
    if (accessMeta(item).key === 'inactive') return 'Lihat akses';
    if (item.trial?.can_claim) return `Coba gratis Hari 1–${item.trial.day_limit}`;
    if (item.trial?.completed) return 'Lihat Paket Berlangganan';
    if (item.trial?.claimed && item.trial.next_day) return `Lanjut Hari ${item.trial.next_day}`;
    if (item.access_state === 'trial') return item.is_trial_active ? 'Lanjut uji coba' : 'Coba Minggu 1';
    return 'Lanjutkan';
}

function courseLink(item) {
    if (item.trial?.can_claim) {
        return { href: route('user.trials.claim', item.id), method: 'post', as: 'button', type: 'button' };
    }
    const packages = item.access_state === 'expired' || item.trial?.completed;
    if (packages && !item.payment_plan) return { href: route('profile.edit', { tab: 'accessKey' }) };
    return { href: packages ? route('public.classes.show', item.slug) + '#pilihan-akses' : item.href };
}

function progressLabel(item) {
    return item.trial?.claimed
        ? `${item.trial.completed_days} dari ${item.trial.total_days} hari selesai`
        : `${clampProgress(item.progress)}% selesai`;
}

function OwnedCourseCard({ item }) {
    const meta = accessMeta(item);
    const MetaIcon = meta.icon;
    const isTrial = meta.key === 'trial';
    const liveActionLabel = item.live_session?.is_live ? 'Masuk Kelas Live'
        : item.live_session?.is_today && item.live_session.time_formatted ? `Jadwal Kelas Live: ${item.live_session.time_formatted}` : 'Kelas Live';

    return (
        <article className="relative grid min-w-0 grid-cols-[56px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 overflow-hidden rounded-3xl border-2 border-gray-200 bg-white p-3.5 shadow-[0_5px_0_0_#e5e7eb] transition hover:border-sky-300 dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_5px_0_0_#111827] dark:hover:border-sky-500/60 min-[380px]:grid-cols-[64px_minmax(0,1fr)] sm:grid-cols-[140px_minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:p-5">
            <div className="relative z-10"><CourseThumbnail item={item} compact /></div>
            <div className="relative z-10 min-w-0">
                <div className="flex flex-col">
                    <h3 className="line-clamp-2 text-sm font-black leading-snug text-gray-950 [overflow-wrap:anywhere] dark:text-white sm:order-2 sm:truncate sm:text-lg">{item.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 sm:order-1 sm:mb-2 sm:mt-0">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide ${meta.className}`}>
                            <MetaIcon sx={{ fontSize: 14 }} className="hidden sm:inline-block" aria-hidden="true" />
                            <span className="sm:hidden">{meta.shortLabel || meta.label}</span>
                            <span className="hidden sm:inline">{meta.label}</span>
                        </span>
                        <span className="hidden text-xs font-extrabold text-gray-400 sm:inline">{item.type || item.level || 'Kelas'}</span>
                        {item.access_mode_label && (
                            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                <span className="sm:hidden">{item.access_mode_label.replace(/^Kelas /, '')}</span>
                                <span className="hidden sm:inline">• {item.access_mode_label}</span>
                            </span>
                        )}
                    </div>
                </div>
                {item.refund_required ? (
                    <p className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-400 sm:mt-2 sm:text-sm sm:leading-6">
                        <span className="sm:hidden">Pendaftaran ditolak.</span>
                        <span className="hidden sm:inline">Pendaftaran mentor ditolak. Tim TOKU-UP sedang menindaklanjuti refund pembayaran.</span>
                    </p>
                ) : item.waiting_for_approval ? (
                    <p className="mt-2 hidden text-sm font-medium leading-6 text-gray-500 dark:text-gray-400 sm:block">
                        Pembayaran berhasil. Kamu dapat membuka roadmap setelah mentor menyetujui pendaftaran.
                    </p>
                ) : (
                    <div className="mt-2 max-w-md sm:mt-3">
                        {item.trial?.claimed ? (
                            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">{progressLabel(item)}</p>
                        ) : !item.trial?.can_claim && <ProgressBar value={item.progress} />}
                    </div>
                )}
                {item.trial?.completed && !item.payment_plan && (
                    <p className="mt-2 text-sm font-bold text-amber-800 dark:text-amber-200">Paket belum tersedia</p>
                )}
                {isTrial && item.other_class_active && (
                    <p className="mt-2 text-xs font-semibold text-gray-700 dark:text-gray-300">Paket aktifmu berlaku untuk kelas lain.</p>
                )}
                {item.access_state === 'active' && (item.is_lifetime || item.access_date_label) && (
                    <p className="mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">{item.is_lifetime ? 'Akses materi permanen' : 'Materi aktif sampai ' + item.access_date_label}</p>
                )}
                {item.access_state === 'expired' && (
                    <p className="mt-2 text-sm font-semibold text-amber-900 dark:text-amber-200">Berakhir pada {item.access_date_label}. Progres tetap tersimpan.</p>
                )}
                {item.kloter && (item.has_class_access || item.waiting_for_kloter) && (
                    <p className="mt-2 text-xs font-extrabold text-gray-600 [overflow-wrap:anywhere] dark:text-gray-400 sm:mt-3">
                        {item.kloter.nama}
                        {item.cohort_phase === 'ongoing' && <> · Minggu {item.kloter.minggu_aktif}</>}
                        {item.cohort_phase === 'upcoming' && <> · Mulai {item.kloter.tanggal_mulai_label}</>}
                        {item.kloter.tanggal_selesai_label && <> · Bimbingan {item.cohort_phase === 'alumni' ? 'selesai' : 'sampai'} {item.kloter.tanggal_selesai_label}</>}
                    </p>
                )}
                {(item.live_session?.is_live || item.live_session?.is_today) && (
                    <div className="mt-2.5 hidden items-center gap-2 sm:flex">
                        {item.live_session.is_live ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#58CC02] px-2.5 py-0.5 text-[11px] font-black text-white">
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                Live Sekarang
                            </span>
                        ) : item.live_session.is_today ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                                <AccessTimeIcon sx={{ fontSize: 13 }} />
                                Live Hari Ini: {item.live_session.time_formatted}
                            </span>
                        ) : null}
                    </div>
                )}
            </div>
            {!item.waiting_for_approval && !item.refund_required && (
                <div className="relative z-10 col-span-2 flex min-w-0 flex-wrap items-center gap-2 border-t-2 border-gray-100 pt-2.5 dark:border-gray-800 sm:col-auto sm:flex-col sm:items-stretch sm:justify-center sm:border-0 sm:pt-0">
                    <Link
                        {...courseLink(item)}
                        className="mr-auto inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 rounded-2xl bg-[#58CC02] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:mr-0 sm:px-5 sm:text-sm"
                    >
                        {courseAction(item)}
                        <PlayArrowIcon sx={{ fontSize: isTrial ? 16 : 18 }} aria-hidden="true" />
                    </Link>

                    {item.trial?.claimed && (item.trial.completed || item.access_state === 'expired') && (
                        <Link href={item.href} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-300 px-3 text-sm font-bold dark:border-gray-700">
                            {item.trial.day_limit ? `Ulangi Hari 1–${item.trial.day_limit}` : 'Buka Minggu 1'}
                        </Link>
                    )}
                    {item.live_session && (
                        <Link
                            href={item.live_session.is_live && item.live_session.join_url ? item.live_session.join_url : route('user.live-classes.index')}
                            aria-label={liveActionLabel}
                            title={liveActionLabel}
                            className="inline-flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-gray-200 bg-white px-3 text-xs font-extrabold text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827] sm:flex-row sm:gap-1.5"
                        >
                            <VideoCameraFrontIcon aria-hidden="true" sx={{ fontSize: 18 }} className={item.live_session.is_live ? 'text-[#58CC02]' : 'text-rose-500'} />
                            {item.live_session.is_live && <span className="text-[10px] leading-none text-[#46A302] dark:text-[#7ce030] sm:hidden">Live</span>}
                            <span className="hidden sm:inline">Kelas Live</span>
                        </Link>
                    )}
                    <Link href={route('user.kelas.reviews.index', item.slug)} aria-label={`Ulasan ${item.title}`} title="Ulasan kelas" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-gray-200 bg-white px-3 text-xs font-extrabold text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827]">
                        <span className="sm:hidden"><RateReviewOutlinedIcon aria-hidden="true" sx={{ fontSize: 18 }} /></span>
                        <span className="hidden sm:inline-flex sm:items-center sm:gap-1">Ulasan <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 15 }} /></span>
                    </Link>
                </div>
            )}
        </article>
    );
}

export default function KelasPage({ programs = [], activeLiveToday = null }) {
    const enrolledCourses = useMemo(
        () => programs.filter((item) => accessMeta(item).key !== 'trial'),
        [programs],
    );

    const trialCourses = useMemo(
        () => programs.filter((item) => accessMeta(item).key === 'trial' && (!item.trial || item.trial.claimed || item.trial.can_claim)),
        [programs],
    );

    const activeEnrolled = useMemo(
        () => enrolledCourses.filter((item) => accessMeta(item).key === 'active'),
        [enrolledCourses],
    );

    const otherEnrolled = useMemo(
        () => enrolledCourses.filter((item) => accessMeta(item).key !== 'active'),
        [enrolledCourses],
    );

    const primaryCourse = useMemo(() => {
        if (activeEnrolled.length > 0) {
            return [...activeEnrolled].sort((left, right) => clampProgress(right.progress) - clampProgress(left.progress))[0] ?? null;
        }
        if (enrolledCourses.length) return null;
        return trialCourses.find((item) => !item.trial?.completed && (item.trial?.claimed || item.is_trial_active)) ?? null;
    }, [activeEnrolled, enrolledCourses, trialCourses]);

    return (
        <AuthenticatedLayout header={false}>
            <Head title="Kelas Saya - TOKU-UP" />

            <div className="relative min-h-screen overflow-x-clip bg-[#f7f9f8] pb-14 font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
                <section className="relative z-10 border-b-2 border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
                    <div className="mx-auto max-w-7xl px-3 py-4 min-[380px]:px-4 sm:px-6 sm:py-8 lg:px-8">
                        <div className="flex flex-col gap-3 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
                            <div className="max-w-2xl">
                                <span className="hidden items-center gap-1.5 rounded-full border border-sky-200 bg-sky-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 sm:inline-flex">
                                    学校 Pusat Belajar
                                </span>
                                <h1 className="text-xl font-black leading-tight tracking-tight text-gray-950 dark:text-white sm:mt-2.5 sm:text-3xl">Kelas Saya</h1>
                                <p className="mt-1.5 hidden text-sm font-medium leading-6 text-gray-600 dark:text-gray-300 sm:block">
                                    {enrolledCourses.length > 0
                                        ? `Lihat program belajar dan pantau progres dari ${enrolledCourses.length} kelas yang kamu ikuti.`
                                        : 'Pilih kelas dan lihat materi yang bisa kamu coba gratis.'}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                                {primaryCourse && (
                                    <div className="flex min-w-0 basis-full items-center justify-between gap-2.5 rounded-2xl border-2 border-sky-200 bg-sky-50/70 px-3 py-2 shadow-[0_4px_0_0_#bae6fd] dark:border-sky-800/60 dark:bg-sky-950/30 dark:shadow-[0_4px_0_0_rgba(14,165,233,0.2)] sm:basis-auto sm:gap-3 sm:p-3">
                                        <div className="min-w-0 sm:max-w-[200px]">
                                            <p className="line-clamp-2 text-xs font-black leading-snug text-gray-900 [overflow-wrap:anywhere] dark:text-white sm:truncate">{primaryCourse.title}</p>
                                            <p className="mt-0.5 text-[11px] font-extrabold tabular-nums text-sky-700 dark:text-sky-300">{progressLabel(primaryCourse)}</p>
                                        </div>
                                        <Link
                                            {...courseLink(primaryCourse)}
                                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#58CC02] px-3.5 text-xs font-black uppercase tracking-wide text-white shadow-[0_3px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:min-h-10"
                                        >
                                            {courseAction(primaryCourse)}
                                            <PlayArrowIcon sx={{ fontSize: 16 }} />
                                        </Link>
                                    </div>
                                )}

                                <Link
                                    href={route('user.live-classes.index')}
                                    data-tour="kelas-live-btn"
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-3.5 text-xs font-extrabold text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827] sm:px-4 sm:text-sm"
                                >
                                    <VideoCameraFrontIcon sx={{ fontSize: 18 }} className="text-rose-500 dark:text-rose-400" />
                                    <span className="sm:hidden">Jadwal Live</span>
                                    <span className="hidden sm:inline">Jadwal Kelas Live</span>
                                </Link>

                                <Link
                                    href={route('katalog')}
                                    data-tour="kelas-catalog-btn"
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-4 text-xs font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:px-5 sm:text-sm"
                                >
                                    <ExploreIcon sx={{ fontSize: 18 }} />
                                    <span className="sm:hidden">Cari Kelas</span>
                                    <span className="hidden sm:inline">+ Cari Kelas Baru</span>
                                </Link>
                            </div>
                        </div>

                        {activeLiveToday && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#58CC02]/45 bg-green-50/75 p-3.5 shadow-[0_5px_0_0_#d9f99d] dark:border-[#58CC02]/40 dark:bg-green-950/25 dark:shadow-[0_5px_0_0_rgba(88,204,2,0.18)] sm:mt-6 sm:p-4">
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <div className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-[#58CC02] text-white sm:flex">
                                        <VideoCameraFrontIcon sx={{ fontSize: 22 }} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#58CC02] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                                                {activeLiveToday.is_live ? 'Live Sekarang' : 'Hari Ini'}
                                            </span>
                                            <span className="text-xs font-extrabold text-gray-700 dark:text-gray-300">
                                                {activeLiveToday.time_formatted || ''}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-xs font-black text-gray-900 [overflow-wrap:anywhere] dark:text-white sm:text-sm">
                                            <span className="hidden sm:inline">Sesi Tatap Muka bersama </span>{activeLiveToday.mentor_name ? `Mentor ${activeLiveToday.mentor_name}` : 'Mentor'}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href={activeLiveToday.join_url || route('user.live-classes.index')}
                                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#58CC02] px-4 text-xs font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                >
                                    <span className="sm:hidden">{activeLiveToday.is_live ? 'Masuk Live' : 'Lihat Sesi'}</span>
                                    <span className="hidden sm:inline">Buka Ruang Live</span>
                                    <ArrowForwardIcon sx={{ fontSize: 15 }} />
                                </Link>
                            </div>
                        )}
                    </div>
                </section>

                <div className="relative z-10 mx-auto max-w-7xl space-y-5 px-3 py-5 min-[380px]:px-4 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
                    {enrolledCourses.length === 0 && trialCourses.length > 0 && (
                        <div className="hidden items-center justify-between gap-4 rounded-3xl border-2 border-sky-200 bg-sky-50/80 p-5 shadow-[0_5px_0_0_#bae6fd] dark:border-sky-800/60 dark:bg-sky-950/30 dark:shadow-[0_5px_0_0_rgba(14,165,233,0.2)] sm:flex">
                            <div className="flex items-start gap-3">
                                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-white">
                                    <PlayArrowIcon sx={{ fontSize: 22 }} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-black text-gray-950 dark:text-white">Uji Coba Gratis</h2>
                                    <p className="mt-1 text-xs font-medium leading-5 text-gray-600 dark:text-gray-300">
                                        Cek batas materi gratis di setiap kelas. Kamu bisa mengulang materi yang sudah terbuka kapan saja.
                                    </p>
                                </div>
                            </div>
                            {trialCourses.some((course) => course.payment_plan) ? (
                                <Link href={route('katalog')} className="shrink-0 rounded-2xl border-2 border-sky-300 px-4 py-3 text-xs font-extrabold text-sky-800 dark:text-sky-200">
                                    Lihat Paket Berlangganan
                                </Link>
                            ) : (
                                <Link href={route('profile.edit', { tab: 'accessKey' })} className="shrink-0 rounded-2xl border-2 border-sky-300 px-4 py-3 text-xs font-extrabold text-sky-800 dark:text-sky-200">
                                    Gunakan Access Key
                                </Link>
                            )}
                        </div>
                    )}

                    {enrolledCourses.length > 0 && (
                        <section data-tour="kelas-enrolled" aria-labelledby="kelas-terdaftar-title">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 sm:mb-4">
                                <div>
                                    <h2 id="kelas-terdaftar-title" className="text-base font-black tracking-tight text-gray-950 dark:text-white sm:text-xl">
                                        <span className="sm:hidden">Kelas Terdaftar</span>
                                        <span className="hidden sm:inline">Program Pembelajaran Terdaftar</span>
                                    </h2>
                                    <p className="hidden text-xs font-medium text-gray-500 dark:text-gray-400 sm:block">Lihat masa akses dan progres setiap kelas.</p>
                                </div>
                                <span className="rounded-full bg-sky-100 px-3 py-0.5 text-xs font-black text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">{enrolledCourses.length} kelas</span>
                            </div>

                            <div className="space-y-3 sm:space-y-4">
                                {activeEnrolled.map((item) => <OwnedCourseCard key={item.id} item={item} />)}
                                {otherEnrolled.map((item) => <OwnedCourseCard key={item.id} item={item} />)}
                            </div>
                        </section>
                    )}

                    {trialCourses.length > 0 && (
                        <section aria-labelledby="kelas-trial-title">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 sm:mb-4">
                                <div>
                                    <h2 id="kelas-trial-title" className="text-base font-black tracking-tight text-gray-950 dark:text-white sm:text-xl">
                                        <span className="sm:hidden">Uji Coba Gratis</span>
                                        <span className="hidden sm:inline">{enrolledCourses.length > 0 ? 'Program Lainnya (Uji Coba Gratis)' : 'Program Pembelajaran (Uji Coba Gratis)'}</span>
                                    </h2>
                                    <p className="hidden text-xs font-medium text-gray-500 dark:text-gray-400 sm:block">
                                        Pilih program untuk melihat materi dan latihan yang tersedia.
                                    </p>
                                </div>
                                <span className="rounded-full bg-gray-200/80 px-3 py-0.5 text-xs font-black text-gray-700 dark:bg-gray-800 dark:text-gray-300">{trialCourses.length} kelas</span>
                            </div>

                            <div className="space-y-3 sm:space-y-4">
                                {trialCourses.map((item) => <OwnedCourseCard key={item.id} item={item} />)}
                            </div>
                        </section>
                    )}

                    {enrolledCourses.length === 0 && trialCourses.length === 0 && (
                        <section aria-labelledby="kelas-kosong-title">
                            <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-white px-4 py-8 text-center shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_5px_0_0_#111827] sm:px-6 sm:py-16">
                                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300 sm:size-14">
                                    <SchoolIcon sx={{ fontSize: 32 }} />
                                </div>
                                <h2 id="kelas-kosong-title" className="mt-3 text-base font-black text-gray-950 dark:text-white sm:mt-4 sm:text-xl">Belum Ada Kelas</h2>
                                <p className="mx-auto mt-2 hidden max-w-md text-sm font-medium leading-6 text-gray-500 dark:text-gray-400 sm:block">
                                    Materi kelas sedang disiapkan oleh tim pengajar. Silakan cek kembali nanti atau buka katalog program.
                                </p>
                                <Link
                                    href={route('katalog')}
                                    className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-5 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:mt-6 sm:px-6"
                                >
                                    <ExploreIcon sx={{ fontSize: 18 }} />
                                    <span className="sm:hidden">Buka Katalog</span>
                                    <span className="hidden sm:inline">Buka Katalog Program</span>
                                </Link>
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
