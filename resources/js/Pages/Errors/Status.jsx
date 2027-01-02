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

const illustrations = import.meta.glob('../../../Images/errors/*.webp', {
    eager: true,
    import: 'default',
    query: '?url',
});

function StatusIllustration({ status }) {
    const image = illustrations[`../../../Images/errors/${status}.webp`];

    return (
        <>
            {image ? (
                <img
                    src={image}
                    alt=""
                    width={640}
                    height={640}
                    className="mx-auto w-60 max-w-full rounded-3xl dark:bg-slate-50 sm:w-72"
                />
            ) : (
                <RateLimitSandglassIllustration />
            )}
            <p className={image ? 'sr-only' : 'mt-5 text-xs font-black tracking-[0.25em] text-slate-400 dark:text-slate-500'}>
                {status}
            </p>
        </>
    );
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
