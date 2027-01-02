import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import TrialOffer from '@/Components/Features/Onboarding/TrialOffer';
import PromoPopup from '@/Components/Marketing/PromoPopup';
import { HitodamaIcon, KabutoIcon, ScrollIcon } from '@/Components/UI/JapaneseIcons';
import '../../../../css/beranda.css';
import MountFujiBg from '../../../../Images/Mount-Fuji-New.jpg';

import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PauseIcon from '@mui/icons-material/Pause';
import QuizIcon from '@mui/icons-material/Quiz';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SchoolIcon from '@mui/icons-material/School';
import SlideshowIcon from '@mui/icons-material/Slideshow';
import TranslateIcon from '@mui/icons-material/Translate';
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
            ? 'relative isolate z-20 mx-3 mb-4 mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-slate-900 min-[380px]:mx-4 sm:mx-6 dark:border-gray-800'
            : 'relative mx-auto mt-5 flex min-h-[420px] w-[calc(100%-1.5rem)] max-w-7xl items-center justify-center overflow-hidden rounded-3xl border border-gray-200 bg-slate-900 py-14 sm:w-[calc(100%-3rem)] lg:w-[calc(100%-4rem)] dark:border-gray-800'}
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
                <summary className={`cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${compact ? 'flex size-11 list-none items-center justify-center rounded-xl text-white focus-visible:ring-white [&::-webkit-details-marker]:hidden' : 'rounded-2xl border border-gray-200 bg-white/95 px-3.5 py-2 font-extrabold text-gray-800 focus-visible:ring-blue-600 dark:border-gray-700 dark:bg-gray-900/95 dark:text-gray-100'}`}>
                    {compact ? <><InfoOutlinedIcon fontSize="small" aria-hidden="true" /><span className="sr-only">Kredit foto</span></> : 'Kredit foto'}
                </summary>
                <div className={`absolute w-64 rounded-2xl border border-gray-200 bg-white p-3 leading-relaxed dark:border-gray-700 dark:bg-gray-900 ${compact ? 'right-0 top-full' : 'bottom-full mb-2'}`}>
                    Kiyomizu-dera: <a className="underline" href="https://commons.wikimedia.org/wiki/File:JAP_Kyoto_Kiyomizu-dera.jpg" target="_blank" rel="noopener noreferrer">Grueslayer @Wikipedia</a>, <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Foto diperkecil dan ditampilkan dengan crop serta overlay.
                    <br />Arashiyama: Erol Ahmed, CC0.
                </div>
            </details>
            {compact && !reducedMotion && <button type="button" aria-label={paused ? 'Putar pergantian latar' : 'Jeda pergantian latar'}
                onClick={() => setPaused(current => !current)}
                className="absolute right-14 top-2 z-20 inline-flex size-11 items-center justify-center rounded-xl text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:bg-black/30 min-[380px]:right-[60px] sm:right-[68px]">
                {paused ? <PlayArrowIcon fontSize="small" aria-hidden="true" /> : <PauseIcon fontSize="small" aria-hidden="true" />}
            </button>}
            {!compact && <div role="group" aria-label="Pilihan latar Jepang" className="absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-2xl border border-gray-200 bg-white/95 px-2 sm:right-6 dark:border-gray-700 dark:bg-gray-900/95">
                {heroSlides.map((slide, index) => (
                    <button key={slide.src} type="button" disabled={!ready.includes(index)}
                        aria-label={`Tampilkan ${slide.label}`} aria-pressed={active === index}
                        onClick={() => { setActive(index); setPaused(true); }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-30">
                        <span className={`h-2.5 w-2.5 rounded-full ${active === index ? 'bg-[#15803d]' : 'bg-gray-300 dark:bg-gray-600'}`} />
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

function DailyGoalCard({ goal = {} }) {
    const xpTarget = Number(goal.xp_target || 30);
    const xpEarned = Number(goal.xp_earned || 0);
    const xpProgress = Math.min(100, Number(goal.xp_progress || 0));
    const sessionsCompleted = Number(goal.sessions_completed || 0);

    return (
        <aside className="min-w-0 rounded-3xl border-2 border-amber-200 bg-white p-4 shadow-[0_6px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(180,83,9,0.28)] lg:p-6">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-200 bg-amber-100 text-amber-600 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300">
                        <HitodamaIcon className="h-5 w-5" />
                    </span>
                    <div>
                        <p className="text-[11px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-300">Target Hari Ini</p>
                        <h3 className="text-base font-black tracking-tight text-gray-900 dark:text-white lg:text-lg">Capai {xpTarget} XP</h3>
                    </div>
                </div>
                <CheckCircleIcon className={goal.completed ? 'text-[#58CC02]' : 'text-amber-400/80'} />
            </div>
            <div className="mt-4 space-y-3">
                <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-gray-600 dark:text-gray-300">
                        <span>XP Terkumpul</span>
                        <span className="font-black text-gray-900 dark:text-white">{xpEarned} <span className="font-bold text-gray-400">/ {xpTarget} XP</span></span>
                    </div>
                    <div role="progressbar" aria-label="Target XP" aria-valuenow={xpProgress} className="h-4 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                        <div
                            className={`relative h-full rounded-full transition-all duration-500 ${goal.completed ? 'bg-[#58CC02]' : 'bg-amber-400'}`}
                            style={{ width: `${xpProgress}%` }}
                        >
                            {xpProgress > 0 && <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/40" />}
                        </div>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs font-extrabold text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200">
                    <span className="flex items-center gap-2">
                        <QuizIcon sx={{ fontSize: 17 }} className="text-amber-500" />
                        Sesi Latihan
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide ${goal.sessions_done ? 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]' : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                        {sessionsCompleted >= 1 ? 'Selesai' : '0/1 Sesi'}
                    </span>
                </div>
            </div>
            <p className="mt-3.5 text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400">
                {goal.completed ? 'Target tercapai. Sampai jumpa besok!' :
                    xpEarned < xpTarget ? `Kumpulkan ${xpTarget - xpEarned} XP lagi hari ini.` : 'Selesaikan satu sesi latihan untuk mencapai target.'}
            </p>
        </aside>
    );
}

function learningFocus(program, state, nextAction) {
    const classes = route('user.kelas.index');
    if (!program) {
        const messages = {
            upcoming: ['Menunggu jadwal kelas', 'Cek tanggal mulai dan informasi klotermu.', 'Lihat jadwal'],
            expired: ['Masa akses berakhir', 'Progresmu tetap tersimpan. Lihat pilihan akses untuk kembali belajar.', 'Lihat pilihan akses'],
            unavailable: ['Kelas belum tersedia', 'Periksa informasi kelas atau hubungi admin.', 'Lihat kelas saya'],
            inactive: ['Akses belum aktif', 'Periksa status kelasmu untuk melanjutkan.', 'Lihat kelas saya'],
            active: ['Materi belum tersedia', 'Periksa informasi kelasmu.', 'Lihat kelas saya'],
        };
        const [title, detail, action] = messages[state] ||
            ['Pilih kelas pertamamu', 'Temukan program yang sesuai dengan tujuan belajarmu.', 'Jelajahi kelas'];
        return { title, detail, action, href: classes };
    }
    const module = program.next_module;
    if (program.waiting_for_kloter || !module) {
        return {
            title: program.title, href: classes,
            detail: program.waiting_for_kloter ? 'Materi dibuka sesuai jadwal kloter.' : 'Materi kelas ini belum tersedia.',
            action: program.waiting_for_kloter ? 'Lihat jadwal' : 'Lihat kelas saya',
        };
    }
    if (program.is_trial && program.finished) {
        return {
            title: program.title, detail: program.has_package ? 'Uji coba selesai. Materi tetap bisa kamu ulangi.' : 'Uji coba selesai. Paket belum tersedia.',
            action: program.has_package ? 'Lihat paket' : 'Gunakan Access Key',
            href: program.has_package ? route('public.classes.show', program.slug) + '#pilihan-akses' : route('profile.edit', { tab: 'accessKey' }),
        };
    }
    if (program.finished) {
        return { title: program.title, detail: 'Seluruh modul sudah selesai.', action: 'Ulangi materi', href: program.roadmap_url };
    }
    return {
        title: module.title,
        detail: [program.title, 'Minggu ' + module.week_number, module.current_day && 'Hari ' + module.current_day.number].filter(Boolean).join(' · '),
        action: nextAction?.label || 'Lanjutkan belajar',
        href: nextAction?.href || program.roadmap_url,
    };
}

function ContinueCard({ focus, programs, totalModules }) {
    return (
        <section data-tour="beranda-continue" className="tu-panel flex flex-col gap-4 sm:flex-row sm:items-center">
            <img src="/images/study_desk_anime.svg" alt="" className="hidden size-24 shrink-0 rounded-2xl object-cover sm:block lg:hidden xl:block" />
            <div className="min-w-0 flex-1">
                <h2 className="tu-heading break-words">{focus.title}</h2>
                <p className="tu-muted mt-1">{focus.detail}</p>
                {programs.length > 0 && (
                    <p className="tu-accent mt-2 text-sm font-semibold">{programs.length} kelas &middot; {totalModules} modul</p>
                )}
            </div>
            <Link href={focus.href} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-7 py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none sm:max-w-[42%]">
                {focus.action} <ArrowRightAltIcon aria-hidden="true" fontSize="small" />
            </Link>
        </section>
    );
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
    lastCompletedQuiz = null,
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
    const nextAction = learningDashboard?.next_action || null;
    const totalModules = ownedPrograms.reduce((total, program) => total + Number(program.total_modules || 0), 0);
    const recentActivities = recentProgress.length > 0 ? recentProgress.slice(0, 4) : rewardHistory.slice(0, 4);
    const primary = ownedPrograms.find(item => item.id === learningDashboard?.primary_id) || ownedPrograms[0];
    const focus = learningFocus(primary, accessStatus.state, nextAction);
    const showDetail = accessStatus.detail && ['active', 'expired', 'upcoming'].includes(accessStatus.state);
    const ready = ownedPrograms.filter(item => item.next_module && !(item.is_trial && item.finished));
    const quizPrograms = (dashboardMixedQuiz?.programs || []).filter(item => ready.some(program => program.id === item.id));
    const canQuiz = dashboardMixedQuiz?.available && quizPrograms.length > 0;
    const canReview = canQuiz && weakspotSummary?.has_weakspot;
    const selected = quizPrograms.find(item => String(item.id) === selectedMixedProgramId);
    const resources = learningDashboard?.resources || [];
    const shortcut = (category, label, icon) => {
        const item = resources.find(resource => resource.category === category && resource.available && resource.href);
        const href = item?.href || (category === 'kuis' && ready.length ? lastCompletedQuiz?.url : null);
        return href && { label, icon, href };
    };
    const quickLinks = [
        focus.href !== route('user.kelas.index') && { label: 'Kelas Saya', href: route('user.kelas.index'), icon: SchoolIcon },
        { label: 'Kelas Live', href: route('user.live-classes.index'), icon: VideoCameraFrontIcon },
        shortcut('presentasi', 'Presentasi', SlideshowIcon),
        shortcut('kosakata', 'Kosakata', TranslateIcon),
        shortcut('kuis', 'Kuis', QuizIcon),
    ].filter(item => item && item.href !== focus.href);

    const handleStartMixedQuiz = () => {
        const program = quizPrograms.length === 1 ? quizPrograms[0] : selected;
        router.visit(route('user.kuis-campuran.dashboard', program ? { program_id: program.id } : {}));
    };

    const navigation = (
        <nav aria-label="Akses cepat" className={showPhotoCarousel ? 'mb-6 flex flex-wrap justify-center gap-2' : 'tu-shortcuts flex flex-wrap gap-2'}>
            {quickLinks.map(({ label, href, icon: Icon }, index) => (
                <Link key={label} href={href} className={showPhotoCarousel && index === 0 && primary ? 'tu-button tu-primary' : 'tu-button tu-secondary'}>
                    <Icon aria-hidden="true" sx={{ fontSize: 18 }} />{label}
                </Link>
            ))}
        </nav>
    );
    const continuation = <ContinueCard focus={focus} programs={ownedPrograms} totalModules={totalModules} />;

    return (
        <AuthenticatedLayout header={false}>
            <Head title="Beranda Utama" />

            <div className="tu-beranda relative min-h-screen w-full overflow-x-clip pb-16 font-sans transition-colors duration-300 dark:bg-gray-950">
                {!showPhotoCarousel && <HeroCarousel compact><header className="relative mx-auto max-w-7xl px-4 pb-4 pt-4 text-white sm:px-6">
                    <h1 className="pr-24 text-xl font-black tracking-tight">Beranda</h1>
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
                            <dd className={`text-xs font-bold [overflow-wrap:anywhere] ${isPremium ? 'text-amber-300' : ''}`}>{accessStatus.label || (isPremium ? 'Premium' : 'Gratis')}</dd>
                        </div>
                    </dl>
                    {showDetail && (
                        <p className="mt-2 text-xs font-semibold text-white/90">{accessStatus.detail}</p>
                    )}
                </header></HeroCarousel>}

                {showPhotoCarousel && <HeroCarousel>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-slate-950/50 to-slate-950/45" />

                    <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
                        <h1 className="mx-auto mb-6 w-full max-w-4xl text-center text-3xl font-extrabold leading-[1.15] tracking-tight text-white [text-shadow:0_3px_12px_rgba(0,0,0,0.45)] sm:text-4xl md:text-[2.75rem]">
                            Mau lanjut belajar apa hari ini?
                        </h1>
                        {navigation}
                        <div className="tu-stats">
                            <div>
                                <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                    Lv.{user.level || 1}
                                </span>
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">XP</span>
                                <span className="text-sm font-black text-gray-900 dark:text-white">{user.xp || 0}</span>
                            </div>
                            <div>
                                <HitodamaIcon className="h-4 w-4 text-orange-500" />
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">Streak</span>
                                <span className="text-sm font-black text-gray-900 dark:text-white">{user.streak_count || 0} Hari</span>
                            </div>
                            <div>
                                {isPremium ? <KabutoIcon className="h-4 w-4 text-amber-500" /> : <ScrollIcon className="h-4 w-4 text-gray-500" />}
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">Akses</span>
                                <span className={`text-sm font-bold ${isPremium ? 'text-amber-800 dark:text-amber-300' : 'text-gray-900 dark:text-white'}`}>{accessStatus.label || (isPremium ? 'Premium' : 'Gratis')}</span>
                            </div>
                        </div>
                        {showDetail && (
                            <div className="mt-3 rounded-xl bg-slate-950/50 px-4 py-1.5 text-sm font-medium text-white">
                                {accessStatus.detail}
                            </div>
                        )}
                    </div>
                </HeroCarousel>}

                <div className="relative z-10 mx-auto mt-5 max-w-7xl space-y-4 px-3 min-[380px]:px-4 sm:px-6 lg:mt-7 lg:space-y-5 lg:px-8">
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
                    <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-5">
                        <div className="min-w-0 space-y-4 lg:col-span-8 lg:space-y-5">
                            {!showPhotoCarousel && continuation}
                            {!showPhotoCarousel && navigation}

                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                <section data-tour="beranda-mixed-quiz" className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#58CC02]/45 bg-white p-4 shadow-[0_6px_0_0_#d9f99d] dark:border-[#58CC02]/40 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(88,204,2,0.18)] lg:p-6">
                                    <div className="relative z-10">
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                混合 Campuran
                                            </span>
                                            <span className="rounded-full bg-[#58CC02]/15 px-2.5 py-0.5 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                Hingga {dashboardMixedQuiz?.xp_reward || 30} XP
                                            </span>
                                        </div>
                                        <h2 className="text-lg font-black tracking-tight text-gray-900 dark:text-white lg:text-xl">
                                            Kuis Campuran Harian
                                        </h2>
                                        <p className="mt-2 text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300">
                                            Maksimal {dashboardMixedQuiz?.target_count || 10} soal dari materi yang sudah terbuka.
                                        </p>
                                        <div className="mb-5 mt-3.5 flex flex-wrap items-center gap-1.5 text-xs font-black">
                                            <span className="rounded-xl border border-pink-200 bg-pink-50 px-2.5 py-1 text-pink-700 dark:border-pink-800/60 dark:bg-pink-950/50 dark:text-pink-300">
                                                Kosakata
                                            </span>
                                            <span className="rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
                                                Bunpo
                                            </span>
                                            <span className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300">
                                                Dokkai
                                            </span>
                                        </div>
                                    </div>
                                    {canQuiz ? (
                                        <div className="mt-auto space-y-3">
                                            {quizPrograms.length > 1 && (
                                                <select
                                                    aria-label="Kelas untuk kuis campuran"
                                                    value={selected?.id ?? ''}
                                                    onChange={event => setSelectedMixedProgramId(event.target.value)}
                                                    className="tu-secondary min-h-11 w-full rounded-xl text-sm"
                                                >
                                                    <option value="">Semua kelas yang tersedia</option>
                                                    {quizPrograms.map(program => <option key={program.id} value={program.id}>{program.title}</option>)}
                                                </select>
                                            )}
                                            <button type="button" onClick={handleStartMixedQuiz} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-5 py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                                                Mulai kuis campuran <ArrowRightAltIcon aria-hidden="true" fontSize="small" />
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="tu-muted mt-auto flex items-center gap-2"><LockOutlinedIcon fontSize="small" />Belum ada kuis yang terbuka.</p>
                                    )}
                                </section>

                                <section data-tour="beranda-weakspot" className={`relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border-2 p-4 transition lg:p-6 ${
                                    canReview
                                        ? 'border-amber-300 bg-amber-50/75 text-gray-900 shadow-[0_6px_0_0_#fcd34d] dark:border-amber-700/60 dark:bg-amber-950/25 dark:text-white dark:shadow-[0_6px_0_0_rgba(180,83,9,0.28)]'
                                        : 'border-gray-200 bg-white text-gray-900 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:shadow-[0_6px_0_0_#111827]'
                                }`}>
                                    <div className="relative z-10">
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider ${
                                                canReview
                                                    ? 'border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                                            }`}>
                                                Pemulihan Materi
                                            </span>
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                                                canReview
                                                    ? 'bg-amber-400 text-amber-950'
                                                    : 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]'
                                            }`}>
                                                {canReview ? '+20 XP jika lulus' : (canQuiz ? 'Materi bersih' : 'Belum tersedia')}
                                            </span>
                                        </div>
                                        <h2 className="text-lg font-black tracking-tight lg:text-xl">
                                            Pemulihan Titik Lemah
                                        </h2>
                                    </div>
                                    {canReview ? (
                                        <>
                                            <p className="mt-2 text-sm font-medium leading-relaxed text-amber-950/80 dark:text-amber-100">Latih kembali soal yang pernah kamu jawab salah.</p>
                                            <div className="mb-5 mt-3 flex text-xs font-bold">
                                                <span className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white/80 px-2.5 py-1 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                                                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                                                    <span>{weakspotSummary.count} soal untuk diulang</span>
                                                </span>
                                            </div>
                                            <Link href={weakspotSummary.url} className="mt-auto inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-black uppercase tracking-wide text-amber-950 shadow-[0_5px_0_0_#d97706] transition hover:bg-amber-300 active:translate-y-[2px] active:shadow-none">Ulangi soal <ArrowRightAltIcon fontSize="small" /></Link>
                                        </>
                                    ) : (
                                        <>
                                            <p className="mb-4 mt-3 text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300">{canQuiz ? 'Belum ada soal yang perlu diulang dari kuis yang terbuka.' : 'Setelah mengerjakan kuis, kamu bisa melatih kembali soal yang salah di sini.'}</p>
                                            {recentActivities.length > 0 && <Link href="/user/review" className="tu-button tu-secondary mt-auto shadow-[0_4px_0_0_#e5e7eb] dark:shadow-[0_4px_0_0_#111827]">Riwayat soal <ArrowRightAltIcon fontSize="small" /></Link>}
                                        </>
                                    )}
                                </section>
                            </div>

                            {showPhotoCarousel && continuation}

                            {ownedPrograms.length > 0 && (
                                <section className="tu-panel">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h2 className="tu-heading">Roadmap kelas</h2>
                                        {ownedPrograms.length > 3 && <Link className="tu-link" href={route('user.kelas.index')}>Lihat semua kelas</Link>}
                                    </div>
                                    <div className="mt-4 space-y-4">
                                        {ownedPrograms.slice(0, 3).map(program => {
                                            const waiting = program.waiting_for_kloter;
                                            const status = waiting ? 'Menunggu kloter' : program.is_trial
                                                ? (program.finished ? 'Uji coba selesai' : 'Uji coba aktif')
                                                : program.is_lifetime ? 'Permanen' : 'Kelas aktif';
                                            const content = (
                                                <>
                                                    <div className="relative grid size-14 place-items-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-800 sm:size-20">
                                                        <SchoolIcon />
                                                        {program.thumbnail_url && <img src={program.thumbnail_url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" onError={event => event.currentTarget.hidden = true} />}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="tu-accent text-xs font-semibold"><span className="mr-2 inline-block rounded-full bg-[#58CC02]/15 px-2 py-1 font-bold">{status}</span>{program.total_modules} modul</p>
                                                        <h3 className="mt-1 break-words font-bold">{program.title}</h3>
                                                        {waiting ? <p className="tu-muted">Materi dibuka sesuai jadwal kloter.</p> : (
                                                            <>
                                                                <p className="tu-muted">{program.finished ? 'Materi selesai' : program.next_module ? `Minggu ${program.next_module.week_number} · ${program.next_module.title}` : 'Materi belum tersedia'}</p>
                                                                <div className="mt-2 flex items-center gap-3">
                                                                    <div className="tu-track flex-1"><div className="tu-fill" style={{ width: program.progress + '%' }} /></div>
                                                                    <span className="text-xs font-bold tabular-nums">{program.progress}%</span>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </>
                                            );
                                            return waiting ? <article key={program.id} className="tu-course">{content}</article> : (
                                                <Link key={program.id} href={program.roadmap_url} className="tu-course">
                                                    {content}
                                                    <span className="inline-flex items-center rounded-xl bg-[#58CC02] px-2 py-2 text-sm font-bold text-white shadow-[0_4px_0_0_#46A302] xl:px-4">
                                                        <span className="hidden xl:inline">{program.finished ? 'Ulangi materi' : 'Roadmap'}</span>
                                                        <ArrowRightAltIcon />
                                                    </span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}
                        </div>

                        <div className="min-w-0 space-y-4 lg:col-span-4 lg:space-y-5">
                            <DailyGoalCard goal={dailyGoal} />
                            {recentActivities.length > 0 && (
                                <section className="tu-panel">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h2 className="tu-heading">Aktivitas belajar</h2>
                                        <Link href={route('user.progress')} className="tu-link">Detail</Link>
                                    </div>
                                    <div className="tu-rows">
                                            {recentActivities.map((activity, index) => (
                                                <div key={activity.id || index} className="flex items-center justify-between gap-2 py-3">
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
                                </section>
                            )}
                            <Link href={route('user.leaderboard')} className="tu-button tu-secondary w-full">Lihat peringkat liga <ArrowRightAltIcon fontSize="small" /></Link>
                        </div>
                    </div>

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
            {trialOffers.length > 0 && !dismissedTrialOffer
                ? <TrialOffer offers={trialOffers} onDismiss={() => setDismissedTrialOffer(true)} />
                : <PromoPopup popup={activePopup} />}
        </AuthenticatedLayout>
    );
}
