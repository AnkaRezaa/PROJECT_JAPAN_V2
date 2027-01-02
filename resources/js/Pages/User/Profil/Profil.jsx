import React, { useEffect, useState } from 'react';
import { loadFontPreset } from '@/lib/fonts';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import ConfirmActionDialog from '@/Components/UI/ConfirmActionDialog';
import LeagueIcon from '@/Components/Gamification/LeagueIcon';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import theme from '@/Components/theme/themes';

import PersonIcon from '@mui/icons-material/Person';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import BoltIcon from '@mui/icons-material/Bolt';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import LockIcon from '@mui/icons-material/Lock';
import PaletteIcon from '@mui/icons-material/Palette';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import TranslateIcon from '@mui/icons-material/Translate';
import {
    areSoundEffectsEnabled,
    playSoundEffect,
    setSoundEffectsEnabled,
} from '@/Components/UI/SoundEffects';

const DEFAULT_LEAGUE_TIERS = [
    { name: 'Bronze', min_xp: 0, icon: 'bronze_kabuto' },
    { name: 'Silver', min_xp: 500, icon: 'silver_shuriken' },
    { name: 'Gold', min_xp: 2000, icon: 'gold_sakura' },
    { name: 'Diamond', min_xp: 5000, icon: 'diamond_torii' },
    { name: 'Amethyst', min_xp: 12000, icon: 'amethyst_scroll' },
];

const LEAGUE_STYLES = [
    { color: 'text-amber-700 dark:text-amber-500', bar: 'bg-amber-500', frame: 'from-amber-500 to-orange-700 shadow-amber-500/25' },
    { color: 'text-slate-600 dark:text-slate-400', bar: 'bg-slate-500', frame: 'from-slate-300 to-slate-700 shadow-slate-500/25' },
    { color: 'text-yellow-600 dark:text-yellow-400', bar: 'bg-yellow-500', frame: 'from-yellow-300 to-amber-600 shadow-yellow-500/25' },
    { color: 'text-brand-600 dark:text-brand-400', bar: 'bg-brand-500', frame: 'from-cyan-300 via-brand-500 to-rose-700 shadow-brand-500/25' },
    { color: 'text-purple-600 dark:text-purple-400', bar: 'bg-purple-500', frame: 'from-fuchsia-400 to-purple-800 shadow-purple-500/25' },
];

const normalizeLeagueTiers = (leagues = []) => {
    const source = leagues.length ? leagues : DEFAULT_LEAGUE_TIERS;

    return source
        .map((league, index) => ({
            name: league.name || 'Liga',
            min: Number(league.min_xp ?? league.min ?? 0),
            logo_url: league.logo_url,
            icon: league.icon || 'bronze_kabuto',
            ...(LEAGUE_STYLES[index] || LEAGUE_STYLES[LEAGUE_STYLES.length - 1]),
        }))
        .sort((a, b) => a.min - b.min);
};

const getLeague = (xp, tiers) => {
    const xpNum = parseInt(String(xp).replace(/\D/g, '')) || 0;
    return [...tiers].reverse().find(t => xpNum >= t.min) || tiers[0];
};

const InputField = ({ label, type = 'text', value, defaultValue, onChange, placeholder, disabled, error, autoComplete }) => (
    <div>
        <label className="mb-2 block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">{label}</label>
        <input
            type={type}
            value={value}
            defaultValue={defaultValue}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            autoComplete={autoComplete}
            className={`w-full rounded-2xl border-2 bg-white px-4 py-3 text-sm font-bold text-gray-800 placeholder-gray-400 transition-all focus:border-sky-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-gray-950 dark:text-gray-100 dark:placeholder-gray-500 dark:focus:border-sky-500 ${error ? 'border-rose-500 dark:border-rose-500' : 'border-gray-200 dark:border-gray-700'}`}
        />
        {error && <p className="mt-1.5 text-xs font-bold text-rose-500">{error}</p>}
    </div>
);

const JapanesePattern = () => (
    <svg className="absolute inset-0 w-full h-full opacity-5 dark:opacity-[0.03] pointer-events-none text-gray-900 dark:text-white" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <pattern id="jppattern" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 20 L20 0 L40 20 L20 40 Z" fill="none" stroke="currentColor" strokeWidth="1" />
                <path d="M10 20 L20 10 L30 20 L20 30 Z" fill="none" stroke="currentColor" strokeWidth="1" />
            </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="url(#jppattern)" />
    </svg>
);

const transactionTone = (status) => {
    if (status === 'success') {
        return {
            icon: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 dark:text-emerald-400',
            badge: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400',
        };
    }

    if (status === 'pending') {
        return {
            icon: 'bg-amber-50 dark:bg-amber-900/20 text-amber-500 dark:text-amber-400',
            badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400',
        };
    }

    return {
        icon: 'bg-rose-50 dark:bg-rose-900/20 text-rose-500 dark:text-rose-400',
        badge: 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400',
    };
};

const FONT_PRESETS = [
    {
        key: 'modern',
        name: 'Modern (Bawaan)',
        pairLabel: 'Plus Jakarta Sans + Noto Sans JP',
        sampleJp: '日本語の勉強',
        sampleLatin: 'Konsistensi Belajar',
        fontClass: 'font-pair-modern',
        badge: 'Standar JLPT',
    },
    {
        key: 'textbook',
        name: 'Buku Teks',
        pairLabel: 'Lexend + Klee One',
        sampleJp: '日本語の勉強',
        sampleLatin: 'Konsistensi Belajar',
        fontClass: 'font-pair-textbook',
        badge: 'Tulisan Tangan',
    },
    {
        key: 'rounded',
        name: 'Membulat',
        pairLabel: 'Nunito + Zen Maru Gothic',
        sampleJp: '日本語の勉強',
        sampleLatin: 'Konsistensi Belajar',
        fontClass: 'font-pair-rounded',
        badge: 'Ramah di Mata',
    },
    {
        key: 'traditional',
        name: 'Klasik',
        pairLabel: 'Plus Jakarta Sans + Yuji Syuku',
        sampleJp: '日本語の勉強',
        sampleLatin: 'Konsistensi Belajar',
        fontClass: 'font-pair-traditional',
        badge: 'Gaya Kuas',
    },
];

const resolveFontPreset = () => {
    if (typeof window === 'undefined') {
        return 'modern';
    }

    return window.localStorage.getItem('tokuup_font_preset') || 'modern';
};

