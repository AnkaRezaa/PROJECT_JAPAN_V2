import React from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';

const STATUS_CONTENT = {
    403: {
        title: 'Akses terbatas',
        description: 'Akun Anda tidak memiliki izin untuk membuka halaman ini.',
    },
    404: {
        title: 'Halaman tidak ditemukan',
        description: 'Alamat mungkin dipindahkan, dihapus, atau tidak berlaku.',
    },
    429: {
        title: 'Terlalu banyak permintaan',
        description: 'Tunggu sebentar sebelum mencoba kembali.',
    },
    503: {
        title: 'Sedang dalam pembaruan',
        description: 'Silakan kembali beberapa saat lagi. Progres belajar Anda tetap aman.',
    },
    500: {
        title: 'Terjadi gangguan sementara',
        description: 'Muat ulang halaman atau kembali ke beranda.',
    },
};

function ForbiddenGateIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-32 w-auto sm:h-36" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-amber-100/80 dark:fill-amber-950/40" />
            {/* Shoji door frame */}
            <rect x="76" y="34" width="88" height="78" rx="4" className="fill-white stroke-slate-700 dark:fill-slate-800 dark:stroke-slate-300" strokeWidth="2.5" />
            <line x1="120" y1="34" x2="120" y2="112" strokeWidth="2" className="stroke-slate-300 dark:stroke-slate-600" />
            <line x1="76" y1="60" x2="164" y2="60" strokeWidth="1.5" className="stroke-slate-200 dark:stroke-slate-700" />
            <line x1="76" y1="86" x2="164" y2="86" strokeWidth="1.5" className="stroke-slate-200 dark:stroke-slate-700" />
            {/* Shimenawa / rope seal */}
            <path d="M68 48 Q120 60 172 48" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-amber-500" />
            {/* Padlock */}
            <rect x="108" y="66" width="24" height="20" rx="5" className="fill-amber-500 dark:fill-amber-400" />
            <path d="M113 66 V59 A7 7 0 0 1 127 59 V66" fill="none" strokeWidth="3" className="stroke-slate-700 dark:stroke-slate-200" />
            <circle cx="120" cy="76" r="2.5" className="fill-white dark:fill-slate-900" />
            <line x1="28" y1="112" x2="212" y2="112" strokeWidth="3" strokeLinecap="round" className="stroke-slate-300 dark:stroke-slate-700" />
        </svg>
    );
}

function ToriiLostIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-32 w-auto sm:h-36" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-rose-100/80 dark:fill-rose-950/40" />
            <path d="M40 112 L92 56 L124 90 L156 48 L204 112 Z" className="fill-emerald-100 dark:fill-emerald-950/60" />
            <path d="M84 65 L92 56 L101 66 L95 69 L92 65 L88 69 Z" className="fill-white/90 dark:fill-emerald-200/30" />
            <path d="M148 59 L156 48 L166 61 L160 63 L156 59 L152 63 Z" className="fill-white/90 dark:fill-emerald-200/30" />
            <path d="M74 44 Q120 52 166 44 L168 51 Q120 58 72 51 Z" className="fill-rose-600 dark:fill-rose-500" />
            <rect x="82" y="57" width="76" height="6" rx="2" className="fill-rose-500 dark:fill-rose-400" />
            <rect x="92" y="50" width="8" height="62" rx="2" className="fill-rose-600 dark:fill-rose-500" />
            <rect x="140" y="50" width="8" height="62" rx="2" className="fill-rose-600 dark:fill-rose-500" />
            <rect x="117" y="50" width="6" height="10" className="fill-rose-700 dark:fill-rose-400" />
            <path d="M108 112 Q120 96 132 112 Z" className="fill-amber-200/80 dark:fill-amber-900/50" />
            <line x1="28" y1="112" x2="212" y2="112" strokeWidth="3" strokeLinecap="round" className="stroke-slate-300 dark:stroke-slate-700" />
        </svg>
    );
}

function RateLimitSandglassIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-32 w-auto sm:h-36" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-indigo-100/80 dark:fill-indigo-950/40" />
            {/* Hourglass frame */}
            <rect x="92" y="30" width="56" height="6" rx="3" className="fill-slate-700 dark:fill-slate-200" />
            <rect x="92" y="96" width="56" height="6" rx="3" className="fill-slate-700 dark:fill-slate-200" />
            {/* Glass bulbs */}
            <path d="M98 36 H142 L124 63 V69 L142 96 H98 L116 69 V63 Z" className="fill-white stroke-slate-600 dark:fill-slate-800 dark:stroke-slate-300" strokeWidth="2.2" strokeLinejoin="round" />
            {/* Sand */}
            <path d="M107 48 H133 L122 61 H118 Z" className="fill-amber-400" />
            <path d="M104 95 L120 79 L136 95 Z" className="fill-amber-400" />
            <line x1="120" y1="64" x2="120" y2="80" strokeWidth="2" strokeDasharray="2 3" className="stroke-amber-400" />
            {/* Calm accents */}
            <circle cx="78" cy="54" r="3" className="fill-indigo-400" />
            <circle cx="164" cy="72" r="3.5" className="fill-amber-400" />
            <line x1="28" y1="112" x2="212" y2="112" strokeWidth="3" strokeLinecap="round" className="stroke-slate-300 dark:stroke-slate-700" />
        </svg>
    );
}

function MaintenanceLanternIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-32 w-auto sm:h-36" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-sky-100/80 dark:fill-sky-950/40" />
            <line x1="72" y1="30" x2="168" y2="30" strokeWidth="3.5" strokeLinecap="round" className="stroke-slate-400 dark:stroke-slate-600" />
            <line x1="120" y1="30" x2="120" y2="42" strokeWidth="3" className="stroke-slate-500 dark:stroke-slate-500" />
            <rect x="106" y="40" width="28" height="6" rx="2" className="fill-slate-800 dark:fill-slate-200" />
            <rect x="94" y="46" width="52" height="50" rx="22" className="fill-amber-400 dark:fill-amber-500" />
            <path d="M96 60 H144 M95 72 H145 M97 84 H143" strokeWidth="1.5" className="stroke-amber-600/40 dark:stroke-amber-800/40" />
            <rect x="108" y="96" width="24" height="5" rx="2" className="fill-slate-800 dark:fill-slate-200" />
            <text x="120" y="77" textAnchor="middle" className="fill-slate-900 text-[15px] font-black">準備</text>
            <circle cx="76" cy="64" r="3.5" className="fill-sky-400" />
            <circle cx="164" cy="54" r="4" className="fill-emerald-400" />
            <circle cx="166" cy="86" r="2.5" className="fill-amber-400" />
        </svg>
    );
}

function ServerKintsugiIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-32 w-auto sm:h-36" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-rose-100/80 dark:fill-rose-950/40" />
            {/* Kintsugi ceramic bowl */}
            <path d="M74 60 H166 C164 90 144 104 120 104 C96 104 76 90 74 60 Z" className="fill-slate-700 dark:fill-slate-200" />
            <rect x="104" y="102" width="32" height="7" rx="2" className="fill-slate-800 dark:fill-slate-300" />
            <ellipse cx="120" cy="60" rx="46" ry="7" className="fill-slate-500 dark:fill-slate-400" />
            {/* Gold Kintsugi crack seams */}
            <path d="M108 64 L116 78 L111 90 L122 102" fill="none" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="stroke-amber-400" />
            <path d="M116 78 L131 74 L140 84" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-amber-400" />
            {/* Sparkles */}
            <circle cx="148" cy="40" r="3" className="fill-amber-400" />
            <circle cx="88" cy="44" r="2.5" className="fill-rose-400" />
            <line x1="28" y1="112" x2="212" y2="112" strokeWidth="3" strokeLinecap="round" className="stroke-slate-300 dark:stroke-slate-700" />
        </svg>
    );
}

function StatusIllustration({ status }) {
    if (status === 403) return <ForbiddenGateIllustration />;
    if (status === 404) return <ToriiLostIllustration />;
    if (status === 429) return <RateLimitSandglassIllustration />;
    if (status === 503) return <MaintenanceLanternIllustration />;
    return <ServerKintsugiIllustration />;
}

export default function Status({ status = 500, home_url: homeUrl = '/' }) {
    const { auth } = usePage().props;
    const details = STATUS_CONTENT[status] || STATUS_CONTENT[500];
    const isServerError = status === 500 || status === 503;
    const primaryLabel = auth?.user ? 'Kembali ke dashboard' : 'Kembali ke beranda';

    const goBack = () => {
        if (window.history.length > 1) {
            window.history.back();
            return;
        }

        router.visit(homeUrl);
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7FAF8] px-4 py-10 text-slate-900 transition-colors dark:bg-[#0b1121] dark:text-slate-100 sm:px-6">
            <Head title={`${status} - ${details.title}`} />

            <main className="w-full max-w-md text-center">
                <StatusIllustration status={status} />

                <p className="mt-5 text-xs font-black tracking-[0.25em] text-slate-400 dark:text-slate-500">
                    {status}
                </p>

                <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                    {details.title}
                </h1>

                <p className="mx-auto mt-2.5 max-w-sm text-sm font-medium leading-6 text-slate-600 dark:text-slate-400">
                    {details.description}
                </p>

                <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link
                        href={homeUrl}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-black text-white transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300/60"
                    >
                        <HomeRoundedIcon sx={{ fontSize: 18 }} />
                        <span>{primaryLabel}</span>
                    </Link>

                    {isServerError ? (
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300/60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <RefreshRoundedIcon sx={{ fontSize: 18 }} />
                            <span>Muat ulang</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={goBack}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300/60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
                            <span>Sebelumnya</span>
                        </button>
                    )}
                </div>
            </main>
        </div>
    );
}
