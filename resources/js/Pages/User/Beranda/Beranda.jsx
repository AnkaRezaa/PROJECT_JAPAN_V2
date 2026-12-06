import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PromoPopup from '@/Components/Marketing/PromoPopup';
import { HitodamaIcon, KabutoIcon, ScrollIcon } from '@/Components/UI/JapaneseIcons';
import theme from '@/Components/theme/themes';
import MountFujiBg from '../../../../Images/Mount-Fuji-New.jpg';

import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PauseIcon from '@mui/icons-material/Pause';
import QuizIcon from '@mui/icons-material/Quiz';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SchoolIcon from '@mui/icons-material/School';
import SearchIcon from '@mui/icons-material/Search';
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
            ? 'relative isolate z-20 mx-3 mb-4 mt-3 overflow-hidden rounded-3xl border-2 border-gray-200 bg-slate-900 shadow-[0_5px_0_0_#e5e7eb] min-[380px]:mx-4 sm:mx-6 dark:border-gray-800 dark:shadow-[0_5px_0_0_#111827]'
            : 'relative mx-auto mt-5 flex min-h-[420px] w-[calc(100%-1.5rem)] max-w-7xl items-center justify-center overflow-hidden rounded-3xl border-2 border-gray-200 bg-slate-900 py-14 shadow-[0_8px_0_0_#e5e7eb] sm:w-[calc(100%-3rem)] lg:w-[calc(100%-4rem)] dark:border-gray-800 dark:shadow-[0_8px_0_0_#111827]'}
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
                    <div className="h-4 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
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
            <p className="mt-3.5 hidden text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400 lg:block">
                {goal.completed ? 'Target hari ini sudah tercapai! Pertahankan ritme belajarmu besok.' : 'Selesaikan satu sesi latihan kuis untuk menutup target harian.'}
            </p>

            <Link
                href={goal.quiz_url || route('user.kelas.index')}
                className={`mt-3.5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black uppercase tracking-wide transition active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                    goal.completed
                        ? 'bg-[#58CC02] text-white shadow-[0_5px_0_0_#46A302] hover:bg-[#4ec002]'
                        : 'bg-amber-400 text-amber-950 shadow-[0_5px_0_0_#d97706] hover:bg-amber-300'
                }`}
            >
                <PlayArrowIcon sx={{ fontSize: 19 }} />
                <span className="lg:hidden">{goal.completed ? 'Latihan tambahan' : 'Mulai kuis'}</span>
                <span className="hidden lg:inline">{goal.completed ? 'Latihan Tambahan (+5 XP)' : 'Mulai Kuis Campuran (+30 XP)'}</span>
            </Link>
        </aside>
    );
}