const resolveThemeLabel = () => {
    if (typeof window === 'undefined') {
        return 'System';
    }

    const mode = window.localStorage.getItem('theme') || 'system';

    if (mode === 'dark') {
        return 'Dark';
    }

    if (mode === 'light') {
        return 'Light';
    }

    return 'System';
};

export default function Profile({ recentTransactions = [], achievements = [], gamificationSettings = {}, deletionAuth = {}, referralsEnabled = false }) {
    const { user } = usePage().props.auth;
    const [copyStatus, setCopyStatus] = useState('');
    const copyTokuId = async () => {
        try {
            await navigator.clipboard.writeText(user.toku_id);
            setCopyStatus('Tersalin');
        } catch {
            setCopyStatus('Pilih ID untuk menyalin manual');
        }
    };
    const passwordLoginEnabled = deletionAuth.password_login_enabled !== false;
    const googleReauthenticated = Boolean(deletionAuth.google_reauthenticated);
    const [activeTab, setActiveTab] = useState(() => {
        if (deletionAuth.open_dialog) return 'settings';
        const tab = new URLSearchParams(window.location.search).get('tab');
        return ['accessKey', 'billing'].includes(tab) ? tab : 'stats';
    });
    const [deleteConfirm, setDeleteConfirm] = useState(Boolean(deletionAuth.open_dialog));
    const [themeLabel, setThemeLabel] = useState(resolveThemeLabel);
    const [selectedFont, setSelectedFont] = useState(resolveFontPreset);
    const [activeFontPreset, setActiveFontPreset] = useState(resolveFontPreset);
    const [fontAppliedMessage, setFontAppliedMessage] = useState(false);
    const [soundEffectsEnabled, setSoundEffectsEnabledState] = useState(areSoundEffectsEnabled);

    useEffect(() => {
        if (activeTab === 'settings') FONT_PRESETS.forEach(({ key }) => loadFontPreset(key));
    }, [activeTab]);

    const applyFontPreset = (presetKey) => {
        const key = presetKey || selectedFont;
        setSelectedFont(key);
        setActiveFontPreset(key);
        loadFontPreset(key);
        try {
            window.localStorage.setItem('tokuup_font_preset', key);
            document.documentElement.setAttribute('data-font-preset', key);
            setFontAppliedMessage(true);
            setTimeout(() => setFontAppliedMessage(false), 3500);
        } catch (e) {}
    };
    const [learningPreferences, setLearningPreferences] = useState({
        show_romaji: Boolean(user.show_romaji),
        show_indonesian_translation: Boolean(user.show_indonesian_translation),
    });
    const accessKeyForm = useForm({ code: '' });
    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });
    const [passwordSaved, setPasswordSaved] = useState(false);
    const deleteAccountForm = useForm({
        confirmation_username: '',
        password: '',
    });
    const accessStatus = user.access_status || {};
    const transactionInvoices = recentTransactions.map((transaction) => ({
        id: transaction.code || transaction.transaction_code || null,
        date: transaction.created_at_label || 'Tanggal belum tersedia',
        plan: `${transaction.plan}${transaction.scope_label ? ` - ${transaction.scope_label}` : ''}`,
        price: transaction.amount_formatted,
        status: transaction.status,
        statusLabel: transaction.status_label || (transaction.status === 'success' ? 'Berhasil' : 'Gagal'),
    }));

    useEffect(() => {
        const syncThemeLabel = () => setThemeLabel(resolveThemeLabel());

        syncThemeLabel();
        window.addEventListener('storage', syncThemeLabel);
        window.addEventListener('toku-up:theme-changed', syncThemeLabel);

        return () => {
            window.removeEventListener('storage', syncThemeLabel);
            window.removeEventListener('toku-up:theme-changed', syncThemeLabel);
        };
    }, []);

    useEffect(() => {
        const syncSoundEffects = () => setSoundEffectsEnabledState(areSoundEffectsEnabled());

        window.addEventListener('storage', syncSoundEffects);
        window.addEventListener('toku-up:sound-effects-changed', syncSoundEffects);

        return () => {
            window.removeEventListener('storage', syncSoundEffects);
            window.removeEventListener('toku-up:sound-effects-changed', syncSoundEffects);
        };
    }, []);

    const toggleSoundEffects = () => {
        const nextValue = !soundEffectsEnabled;
        setSoundEffectsEnabled(nextValue);
        setSoundEffectsEnabledState(nextValue);

        if (nextValue) {
            playSoundEffect('select');
        }
    };

    const updateLearningPreference = (key) => {
        const nextPreferences = { ...learningPreferences, [key]: !learningPreferences[key] };
        setLearningPreferences(nextPreferences);
        router.patch(route('profile.learning-preferences.update'), nextPreferences, {
            preserveScroll: true,
            preserveState: true,
            onError: () => setLearningPreferences(learningPreferences),
        });
    };

    const submitPassword = (event) => {
        event.preventDefault();
        passwordForm.put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => {
                passwordForm.reset();
                setPasswordSaved(true);
                setTimeout(() => setPasswordSaved(false), 2500);
            },
        });
    };

    const submitAccessKey = (event) => {
        event.preventDefault();
        accessKeyForm.post(route('profile.access-keys.redeem'), {
            preserveScroll: true,
            onSuccess: () => accessKeyForm.reset(),
        });
    };

    const deleteAccount = () => {
        deleteAccountForm.delete(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteConfirm(false);
                deleteAccountForm.reset();
            },
        });
    };

    const confirmAccountDeletion = () => {
        if (!passwordLoginEnabled && !googleReauthenticated) {
            window.location.assign(route('profile.delete.google.redirect'));
            return;
        }

        deleteAccount();
    };

    const xp = user.xp || 0;
    const streak = user.streak_count || 0;
    const isPrem = Boolean(accessStatus.is_premium);
    const shouldShowUpgrade = accessStatus.should_show_upgrade ?? !isPrem;
    const accessEnded = accessStatus.state === 'expired';
    const leagueTiers = normalizeLeagueTiers(gamificationSettings.leagues || []);
    const league = getLeague(xp, leagueTiers);

    const currentTierIndex = leagueTiers.findIndex(t => t.name === league.name);
    const nextTier = leagueTiers[currentTierIndex + 1];
    const progressPct = nextTier 
        ? Math.min(100, Math.round(((xp - league.min) / (nextTier.min - league.min)) * 100))
        : 100;
    const achievementSlots = Array.from({ length: 8 }, (_, index) => achievements[index] || null);
    const achievementPreviewCount = achievements.length;
    const nextAchievementHint = achievements.length > 0
        ? 'Pertahankan streak dan skor kuis untuk membuka lencana berikutnya.'
        : 'Selesaikan kuis pertamamu atau modul mingguan untuk membuka lencana.';

    return (
        <MotionConfig reducedMotion="user">
        <AuthenticatedLayout header={false}>
            <Head title={`Profil ${user.username} — TOKU-UP`} />

            <div className="relative min-h-screen overflow-x-clip bg-[#f7f9f8] px-4 py-8 font-sans transition-colors duration-300 dark:bg-gray-950 sm:px-6">

                <div className="relative z-10 mx-auto max-w-6xl">
                    {referralsEnabled && <div className="mb-5 flex justify-end"><Link href={route('user.referrals.index')} className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-4 text-xs font-black text-sky-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 dark:border-gray-800 dark:bg-gray-900 dark:text-sky-300 dark:shadow-[0_3px_0_0_#111827]"><PersonIcon fontSize="small" />Undang Teman</Link></div>}
                    {/* Bento Grid Container */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* ── SIDEBAR KIRI ── */}
                        <div className="space-y-6 lg:col-span-4">
                            {/* Card 1: Profil */}
                            <div className="relative overflow-hidden rounded-3xl border-2 border-gray-200 bg-white p-7 text-center shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                                {isPrem && (
                                    <div className="absolute left-4 top-4 flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-amber-950 shadow-[0_3px_0_0_#d97706]">
                                        <WorkspacePremiumIcon sx={{ fontSize: 14 }} /> {accessStatus.label}
                                    </div>
                                )}

                                <div className="relative mt-4 mb-5 inline-block">
                                    <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-3xl border-4 border-[#58CC02] bg-[#58CC02] text-5xl font-black text-white shadow-[0_5px_0_0_#46A302]">
                                        {user?.avatar ? (
                                            <img src={user.avatar} alt="Profile" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                                        ) : (
                                            user?.username?.charAt(0).toUpperCase()
                                        )}
                                    </div>
                                </div>

                                <h1 className="text-2xl font-black tracking-tight text-gray-950 dark:text-white">{user.username}</h1>
                                <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">{user.email}</p>
                                {user.toku_id && (
                                    <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
                                        <span className="text-gray-500 dark:text-gray-400">TokuUp ID</span>
                                        <strong className="select-all font-mono text-gray-900 dark:text-white">{user.toku_id}</strong>
                                        <button type="button" onClick={copyTokuId} aria-label="Salin TokuUp ID"
                                            className="rounded-lg px-2 py-1 font-bold text-green-700 hover:bg-green-50 dark:text-green-300 dark:hover:bg-green-950">
                                            Salin
                                        </button>
                                        <span role="status" className="text-xs text-gray-600 dark:text-gray-300">{copyStatus}</span>
                                    </div>
                                )}
                                {!isPrem && <p className="mt-3 text-sm font-black text-gray-800 dark:text-gray-200">{accessStatus.label}</p>}
                                <p className="mt-1 text-xs font-semibold text-gray-600 dark:text-gray-300">{accessStatus.detail}</p>
                                {accessStatus.classes?.length > 0 && (
                                    <button type="button" onClick={() => setActiveTab('billing')} className="mt-2 text-sm font-bold text-sky-700 underline underline-offset-4 dark:text-sky-300">Lihat akses per kelas</button>
                                )}
                            </div>

                            {/* Card 2: Menu Navigasi */}
                            <div className="rounded-3xl border-2 border-gray-200 bg-white p-4 shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                                <nav className="flex flex-col gap-2">
                                    {[
                                        { id: 'stats', label: 'Dashboard Profil', icon: <PersonIcon /> },
                                        { id: 'settings', label: 'Pengaturan Akun', icon: <ManageAccountsIcon /> },
                                        { id: 'billing', label: 'Akses Kelas dan Tagihan', icon: <ReceiptLongIcon /> },
                                        { id: 'accessKey', label: 'Access Key', icon: <VpnKeyIcon /> },
                                    ].map((item) => (
                                        <button
                                            key={item.id}
                                            data-tour={`profile-${item.id}`}
                                            onClick={() => setActiveTab(item.id)}
                                            className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-sm font-extrabold transition-all active:translate-y-[1px] active:shadow-none
                                                ${activeTab === item.id
                                                    ? 'border-sky-400 bg-sky-50 text-sky-700 shadow-[0_3px_0_0_#bae6fd] dark:border-sky-500/70 dark:bg-sky-950/50 dark:text-sky-300 dark:shadow-[0_3px_0_0_rgba(14,165,233,0.28)]'
                                                    : 'border-transparent text-gray-600 hover:border-gray-200 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-300 dark:hover:border-gray-800 dark:hover:bg-gray-800/60 dark:hover:text-white'}`}
                                        >
                                            <span className={`${activeTab === item.id ? 'text-sky-600 dark:text-sky-300' : 'text-gray-400 dark:text-gray-500'}`}>
                                                {item.icon}
                                            </span>
                                            {item.label}
                                        </button>
                                    ))}
                                </nav>
                            </div>

                        </div>

                        {/* ── KONTEN KANAN ── */}
                        <div className="lg:col-span-8">
                            <AnimatePresence mode="wait">
                                
                                {/* ── TAB STATS ── */}
                                {activeTab === 'stats' && (
                                    <motion.div
                                        key="stats"
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2 }}
                                        className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 sm:gap-6"
                                    >
                                        {/* Streak Card */}
                                        <div className="relative col-span-1 flex flex-col justify-center overflow-hidden rounded-3xl border-2 border-orange-200 bg-white p-5 shadow-[0_6px_0_0_#fed7aa] transition-colors dark:border-orange-800/60 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(194,65,12,0.25)] sm:p-7">
                                            <div className="relative z-10">
                                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-500 dark:bg-orange-950/60 dark:text-orange-400">
                                                    <LocalFireDepartmentIcon sx={{ fontSize: 26 }} />
                                                </div>
                                                <h3 className="text-3xl font-black tracking-tight text-orange-600 dark:text-orange-400 sm:text-4xl">{streak}</h3>
                                                <p className="mt-1 text-[10px] font-black uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400 sm:text-xs sm:tracking-widest">Hari Streak</p>
                                            </div>
                                        </div>

                                        {/* XP Card */}
                                        <div className="relative col-span-1 flex flex-col justify-center overflow-hidden rounded-3xl border-2 border-[#58CC02]/45 bg-white p-5 shadow-[0_6px_0_0_#d9f99d] transition-colors dark:border-[#58CC02]/40 dark:bg-gray-900 dark:shadow-[0_6px_0_0_rgba(88,204,2,0.18)] sm:p-7">
                                            <div className="relative z-10">
                                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                    <BoltIcon sx={{ fontSize: 26 }} />
                                                </div>
                                                <h3 className="break-words text-3xl font-black tracking-tight text-[#46A302] dark:text-[#7ce030] sm:text-4xl">{xp.toLocaleString()}</h3>
                                                <p className="mt-1 text-[10px] font-black uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400 sm:text-xs sm:tracking-widest">Total XP</p>
                                            </div>
                                        </div>

                                        {/* League / Liga Card */}
                                        <div className="col-span-1 rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] min-[380px]:col-span-2 sm:p-7">
                                            <div className="mb-6 flex items-center gap-2.5">
                                                <EmojiEventsIcon className="text-amber-500" />
                                                <h3 className="text-lg font-black text-gray-950 dark:text-white">Perjalanan Liga</h3>
                                            </div>

                                            <div className="mb-8 flex items-center gap-6">
                                                <div className={`flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-white/40 bg-gradient-to-br ${league.frame} text-white shadow-lg`}>
                                                    <LeagueIcon iconKey={league.icon} logoUrl={league.logo_url} className="h-16 w-16 drop-shadow" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="mb-1 text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">Liga Saat Ini</p>
                                                    <h4 className={`text-2xl font-black ${league.color}`}>{league.name}</h4>
                                                    {nextTier ? (
                                                        <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                            Sisa <strong className="text-gray-950 dark:text-white">{(nextTier.min - xp).toLocaleString()} XP</strong> untuk naik ke {nextTier.name}
                                                        </p>
                                                    ) : (
                                                        <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-400">Anda berada di liga tertinggi!</p>
                                                    )}
                                                </div>
                                            </div>

                                            {nextTier && (
                                                <div className="relative">
                                                    <div className="mb-2 flex justify-between text-xs font-black text-gray-500 dark:text-gray-400">
                                                        <span>{league.min.toLocaleString()} XP</span>
                                                        <span>{nextTier.min.toLocaleString()} XP</span>
                                                    </div>
                                                    <div className="h-4 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${progressPct}%` }}
                                                            transition={{ duration: 1, ease: "easeOut" }}
                                                            className={`relative h-full rounded-full ${league.bar}`}
                                                        >
                                                            {progressPct > 0 && <div className="mx-1.5 mt-0.5 h-1 rounded-full bg-white/35" />}
                                                        </motion.div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Badges / Pencapaian Card */}
                                        <div className="col-span-2 overflow-hidden rounded-3xl border-2 border-gray-200 bg-white shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]">
                                            <div className="relative overflow-hidden bg-gradient-to-br from-[#46A302] via-[#58CC02] to-teal-600 p-6 text-white sm:p-7">
                                                <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
                                                <div className="absolute bottom-0 right-8 text-8xl font-black text-white/10">達</div>
                                                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                                                    <div>
                                                        <div className="mb-3 flex items-center gap-2">
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                                                                <MilitaryTechIcon />
                                                            </div>
                                                            <p className="text-xs font-black uppercase tracking-[0.2em] text-white/90">Achievement Board</p>
                                                        </div>
                                                        <h3 className="text-2xl font-black tracking-tight">Pencapaian</h3>
                                                        <p className="mt-1.5 max-w-xl text-sm font-semibold text-white/90">{nextAchievementHint}</p>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 text-center">
                                                        <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur">
                                                            <p className="text-2xl font-black">{achievementPreviewCount}</p>
                                                            <p className="text-[10px] font-black uppercase tracking-widest text-white/85">Terbuka</p>
                                                        </div>
                                                        <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur">
                                                            <p className="text-2xl font-black">{achievementSlots.length}</p>
                                                            <p className="text-[10px] font-black uppercase tracking-widest text-white/85">Slot</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="p-5 sm:p-6">
                                                <div className="mb-5 flex items-center justify-between gap-3">
                                                    <div>
                                                        <p className="text-sm font-black text-gray-900 dark:text-white">Galeri Lencana</p>
                                                        <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                            {achievementPreviewCount > 0 ? 'Lencana terbaru dan slot target berikutnya.' : 'Slot lencana tersedia untuk pencapaian berikutnya.'}
                                                        </p>
                                                    </div>
                                                    <Link href={route('user.progress')} className="rounded-2xl border-2 border-gray-200 bg-white px-4 py-2 text-xs font-black uppercase tracking-wide text-sky-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 dark:border-gray-700 dark:bg-gray-900 dark:text-sky-300 dark:shadow-[0_3px_0_0_#111827]">
                                                        Lihat Semua
                                                    </Link>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                                    {achievementSlots.map((achievement, idx) => {
                                                        const tone = [
                                                            'from-emerald-400 to-teal-600 shadow-emerald-500/20',
                                                            'from-violet-400 to-purple-700 shadow-violet-500/20',
                                                            'from-sky-400 to-blue-700 shadow-sky-500/20',
                                                            'from-amber-400 to-orange-600 shadow-amber-500/20',
                                                        ][idx % 4];

                                                        if (!achievement) {
                                                            return (
                                                                <div key={`locked-${idx}`} className="group rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 p-4 text-center transition hover:border-sky-300 hover:bg-sky-50/40 dark:border-gray-700 dark:bg-gray-800/40 dark:hover:border-sky-800">
                                                                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-gray-200 bg-white text-gray-300 transition group-hover:text-sky-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-600">
                                                                        <LockIcon sx={{ fontSize: 20 }} />
                                                                    </div>
                                                                    <p className="text-xs font-black text-gray-400 dark:text-gray-500">Terkunci</p>
                                                                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Target Baru</p>
                                                                </div>
                                                            );
                                                        }

                                                        return (
                                                            <div key={achievement.id} className="rounded-2xl border-2 border-gray-200 bg-white p-4 text-center shadow-[0_4px_0_0_#e5e7eb] transition hover:border-sky-300 dark:border-gray-800 dark:bg-gray-950 dark:shadow-[0_4px_0_0_#111827]">
                                                                <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-xl text-white shadow-md`}>
                                                                    {achievement.icon || <MilitaryTechIcon />}
                                                                </div>
                                                                <p className="line-clamp-2 min-h-[2.25rem] text-sm font-black leading-tight text-gray-800 dark:text-gray-200">{achievement.name}</p>
                                                                <p className="mt-2 text-[10px] font-black uppercase tracking-wider text-[#46A302] dark:text-[#7ce030]">+{achievement.xp_reward || 0} XP</p>
                                                                {achievement.unlocked_at_label && (
                                                                    <p className="mt-1 text-[10px] font-semibold text-gray-400">{achievement.unlocked_at_label}</p>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {/* ── TAB PENGATURAN ── */}
                                {activeTab === 'settings' && (
                                    <motion.div
                                        key="settings"
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2 }}
                                        className="space-y-6"
                                    >
                                        <div className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-8">
                                            <div className="mb-6 flex items-center gap-2.5">
                                                <ManageAccountsIcon className="text-sky-600 dark:text-sky-400" />
                                                <h3 className="text-lg font-black text-gray-950 dark:text-white">Pengaturan Akun</h3>
                                            </div>

                                            <div className="space-y-8">
                                                {/* Penampilan */}
                                                <div>
                                                    <h4 className="mb-4 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Penampilan</h4>
                                                    <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60 sm:flex-row sm:items-center">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                                                                <PaletteIcon sx={{ fontSize: 20 }} />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-black text-gray-800 dark:text-gray-200">Mode Tampilan</p>
                                                                <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">Ubah tema melalui tombol di bagian kanan atas.</p>
                                                            </div>
                                                        </div>
                                                        <span className="shrink-0 rounded-xl border-2 border-gray-200 bg-white px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white">
                                                            {themeLabel}
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 flex flex-col gap-4 rounded-2xl border-2 border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60 sm:flex-row sm:items-center sm:justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                                                                {soundEffectsEnabled ? <VolumeUpIcon sx={{ fontSize: 20 }} /> : <VolumeOffIcon sx={{ fontSize: 20 }} />}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-black text-gray-800 dark:text-gray-200">Efek Suara</p>
                                                                <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">Suara pemberitahuan untuk kuis, flashcard, roadmap, dan pembayaran.</p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={toggleSoundEffects}
                                                            aria-pressed={soundEffectsEnabled}
                                                            className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-2xl px-4 py-2 text-xs font-black uppercase tracking-wider transition active:translate-y-[1px] active:shadow-none ${soundEffectsEnabled
                                                                ? 'bg-[#58CC02] text-white shadow-[0_3px_0_0_#46A302] hover:bg-[#4ec002]'
                                                                : 'border-2 border-gray-200 bg-white text-gray-600 shadow-[0_3px_0_0_#e5e7eb] hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827]'}`}
                                                        >
                                                            {soundEffectsEnabled ? 'Aktif' : 'Nonaktif'}
                                                        </button>
                                                    </div>
                                                    <div className="mt-3 rounded-2xl border-2 border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                                                        <div className="flex items-start gap-3">
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
                                                                <TranslateIcon sx={{ fontSize: 20 }} />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-black text-gray-800 dark:text-gray-200">Bantuan Baca Jepang</p>
                                                                <p className="mt-0.5 text-xs font-medium leading-5 text-gray-500 dark:text-gray-400">Atur bantuan membaca yang ditampilkan pada materi, flashcard, kuis, dan berita.</p>
                                                            </div>
                                                        </div>
                                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                                            {[
                                                                { key: 'show_romaji', label: 'Romaji', description: 'Tampilkan ejaan Latin di bawah teks bahasa Jepang.' },
                                                                { key: 'show_indonesian_translation', label: 'Terjemahan Indonesia', description: 'Tampilkan terjemahan bahasa Indonesia jika tersedia pada materi.' },
                                                            ].map((preference) => (
                                                                <button
                                                                    key={preference.key}
                                                                    type="button"
                                                                    onClick={() => updateLearningPreference(preference.key)}
                                                                    aria-pressed={learningPreferences[preference.key]}
                                                                    className={`flex min-h-[4.5rem] items-center justify-between gap-4 rounded-2xl border-2 px-4 py-3 text-left transition ${learningPreferences[preference.key]
                                                                        ? 'border-sky-400 bg-sky-50 text-sky-900 shadow-[0_3px_0_0_#bae6fd] dark:border-sky-500/70 dark:bg-sky-950/40 dark:text-sky-100'
                                                                        : 'border-gray-200 bg-white text-gray-600 shadow-[0_3px_0_0_#e5e7eb] hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:shadow-[0_3px_0_0_#111827]'}`}
                                                                >
                                                                    <span className="min-w-0">
                                                                        <span className="block text-sm font-black">{preference.label}</span>
                                                                        <span className="mt-0.5 block text-xs font-medium leading-5 text-gray-500 dark:text-gray-400">{preference.description}</span>
                                                                    </span>
                                                                    <span
                                                                        aria-hidden="true"
                                                                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${learningPreferences[preference.key] ? 'bg-[#58CC02]' : 'bg-gray-300 dark:bg-gray-600'}`}
                                                                    >
                                                                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${learningPreferences[preference.key] ? 'translate-x-[1.375rem]' : 'translate-x-0.5'}`} />
                                                                    </span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <div className="mt-3 rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
                                                            <p lang="ja" className="text-base font-black text-gray-900 dark:text-white">日本語を勉強します</p>
                                                            <p lang="ja" className="mt-1 text-xs font-semibold text-sky-700 dark:text-sky-300">にほんごをべんきょうします</p>
                                                            {learningPreferences.show_romaji && <p className="mt-0.5 text-xs font-semibold text-gray-500 dark:text-gray-400">nihongo o benkyou shimasu</p>}
                                                            {learningPreferences.show_indonesian_translation && <p className="mt-1 text-xs font-bold text-[#46A302] dark:text-[#7ce030]">Saya belajar bahasa Jepang.</p>}
                                                        </div>
                                                    </div>

                                                    {/* Font Bahasa Jepang & Website */}
                                                    <div className="mt-3 rounded-2xl border-2 border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60">
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="flex items-start gap-3">
                                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                                    <TranslateIcon sx={{ fontSize: 20 }} />
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-black text-gray-800 dark:text-gray-200">Gaya Font Website & Bahasa Jepang</p>
                                                                    <p className="mt-0.5 text-xs font-medium leading-5 text-gray-500 dark:text-gray-400">Pilih jenis font yang digunakan di seluruh tombol, menu, modul, dan kuis.</p>
                                                                </div>
                                                            </div>
                                                            {fontAppliedMessage && (
                                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#58CC02]/15 px-3 py-1 text-xs font-black text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]">
                                                                    <CheckCircleIcon sx={{ fontSize: 16 }} />
                                                                    Tersimpan
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                                            {FONT_PRESETS.map((preset) => {
                                                                const isSelected = selectedFont === preset.key;
                                                                return (
                                                                    <button
                                                                        key={preset.key}
                                                                        type="button"
                                                                        onClick={() => setSelectedFont(preset.key)}
                                                                        aria-pressed={isSelected}
                                                                        className={`flex min-h-[4.75rem] flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition ${isSelected
                                                                            ? 'border-sky-400 bg-sky-50 text-sky-900 shadow-[0_3px_0_0_#bae6fd] dark:border-sky-500/70 dark:bg-sky-950/40 dark:text-sky-100'
                                                                            : 'border-gray-200 bg-white text-gray-700 shadow-[0_3px_0_0_#e5e7eb] hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:shadow-[0_3px_0_0_#111827]'}`}
                                                                    >
                                                                        <div className="flex w-full items-center justify-between gap-2">
                                                                            <span className="truncate text-sm font-black">{preset.name}</span>
                                                                            <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-[10px] font-extrabold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                                {preset.badge}
                                                                            </span>
                                                                        </div>
                                                                        <div className="mt-2 flex w-full items-baseline justify-between gap-2">
                                                                            <p className={`text-base font-black ${preset.fontClass}`} lang="ja">
                                                                                {preset.sampleJp}
                                                                            </p>
                                                                            <p className={`text-xs font-bold text-gray-500 dark:text-gray-400 ${preset.fontClass}`}>
                                                                                {preset.sampleLatin}
                                                                            </p>
                                                                        </div>
                                                                        <p className="mt-1 text-[11px] font-semibold text-gray-400 dark:text-gray-500">
                                                                            {preset.pairLabel}
                                                                        </p>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>

                                                        {/* Pratinjau Teks */}
                                                        <div className="mt-3 rounded-2xl border-2 border-dashed border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                                                            <div className="flex items-center justify-between">
                                                                <p className="text-[11px] font-black uppercase tracking-wider text-gray-400 dark:text-gray-500">Pratinjau Font Terpilih</p>
                                                                <span className="text-xs font-extrabold text-[#46A302] dark:text-[#7ce030]">
                                                                    {FONT_PRESETS.find(p => p.key === selectedFont)?.pairLabel}
                                                                </span>
                                                            </div>
                                                            <p lang="ja" className={`mt-2 text-lg font-black leading-snug text-gray-900 dark:text-white font-pair-${selectedFont}`}>
                                                                毎朝７時に起きて、朝ご飯を食べます。
                                                            </p>
                                                            <p className={`mt-1.5 text-sm font-bold text-gray-700 dark:text-gray-300 font-pair-${selectedFont}`}>
                                                                Latihan Kosakata, Tata Bahasa & Ujian Harian JLPT
                                                            </p>
                                                        </div>

                                                        {/* Tombol Terapkan */}
                                                        <div className="mt-4 flex items-center justify-end gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => applyFontPreset(selectedFont)}
                                                                disabled={activeFontPreset === selectedFont && !fontAppliedMessage}
                                                                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl px-5 text-xs font-black uppercase tracking-wider transition ${activeFontPreset === selectedFont
                                                                    ? 'cursor-default border-2 border-gray-200 bg-gray-100 text-gray-400 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-500'
                                                                    : 'bg-[#58CC02] text-white shadow-[0_4px_0_0_#46A302] hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none'}`}
                                                            >
                                                                <CheckCircleIcon sx={{ fontSize: 18 }} />
                                                                {activeFontPreset === selectedFont ? 'Font Sedang Aktif' : 'Terapkan Font ke Seluruh Website'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Kontak */}
                                                <div>
                                                    <h4 className="mb-4 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Informasi Kontak</h4>
                                                    <InputField label="Alamat Email" type="email" defaultValue={user.email} disabled />
                                                    <p className="mt-2 text-xs font-medium text-gray-400 dark:text-gray-500">Hubungi Admin untuk mengubah alamat email Anda.</p>
                                                </div>

                                                {/* Password */}
                                                <div>
                                                    <h4 className="mb-4 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Ubah Kata Sandi</h4>
                                                    {!passwordLoginEnabled ? (
                                                        <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-5 text-sm font-medium text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/25 dark:text-sky-300">
                                                            <p className="mb-1 font-black text-sky-950 dark:text-sky-200">Login Menggunakan Akun Google</p>
                                                            Akun Anda terhubung langsung dengan autentikasi Google dan tidak menggunakan kata sandi lokal terpisah.
                                                        </div>
                                                    ) : (
                                                        <form onSubmit={submitPassword}>
                                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                                <div className="sm:col-span-2">
                                                                    <InputField
                                                                        label="Sandi Lama"
                                                                        type="password"
                                                                        placeholder="••••••••"
                                                                        value={passwordForm.data.current_password}
                                                                        onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                                                        error={passwordForm.errors.current_password}
                                                                        autoComplete="current-password"
                                                                    />
                                                                </div>
                                                                <InputField
                                                                    label="Sandi Baru"
                                                                    type="password"
                                                                    placeholder="Minimal 8 karakter"
                                                                    value={passwordForm.data.password}
                                                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                                                    error={passwordForm.errors.password}
                                                                    autoComplete="new-password"
                                                                />
                                                                <InputField
                                                                    label="Ulangi Sandi"
                                                                    type="password"
                                                                    placeholder="Konfirmasi sandi baru"
                                                                    value={passwordForm.data.password_confirmation}
                                                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                                                    error={passwordForm.errors.password_confirmation}
                                                                    autoComplete="new-password"
                                                                />
                                                            </div>
                                                            <div className="mt-6 flex justify-end">
                                                                <button
                                                                    type="submit"
                                                                    disabled={passwordForm.processing}
                                                                    className="flex items-center gap-2 rounded-2xl bg-[#58CC02] px-6 py-3.5 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none disabled:opacity-60"
                                                                >
                                                                    {passwordSaved ? (
                                                                        <><CheckCircleIcon sx={{ fontSize: 18 }} /> Tersimpan!</>
                                                                    ) : passwordForm.processing ? (
                                                                        'Menyimpan...'
                                                                    ) : (
                                                                        'Simpan Perubahan'
                                                                    )}
                                                                </button>
                                                            </div>
                                                        </form>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Danger zone */}
                                        <div className="rounded-3xl border-2 border-rose-200 bg-rose-50/70 p-6 shadow-[0_6px_0_0_#fecdd3] transition-colors dark:border-rose-800/50 dark:bg-rose-950/25 dark:shadow-[0_6px_0_0_rgba(190,18,60,0.2)] sm:p-8">
                                            <div className="mb-4 flex items-center gap-2">
                                                <WarningAmberIcon sx={{ fontSize: 24, color: '#e11d48' }} />
                                                <h3 className="text-lg font-black text-rose-700 dark:text-rose-400">Zona Berbahaya</h3>
                                            </div>
                                            <p className="mb-6 text-sm font-medium leading-relaxed text-rose-700/90 dark:text-rose-300/90">
                                                Akun tidak dapat digunakan kembali setelah dihapus. Identitas pribadi akan dihapus, sedangkan riwayat pembayaran tetap disimpan tanpa data pribadi bila diwajibkan.
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() => setDeleteConfirm(true)}
                                                className="rounded-2xl border-2 border-rose-300 bg-white px-6 py-3 text-sm font-black text-rose-600 shadow-[0_4px_0_0_#fda4af] transition hover:bg-rose-50 active:translate-y-[2px] active:shadow-none dark:border-rose-800 dark:bg-gray-900 dark:text-rose-400 dark:shadow-[0_4px_0_0_rgba(190,18,60,0.25)]"
                                            >
                                                Hapus Akun Saya
                                            </button>
                                        </div>
                                    </motion.div>
                                )}

                                {/* ── TAB TAGIHAN ── */}
                                {activeTab === 'billing' && (
                                    <motion.div
                                        key="billing"
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2 }}
                                        className="space-y-6"
                                    >
                                        {/* Paket Saat Ini */}
                                        <div className={`flex flex-col gap-6 rounded-3xl border-2 p-6 transition-colors sm:flex-row sm:items-center sm:p-7
                                            ${isPrem ? 'border-amber-300 bg-amber-50/75 shadow-[0_6px_0_0_#fcd34d] dark:border-amber-800/60 dark:bg-amber-950/25 dark:shadow-[0_6px_0_0_rgba(180,83,9,0.28)]' : 'border-gray-200 bg-white shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]'}`}>
                                            <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl
                                                ${isPrem ? 'bg-amber-400 text-amber-950 shadow-[0_3px_0_0_#d97706]' : 'border-2 border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800'}`}>
                                                <WorkspacePremiumIcon sx={{ fontSize: 32 }} className={isPrem ? 'text-amber-950' : 'text-amber-500'} />
                                            </div>
                                            <div className="flex-1">
                                                <p className="mb-1 text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Akses kelas</p>
                                                <h3 className="text-xl font-black text-gray-950 dark:text-white">{accessStatus.label}</h3>
                                                <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                    {accessEnded ? 'Progres belajar tetap tersimpan. Perpanjang akses untuk melanjutkan.' : accessStatus.detail}
                                                </p>
                                            </div>
                                            {shouldShowUpgrade && (
                                                <Link href={route('pricing')}
                                                    className="shrink-0 rounded-2xl bg-[#58CC02] px-6 py-3.5 text-center text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none">
                                                    {isPrem || accessEnded ? 'Perpanjang Akses' : 'Lihat Paket'}
                                                </Link>
                                            )}
                                        </div>

                                        {accessStatus.classes?.length > 0 && (
                                            <section className="rounded-3xl border-2 border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
                                                <h3 className="text-lg font-black text-gray-950 dark:text-white">Masa akses per kelas</h3>
                                                <ul className="mt-2 divide-y divide-gray-200 dark:divide-gray-800">
                                                    {accessStatus.classes.map((item) => (
                                                        <li key={item.program_id} className="py-3 text-sm">
                                                            <p className="font-bold text-gray-950 dark:text-white">{item.title}</p>
                                                            <p className="mt-1 font-semibold text-gray-700 dark:text-gray-300">
                                                                {item.state === 'active' && (item.is_lifetime ? 'Akses materi permanen' : <>Aktif sampai {item.date_label}</>)}
                                                                {item.state === 'upcoming' && <>Terdaftar · Mulai {item.start_label}</>}
                                                                {item.state === 'expired' && <>Akses berakhir pada {item.date_label}.</>}
                                                                {item.state === 'cancelled' && 'Akses dibatalkan.'}
                                                                {item.state === 'unavailable' && (
                                                                    <>{item.published ? 'Keanggotaan belum aktif.' : 'Kelas tidak tersedia.'} {item.date_label && <>Langganan berlaku sampai {item.date_label}.</>} Hubungi admin.</>
                                                                )}
                                                            </p>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </section>
                                        )}

                                        {/* Riwayat */}
                                        <div className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-7">
                                            <div className="mb-6 flex items-center gap-2.5">
                                                <ReceiptLongIcon className="text-sky-600 dark:text-sky-400" />
                                                <h3 className="text-lg font-black text-gray-950 dark:text-white">Riwayat Transaksi</h3>
                                            </div>

                                            <div className="space-y-3">
                                                {transactionInvoices.map((inv) => inv.id && (
                                                    <Link
                                                        key={inv.id}
                                                        href={route('user.checkout', { transactionCode: inv.id })}
                                                        className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-400 dark:border-gray-800 dark:bg-gray-950 dark:shadow-[0_3px_0_0_#111827] dark:hover:border-sky-700 sm:flex-row sm:items-center"
                                                    >
                                                        <div className="flex items-center gap-4">
                                                            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${inv.status === 'success' ? 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]' : inv.status === 'pending' ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-rose-100 text-rose-500 dark:bg-rose-950/60 dark:text-rose-300'}`}>
                                                                {inv.status === 'success' ? <CheckCircleIcon /> : <WarningAmberIcon />}
                                                            </div>
                                                            <div>
                                                                <h4 className="text-sm font-black text-gray-900 dark:text-gray-100">{inv.plan}</h4>
                                                                <p className="mt-0.5 text-xs font-semibold text-gray-500 dark:text-gray-400">{inv.id} • {inv.date}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center justify-between gap-1 pl-16 sm:flex-col sm:items-end sm:justify-center sm:pl-0">
                                                            <p className="font-black text-gray-900 dark:text-white">{inv.price}</p>
                                                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider
                                                                ${inv.status === 'success' ? 'bg-[#58CC02]/15 text-[#46A302] dark:bg-[#58CC02]/20 dark:text-[#7ce030]' : inv.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'}`}>
                                                                {inv.statusLabel}
                                                            </span>
                                                        </div>
                                                    </Link>
                                                ))}
                                                {transactionInvoices.length === 0 && (
                                                    <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 px-5 py-8 text-center dark:border-gray-800 dark:bg-gray-950/60">
                                                        <ReceiptLongIcon sx={{ fontSize: 36 }} className="text-gray-300 dark:text-gray-700" />
                                                        <p className="mt-3 text-sm font-black text-gray-700 dark:text-gray-200">Belum ada transaksi</p>
                                                        <p className="mt-1 text-xs font-medium text-gray-400 dark:text-gray-500">
                                                            Riwayat pembayaran Midtrans atau access key akan tampil di sini.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {/* TAB ACCESS KEY */}
                                {activeTab === 'accessKey' && (
                                    <motion.div
                                        key="accessKey"
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2 }}
                                        className="space-y-6"
                                    >
                                        <div className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-[0_6px_0_0_#e5e7eb] transition-colors dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-7">
                                            <div className="mb-4 flex items-center gap-2.5">
                                                <VpnKeyIcon className="text-[#58CC02]" />
                                                <h3 className="text-lg font-black text-gray-950 dark:text-white">Access Key</h3>
                                            </div>
                                            <p className="mb-6 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Masukkan kode akses untuk membuka akses belajar pada kelas terkait.
                                            </p>
                                            <p className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-200">{accessStatus.detail}</p>
                                            <form onSubmit={submitAccessKey} className="flex flex-col gap-3 sm:flex-row">
                                                <input
                                                    value={accessKeyForm.data.code}
                                                    onChange={(event) => accessKeyForm.setData('code', event.target.value.toUpperCase())}
                                                    placeholder="JL-XXXX-XXXX"
                                                    className="h-12 flex-1 rounded-2xl border-2 border-gray-200 bg-white px-4 text-sm font-black uppercase tracking-widest text-gray-900 outline-none focus:border-sky-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:border-sky-500"
                                                />
                                                <button disabled={accessKeyForm.processing} className="h-12 rounded-2xl bg-[#58CC02] px-6 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#46A302] transition hover:bg-[#4ec002] active:translate-y-[2px] active:shadow-none disabled:opacity-50">
                                                    {accessKeyForm.processing ? 'Mengecek...' : 'Gunakan Kode'}
                                                </button>
                                            </form>
                                            {accessKeyForm.errors.access_key && <p className="mt-3 text-xs font-extrabold text-rose-600">{accessKeyForm.errors.access_key}</p>}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                    </div>
                </div>
            </div>
            <ConfirmActionDialog
                show={deleteConfirm}
                variant="danger"
                title="Hapus Akun?"
                message={passwordLoginEnabled
                    ? 'Ketik username dan masukkan password akun. Tindakan ini tidak dapat dibatalkan.'
                    : googleReauthenticated
                        ? 'Identitas Google sudah terverifikasi. Ketik username untuk mengonfirmasi penghapusan akun.'
                        : 'Verifikasi kembali akun Google yang terhubung sebelum menghapus akun.'}
                details={[
                    { label: 'Akun', value: user.username },
                    { label: 'Email', value: user.email },
                    { label: 'Verifikasi', value: passwordLoginEnabled ? 'Password akun' : 'Akun Google' },
                ]}
                confirmLabel={!passwordLoginEnabled && !googleReauthenticated
                    ? 'Verifikasi dengan Google'
                    : 'Ya, Hapus Akun'}
                processing={deleteAccountForm.processing}
                onConfirm={confirmAccountDeletion}
                onCancel={() => {
                    setDeleteConfirm(false);
                    deleteAccountForm.reset();
                    deleteAccountForm.clearErrors();
                }}
            >
                {!passwordLoginEnabled && !googleReauthenticated ? (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold leading-6 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
                        Google akan memastikan bahwa akun yang dipilih sama dengan akun TOKU-UP ini. Anda akan kembali ke halaman profil setelah verifikasi.
                        {deleteAccountForm.errors.google_confirmation && (
                            <p className="mt-2 text-xs font-bold text-rose-600 dark:text-rose-400">{deleteAccountForm.errors.google_confirmation}</p>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {!passwordLoginEnabled && (
                            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                                <CheckCircleIcon sx={{ fontSize: 18 }} />
                                Akun Google sudah diverifikasi
                            </div>
                        )}

                        <label className="block space-y-2">
                            <span className="text-xs font-black uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">Ketik Username</span>
                            <input
                                type="text"
                                value={deleteAccountForm.data.confirmation_username}
                                onChange={(event) => deleteAccountForm.setData('confirmation_username', event.target.value)}
                                className="w-full rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-bold text-gray-900 outline-none focus:ring-4 focus:ring-rose-500/10 dark:border-rose-900/40 dark:bg-gray-950 dark:text-white"
                                placeholder={user.username}
                                autoComplete="off"
                            />
                            {deleteAccountForm.errors.confirmation_username && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{deleteAccountForm.errors.confirmation_username}</p>}
                        </label>

                        {passwordLoginEnabled && (
                            <label className="block space-y-2">
                                <span className="text-xs font-black uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">Password</span>
                                <input
                                    type="password"
                                    value={deleteAccountForm.data.password}
                                    onChange={(event) => deleteAccountForm.setData('password', event.target.value)}
                                    className="w-full rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-bold text-gray-900 outline-none focus:ring-4 focus:ring-rose-500/10 dark:border-rose-900/40 dark:bg-gray-950 dark:text-white"
                                    placeholder="Masukkan password"
                                    autoComplete="current-password"
                                />
                                {deleteAccountForm.errors.password && <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{deleteAccountForm.errors.password}</p>}
                            </label>
                        )}

                        {deleteAccountForm.errors.google_confirmation && (
                            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{deleteAccountForm.errors.google_confirmation}</p>
                        )}
                    </div>
                )}
            </ConfirmActionDialog>
        </AuthenticatedLayout>
        </MotionConfig>
    );
}
