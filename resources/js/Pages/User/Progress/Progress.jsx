import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import HelpCenterIcon from '@mui/icons-material/HelpCenter';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

const clamp = (value) => Math.min(100, Math.max(0, Number(value) || 0));

const toList = (value) => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object') return Object.values(value);

    return [];
};

const THEME_MAP = {
    sky: {
        avatar: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-100 dark:border-sky-800',
        bar: 'bg-sky-500',
        ringColor: '#0284c7',
        btn: 'bg-sky-500 hover:bg-sky-600 text-white shadow-[0_4px_0_0_#0369a1]',
    },
    emerald: {
        avatar: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-100 dark:border-teal-800',
        bar: 'bg-teal-500',
        ringColor: '#0d9488',
        btn: 'bg-[#58CC02] hover:bg-[#4ec002] text-white shadow-[0_4px_0_0_#46A302]',
    },
    amber: {
        avatar: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-100 dark:border-amber-800',
        bar: 'bg-amber-500',
        ringColor: '#d97706',
        btn: 'bg-amber-400 hover:bg-amber-300 text-amber-950 shadow-[0_4px_0_0_#d97706]',
    },
};

function CategoryDonutAvatar({ kanji, pct = 0, ringColor = '#059669', size = 48, strokeWidth = 3.5 }) {
    const clampedPct = clamp(pct);
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clampedPct / 100) * circumference;

    return (
        <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
            <svg className="-rotate-90 transform" width={size} height={size} aria-hidden="true">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    className="text-slate-200 dark:stroke-slate-700"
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
                    className="transition-all duration-500 ease-out"
                />
            </svg>
            <div className="absolute inset-1 flex items-center justify-center rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                <span className="font-japanese text-base font-black leading-none" lang="ja">
                    {kanji}
                </span>
            </div>
        </div>
    );
}

function TotalProgressDonutGauge({ pct = 0, xp = 0, targetXp = 3200, size = 144, strokeWidth = 10 }) {
    const clampedPct = clamp(pct);
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clampedPct / 100) * circumference;

    return (
        <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
            <svg className="-rotate-90 transform" width={size} height={size} aria-hidden="true">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke="rgba(255, 255, 255, 0.2)"
                    strokeWidth={strokeWidth}
                />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="transparent"
                    stroke="#7ce030"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out"
                />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-black tabular-nums leading-none tracking-tight text-white">
                    {clampedPct}%
                </span>
                <span className="mt-1 text-[9px] font-black uppercase tracking-[0.14em] text-teal-100">
                    Total Progress
                </span>
                <span className="mt-0.5 text-[10px] font-bold tabular-nums text-teal-200">
                    {(Number(xp) || 0).toLocaleString()} / {targetXp.toLocaleString()} XP
                </span>
            </div>
        </div>
    );
}

