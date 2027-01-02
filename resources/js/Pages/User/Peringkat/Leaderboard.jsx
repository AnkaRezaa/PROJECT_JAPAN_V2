import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { DarumaIcon, KabutoIcon, SakuraIcon, ScrollIcon, ShurikenIcon, ToriiIcon } from '@/Components/JapaneseIcons';
import LeagueIcon from '@/Components/Gamification/LeagueIcon';
import { motion, MotionConfig } from 'framer-motion';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import StarsIcon from '@mui/icons-material/Stars';
import { MascotGuide } from '@/Components/User/UserVisuals';

const hashColor = (name) => {
    const colors = [
        'from-violet-500 to-purple-700',
        'from-cyan-500 to-brand-700',
        'from-emerald-500 to-green-700',
        'from-rose-500 to-pink-700',
        'from-orange-500 to-brand-700',
        'from-teal-500 to-cyan-700',
        'from-rose-500 to-violet-700',
        'from-fuchsia-500 to-pink-700',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

const Avatar = ({ name, src, size = 'md', gradient }) => {
    const sizes = { sm: 'w-10 h-10 text-base', md: 'w-12 h-12 text-lg', lg: 'h-12 w-12 text-xl sm:h-16 sm:w-16 sm:text-2xl', xl: 'h-14 w-14 text-2xl sm:h-20 sm:w-20 sm:text-3xl' };
    const bg = gradient || hashColor(name);
    const avatarIcons = [DarumaIcon, ToriiIcon, SakuraIcon, ScrollIcon, ShurikenIcon, KabutoIcon];
    const iconIndex = Math.abs([...name].reduce((total, character) => total + character.charCodeAt(0), 0)) % avatarIcons.length;
    const Icon = avatarIcons[iconIndex];
    const [imageFailed, setImageFailed] = useState(false);

    return (
        <div
            title={name}
            aria-label={`Avatar ${name}`}
            className={`${sizes[size]} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br text-white shadow-lg transition-colors duration-300 ${bg}`}
        >
            {src && !imageFailed ? (
                <img
                    src={src}
                    alt={`Foto profil ${name}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full rounded-full object-cover"
                />
            ) : (
                <Icon className="h-[58%] w-[58%]" />
            )}
        </div>
    );
};

const TABS = [
    { key: 'week', label: 'Mingguan' },
    { key: 'all', label: 'Sepanjang Waktu' },
];

const medalEmoji = (rank) => {
    if (rank === 1) return <KabutoIcon className="w-5 h-5 inline-block text-yellow-500" />;
    if (rank === 2) return <KabutoIcon className="w-5 h-5 inline-block text-gray-300" />;
    if (rank === 3) return <KabutoIcon className="w-5 h-5 inline-block text-amber-600" />;
    return null;
};

const rowVariants = {
    hidden: { opacity: 0, x: -24 },
    visible: (i) => ({ opacity: 1, x: 0, transition: { delay: Math.min(i * 0.025, 0.25), duration: 0.4, ease: 'easeOut' } }),
};

export default function Leaderboard({
    players = [],
    leagues = [],
    period = 'week',
    my_position: myPosition = null,
    active_league: activeLeague = null,
    league_counts: counts = [],
}) {
    const visiblePlayers = players.map(player => ({ ...player, displayRank: player.rank }));
    const leagueCounts = leagues.map((league, i) => ({ ...league, count: counts[i] ?? 0 }));
    const top3 = visiblePlayers.filter(p => p.displayRank <= 3).sort((a, b) => a.displayRank - b.displayRank);

    const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;

    const podiumStyles = {
        1: { height: 'h-28 sm:h-40', gradient: 'from-amber-400 to-yellow-600', ring: 'ring-amber-400', glow: 'shadow-amber-400/50', avatarGrad: 'from-amber-300 to-yellow-500' },
        2: { height: 'h-20 sm:h-28', gradient: 'from-slate-400 to-slate-600 dark:from-slate-300 dark:to-gray-500', ring: 'ring-slate-400', glow: 'shadow-slate-400/30', avatarGrad: 'from-slate-400 to-slate-600 dark:from-slate-300 dark:to-gray-500' },
        3: { height: 'h-16 sm:h-20', gradient: 'from-amber-600 to-orange-800 dark:from-amber-700 dark:to-orange-900', ring: 'ring-amber-700', glow: 'shadow-amber-700/30', avatarGrad: 'from-amber-600 to-orange-700 dark:from-amber-700 dark:to-orange-800' },
    };
    const mePlayer = myPosition || visiblePlayers.find((player) => player.isMe) || players.find((player) => player.isMe);
    const playerAboveMe = mePlayer?.displayRank > 1
        ? visiblePlayers.find((player) => player.displayRank === mePlayer.displayRank - 1)
        : null;
    const xpToCatchUp = myPosition?.xp_to_next_rank ?? (playerAboveMe ? Math.max(0, (playerAboveMe.xp || 0) - (mePlayer?.xp || 0) + 1) : 0);
    const sortedLeagues = [...leagues].sort((a, b) => Number(a.min_xp || 0) - Number(b.min_xp || 0));
    const currentLeagueIndex = mePlayer?.league
        ? sortedLeagues.findIndex((league) => league.name === mePlayer.league.name)
        : -1;
    const nextLeague = currentLeagueIndex >= 0 ? sortedLeagues[currentLeagueIndex + 1] : null;
    const xpToNextLeague = nextLeague && mePlayer ? Math.max(0, Number(nextLeague.min_xp || 0) - Number(mePlayer.total_xp ?? mePlayer.xp ?? 0)) : null;

    const changePeriod = (nextPeriod, league = activeLeague) => {
        router.get(route('user.leaderboard'), { period: nextPeriod, league: league ?? undefined }, {
            preserveScroll: true,
            preserveState: false,
            replace: true,
        });
    };

    return (
        <MotionConfig reducedMotion="user">
        <AuthenticatedLayout>
            <Head title="Papan Peringkat - TOKU-UP" />

            <div className="relative min-h-screen overflow-x-clip bg-[#f7f9f8] font-sans text-gray-900 transition-colors duration-300 dark:bg-gray-950 dark:text-white">
                {/* HERO */}
                <div className="relative z-10 px-4 pt-8 pb-5 transition-colors duration-300">
                    <div className="mx-auto max-w-7xl text-center">
                        <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            勝 Arena Liga
                        </span>
                        <div className="mb-1 flex items-center justify-center gap-2.5">
                            <EmojiEventsIcon className="text-amber-500 dark:text-amber-400" style={{ fontSize: 32 }} />
                            <h1 className="text-3xl font-black tracking-tight text-gray-950 dark:text-white">
                                Papan Peringkat
                            </h1>
                            <EmojiEventsIcon className="text-amber-500 dark:text-amber-400" style={{ fontSize: 32 }} />
                        </div>
                        <p className="mb-5 text-sm font-medium text-gray-600 dark:text-gray-400">Kumpulkan XP dari aktivitas belajar dan tingkatkan posisimu di papan peringkat.</p>

                        <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
                            <button
                                type="button"
                                onClick={() => changePeriod(period, null)}
                                className={`min-h-11 shrink-0 rounded-2xl border-2 px-4 py-2 text-xs font-black transition active:translate-y-[1px] active:shadow-none ${
                                    activeLeague === null
                                        ? 'border-gray-900 bg-gray-900 text-white shadow-[0_3px_0_0_#374151] dark:border-white dark:bg-white dark:text-gray-950 dark:shadow-[0_3px_0_0_#9ca3af]'
                                        : 'border-gray-200 bg-white text-gray-700 shadow-[0_3px_0_0_#e5e7eb] hover:border-amber-300 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827]'
                                }`}
                            >
                                Semua Liga
                            </button>
                            {leagueCounts.map((league) => (
                                <button
                                    key={league.name}
                                    type="button"
                                    onClick={() => changePeriod(period, league.name)}
                                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs font-black transition active:translate-y-[1px] active:shadow-none ${
                                        activeLeague === league.name
                                            ? 'border-amber-500 bg-amber-400 text-amber-950 shadow-[0_4px_0_0_#d97706]'
                                            : 'border-gray-200 bg-white text-gray-700 shadow-[0_3px_0_0_#e5e7eb] hover:border-amber-300 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827]'
                                    }`}
                                >
                                    <LeagueIcon iconKey={league.icon} logoUrl={league.logo_url} className="h-9 w-9" />
                                    {league.name}
                                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeLeague === league.name ? 'bg-amber-950/15 text-amber-950' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>{league.count}</span>
                                </button>
                            ))}
                        </div>

                    </div>
                </div>

                <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 pb-16 lg:grid-cols-[minmax(0,1fr)_360px]">
                    <main className="min-w-0">
                    <div className="mb-6">
                        <MascotGuide
                            tone="amber"
                            title="Liga Mingguan"
                            message="Liga mengikuti total XP. Peringkat mingguan dihitung dari XP yang diperoleh sejak Senin, pukul 00.00 WIB."
                        />
                    </div>
                    {/* Period tabs */}
                    <div className="my-6 flex gap-2 rounded-2xl border-2 border-gray-200 bg-white p-1.5 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
                        {TABS.map(tab => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => changePeriod(tab.key)}
                                aria-pressed={period === tab.key}
                                className={`min-h-11 flex-1 rounded-xl py-2 text-sm font-black transition-all ${
                                    period === tab.key
                                        ? 'bg-amber-400 text-amber-950 shadow-[0_3px_0_0_#d97706]'
                                        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* PODIUM */}
                    {podiumOrder.length >= 3 && (
                        <div className="relative mb-8 flex items-end justify-center gap-3 rounded-3xl border-2 border-amber-200 bg-white px-4 pt-8 shadow-[0_6px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(180,83,9,0.28)]">
                            {podiumOrder.map((player) => {
                                const st = podiumStyles[player.displayRank];
                                const isFirst = player.displayRank === 1;
                                return (
                                    <motion.div
                                        key={`${player.name}-${player.displayRank}`}
                                        initial={{ opacity: 0, y: 30 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.5, delay: player.displayRank === 1 ? 0 : 0.15 }}
                                        className="flex flex-1 flex-col items-center gap-2"
                                    >
                                        {/* Crown for rank 1 */}
                                        {isFirst && (
                                            <motion.div
                                                animate={{ scale: [1, 1.15, 1] }}
                                                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                                                className="text-3xl"
                                            >
                                                <KabutoIcon className="inline-block h-6 w-6 text-amber-500" />
                                            </motion.div>
                                        )}

                                        {/* Avatar + ring */}
                                        <div className={`relative ${isFirst ? 'rounded-full ring-4 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-gray-900' : ''}`}>
                                            <Avatar name={player.name} src={player.avatar} size={isFirst ? 'xl' : 'lg'} gradient={st.avatarGrad} />
                                        </div>

                                        {/* Name + XP */}
                                        <div className="text-center">
                                            <p className="max-w-[88px] truncate text-xs font-black text-gray-900 dark:text-white">{player.name}</p>
                                            <span className="text-xs font-black text-amber-600 dark:text-amber-300">
                                                {player.xp?.toLocaleString()} XP
                                            </span>
                                        </div>

                                        {/* Podium base */}
                                        <div className={`flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-t ${st.height} ${st.gradient} pt-2.5`}>
                                            <span className="text-lg font-black text-white">#{player.displayRank}</span>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}

                    {/* RANKING TABLE (<3 players) */}
                    {podiumOrder.length > 0 && podiumOrder.length < 3 && (
                        <div className="mb-8 grid gap-3.5 sm:grid-cols-2">
                            {podiumOrder.map((player, index) => {
                                const st = podiumStyles[player.displayRank] || podiumStyles[3];

                                return (
                                    <motion.div
                                        key={`${player.name}-${player.displayRank}`}
                                        initial={{ opacity: 0, y: 18 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.35, delay: index * 0.08 }}
                                        className="rounded-3xl border-2 border-amber-200 bg-white p-4 shadow-[0_5px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-gray-900 dark:shadow-[0_5px_0_0_rgba(180,83,9,0.28)]"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-lg font-black text-amber-950 shadow-[0_3px_0_0_#d97706]">
                                                #{player.displayRank}
                                            </div>
                                            <Avatar name={player.name} src={player.avatar} size="lg" gradient={st.avatarGrad} />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-black text-gray-900 dark:text-white">{player.name}</p>
                                                <p className="text-xs font-extrabold text-amber-600 dark:text-amber-300">{player.xp?.toLocaleString()} XP</p>
                                            </div>
                                        </div>
                                        <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                                            <div
                                                className={`relative h-full rounded-full bg-gradient-to-r ${st.gradient}`}
                                                style={{ width: `${Math.min(100, Math.max(16, Number(player.progress || 0)))}%` }}
                                            >
                                                <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/35" />
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}

                    {podiumOrder.length === 0 && (
                        <div className="mb-8 rounded-3xl border-2 border-dashed border-amber-300 bg-white p-6 text-center shadow-[0_5px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-gray-900 dark:shadow-[0_5px_0_0_rgba(180,83,9,0.2)]">
                            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                                <EmojiEventsIcon />
                            </div>
                            <p className="text-sm font-black text-gray-900 dark:text-white">Belum ada peserta di liga ini</p>
                            <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                                Keanggotaan liga mengikuti total XP siswa.
                            </p>
                        </div>
                    )}

                    <div className="overflow-hidden rounded-3xl border-2 border-gray-200 bg-white shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                        <div className="flex items-center gap-2 border-b-2 border-gray-100 px-4 py-3.5 dark:border-gray-800">
                            <StarsIcon className="text-amber-500 dark:text-amber-400" style={{ fontSize: 19 }} />
                            <span className="text-sm font-black text-gray-800 dark:text-gray-200">50 peringkat teratas</span>
                        </div>

                        {/* Sticky "isMe" row if in rest */}
                        {(() => {
                            const meRow = visiblePlayers.find(p => p.isMe && p.displayRank > 3);
                            if (!meRow) return null;
                            return (
                                <div className="sticky top-0 z-10 flex items-center gap-3 border-b-2 border-gray-200 border-l-4 border-l-sky-400 bg-sky-50 px-4 py-3 dark:border-gray-800 dark:border-l-sky-500 dark:bg-sky-950/40">
                                    <span className="w-7 text-center text-sm font-black text-sky-700 dark:text-sky-300">#{meRow.displayRank}</span>
                                    <Avatar name={meRow.name} src={meRow.avatar} size="sm" />
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-1.5 text-sm font-black text-sky-800 dark:text-sky-200">
                                            {meRow.name} <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-black text-white">Kamu</span>
                                        </p>
                                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{meRow.level}</p>
                                    </div>
                                    {meRow.streak > 0 && (
                                        <span className="flex items-center gap-0.5 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-black text-orange-600 dark:bg-orange-950/60 dark:text-orange-300">
                                            <LocalFireDepartmentIcon style={{ fontSize: 13 }} /> {meRow.streak}
                                        </span>
                                    )}
                                    <span className="text-base font-black text-sky-700 dark:text-sky-300">{meRow.xp?.toLocaleString()}</span>
                                </div>
                            );
                        })()}

                        {/* All rows */}
                        <div>
                            {visiblePlayers.map((player, i) => {
                                const medal = medalEmoji(player.displayRank);
                                const isTop3 = player.displayRank <= 3;
                                return (
                                    <motion.div
                                        key={`${player.name}-${player.displayRank}`}
                                        custom={i}
                                        variants={rowVariants}
                                        initial="hidden"
                                        animate="visible"
                                        className={`flex cursor-default items-center gap-3 border-b-2 border-gray-100 px-4 py-3.5 transition-colors last:border-0 dark:border-gray-800/80
                                            ${player.isMe ? 'border-l-4 border-l-sky-400 bg-sky-50/75 hover:bg-sky-50 dark:border-l-sky-500 dark:bg-sky-950/30 dark:hover:bg-sky-950/50' : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'}
                                        `}
                                    >
                                        {/* Rank */}
                                        <div className="w-8 flex-shrink-0 text-center">
                                            {medal ? (
                                                <span className="text-xl">{medal}</span>
                                            ) : (
                                                <span className={`text-sm font-black ${player.isMe ? 'text-sky-700 dark:text-sky-300' : 'text-gray-500 dark:text-gray-400'}`}>
                                                    #{player.displayRank}
                                                </span>
                                            )}
                                        </div>

                                        {/* Avatar */}
                                        <Avatar name={player.name} src={player.avatar} size="sm" gradient={isTop3 ? podiumStyles[player.displayRank]?.avatarGrad : undefined} />

                                        {/* Info */}
                                        <div className="min-w-0 flex-1">
                                            <p className={`truncate text-sm font-black ${player.isMe ? 'text-sky-800 dark:text-sky-200' : 'text-gray-900 dark:text-white'}`}>
                                                {player.name}
                                                {player.isMe && (
                                                    <span className="ml-1.5 rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-black text-white">Kamu</span>
                                                )}
                                            </p>
                                            <div className="mt-1 flex flex-wrap items-center gap-2">
                                                <p className="truncate text-xs font-semibold text-gray-500 dark:text-gray-400">{player.level}</p>
                                                {player.league && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-black text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                        <LeagueIcon iconKey={player.league.icon} logoUrl={player.league.logo_url} className="h-7 w-7" />
                                                        {player.league.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Streak */}
                                        {player.streak > 0 && (
                                            <span className="flex flex-shrink-0 items-center gap-0.5 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-black text-orange-600 dark:bg-orange-950/60 dark:text-orange-300">
                                                <LocalFireDepartmentIcon style={{ fontSize: 13 }} />
                                                {player.streak}
                                            </span>
                                        )}

                                        {/* XP */}
                                        <div className="flex-shrink-0 text-right">
                                            <p className={`text-base font-black ${player.isMe ? 'text-sky-700 dark:text-sky-300' : isTop3 ? 'text-amber-600 dark:text-amber-300' : 'text-gray-900 dark:text-white'}`}>
                                                {player.xp?.toLocaleString()}
                                            </p>
                                            <p className="text-[10px] font-extrabold uppercase text-gray-400">XP</p>
                                        </div>
                                    </motion.div>
                                );
                            })}

                            {visiblePlayers.length === 0 && (
                                <div className="py-16 text-center font-bold text-gray-500 dark:text-gray-400">
                                    <EmojiEventsIcon style={{ fontSize: 48 }} className="mb-3 opacity-30" />
                                    <p>Belum ada pemain</p>
                                </div>
                            )}
                        </div>
                    </div>
                    </main>

                    <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
                        <div className="rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-[0_6px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(180,83,9,0.28)]">
                            <p className="text-[11px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">Posisi Saya</p>
                            {mePlayer ? (
                                <div className="mt-4">
                                    <div className="flex items-center gap-3">
                                        <Avatar name={mePlayer.name} src={mePlayer.avatar} size="lg" />
                                        <div className="min-w-0">
                                            <p className="truncate text-lg font-black text-gray-900 dark:text-white">{mePlayer.name}</p>
                                            <p className="text-sm font-extrabold text-gray-500 dark:text-gray-400">Rank #{mePlayer.displayRank || mePlayer.rank}</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-3">
                                        <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-3 shadow-[0_3px_0_0_#fde68a] dark:border-amber-800/60 dark:bg-amber-950/30">
                                            <p className="text-lg font-black text-amber-600 dark:text-amber-300">{Number(mePlayer.xp || 0).toLocaleString()}</p>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">XP</p>
                                        </div>
                                        <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/70 p-3 shadow-[0_3px_0_0_#fed7aa] dark:border-orange-800/60 dark:bg-orange-950/30">
                                            <p className="text-lg font-black text-orange-600 dark:text-orange-300">{mePlayer.streak || 0}</p>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-orange-600">Streak</p>
                                        </div>
                                    </div>
                                    {mePlayer.league && (
                                        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100 px-3 py-1.5 text-xs font-black text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                            <LeagueIcon iconKey={mePlayer.league.icon} logoUrl={mePlayer.league.logo_url} className="h-12 w-12" />
                                            {mePlayer.league.name}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="mt-4 rounded-2xl border-2 border-dashed border-gray-200 p-4 text-sm font-bold text-gray-500 dark:border-gray-800 dark:text-gray-400">{activeLeague ? 'Kamu tidak berada di liga ini. Pilih Semua Liga untuk melihat posisimu.' : 'Posisimu belum tersedia.'}</p>
                            )}
                        </div>

                        {mePlayer && (
                            <div className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                                <p className="text-[11px] font-black uppercase tracking-widest text-[#46A302] dark:text-[#7ce030]">Target Berikutnya</p>
                                <div className="mt-4 space-y-3">
                                    <div className="rounded-2xl border-2 border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                                        <p className="text-sm font-black text-gray-900 dark:text-white">Kejar Peringkat</p>
                                        <p className="mt-1 text-xs font-semibold text-gray-600 dark:text-gray-400">
                                            {myPosition?.next_rank_name
                                                ? `${xpToCatchUp.toLocaleString()} XP lagi untuk mengejar ${myPosition.next_rank_name}.`
                                                : playerAboveMe
                                                ? `${xpToCatchUp.toLocaleString()} XP lagi untuk mengejar ${playerAboveMe.name}.`
                                                : 'Kamu sudah di posisi teratas pada filter ini.'}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl border-2 border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                                        <p className="text-sm font-black text-gray-900 dark:text-white">Liga Berikutnya</p>
                                        <p className="mt-1 text-xs font-semibold text-gray-600 dark:text-gray-400">
                                            {nextLeague && xpToNextLeague !== null ? `${xpToNextLeague.toLocaleString()} XP menuju ${nextLeague.name}.` : 'Kamu berada di liga tertinggi atau liga belum tersedia.'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </AuthenticatedLayout>
        </MotionConfig>
    );
}
