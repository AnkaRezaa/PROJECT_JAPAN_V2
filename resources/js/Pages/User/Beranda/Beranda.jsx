import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import TrialOffer from '@/Components/Features/Onboarding/TrialOffer';
import PromoPopup from '@/Components/Marketing/PromoPopup';
import { HitodamaIcon, KabutoIcon, ScrollIcon } from '@/Components/UI/JapaneseIcons';
import MountFujiBg from '../../../../Images/Mount-Fuji-New.jpg';

import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PauseIcon from '@mui/icons-material/Pause';
import QuizIcon from '@mui/icons-material/Quiz';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import VideoCameraFrontIcon from '@mui/icons-material/VideoCameraFront';
import useMediaQuery from '@mui/material/useMediaQuery';

const heroSlides = [
    { src: MountFujiBg, label: 'Gunung Fuji' },
    { src: '/images/dashboard/kiyomizu.jpg', label: 'Kuil Kiyomizu-dera' },
    { src: '/images/dashboard/arashiyama.jpg', label: 'Hutan bambu Arashiyama' },
];

function HeroCarousel({ children, compact = false }) {
    const firstSlide = compact ? 2 : 0;
    const [active, setActive] = useState(firstSlide);
    const [paused, setPaused] = useState(false);
    const [focused, setFocused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(true);
    const [visible, setVisible] = useState(true);
    const [ready, setReady] = useState([firstSlide]);

    useEffect(() => {
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const syncMotion = () => setReducedMotion(preference.matches);
        const syncVisibility = () => setVisible(!document.hidden);
        syncMotion();
        syncVisibility();
        preference.addEventListener('change', syncMotion);
        document.addEventListener('visibilitychange', syncVisibility);
        return () => {
            preference.removeEventListener('change', syncMotion);
            document.removeEventListener('visibilitychange', syncVisibility);
        };
    }, []);

    useEffect(() => {
        if (paused || focused || reducedMotion || !visible || ready.length < 2) return;
        const timer = window.setInterval(() => {
            setActive(current => ready[(ready.indexOf(current) + 1) % ready.length]);
        }, 8000);
        return () => window.clearInterval(timer);
    }, [paused, focused, reducedMotion, visible, ready]);

    return (
        <div className={compact
            ? 'relative isolate z-20 mx-3 mb-4 mt-3 overflow-hidden rounded-3xl border-2 border-gray-200 bg-slate-900 shadow-[0_5px_0_0_#e5e7eb] min-[380px]:mx-4 sm:mx-6 dark:border-gray-800 dark:shadow-[0_5px_0_0_#111827]'
            : 'relative mx-auto mt-5 flex min-h-[300px] w-[calc(100%-1.5rem)] max-w-7xl items-center justify-center overflow-hidden rounded-3xl border border-gray-200 bg-slate-900 py-14 sm:w-[calc(100%-3rem)] lg:w-[calc(100%-4rem)] dark:border-gray-800'}
            onFocusCapture={() => setFocused(true)}
            onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                {heroSlides.map((slide, index) => (
                    <img key={slide.src} src={slide.src} alt="" loading={index === firstSlide ? 'eager' : 'lazy'}
                        fetchpriority={index === firstSlide ? 'high' : 'low'} decoding="async"
                        onLoad={() => setReady(current => current.includes(index) ? current : [...current, index].sort())}
                        onError={() => { setReady(current => current.filter(item => item !== index)); setActive(current => current === index ? 0 : current); }}
                        className={`absolute inset-0 h-full w-full object-cover object-[center_35%] transition-opacity duration-1000 motion-reduce:transition-none ${active === index ? 'opacity-100' : 'opacity-0'}`} />
                ))}
                {compact && <div className="absolute inset-0 bg-slate-950/60" />}
            </div>
            {children}
            <details className={`absolute z-20 text-xs text-gray-700 dark:text-gray-200 ${compact ? 'right-3 top-2 min-[380px]:right-4 sm:right-6' : 'bottom-4 left-4 sm:left-6'}`}>
                <summary className={`cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${compact ? 'flex size-11 list-none items-center justify-center rounded-xl text-white focus-visible:ring-white [&::-webkit-details-marker]:hidden' : 'rounded-2xl border-2 border-gray-200 bg-white/95 px-3.5 py-2 font-extrabold text-gray-800 shadow-[0_3px_0_0_#d1d5db] focus-visible:ring-blue-600 dark:border-gray-700 dark:bg-gray-900/95 dark:text-gray-100 dark:shadow-[0_3px_0_0_#111827]'}`}>
                    {compact ? <><InfoOutlinedIcon fontSize="small" aria-hidden="true" /><span className="sr-only">Kredit foto</span></> : 'Kredit foto'}
                </summary>
                <div className={`absolute w-64 rounded-2xl border-2 border-gray-200 bg-white p-3 leading-relaxed shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] ${compact ? 'right-0 top-full' : 'bottom-full mb-2'}`}>
                    Kiyomizu-dera: <a className="underline" href="https://commons.wikimedia.org/wiki/File:JAP_Kyoto_Kiyomizu-dera.jpg" target="_blank" rel="noopener noreferrer">Grueslayer @Wikipedia</a>, <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Foto diperkecil dan ditampilkan dengan crop serta overlay.
                    <br />Arashiyama: Erol Ahmed, CC0.
                </div>
            </details>
            {compact && !reducedMotion && <button type="button" aria-label={paused ? 'Putar pergantian latar' : 'Jeda pergantian latar'}
                onClick={() => setPaused(current => !current)}
                className="absolute right-14 top-2 z-20 inline-flex size-11 items-center justify-center rounded-xl text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:bg-black/30 min-[380px]:right-[60px] sm:right-[68px]">
                {paused ? <PlayArrowIcon fontSize="small" aria-hidden="true" /> : <PauseIcon fontSize="small" aria-hidden="true" />}
            </button>}
            {!compact && <div role="group" aria-label="Pilihan latar Jepang" className="absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-2xl border-2 border-gray-200 bg-white/95 px-2 shadow-[0_3px_0_0_#d1d5db] sm:right-6 dark:border-gray-700 dark:bg-gray-900/95 dark:shadow-[0_3px_0_0_#111827]">
                {heroSlides.map((slide, index) => (
                    <button key={slide.src} type="button" disabled={!ready.includes(index)}
                        aria-label={`Tampilkan ${slide.label}`} aria-pressed={active === index}
                        onClick={() => { setActive(index); setPaused(true); }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-30">
                        <span className={`h-2.5 w-2.5 rounded-full ${active === index ? 'bg-[#58CC02]' : 'bg-gray-300 dark:bg-gray-600'}`} />
                    </button>
                ))}
                {!reducedMotion && <button type="button" aria-label={paused ? 'Putar pergantian latar' : 'Jeda pergantian latar'}
                    onClick={() => setPaused(current => !current)}
                    className="min-h-10 rounded-xl px-3 text-xs font-extrabold text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-gray-200">
                    {paused ? 'Putar' : 'Jeda'}
                </button>}
            </div>}
        </div>
    );
}

function SectionHeader({ eyebrow, title, actionHref, actionLabel }) {
    return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 lg:mb-5 lg:items-end lg:gap-3">
            <div className="min-w-0">
                {eyebrow && (
                    <p className="mb-1 text-[11px] font-black uppercase tracking-widest text-[#46A302] dark:text-[#7ce030]">
                        {eyebrow}
                    </p>
                )}
                <h2 className="text-lg font-black tracking-tight text-gray-900 [overflow-wrap:anywhere] dark:text-white lg:text-2xl">{title}</h2>
            </div>
            {actionHref && (
                <Link href={actionHref} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-extrabold text-sky-600 transition hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300">
                    {actionLabel}
                    <ArrowRightAltIcon sx={{ fontSize: 20 }} />
                </Link>
            )}
        </div>
    );
}

const panel = 'min-w-0 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900';
const titleStyle = 'text-base font-bold tracking-tight text-gray-900 dark:text-gray-100';
const muted = 'text-sm leading-relaxed text-gray-600 dark:text-gray-300';
const textLink = 'inline-flex min-h-11 items-center gap-1 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-300';

function DailyGoalCard({ goal }) {
    const target = Number(goal.xp_target || 30);
    return (
        <section className={panel + ' md:col-span-2 xl:col-span-1'}>
            <h3 className={titleStyle}>Target hari ini</h3>
            <div className="mt-3 flex items-baseline gap-2 tabular-nums text-gray-900 dark:text-white">
                <strong className="text-3xl tracking-tight">{goal.xp_earned || 0}</strong>
                <span className={muted}>dari {target} XP</span>
            </div>
            <div className="my-3 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div className="h-full rounded-full bg-amber-400" style={{ width: Math.min(100, goal.xp_progress || 0) + '%' }} />
            </div>
            <p className={muted}>
                {goal.completed ? 'Target tercapai hari ini!' : goal.sessions_done ? 'Sesi latihan selesai' : '0 dari 1 sesi latihan selesai'}
            </p>
        </section>
    );
}

function Roadmap({ programs, previews }) {
    if (!programs.length) {
        if (!previews.length) return null;
        return (
            <section className={panel}>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Pratinjau program</h2>
                <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
                    {previews.map(item => (
                        <li key={item.slug}>
                            <Link href={route('public.classes.show', item.slug)} className="group flex items-center gap-4 py-3">
                                <img src={item.thumbnail_url || '/images/study_desk_anime.svg'} alt="" loading="lazy" className="size-14 rounded-xl object-cover" />
                                <div className="min-w-0 flex-1">
                                    <h3 className={titleStyle + ' break-words group-hover:underline'}>{item.title}</h3>
                                    <p className={muted}>{[item.level, item.weeks + ' minggu'].filter(Boolean).join(' / ')}</p>
                                </div>
                                <ArrowRightAltIcon aria-hidden="true" className="text-emerald-600" />
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        );
    }

    return (
        <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-x-3">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Roadmap pembelajaran</h2>
                {programs.length > 3 && <Link className={textLink} href={route('user.kelas.index')}>Semua kelas</Link>}
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {programs.slice(0, 3).map((program, programIndex) => {
                    const steps = program.roadmap_steps || [];
                    const completed = steps.filter(step => step.done).length;
                    const current = program.step_unit === 'Hari'
                        ? program.next_module?.current_day?.number
                        : program.next_module?.week_number;
                    return (
                        <article key={program.id} className="py-4 last:pb-0">
                            <div className="flex items-center justify-between gap-4">
                                <h3 className={titleStyle + ' break-words'}>{program.title}</h3>
                                {program.next_module && (
                                    <span className="shrink-0 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{program.progress}%</span>
                                )}
                            </div>
                            {program.next_module ? (
                                <>
                                    <ol className="my-3 flex flex-wrap gap-1.5" aria-label={'Progres ' + program.title}>
                                        {steps.map((step, index) => {
                                            const active = !step.done && current === step.number;
                                            const label = program.step_unit + ' ' + step.number;
                                            return (
                                                <li key={index} title={label} aria-current={active ? 'step' : undefined}
                                                    className={'grid size-8 place-items-center rounded-full text-xs font-bold ' + (
                                                        step.done ? 'bg-emerald-600 text-white'
                                                            : active ? 'border-2 border-emerald-600 text-emerald-800 dark:text-emerald-300'
                                                                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-300'
                                                    )}>
                                                    <span className="sr-only">{label}{step.done ? ' selesai' : ''}</span>
                                                    <span aria-hidden="true">{step.done ? '\u2713' : step.number}</span>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                                        <span className={muted}>{completed} dari {steps.length} {program.step_unit?.toLowerCase()} selesai</span>
                                        {programIndex > 0 && <Link className={textLink} href={program.roadmap_url}>Lihat roadmap <ArrowRightAltIcon fontSize="small" /></Link>}
                                    </div>
                                </>
                            ) : (
                                <p className={muted}>{program.waiting_for_kloter ? 'Menunggu jadwal kloter' : 'Materi belum tersedia'}</p>
                            )}
                        </article>
                    );
                })}
            </div>
        </section>
    );
}

function learningFocus(program, state) {
    const classes = route('user.kelas.index');
    if (!program) {
        const messages = {
            upcoming: ['Jadwal kelas', 'Kelas akan segera dimulai', 'Cek jadwal kloter dan detail kelasmu.', 'Lihat Jadwal'],
            expired: ['Langganan', 'Lanjutkan perjalanan belajarmu', 'Lihat pilihan perpanjangan atau gunakan Access Key di Kelas Saya.', 'Lihat Pilihan Akses'],
            unavailable: ['Status kelas', 'Kelas belum tersedia', 'Periksa informasi kelas atau hubungi admin.', 'Lihat Kelas Saya'],
            inactive: ['Status kelas', 'Akses kelas tidak aktif', 'Cek pilihan akses untuk kembali belajar.', 'Lihat Kelas Saya'],
            active: ['Kelas saya', 'Belum ada materi tersedia', 'Cek ketersediaan materi kelasmu.', 'Lihat Kelas Saya'],
        };
        const [label, title, detail, action] = messages[state] ||
            ['Mulai belajar', 'Pilih kelas pertamamu', 'Temukan program yang sesuai dengan tujuan belajarmu.', 'Jelajahi Kelas'];
        return { label, title, detail, action, href: classes };
    }
    if (program.waiting_for_kloter) {
        return { label: 'Menunggu kloter', detail: 'Materi dibuka mengikuti jadwal kelas.', action: 'Lihat Jadwal', href: classes };
    }
    if (!program.next_module) {
        return { label: 'Kelas saya', detail: 'Materi kelas ini belum tersedia.', action: 'Lihat Kelas Saya', href: classes };
    }
    if (program.finished && program.is_trial) {
        return {
            label: 'Uji coba selesai',
            detail: program.has_package ? 'Materi uji coba tetap bisa diulang.' : 'Paket belum tersedia. Materi uji coba tetap bisa diulang.',
            action: program.has_package ? 'Lihat Paket' : 'Gunakan Access Key',
            href: program.has_package ? route('public.classes.show', program.slug) + '#pilihan-akses' : route('profile.edit', { tab: 'accessKey' }),
        };
    }
    if (program.finished) {
        return { label: 'Kelas selesai', detail: 'Selamat! Kamu sudah menyelesaikan seluruh modul.', action: 'Ulangi Materi', href: program.roadmap_url };
    }
    const module = program.next_module;
    const day = module.current_day;
    const topic = day ? (day.title || '').replace(/^Hari\s+\d+\s*[-:]*\s*/i, '') : module.title;
    const detail = ['Minggu ' + module.week_number, day && 'Hari ' + day.number, topic].filter(Boolean).join(' / ');
    return {
        label: program.is_trial ? 'Uji coba aktif' : program.is_lifetime ? 'Akses permanen' : 'Belajar hari ini',
        detail, action: 'Lanjutkan Belajar', href: program.roadmap_url,
    };
}

export default function BerandaUser({
    user = {},
    activePopup = null,
    trialOffers = [],
    recentProgress = [],
    learningDashboard = { programs: [], resources: [] },
    rewardHistory = [],
    news = [],
    dashboardMixedQuiz = { available: false, program_count: 0, programs: [], start_url: '', target_count: 10, xp_reward: 30 },
    dailyGoal = {},
    weakspotSummary = { has_weakspot: false, count: 0, url: '' },
    liveAlert = null,
}) {
    const [dismissedTrialOffer, setDismissedTrialOffer] = useState(false);
    const [selectedMixedProgramId, setSelectedMixedProgramId] = useState('');
    const showPhotoCarousel = useMediaQuery('(min-width: 1024px) and (hover: hover) and (pointer: fine)');

    const authUser = usePage().props.auth?.user || {};
    const accessStatus = authUser.access_status || user.access_status || {};
    const isPremium = Boolean(accessStatus.is_premium);

    const ownedPrograms = learningDashboard?.programs || [];
    const recentActivities = recentProgress.length > 0 ? recentProgress.slice(0, 4) : rewardHistory.slice(0, 4);
    const primary = ownedPrograms.find(program => program.id === learningDashboard.primary_id) || ownedPrograms[0];
    const previews = learningDashboard.previews || [];
    const roadmaps = primary ? [primary, ...ownedPrograms.filter(program => program !== primary)] : [];
    const showRoadmap = Boolean(primary?.next_module || roadmaps.length > 1 || previews.length);
    const ready = ownedPrograms.filter(program => program.next_module && !(program.is_trial && program.finished));
    const quizPrograms = (dashboardMixedQuiz.programs || []).filter(item => ready.some(program => program.id === item.id));
    const showQuiz = dashboardMixedQuiz.available && quizPrograms.length > 0;
    const showReview = showQuiz && weakspotSummary?.has_weakspot;
    const selectedProgram = quizPrograms.find(item => String(item.id) === selectedMixedProgramId);
    const greeting = primary ? 'Selamat datang kembali' : 'Selamat datang di TOKU-UP';
    const showOffer = trialOffers.length > 0 && !dismissedTrialOffer;
    const showAccessDetail = accessStatus.detail && ['active', 'expired', 'upcoming'].includes(accessStatus.state);
    const focus = learningFocus(primary, accessStatus.state);
    const shortcuts = (learningDashboard.resources || []).filter(item =>
        item.available && item.href && ['presentasi', 'kosakata', 'kuis'].includes(item.category)
    );

    const handleStartMixedQuiz = () => {
        const program = quizPrograms.length === 1 ? quizPrograms[0] : selectedProgram;
        router.visit(route('user.kuis-campuran.dashboard', program ? { program_id: program.id } : {}));
    };

    return (
        <AuthenticatedLayout header={false}>
            <Head title="Beranda Utama" />

            <div className="relative min-h-screen w-full overflow-x-clip bg-[#f7f9f8] pb-16 font-sans transition-colors duration-300 dark:bg-gray-950">
                {!showPhotoCarousel && <HeroCarousel compact><header className="relative mx-auto max-w-7xl px-4 pb-4 pt-4 text-white sm:px-6">
                    <h1 className="pr-24 text-xl font-black tracking-tight">{greeting}!</h1>
                    <dl className="mt-3 grid grid-cols-3 divide-x divide-white/25 border-y border-white/25 py-2.5">
                        <div className="min-w-0 pr-2">
                            <dt className="text-xs font-bold text-white/85">Lv.{user.level || 1}</dt>
                            <dd className="text-sm font-black tabular-nums [overflow-wrap:anywhere]">{user.xp || 0} XP</dd>
                        </div>
                        <div className="min-w-0 px-2.5">
                            <dt className="flex items-center gap-1 text-xs font-bold text-white/85"><HitodamaIcon className="size-3 shrink-0 text-orange-300" aria-hidden="true" /> Streak</dt>
                            <dd className="text-sm font-black tabular-nums [overflow-wrap:anywhere]">{user.streak_count || 0} hari</dd>
                        </div>
                        <div className="min-w-0 pl-2.5">
                            <dt className="text-xs font-bold text-white/85">Akses</dt>
                            <dd className={`text-sm font-black ${isPremium ? 'text-amber-300' : ''}`}>{accessStatus.label}</dd>
                        </div>
                    </dl>
                    {showAccessDetail && (
                        <p className="mt-2 text-xs font-semibold text-white/90">{accessStatus.detail}</p>
                    )}
                </header></HeroCarousel>}

                {showPhotoCarousel && <HeroCarousel>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/45 to-slate-950/60" />

                    <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
                        <h1 className="mb-5 max-w-4xl break-words text-3xl font-black tracking-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.55)] lg:text-4xl">
                            {greeting}{user.username ? ', ' + user.username : ''}!
                        </h1>
                        <div className="flex flex-wrap items-center justify-center divide-x divide-gray-200 rounded-2xl bg-white/95 py-1 shadow-sm dark:divide-gray-700 dark:bg-gray-900/95">
                            <div className="flex items-center gap-2 px-5 py-2">
                                <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                    Lv.{user.level || 1}
                                </span>
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">XP</span>
                                <span className="text-sm font-black text-gray-900 dark:text-white">{user.xp || 0}</span>
                            </div>
                            <div className="flex items-center gap-2 px-5 py-2">
                                <HitodamaIcon className="h-4 w-4 text-orange-500" />
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">Streak</span>
                                <span className="text-sm font-black text-gray-900 dark:text-white">{user.streak_count || 0} Hari</span>
                            </div>
                            <div className="flex items-center gap-2 px-5 py-2">
                                {isPremium ? <KabutoIcon className="h-4 w-4 text-amber-500" /> : <ScrollIcon className="h-4 w-4 text-gray-500" />}
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">Akses</span>
                                <span className={`text-sm font-black ${isPremium ? 'text-amber-600 dark:text-amber-300' : 'text-gray-900 dark:text-white'}`}>{accessStatus.label}</span>
                            </div>
                        </div>

                        {showAccessDetail && (
                            <div className="mt-3 rounded-lg bg-slate-950/50 px-3 py-1 text-sm font-medium text-white">
                                {accessStatus.detail}
                            </div>
                        )}
                    </div>
                </HeroCarousel>}

                <div className="relative z-10 mx-auto mt-5 max-w-7xl space-y-4 px-3 min-[380px]:px-4 sm:px-6 lg:mt-7 lg:space-y-7 lg:px-8">
                    {liveAlert && (
                        <aside aria-label="Pengingat Sesi Live" className={`overflow-hidden rounded-3xl border-2 p-4 transition lg:p-6 ${
                            liveAlert.is_live
                                ? 'border-emerald-400 bg-emerald-950 text-white shadow-[0_6px_0_0_#065f46]'
                                : 'border-amber-400/60 bg-slate-900 text-white shadow-[0_6px_0_0_#1e293b]'
                        }`}>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:gap-4">
                                <div className="flex min-w-0 items-start gap-3 lg:gap-4">
                                    <div className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl lg:size-12 ${
                                        liveAlert.is_live ? 'bg-[#58CC02] text-white' : 'bg-amber-400 text-amber-950'
                                    }`}>
                                        <VideoCameraFrontIcon sx={{ fontSize: 26 }} />
                                    </div>
                                    <div className="min-w-0 [overflow-wrap:anywhere]">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider ${
                                                liveAlert.is_live ? 'bg-[#58CC02] text-white' : 'bg-amber-400 text-slate-950'
                                            }`}>
                                                {liveAlert.is_live ? (
                                                    <>
                                                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                                        Sedang Berlangsung
                                                    </>
                                                ) : (
                                                    <>
                                                        <AccessTimeIcon sx={{ fontSize: 13 }} />
                                                        Hari Ini {liveAlert.time_formatted}
                                                    </>
                                                )}
                                            </span>
                                            <span className="text-xs font-bold text-slate-300">
                                                {liveAlert.program_title} • {liveAlert.kloter_name}
                                            </span>
                                        </div>
                                        <h3 className="mt-1 text-base font-black text-white sm:text-lg">
                                            {liveAlert.topic}
                                        </h3>
                                        <p className="mt-0.5 text-xs font-semibold text-slate-300">
                                            {liveAlert.mentor_name ? `Bersama Sensei ${liveAlert.mentor_name}` : 'Sesi Bimbingan Mentor'}
                                            {liveAlert.starts_in_minutes !== null && liveAlert.starts_in_minutes > 0
                                                ? ` · Dimulai dalam ${liveAlert.starts_in_minutes} menit`
                                                : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2.5 sm:self-center">
                                    <Link
                                        href={liveAlert.join_url}
                                        className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-wide transition active:translate-y-[2px] active:shadow-none ${
                                            liveAlert.is_live
                                                ? 'bg-[#58CC02] text-white shadow-[0_4px_0_0_#46A302] hover:bg-[#4ec002]'
                                                : 'border-2 border-gray-200 bg-white text-slate-950 shadow-[0_4px_0_0_#cbd5e1] hover:bg-slate-100'
                                        }`}
                                    >
                                        <PlayArrowIcon sx={{ fontSize: 16 }} />
                                        {liveAlert.is_live ? 'Masuk Sekarang' : 'Ruang Tunggu'}
                                    </Link>
                                </div>
                            </div>
                        </aside>
                    )}
                    <section data-tour="beranda-continue" className="flex flex-col gap-4 rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-gray-900 sm:flex-row sm:items-center lg:p-7">
                        <img src={primary?.thumbnail_url || "/images/study_desk_anime.svg"} alt="" onError={event => event.currentTarget.classList.add('sm:!hidden')} className="hidden size-24 shrink-0 rounded-2xl object-cover sm:block" />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{focus.label}</p>
                            <h2 className="mt-1 break-words text-xl font-black text-gray-900 dark:text-white lg:text-2xl">{primary?.title || focus.title}</h2>
                            <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">{focus.detail}</p>
                            {shortcuts.length > 0 && (
                                <div className="flex flex-wrap gap-x-5">
                                    {shortcuts.map(item => <Link key={item.category} href={item.href} className="inline-flex min-h-11 items-center text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-300">{item.title}</Link>)}
                                </div>
                            )}
                        </div>
                        <div className="flex shrink-0 flex-col gap-2">
                            <Link href={focus.href} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 text-sm font-black text-white shadow-[0_3px_0_0_#065f46] hover:bg-emerald-800">
                                {focus.action} <ArrowRightAltIcon aria-hidden="true" />
                            </Link>
                            {primary?.is_trial && primary.finished && primary.next_module && (
                                <Link href={primary.roadmap_url} className="inline-flex min-h-11 items-center justify-center text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-300">Ulangi materi</Link>
                            )}
                        </div>
                    </section>

                    <section aria-labelledby="practice-title">
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <h2 id="practice-title" className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">Latihan hari ini</h2>
                            <Link className={textLink} href={route('user.leaderboard')}>Peringkat <ArrowRightAltIcon fontSize="small" /></Link>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            <section data-tour="beranda-mixed-quiz" className={panel + ' flex flex-col'}>
                                <h3 className={titleStyle}>Kuis campuran harian</h3>
                                <p className="mb-2 mt-3 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                                    Maks. {dashboardMixedQuiz.target_count || 10} soal &middot; hingga {dashboardMixedQuiz.xp_reward || 30} XP
                                </p>
                                <p className={muted}>Kosakata, tata bahasa, dan pemahaman bacaan.</p>
                                {showQuiz ? (
                                    <div className="mt-auto space-y-3 pt-4">
                                        {quizPrograms.length > 1 && (
                                            <label className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-gray-200 bg-gray-50 px-3 text-xs font-extrabold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                                <span className="shrink-0 text-gray-500 dark:text-gray-400">Kelas:</span>
                                                <select
                                                    value={selectedProgram?.id ?? ''}
                                                    onChange={(event) => setSelectedMixedProgramId(event.target.value)}
                                                    className="min-h-10 min-w-0 w-full cursor-pointer truncate border-0 bg-transparent py-0 pr-6 text-xs font-extrabold text-gray-900 focus-visible:outline-none focus-visible:ring-0 dark:text-white"
                                                >
                                                    <option value="" className="text-gray-900">Semua kelas yang tersedia</option>
                                                    {quizPrograms.map((program) => (
                                                        <option key={program.id} value={program.id} className="text-gray-900">
                                                            {program.title}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}
                                        <button type="button" onClick={handleStartMixedQuiz} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800">
                                            Mulai Kuis Campuran <ArrowRightAltIcon aria-hidden="true" />
                                        </button>
                                    </div>
                                ) : (
                                    <p className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-gray-500 dark:text-gray-400">
                                        <LockOutlinedIcon fontSize="small" />
                                        {ready.length ? 'Belum ada kuis yang terbuka' : 'Tersedia saat kuis kelas terbuka'}
                                    </p>
                                )}
                            </section>
                            <section data-tour="beranda-weakspot" className={panel + ' flex flex-col'}>
                                <h3 className={titleStyle}>Pemulihan titik lemah</h3>
                                {showReview ? (
                                    <>
                                        <p className="mb-2 mt-3 text-sm font-bold text-amber-800 dark:text-amber-300">{weakspotSummary.count} soal untuk diulang</p>
                                        <p className={muted}>Latih kembali soal yang pernah kamu jawab salah.</p>
                                        <div className="mt-auto pt-4">
                                            <Link href={weakspotSummary.url} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-amber-300 px-4 text-sm font-bold text-amber-900 hover:bg-amber-50 dark:text-amber-200 dark:hover:bg-amber-950">Ulangi soal</Link>
                                        </div>
                                    </>
                                ) : (
                                    <p className={muted + ' mt-3'}>
                                        {showQuiz ? 'Belum ada soal yang perlu diulang dari kuis yang tersedia.' : 'Setelah mengerjakan kuis, kamu bisa mengulang soal yang salah di sini.'}
                                    </p>
                                )}
                            </section>
                            <DailyGoalCard goal={dailyGoal} />
                        </div>
                    </section>

                    {(showRoadmap || recentActivities.length > 0) && (
                        <div className={showRoadmap && recentActivities.length ? 'grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'space-y-4'}>
                            {showRoadmap && <Roadmap programs={roadmaps} previews={previews} />}
                            {recentActivities.length > 0 && (
                                <section className={panel}>
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Aktivitas terbaru</h2>
                                        <Link href={route('user.progress')} className={textLink}>Detail</Link>
                                    </div>
                                    <div className="overflow-hidden rounded-2xl border-2 border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950/80">
                                        <div className="divide-y-2 divide-gray-100 dark:divide-gray-800">
                                            {recentActivities.map((activity, index) => (
                                                <div key={activity.id || index} className="flex items-center justify-between gap-2 px-3 py-3 transition sm:px-4 lg:hover:bg-gray-50 lg:dark:hover:bg-gray-900">
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                                                            {activity.source_type === 'quiz' ? <QuizIcon sx={{ fontSize: 17 }} /> : <AutoStoriesIcon sx={{ fontSize: 17 }} />}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-gray-900 dark:text-white">{activity.description || activity.module?.title || activity.title || activity.source_type || 'Aktivitas belajar'}</p>
                                                            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                                {activity.created_at
                                                                    ? new Date(activity.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                                                                    : 'Baru saja'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {activity.xp_amount !== undefined && (
                                                        <span className="shrink-0 rounded-full bg-[#58CC02]/15 px-2.5 py-0.5 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                            +{activity.xp_amount} XP
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </section>
                            )}
                        </div>
                    )}

                    {/* Berita Terkini Jepang (Bawah Penuh & Simetris) */}
                    <section className="min-w-0 rounded-3xl border-2 border-gray-200 bg-white p-4 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] lg:mt-7 lg:p-7">
                        <SectionHeader
                            eyebrow="Update"
                            title="Berita Terkini Jepang"
                            actionHref={route('user.news.index')}
                            actionLabel="Lihat semua berita"
                        />

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
                            {news && news.length > 0 ? news.slice(0, 4).map((item, index) => (
                                <Link
                                    href={route('user.news.show', item.slug || item.id)}
                                    key={item.id || index}
                                    className="group grid h-full min-w-0 grid-cols-[64px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white p-3 shadow-[0_4px_0_0_#e5e7eb] outline-none transition hover:border-sky-300 active:translate-y-[2px] active:shadow-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-800 dark:bg-gray-950 dark:shadow-[0_4px_0_0_#111827] dark:hover:border-sky-500/60 lg:flex lg:flex-col lg:items-stretch lg:gap-0 lg:p-0"
                                >
                                    <div className="size-16 overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800 lg:aspect-[16/9] lg:h-auto lg:w-full lg:rounded-none">
                                        {item.thumbnail_url || item.cover_url ? (
                                            <img src={item.thumbnail_url || item.cover_url} alt={item.cover_image_alt || item.title} className="h-full w-full object-cover transition-transform duration-500 lg:group-hover:scale-105" />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#58CC02]/15 to-gray-100 text-3xl font-black text-[#46A302]/40 dark:from-gray-800 dark:to-gray-900 dark:text-gray-700">
                                                JP
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex min-w-0 flex-grow flex-col lg:p-4">
                                        {item.is_pinned && (
                                            <div className="mb-1 lg:mb-2">
                                                <span className="rounded-lg bg-[#58CC02]/15 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                    <span className="lg:hidden">Disematkan</span><span className="hidden lg:inline">PIN Disematkan</span>
                                                </span>
                                            </div>
                                        )}
                                        <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-gray-400 lg:mb-2">
                                            <span className="rounded-full bg-sky-50 px-2 py-0.5 font-extrabold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">{item.category?.replaceAll('-', ' ') || 'platform'}</span>
                                            <AccessTimeIcon sx={{ fontSize: 14 }} />
                                            {item.published_at
                                                ? new Date(item.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                                                : 'TOKU-UP'}
                                        </div>
                                        <h3 className="line-clamp-2 text-sm font-black leading-snug text-gray-900 transition-colors [overflow-wrap:anywhere] dark:text-white lg:mb-2 lg:text-base lg:group-hover:text-sky-600 lg:dark:group-hover:text-sky-400">
                                            {item.title}
                                        </h3>
                                        <p className="mb-3 hidden flex-grow text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300 lg:line-clamp-2">
                                            {item.excerpt || (item.body ? `${item.body.replace(/<[^>]*>/g, '').substring(0, 100)}...` : 'Baca update terbaru dari TOKU-UP.')}
                                        </p>
                                        <div className="mt-auto hidden items-center gap-1 text-xs font-black text-sky-600 dark:text-sky-400 lg:flex">
                                            Baca selengkapnya
                                            <ArrowRightAltIcon sx={{ fontSize: 18 }} />
                                        </div>
                                    </div>
                                </Link>
                            )) : (
                                <p className="w-full text-sm font-semibold text-gray-600 md:col-span-4 dark:text-gray-300">Belum ada berita terbaru.</p>
                            )}
                        </div>
                    </section>
                </div>
            </div>
            {showOffer
                ? <TrialOffer offers={trialOffers} onDismiss={() => setDismissedTrialOffer(true)} />
                : <PromoPopup popup={activePopup} />}
        </AuthenticatedLayout>
    );
}