function WeakspotCategoryCard({ category }) {
    const {
        title,
        kanji_char,
        pct = 0,
        theme = 'emerald',
        weakspots = [],
        quiz_url = route('user.weakspot.show'),
        failed_count = 0,
        has_weakspot = false,
    } = category;

    const style = THEME_MAP[theme] || THEME_MAP.emerald;

    return (
        <div className="flex flex-col justify-between rounded-2xl border-2 border-gray-200 bg-white p-5 shadow-[0_4px_0_0_#e5e7eb] transition hover:border-teal-300 dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827] dark:hover:border-teal-700">
            <div>
                {/* Header Kartu: Avatar Kanji Berbalut Donut Ring Gauge & Info Penguasaan */}
                <div className="flex items-center gap-3">
                    <CategoryDonutAvatar
                        kanji={kanji_char}
                        pct={pct}
                        ringColor={style.ringColor}
                    />
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-base font-black text-gray-950 dark:text-white">{title}</h3>
                            <span className="shrink-0 text-xs font-black tabular-nums text-gray-700 dark:text-gray-200">{clamp(pct)}%</span>
                        </div>
                        <p className="mt-0.5 text-xs font-bold text-gray-500 dark:text-gray-400">
                            Tingkat Penguasaan
                        </p>
                    </div>
                </div>

                {/* Status Badge Weakspot */}
                <div className="mt-4 flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${has_weakspot ? 'border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200' : 'border border-green-200 bg-green-50 text-[#46A302] dark:border-green-800 dark:bg-green-950/40 dark:text-[#7ce030]'}`}>
                        <span className={has_weakspot ? "text-amber-600 dark:text-amber-400 text-xs leading-none" : "text-[#58CC02] text-xs leading-none"} aria-hidden="true">
                            {has_weakspot ? '▲' : '✓'}
                        </span>
                        {has_weakspot ? 'Perlu Dilatih' : 'Tuntas'}
                    </span>
                    <span className="text-xs font-extrabold text-gray-600 dark:text-gray-300">
                        {has_weakspot ? `${failed_count} butir keliru` : 'Semua soal dikuasai'}
                    </span>
                </div>

                {/* List Butir Soal Kelemahan Riil */}
                <div className="mt-3 min-h-[96px] space-y-1.5">
                    {weakspots.map((item, idx) => (
                        <Link
                            key={idx}
                            href={quiz_url}
                            className="group flex items-center justify-between gap-2.5 rounded-xl border-2 border-gray-100 bg-gray-50/80 px-3 py-2 text-xs font-bold text-gray-800 transition hover:border-teal-300 hover:bg-teal-50/60 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-200 dark:hover:border-teal-700"
                            title={`Latih soal: ${item.title}`}
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                                <span className={`h-2 w-2 shrink-0 rounded-full ${item.is_cleared ? 'bg-[#58CC02]' : 'bg-amber-500'}`} />
                                <span className="truncate group-hover:text-gray-950 dark:group-hover:text-white">{item.title}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                                {item.is_cleared ? (
                                    <span className="text-[10px] font-black uppercase tracking-wide text-[#46A302] dark:text-[#7ce030]">Aman</span>
                                ) : (
                                    <span className="text-[10px] font-black uppercase tracking-wide text-amber-700 dark:text-amber-400">Ulangi</span>
                                )}
                                <ChevronRightIcon sx={{ fontSize: 14 }} className="text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-gray-600 dark:text-gray-500 dark:group-hover:text-gray-300" />
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Footer Kartu: Tombol CTA & Status Selesai Berkontras Tinggi */}
            <div className="mt-4 border-t-2 border-gray-100 pt-3 dark:border-gray-800">
                {has_weakspot && failed_count > 0 ? (
                    <Link
                        href={quiz_url}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 px-3 text-xs font-black uppercase tracking-wide transition active:translate-y-[2px] active:shadow-none ${style.btn}`}
                    >
                        <PlayArrowIcon sx={{ fontSize: 16 }} />
                        Latih {failed_count} Soal Titik Lemah
                    </Link>
                ) : (
                    <div className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-green-200 bg-green-50 py-2.5 px-3 text-xs font-black text-[#46A302] dark:border-green-800/60 dark:bg-green-950/30 dark:text-[#7ce030]">
                        <CheckCircleIcon sx={{ fontSize: 16 }} className="text-[#58CC02]" />
                        Semua Materi Tuntas Dikuasai
                    </div>
                )}
            </div>
        </div>
    );
}

function StatTile({ icon, label, value, tone }) {
    return (
        <div className="flex min-w-0 items-center gap-3 rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                {icon}
            </div>
            <div className="min-w-0">
                <p className="text-lg font-black leading-none text-gray-950 dark:text-white">
                    {(Number(value) || 0).toLocaleString()}
                </p>
                <p className="mt-1 truncate text-[10px] font-black uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">
                    {label}
                </p>
            </div>
        </div>
    );
}

function ActivityIcon({ type }) {
    if (type === 'lesson') return <AutoStoriesIcon sx={{ fontSize: 16 }} />;
    if (type === 'quiz') return <HelpCenterIcon sx={{ fontSize: 16 }} />;

    return <EmojiEventsIcon sx={{ fontSize: 16 }} />;
}

function EmptyState({ children }) {
    return (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm font-bold text-gray-500 dark:border-gray-700 dark:bg-gray-950/40 dark:text-gray-300">
            {children}
        </div>
    );
}

export default function Progress({
    stats = {},
    weekActivity = [],
    learningJourneys = [],
    jlptJourney = [],
    recentActivity = [],
    skills = [],
    category_cards = [],
    next_learning: nextLearning = null,
}) {
    const weekItems = toList(weekActivity);
    const journeyItems = toList(learningJourneys).length > 0
        ? toList(learningJourneys)
        : toList(jlptJourney);
    const recentItems = toList(recentActivity);
    const skillItems = toList(skills);
    const categoryList = toList(category_cards);
    const totalWeakspots = categoryList.reduce((acc, cat) => acc + (Number(cat.failed_count) || 0), 0);
    const totalXP = weekItems.reduce((total, day) => total + (Number(day.xp) || 0), 0);
    const activeDays = weekItems.filter((day) => Number(day.xp) > 0).length;
    const peakWeekXp = Math.max(1, ...weekItems.map((day) => Number(day.xp) || 0));
    const totalProgressPct = Math.min(100, Math.round(((Number(stats.xp) || 0) / 3200) * 100));
    const statCards = [
        {
            label: 'Total XP',
            value: stats.xp,
            icon: <EmojiEventsIcon sx={{ fontSize: 20 }} />,
            tone: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
        },
        {
            label: 'Streak',
            value: stats.streak,
            icon: <LocalFireDepartmentIcon sx={{ fontSize: 20 }} />,
            tone: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300',
        },
        {
            label: 'Modul selesai',
            value: stats.lessonsDone,
            icon: <AutoStoriesIcon sx={{ fontSize: 20 }} />,
            tone: 'bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300',
        },
        {
            label: 'Kuis selesai',
            value: stats.quizzesDone,
            icon: <HelpCenterIcon sx={{ fontSize: 20 }} />,
            tone: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
        },
    ];
    const skillTones = [
        'bg-teal-500',
        'bg-sky-500',
        'bg-[#58CC02]',
        'bg-amber-500',
        'bg-indigo-500',
    ];

    return (
        <AuthenticatedLayout
            header={
                <h2 className="flex items-center gap-2 text-xl font-black text-gray-950 dark:text-white">
                    <ShowChartIcon className="text-teal-600 dark:text-teal-400" />
                    Progres Saya
                </h2>
            }
        >
            <Head title="Progres - TOKU-UP" />

            <div className="min-h-screen bg-[#f7f9f8] pb-14 font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
                <main className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 lg:px-8">
                    <section data-tour="progress-hero" className="overflow-hidden rounded-3xl border-2 border-gray-200 bg-white shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                        <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
                            <div className="p-6 sm:p-8">
                                <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                                    <TrendingUpIcon sx={{ fontSize: 15 }} />
                                    進捗 Analitik Belajar
                                </div>
                                <h1 className="mt-3.5 max-w-xl text-3xl font-black tracking-tight text-gray-950 dark:text-white sm:text-4xl">
                                    Progres Belajar
                                </h1>
                                <p className="mt-2.5 max-w-2xl text-sm font-medium leading-6 text-gray-600 dark:text-gray-300">
                                    Pantau aktivitas, perolehan XP, dan materi yang bisa kamu lanjutkan.
                                </p>

                                <div className="mt-6 rounded-2xl border-2 border-teal-200 bg-teal-50/70 p-4 dark:border-teal-800/60 dark:bg-teal-950/30">
                                    <p className="text-[11px] font-black uppercase tracking-widest text-teal-700 dark:text-teal-300">Langkah Berikutnya</p>
                                    <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                            <h2 className="truncate text-base font-black text-gray-950 dark:text-white">
                                                {nextLearning?.title || 'Pilih kelas untuk mulai belajar'}
                                            </h2>
                                            <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">
                                                {nextLearning?.message || 'Pilih kelas aktif untuk mulai belajar dan melihat roadmap pembelajaranmu di sini.'}
                                            </p>
                                        </div>
                                        <Link
                                            href={nextLearning?.url || route('user.kelas.index')}
                                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-2xl bg-[#58CC02] px-5 text-xs font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                                        >
                                            {nextLearning?.action_label || 'Jelajahi kelas'}
                                            <ChevronRightIcon sx={{ fontSize: 18 }} />
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            <div className="relative flex min-h-64 items-center justify-center overflow-hidden bg-teal-600 p-6 text-white dark:bg-teal-900">
                                <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,_white_1px,_transparent_0)] [background-size:18px_18px]" />
                                <div className="relative flex flex-col items-center text-center">
                                    <TotalProgressDonutGauge
                                        pct={totalProgressPct}
                                        xp={stats.xp}
                                        targetXp={3200}
                                    />
                                    <p className="mt-4 font-japanese text-xs font-black tracking-wide text-teal-100" lang="ja">「コツコツが勝つコツだ。」</p>
                                    <p className="mt-0.5 text-[11px] font-semibold text-teal-200">"Konsistensi kecil tetap berarti."</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section data-tour="progress-metrics" className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                        {statCards.map((card) => <StatTile key={card.label} {...card} />)}
                    </section>

                    <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
                        <div className="space-y-6">
                            <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                                                <CalendarMonthIcon sx={{ fontSize: 20 }} />
                                            </span>
                                            <h2 className="text-lg font-black text-gray-950 dark:text-white">Aktivitas Mingguan</h2>
                                        </div>
                                        <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">XP yang kamu kumpulkan selama tujuh hari terakhir.</p>
                                    </div>
                                    <span className="rounded-full bg-[#58CC02]/15 px-3 py-1 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                        {totalXP.toLocaleString()} XP
                                    </span>
                                </div>

                                {weekItems.length > 0 ? (
                                    <div className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-3">
                                        {weekItems.map((day, index) => {
                                            const xp = Number(day.xp) || 0;
                                            const height = xp > 0 ? Math.max(14, Math.round((xp / peakWeekXp) * 100)) : 0;

                                            return (
                                                <div key={`${day.day}-${index}`} className="min-w-0 text-center">
                                                    <div className={`flex h-40 flex-col justify-end overflow-hidden rounded-2xl border-2 p-1.5 transition sm:p-2 ${day.today ? 'border-[#58CC02] bg-green-50 dark:border-[#58CC02]/70 dark:bg-green-950/25' : 'border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950/40'}`}>
                                                        <span className={`mb-1 truncate text-[9px] font-black tabular-nums sm:mb-2 min-[380px]:text-[11px] ${day.today ? 'text-[#46A302] dark:text-[#7ce030]' : 'text-gray-600 dark:text-gray-300'}`}>
                                                            {xp > 0 ? xp : '—'}
                                                        </span>
                                                        <div className="flex flex-1 items-end rounded-xl bg-white/80 p-0.5 sm:p-1 dark:bg-gray-900/60">
                                                            <div
                                                                aria-label={`${day.day}: ${xp} XP`}
                                                                className={`w-full rounded-lg ${day.today ? 'bg-[#58CC02]' : 'bg-teal-400 dark:bg-teal-500'}`}
                                                                style={{ height: `${height}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                    <p className={`mt-2 text-[9px] font-black uppercase tracking-wider min-[380px]:text-[10px] ${day.today ? 'text-[#46A302] dark:text-[#7ce030]' : 'text-gray-500 dark:text-gray-400'}`}>{day.day}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="mt-5"><EmptyState>Belum ada aktivitas pada tujuh hari terakhir.</EmptyState></div>
                                )}
                            </section>

                            <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                                            <TrackChangesIcon sx={{ fontSize: 20 }} />
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-black text-gray-950 dark:text-white">Evaluasi Titik Lemah</h2>
                                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400">Temukan materi yang perlu kamu pelajari kembali berdasarkan riwayat kuis.</p>
                                        </div>
                                    </div>
                                    {totalWeakspots > 0 ? (
                                        <Link
                                            href={route('user.weakspot.show')}
                                            className="inline-flex min-h-10 items-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wide text-amber-950 shadow-[0_4px_0_0_#d97706] transition hover:bg-amber-300 active:translate-y-[2px] active:shadow-none"
                                        >
                                            <PlayArrowIcon sx={{ fontSize: 16 }} />
                                            Latih Semua Titik Lemah ({totalWeakspots})
                                        </Link>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#58CC02]/15 px-3 py-1 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                            <CheckCircleIcon sx={{ fontSize: 16 }} className="text-[#58CC02]" />
                                            Semua Titik Lemah Bersih
                                        </span>
                                    )}
                                </div>

                                {categoryList.length > 0 ? (
                                    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                                        {categoryList.map((cat) => (
                                            <WeakspotCategoryCard
                                                key={cat.id}
                                                category={cat}
                                            />
                                        ))}
                                    </div>
                                ) : skillItems.length > 0 ? (
                                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                        {skillItems.map((skill, index) => (
                                            <div key={skill.label || index} className="rounded-2xl border-2 border-gray-200 p-4 dark:border-gray-800">
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-sm font-black text-gray-900 dark:text-white">{skill.label}</span>
                                                    <span className="text-xs font-black tabular-nums text-gray-600 dark:text-gray-300">{clamp(skill.value)}%</span>
                                                </div>
                                                <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                                                    <div className={`relative h-full rounded-full ${skillTones[index % skillTones.length]}`} style={{ width: `${clamp(skill.value)}%` }}>
                                                        {clamp(skill.value) > 0 && <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/35" />}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="mt-5"><EmptyState>Aktivitas topik akan muncul setelah kamu belajar.</EmptyState></div>
                                )}
                            </section>
                        </div>

                        <aside className="space-y-6">
                            <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-black text-gray-950 dark:text-white">Perjalanan Belajar</h2>
                                        <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">Tahapan yang sudah kamu selesaikan.</p>
                                    </div>
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                                        <AutoStoriesIcon sx={{ fontSize: 20 }} />
                                    </div>
                                </div>

                                {journeyItems.length > 0 ? (
                                    <div className="mt-6 space-y-4">
                                        {journeyItems.map((level, index) => {
                                            const completed = Boolean(level.done);
                                            const progress = clamp(level.pct);

                                            return (
                                                <div key={`${level.program || level.label}-${index}`}>
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex min-w-0 items-center gap-2">
                                                            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${completed ? 'bg-[#58CC02] text-white' : progress > 0 ? 'bg-teal-500 text-white' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-300'}`}>
                                                                {completed ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : (level.level || index + 1)}
                                                            </span>
                                                            <span className="truncate text-sm font-black text-gray-800 dark:text-gray-100">{level.program || level.label}</span>
                                                        </div>
                                                        <span className="text-xs font-black tabular-nums text-gray-600 dark:text-gray-300">{progress}%</span>
                                                    </div>
                                                    <div className="ml-9 mt-2 h-3.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                                                        <div className={`relative h-full rounded-full ${completed ? 'bg-[#58CC02]' : 'bg-teal-500'}`} style={{ width: `${progress}%` }}>
                                                            {progress > 0 && <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/35" />}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="mt-5"><EmptyState>Perjalanan belajarmu belum tersedia.</EmptyState></div>
                                )}
                            </section>

                            <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-black text-gray-950 dark:text-white">Aktivitas Terkini</h2>
                                        <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">Lihat pencapaian terbarumu selama belajar.</p>
                                    </div>
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                                        <LocalFireDepartmentIcon sx={{ fontSize: 20 }} />
                                    </span>
                                </div>

                                {recentItems.length > 0 ? (
                                    <div className="mt-6 space-y-4">
                                        {recentItems.map((activity, index) => (
                                            <div key={`${activity.text}-${index}`} className="flex items-start gap-3">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                                                    <ActivityIcon type={activity.type} />
                                                </div>
                                                <div className="min-w-0 flex-1 border-b-2 border-gray-100 pb-4 last:border-0 last:pb-0 dark:border-gray-800">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <p className="text-sm font-bold leading-5 text-gray-900 dark:text-white">{activity.text}</p>
                                                        <span className="shrink-0 rounded-full bg-[#58CC02]/15 px-2 py-0.5 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">+{activity.xp} XP</span>
                                                    </div>
                                                    <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">{activity.time}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="mt-5"><EmptyState>Belum ada aktivitas belajar yang tercatat.</EmptyState></div>
                                )}
                            </section>
                        </aside>
                    </div>

                    <section className="mt-6 rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:flex sm:items-center sm:justify-between sm:p-6">
                        <div className="flex items-start gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]"><PlayArrowIcon /></span>
                            <div>
                                <h2 className="text-sm font-black text-gray-950 dark:text-white">Belajar lagi saat kamu siap</h2>
                                <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">Progres akan diperbarui setelah kamu menyelesaikan latihan atau kuis.</p>
                            </div>
                        </div>
                        <Link href={nextLearning?.url || route('user.kelas.index')} className="mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-gray-200 bg-white px-5 text-xs font-black uppercase tracking-wide text-gray-800 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:translate-y-[1px] active:shadow-none dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:shadow-[0_3px_0_0_#111827] sm:mt-0">
                            Lanjutkan Belajar <ChevronRightIcon sx={{ fontSize: 18 }} />
                        </Link>
                    </section>
                </main>
            </div>
        </AuthenticatedLayout>
    );
}