export default function BerandaUser({
    user = {},
    activePopup = null,
    recentProgress = [],
    learningDashboard = { programs: [], resources: [] },
    rewardHistory = [],
    news = [],
    activeSubscription = null,
    dashboardMixedQuiz = { available: false, program_count: 0, programs: [], start_url: '', target_count: 10, xp_reward: 30 },
    lastCompletedQuiz = null,
    dailyGoal = {},
    weakspotSummary = { has_weakspot: false, count: 0, url: '' },
    liveAlert = null,
}) {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
    const [selectedMixedProgramId, setSelectedMixedProgramId] = useState('');
    const showPhotoCarousel = useMediaQuery('(min-width: 1024px) and (hover: hover) and (pointer: fine)');

    const authUser = usePage().props.auth?.user || {};
    const accessStatus = authUser.access_status || user.access_status || {};
    const isPremium = user.subscription_status === 'premium' || accessStatus.is_premium;

    const ownedPrograms = learningDashboard?.programs || [];
    const activeLearning = learningDashboard?.next_module || null;
    const nextAction = learningDashboard?.next_action || null;
    const totalModules = ownedPrograms.reduce((total, program) => total + Number(program.total_modules || 0), 0);
    const recentActivities = recentProgress.length > 0 ? recentProgress.slice(0, 4) : rewardHistory.slice(0, 4);

    const resourceVisuals = {
        presentasi: { icon: SlideshowIcon, tone: 'from-brand-500 to-brand-700' },
        kosakata: { icon: TranslateIcon, tone: 'from-learning-500 to-learning-700' },
        kuis: { icon: QuizIcon, tone: 'from-achievement-400 to-amber-600' },
    };
    const resourceCards = (learningDashboard?.resources || []).map((item) => ({
        ...item,
        icon: resourceVisuals[item.category]?.icon || AutoStoriesIcon,
        tone: resourceVisuals[item.category]?.tone || theme.ctaBg,
    }));
    const visibleResourceCards = resourceCards.filter((item) => item.category !== 'flashcard');
    const resourceByCategory = Object.fromEntries(visibleResourceCards.map((item) => [item.category, item]));
    const quizShortcutUrl = resourceByCategory.kuis?.available && resourceByCategory.kuis?.href
        ? resourceByCategory.kuis.href
        : lastCompletedQuiz?.url || null;
    const quickLinks = [
        { label: 'Kelas Saya', href: activeLearning?.roadmap_url || route('user.kelas.index'), icon: SchoolIcon },
        { label: 'Kelas Live', href: route('user.live-classes.index'), icon: VideoCameraFrontIcon },
        resourceByCategory.presentasi?.available && resourceByCategory.presentasi?.href
            ? { label: 'Presentasi', href: resourceByCategory.presentasi.href, icon: SlideshowIcon }
            : null,
        resourceByCategory.kosakata?.available && resourceByCategory.kosakata?.href
            ? { label: 'Kosakata', href: resourceByCategory.kosakata.href, icon: TranslateIcon }
            : null,
        quizShortcutUrl ? { label: 'Kuis', href: quizShortcutUrl, icon: QuizIcon } : null,
    ].filter(Boolean);

    const searchResults = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        if (query.length < 2) return [];

        const items = [
            ...ownedPrograms.map((program) => ({
                id: `program-${program.id}`,
                type: 'Kelas',
                title: program.title,
                subtitle: program.waiting_for_kloter
                    ? 'Menunggu jadwal kloter'
                    : (program.next_module ? `Week ${program.next_module.week_number} - ${program.next_module.title}` : 'Roadmap kelas'),
                href: program.roadmap_url,
                icon: SchoolIcon,
                searchText: `${program.title} ${program.level || ''} ${program.next_module?.title || ''}`,
            })),
            ...(activeLearning ? [{
                id: `module-${activeLearning.id}`,
                type: 'Modul',
                title: activeLearning.title,
                subtitle: `${activeLearning.program_title} - Week ${activeLearning.week_number}`,
                href: activeLearning.roadmap_url,
                icon: AutoStoriesIcon,
                searchText: `${activeLearning.title} ${activeLearning.program_title} week ${activeLearning.week_number}`,
            }] : []),
            ...visibleResourceCards
                .filter((item) => item.available && item.href)
                .map((item) => ({
                    id: `resource-${item.category}`,
                    type: item.category === 'presentasi' ? 'PPT' : item.category.charAt(0).toUpperCase() + item.category.slice(1),
                    title: item.title,
                    subtitle: item.description,
                    href: item.href,
                    icon: item.icon,
                    searchText: `${item.category} ${item.title} ${item.description}`,
                })),
        ];

        return items
            .filter((item) => item.searchText.toLowerCase().includes(query))
            .filter((item, index, list) => list.findIndex((candidate) => candidate.href === item.href) === index)
            .slice(0, 6);
    }, [activeLearning, ownedPrograms, searchQuery, visibleResourceCards]);

    const isSearchReady = searchQuery.trim().length >= 2;

    const handleSearch = (event) => {
        event.preventDefault();

        const result = searchResults[activeSuggestionIndex] || searchResults[0];

        if (result) {
            router.visit(result.href);
        }
    };

    const handleStartMixedQuiz = () => {
        const query = selectedMixedProgramId ? { program_id: selectedMixedProgramId } : {};
        router.visit(route('user.kuis-campuran.dashboard', query));
    };

    return (
        <AuthenticatedLayout header={false}>
            <Head title="Beranda Utama" />

            <div className="relative min-h-screen w-full overflow-x-clip bg-[#f7f9f8] pb-16 font-sans transition-colors duration-300 dark:bg-gray-950">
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
                            <dd className={`text-sm font-black ${isPremium ? 'text-amber-300' : ''}`}>{isPremium ? 'Premium' : 'Gratis'}</dd>
                        </div>
                    </dl>
                    {isPremium && activeSubscription && (
                        <p className="mt-2 text-xs font-semibold text-white/90">Premium aktif sampai {new Date(activeSubscription.end_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    )}
                </header></HeroCarousel>}

                {showPhotoCarousel && <HeroCarousel>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/50 via-slate-950/40 to-slate-950/75" />

                    <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
                        <p className="mb-3 inline-flex rounded-full border-2 border-white/25 bg-black/35 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-white backdrop-blur-md">
                            Learning Hub
                        </p>
                        <h1 className="mx-auto mb-6 w-full max-w-4xl text-center text-3xl font-black leading-[1.12] tracking-tight text-white [text-shadow:0_3px_12px_rgba(0,0,0,0.45)] sm:text-4xl md:text-5xl">
                            Mau lanjut belajar apa hari ini?
                        </h1>

                        <nav aria-label="Akses cepat" className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
                            {quickLinks.map((item) => {
                                const Icon = item.icon;
                                const isPrimary = item.label === 'Kelas Saya';

                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 group inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm transition active:translate-y-[2px] active:shadow-none ${isPrimary
                                            ? 'border-[#46A302] bg-[#58CC02] px-5 font-black text-white shadow-[0_4px_0_0_#46A302] hover:bg-[#4ec002]'
                                            : 'border-gray-200 bg-white font-extrabold text-gray-800 shadow-[0_4px_0_0_#d1d5db] hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:shadow-[0_4px_0_0_#111827] dark:hover:border-sky-500/60 dark:hover:bg-gray-800'}`}
                                    >
                                        <Icon sx={{ fontSize: 18 }} />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>

                        {/* Stats Floating Pill Bar */}
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <div className="flex items-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-4 py-2 shadow-[0_4px_0_0_#d1d5db] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
                                <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                    Lv.{user.level || 1}
                                </span>
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">XP</span>
                                <span className="text-sm font-black text-gray-900 dark:text-white">{user.xp || 0}</span>
                            </div>
                            <div className="flex items-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-4 py-2 shadow-[0_4px_0_0_#d1d5db] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
                                <HitodamaIcon className="h-4 w-4 text-orange-500" />
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">Streak</span>
                                <span className="text-sm font-black text-gray-900 dark:text-white">{user.streak_count || 0} Hari</span>
                            </div>
                            <div className="flex items-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-4 py-2 shadow-[0_4px_0_0_#d1d5db] dark:border-gray-700 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
                                {isPremium ? <KabutoIcon className="h-4 w-4 text-amber-500" /> : <ScrollIcon className="h-4 w-4 text-gray-500" />}
                                <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">Akses</span>
                                <span className={`text-sm font-black ${isPremium ? 'text-amber-600 dark:text-amber-300' : 'text-gray-900 dark:text-white'}`}>{isPremium ? 'Premium' : 'Gratis'}</span>
                            </div>
                        </div>

                        {isPremium && activeSubscription && (
                            <div className="mt-4 rounded-full border-2 border-amber-300 bg-amber-50 px-4 py-1 text-xs font-black text-amber-800 shadow-[0_2px_0_0_#fcd34d] dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                Premium aktif sampai {new Date(activeSubscription.end_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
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
                    <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-7">
                        {/* Kolom Kiri: Jalur Belajar (lg:col-span-8) */}
                        <div className="min-w-0 space-y-4 lg:col-span-8 lg:space-y-7">
                            {!showPhotoCarousel && <section data-tour="beranda-continue" className="min-w-0 rounded-3xl border-2 border-gray-200 bg-white px-4 py-4 shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_5px_0_0_#111827]">
                                <p className="text-[11px] font-black uppercase tracking-widest text-[#46A302] dark:text-[#7ce030]">Lanjutkan Belajar</p>
                                <h2 className="mt-1 text-base font-black leading-snug text-gray-950 [overflow-wrap:anywhere] dark:text-white">
                                    {activeLearning?.title || 'Belum Ada Kelas Aktif'}
                                </h2>
                                <p className="mt-1 text-xs font-medium leading-relaxed text-gray-600 [overflow-wrap:anywhere] dark:text-gray-300">
                                    {activeLearning
                                        ? `${activeLearning.program_title} · Minggu ${activeLearning.week_number}${activeLearning.current_day ? ` · Hari ${activeLearning.current_day.number}` : ''}`
                                        : 'Pilih kelas untuk mulai belajar.'}
                                </p>
                                <Link href={nextAction?.href || activeLearning?.roadmap_url || route('user.kelas.index')}
                                    className="mt-3 inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-4 py-2 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                                    {activeLearning ? 'Lanjutkan' : 'Jelajahi Kelas'} <ArrowRightAltIcon aria-hidden="true" sx={{ fontSize: 18 }} />
                                </Link>
                            </section>}

                            {!showPhotoCarousel && <nav aria-label="Akses cepat" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {quickLinks.map(({ label, href, icon: Icon }) => (
                                    <Link key={label} href={href} className="flex min-h-11 min-w-0 items-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-3 py-2 text-xs font-extrabold text-gray-800 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 active:translate-y-[1px] active:shadow-none focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:shadow-[0_3px_0_0_#111827]">
                                        <Icon aria-hidden="true" className="shrink-0 text-[#46A302] dark:text-[#7ce030]" sx={{ fontSize: 18 }} />
                                        <span className="[overflow-wrap:anywhere]">{label}</span>
                                    </Link>
                                ))}
                            </nav>}
                            {/* 1. Hub Latihan Harian - Grid 2 Kolom: Kuis Campuran & Pemulihan Titik Lemah */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
                                {/* Kartu 1: Kuis Campuran Harian (10 Soal Komprehensif) */}
                                <section data-tour="beranda-mixed-quiz" className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#58CC02]/45 bg-white p-4 shadow-[0_6px_0_0_#d9f99d] dark:border-[#58CC02]/40 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(88,204,2,0.18)] lg:p-6">
                                    <div className="relative z-10">
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                混合 Campuran
                                            </span>
                                            <span className="rounded-full bg-[#58CC02]/15 px-2.5 py-0.5 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                +30 XP
                                            </span>
                                        </div>
                                        <h2 className="text-lg font-black tracking-tight text-gray-900 dark:text-white lg:text-xl">
                                            Kuis Campuran Harian
                                        </h2>
                                        <p className="mt-1 text-xs font-bold text-[#46A302] dark:text-[#7ce030] lg:hidden">10 soal · +30 XP</p>
                                        <p className="mt-1.5 hidden text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300 lg:block">
                                            10 soal pilihan dari seluruh materi yang sudah terbuka. Uji penguasaan Kosakata, Tata Bahasa, dan Wacana.
                                        </p>
                                        <div className="mt-3.5 hidden flex-wrap items-center gap-1.5 text-xs font-black lg:flex">
                                            <span className="rounded-xl border border-pink-200 bg-pink-50 px-2.5 py-1 text-pink-700 dark:border-pink-800/60 dark:bg-pink-950/50 dark:text-pink-300">
                                                4 Kosakata
                                            </span>
                                            <span className="rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
                                                3 Bunpo
                                            </span>
                                            <span className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300">
                                                3 Dokkai
                                            </span>
                                        </div>
                                    </div>
                                    <div className="relative z-10 mt-4 space-y-2.5 pt-1 lg:mt-5">
                                        {dashboardMixedQuiz?.programs?.length > 1 && (
                                            <label className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-gray-200 bg-gray-50 px-3 text-xs font-extrabold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                                <span className="shrink-0 text-gray-500 dark:text-gray-400">Kelas:</span>
                                                <select
                                                    value={selectedMixedProgramId}
                                                    onChange={(event) => setSelectedMixedProgramId(event.target.value)}
                                                    className="min-h-10 min-w-0 w-full cursor-pointer truncate border-0 bg-transparent py-0 pr-6 text-xs font-extrabold text-gray-900 focus-visible:outline-none focus-visible:ring-0 dark:text-white"
                                                >
                                                    <option value="" className="text-gray-900">Semua Kelas Aktif</option>
                                                    {dashboardMixedQuiz.programs.map((program) => (
                                                        <option key={program.id} value={program.id} className="text-gray-900">
                                                            {program.title}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                        )}

                                        {dashboardMixedQuiz?.available ? (
                                            <button
                                                type="button"
                                                onClick={handleStartMixedQuiz}
                                                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-5 py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                            >
                                                <span className="lg:hidden">Mulai Kuis</span><span className="hidden lg:inline">Mulai Kuis Campuran</span>
                                                <ArrowRightAltIcon sx={{ fontSize: 20 }} />
                                            </button>
                                        ) : (
                                            <Link
                                                href={activeLearning?.roadmap_url || route('user.kelas.index')}
                                                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-5 py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                            >
                                                <span className="lg:hidden">Buka Roadmap</span><span className="hidden lg:inline">Buka Roadmap Belajar</span>
                                                <ArrowRightAltIcon sx={{ fontSize: 20 }} />
                                            </Link>
                                        )}
                                    </div>
                                </section>

                                {/* Kartu 2: Pemulihan Titik Lemah (Weakspot Recovery) */}
                                <section data-tour="beranda-weakspot" className={`relative flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border-2 p-4 transition lg:p-6 ${
                                    weakspotSummary?.has_weakspot
                                        ? 'border-amber-300 bg-amber-50/75 text-gray-900 shadow-[0_6px_0_0_#fcd34d] dark:border-amber-700/60 dark:bg-amber-950/25 dark:text-white dark:shadow-[0_6px_0_0_rgba(180,83,9,0.28)]'
                                        : 'border-gray-200 bg-white text-gray-900 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:shadow-[0_6px_0_0_#111827]'
                                }`}>
                                    <div className="relative z-10">
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider ${
                                                weakspotSummary?.has_weakspot
                                                    ? 'border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                                            }`}>
                                                Pemulihan Materi
                                            </span>
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                                                weakspotSummary?.has_weakspot
                                                    ? 'bg-amber-400 text-amber-950'
                                                    : 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]'
                                            }`}>
                                                {weakspotSummary?.has_weakspot ? '+20 XP' : 'Materi Bersih'}
                                            </span>
                                        </div>
                                        <h2 className="text-lg font-black tracking-tight lg:text-xl">
                                            Pemulihan Titik Lemah
                                        </h2>
                                        <p className={`mt-1 text-xs font-bold lg:hidden ${weakspotSummary?.has_weakspot ? 'text-amber-800 dark:text-amber-300' : 'text-gray-600 dark:text-gray-300'}`}>
                                            {weakspotSummary?.has_weakspot ? `${weakspotSummary.count} soal untuk diulang · +20 XP` : 'Tidak ada soal yang perlu diulang.'}
                                        </p>
                                        <p className={`mt-1.5 hidden text-sm font-medium leading-relaxed lg:block ${
                                            weakspotSummary?.has_weakspot
                                                ? 'text-amber-950/80 dark:text-amber-100/90'
                                                : 'text-gray-600 dark:text-gray-300'
                                        }`}>
                                            {weakspotSummary?.has_weakspot
                                                ? `Ditemukan ${weakspotSummary.count} butir soal yang pernah kamu jawab keliru. Latih kembali untuk menutup celah pemahaman.`
                                                : 'Hebat! Seluruh titik lemah sudah dibersihkan. Kerjakan kuis campuran atau lanjutkan materi untuk mendeteksi area baru.'}
                                        </p>
                                        <div className="mt-3.5 hidden flex-wrap items-center gap-2 text-xs font-black lg:flex">
                                            {weakspotSummary?.has_weakspot ? (
                                                <span className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white/80 px-2.5 py-1 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                                                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                                                    <span>{weakspotSummary.count} Soal Butuh Review</span>
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-2.5 py-1 text-[#46A302] dark:border-green-800/60 dark:bg-green-950/40 dark:text-[#7ce030]">
                                                    <CheckCircleIcon sx={{ fontSize: 15 }} />
                                                    <span>0 Kesalahan Aktif</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="relative z-10 mt-4 pt-1 lg:mt-5">
                                        <Link
                                            href={weakspotSummary?.url || route('user.weakspot.show', { from: 'beranda' })}
                                            className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black uppercase tracking-wide transition active:translate-y-[2px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                                                weakspotSummary?.has_weakspot
                                                    ? 'bg-amber-400 text-amber-950 shadow-[0_5px_0_0_#d97706] hover:bg-amber-300 focus-visible:ring-amber-400'
                                                    : 'border-2 border-gray-200 bg-white text-gray-800 shadow-[0_4px_0_0_#e5e7eb] hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:shadow-[0_4px_0_0_#111827] dark:hover:border-sky-500/60 focus-visible:ring-blue-600'
                                            }`}
                                        >
                                            {weakspotSummary?.has_weakspot ? (
                                                <>
                                                    <span className="lg:hidden">Ulangi Soal</span><span className="hidden lg:inline">Latih Titik Lemah ({weakspotSummary.count})</span>
                                                    <ArrowRightAltIcon sx={{ fontSize: 20 }} />
                                                </>
                                            ) : (
                                                <>
                                                    <span className="lg:hidden">Riwayat Soal</span><span className="hidden lg:inline">Tinjau Riwayat Soal</span>
                                                    <ArrowRightAltIcon sx={{ fontSize: 20 }} />
                                                </>
                                            )}
                                        </Link>
                                    </div>
                                </section>
                            </div>

                            {/* 2. Belajar Hari Ini - Clean Educational Card with Study Desk Visual */}
                            {showPhotoCarousel && <section data-tour="beranda-continue" className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] lg:p-7">
                                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="flex items-start gap-4 sm:gap-5">
                                        <div className="hidden sm:flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-gray-200 shadow-[0_3px_0_0_#e5e7eb] dark:border-gray-700 dark:shadow-[0_3px_0_0_#111827]">
                                            <img
                                                src="/images/study_desk_anime.svg"
                                                alt="Meja Belajar Anime"
                                                className="h-full w-full rounded-2xl object-cover"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="mb-1 text-[11px] font-black uppercase tracking-widest text-[#46A302] dark:text-[#7ce030]">
                                                Lanjutkan Belajar
                                            </p>
                                            <h2 className="text-xl font-black tracking-tight text-gray-900 sm:text-2xl dark:text-white">
                                                {activeLearning ? activeLearning.title : 'Belum Ada Kelas Aktif'}
                                            </h2>
                                            <p className="mt-1.5 max-w-xl text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-300">
                                                {activeLearning
                                                    ? `${activeLearning.program_title} • Week ${activeLearning.week_number}${activeLearning.current_day ? `, Hari ${activeLearning.current_day.number}: ${activeLearning.current_day.title}` : ''}`
                                                    : 'Pilih kelas untuk memulai roadmap belajar dan membuka materi mingguan.'}
                                            </p>
                                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-black">
                                                <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                                    {totalModules} Modul
                                                </span>
                                                <span className="rounded-full bg-[#58CC02]/15 px-3 py-1 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                    {ownedPrograms.length} Kelas Aktif
                                                </span>
                                                <span className={`rounded-full px-3 py-1 ${isPremium ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                                                    {isPremium ? 'Akses Premium' : 'Akses Gratis'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
                                        <Link
                                            href={nextAction?.href || activeLearning?.roadmap_url || route('user.kelas.index')}
                                            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#58CC02] px-7 py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_5px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none"
                                        >
                                            {nextAction?.label || (activeLearning ? 'Buka Roadmap' : 'Jelajahi Kelas')}
                                            <ArrowRightAltIcon sx={{ fontSize: 22 }} />
                                        </Link>
                                        <div className="grid grid-cols-2 gap-2">
                                            {visibleResourceCards.filter((item) => item.available && item.href).slice(0, 4).map((item) => {
                                                const Icon = item.icon;

                                                return (
                                                    <Link
                                                        key={item.category}
                                                        href={item.href}
                                                        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-gray-200 bg-white px-3 text-xs font-extrabold text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 active:translate-y-[1px] active:shadow-none dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827] dark:hover:border-sky-500/60"
                                                    >
                                                        <Icon sx={{ fontSize: 16 }} />
                                                        {item.title}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </section>}

                            {/* 3. Kelas Saya - Modern Roadmap Cards */}
                            <section className="min-w-0 rounded-3xl border-2 border-gray-200 bg-white p-4 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] lg:p-7">
                                <SectionHeader
                                    eyebrow="Kelas Saya"
                                    title="Roadmap yang dapat kamu ikuti"
                                    actionHref={route('user.kelas.index')}
                                    actionLabel="Lihat semua kelas"
                                />

                                <div className="space-y-3">
                                    {ownedPrograms.slice(0, 3).map((program) => {
                                        const cardClass = `relative grid ${program.waiting_for_kloter ? 'grid-cols-[48px_minmax(0,1fr)]' : 'grid-cols-[48px_minmax(0,1fr)_20px]'} items-center gap-3 overflow-hidden rounded-2xl border-2 border-gray-200 bg-white p-3 shadow-[0_4px_0_0_#e5e7eb] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-800 dark:bg-gray-950 dark:shadow-[0_4px_0_0_#111827] lg:grid-cols-[96px_minmax(0,1fr)_auto] lg:gap-4 lg:p-4`;
                                        const content = (
                                            <>
                                                <div className="relative z-10 size-12 overflow-hidden rounded-xl border-2 border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800 lg:h-[72px] lg:w-24">
                                                    <div className="flex h-full items-center justify-center bg-[#58CC02] text-white">
                                                        <SchoolIcon sx={{ fontSize: 26 }} />
                                                    </div>
                                                    {program.thumbnail_url && (
                                                        <img
                                                            src={program.thumbnail_url}
                                                            alt=""
                                                            className="absolute inset-0 h-full w-full object-cover"
                                                            loading="lazy"
                                                            onError={(event) => event.currentTarget.classList.add('hidden')}
                                                        />
                                                    )}
                                                </div>
                                                <div className="relative z-10 min-w-0">
                                                    <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 lg:mb-1.5">
                                                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide ${program.waiting_for_kloter
                                                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                                            : 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]'}`}>
                                                            {program.waiting_for_kloter ? 'Menunggu kloter' : 'Kelas aktif'}
                                                        </span>
                                                        {!program.waiting_for_kloter && <span className="text-xs font-extrabold text-gray-500 dark:text-gray-400">{program.total_modules || 0} modul</span>}
                                                    </div>
                                                    <h3 className="line-clamp-2 text-sm font-black leading-snug text-gray-900 [overflow-wrap:anywhere] dark:text-white lg:text-lg">{program.title}</h3>
                                                    <p className="mt-0.5 line-clamp-2 break-words text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400">
                                                        {program.waiting_for_kloter
                                                            ? 'Roadmap tersedia setelah jadwal kloter dimulai.'
                                                            : (program.next_module ? `Berikutnya: Week ${program.next_module.week_number} - ${program.next_module.title}` : 'Semua modul yang tersedia telah selesai.')}
                                                    </p>
                                                    {!program.waiting_for_kloter && (
                                                        <div className="mt-2.5 flex items-center gap-3">
                                                            <div className="h-3.5 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                                                                <div className="relative h-full rounded-full bg-[#58CC02] transition-all duration-500" style={{ width: `${program.progress}%` }}>
                                                                    {program.progress > 0 && <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/35" />}
                                                                </div>
                                                            </div>
                                                            <span className="shrink-0 text-xs font-black text-gray-700 dark:text-gray-200">{program.progress}%</span>
                                                        </div>
                                                    )}
                                                </div>
                                                {!program.waiting_for_kloter && <ArrowRightAltIcon aria-hidden="true" className="text-[#46A302] dark:text-[#7ce030] lg:hidden" sx={{ fontSize: 20 }} />}
                                                <span className={`relative z-10 hidden min-h-11 items-center justify-center gap-1.5 rounded-2xl px-4 text-xs font-black uppercase tracking-wide lg:inline-flex ${program.waiting_for_kloter
                                                    ? 'border-2 border-gray-200 bg-gray-100 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                                    : 'bg-[#58CC02] text-white shadow-[0_4px_0_0_#46A302] lg:group-hover:bg-[#4ec002]'}`}>
                                                    {program.waiting_for_kloter ? 'Menunggu jadwal' : 'Lanjutkan'}
                                                    {!program.waiting_for_kloter && <ArrowRightAltIcon sx={{ fontSize: 18 }} />}
                                                </span>
                                            </>
                                        );

                                        return program.waiting_for_kloter ? (
                                            <article key={program.id} className={cardClass}>{content}</article>
                                        ) : (
                                            <Link key={program.id} href={program.roadmap_url} className={`group ${cardClass} hover:border-sky-300 active:translate-y-[2px] active:shadow-none dark:hover:border-sky-500/60`}>
                                                {content}
                                            </Link>
                                        );
                                    })}
                                    {ownedPrograms.length === 0 && (
                                        <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-4 py-6 text-center dark:border-gray-700 dark:bg-gray-950/70 lg:px-5 lg:py-8">
                                            <SchoolIcon sx={{ fontSize: 32 }} className="mb-2 text-[#58CC02]" />
                                            <p className="font-black text-gray-900 dark:text-white">Belum ada kelas aktif</p>
                                            <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">Pilih kelas untuk memulai roadmap belajar.</p>
                                            <Link href={route('user.kelas.index')} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-extrabold text-sky-600 dark:text-sky-400">
                                                Jelajahi kelas <ArrowRightAltIcon sx={{ fontSize: 20 }} />
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </section>
                        </div>

                        {/* Kolom Kanan: Tracker Habit & Progress (lg:col-span-4) */}
                        <div className="min-w-0 space-y-4 lg:col-span-4 lg:space-y-6">
                            {/* Target Hari Ini */}
                            <DailyGoalCard goal={dailyGoal} />

                            {/* Progress & Aktivitas Kelas */}
                            <section className="min-w-0 rounded-3xl border-2 border-gray-200 bg-white p-4 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] lg:p-6">
                                <SectionHeader
                                    eyebrow="Progress"
                                    title="Aktivitas Belajar"
                                    actionHref={route('user.progress')}
                                    actionLabel="Detail"
                                />

                                <div className="space-y-3 lg:space-y-4">
                                    <div className="rounded-2xl border-2 border-gray-200 bg-gray-50/80 p-3.5 dark:border-gray-800 dark:bg-gray-950/80">
                                        <div className="hidden grid-cols-3 gap-2 text-center lg:grid">
                                            <div className="rounded-2xl border-2 border-amber-200 bg-white px-2 py-2.5 shadow-[0_3px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-gray-900 dark:shadow-[0_3px_0_0_rgba(180,83,9,0.2)]">
                                                <p className="text-xl font-black text-gray-900 dark:text-white">{user.xp || 0}</p>
                                                <p className="text-[11px] font-black uppercase text-amber-600 dark:text-amber-300">XP</p>
                                            </div>
                                            <div className="rounded-2xl border-2 border-orange-200 bg-white px-2 py-2.5 shadow-[0_3px_0_0_#fed7aa] dark:border-orange-800/60 dark:bg-gray-900 dark:shadow-[0_3px_0_0_rgba(194,65,12,0.2)]">
                                                <p className="text-xl font-black text-gray-900 dark:text-white">{user.streak_count || 0}</p>
                                                <p className="text-[11px] font-black uppercase text-orange-600 dark:text-orange-300">Streak</p>
                                            </div>
                                            <div className="rounded-2xl border-2 border-green-200 bg-white px-2 py-2.5 shadow-[0_3px_0_0_#bbf7d0] dark:border-green-800/60 dark:bg-gray-900 dark:shadow-[0_3px_0_0_rgba(22,163,74,0.2)]">
                                                <p className="text-xl font-black text-gray-900 dark:text-white">{rewardHistory.length}</p>
                                                <p className="text-[11px] font-black uppercase text-[#46A302] dark:text-[#7ce030]">Log</p>
                                            </div>
                                        </div>
                                        <Link href={route('user.leaderboard')} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-gray-200 bg-white px-3 py-2 text-xs font-black uppercase tracking-wide text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827] dark:hover:border-sky-500/60 lg:mt-3">
                                            Lihat Peringkat Liga <ArrowRightAltIcon sx={{ fontSize: 17 }} />
                                        </Link>
                                    </div>

                                    <div className="overflow-hidden rounded-2xl border-2 border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950/80">
                                        {recentActivities.length > 0 ? (
                                            <div className="divide-y-2 divide-gray-100 dark:divide-gray-800">
                                                {recentActivities.map((activity, index) => (
                                                    <div key={activity.id || index} className="flex items-center justify-between gap-2 px-3 py-3 transition sm:px-4 lg:hover:bg-gray-50 lg:dark:hover:bg-gray-900">
                                                        <div className="flex min-w-0 items-center gap-2.5">
                                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                                                                {activity.source_type === 'quiz' ? <QuizIcon sx={{ fontSize: 17 }} /> : <AutoStoriesIcon sx={{ fontSize: 17 }} />}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-gray-900 dark:text-white">{activity.description || activity.title || activity.source_type || 'Aktivitas belajar'}</p>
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
                                        ) : (
                                            <div className="p-4 text-center text-sm font-medium leading-relaxed text-gray-600 dark:text-gray-400">
                                                Belum ada aktivitas terbaru. Mulai dari kelas aktif untuk mengisi progress.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>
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
            <PromoPopup popup={activePopup} />
        </AuthenticatedLayout>
    );
}
