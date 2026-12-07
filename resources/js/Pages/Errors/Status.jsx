import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded';
import BrandWordmark from '@/Components/Navigation/BrandWordmark';

const STATUS_CONTENT = {
    403: {
        eyebrow: 'Akses terbatas',
        jpTag: 'アクセス制限',
        title: 'Halaman ini tidak dapat dibuka',
        description: 'Akun Anda tidak memiliki izin untuk membuka halaman atau materi ini.',
        icon: LockOutlinedIcon,
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200',
        iconBoxClass: 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
    },
    404: {
        eyebrow: 'Halaman tidak ditemukan',
        jpTag: 'ページが見つかりません',
        title: 'Sepertinya kamu tersesat',
        description: 'Halaman yang kamu cari mungkin sudah dipindahkan, dihapus, atau alamatnya keliru.',
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200',
        kotoba: {
            word: '迷子',
            reading: 'まいご · maigo',
            meaning: 'Tersesat / anak hilang arah',
            note: 'Yuk kembali ke jalur belajarmu!',
        },
    },
    429: {
        eyebrow: 'Terlalu banyak permintaan',
        jpTag: '少しお待ちください',
        title: 'Tunggu sebentar sebelum mencoba lagi',
        description: 'Sistem membatasi permintaan berulang agar akun dan layanan tetap aman.',
        icon: TimerOutlinedIcon,
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200',
        iconBoxClass: 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
    },
    503: {
        eyebrow: 'Pemeliharaan sistem',
        jpTag: 'ただいまメンテナンス中',
        title: 'Kami sedang merapikan layanan',
        description: 'TokuUp sedang menjalani pembaruan singkat. Data, streak, dan progres belajarmu 100% aman.',
        badgeClass: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-200',
        livePulse: true,
        kotoba: {
            word: '準備中',
            reading: 'じゅんびちゅう · junbichū',
            meaning: 'Sedang dipersiapkan',
            note: 'Coba muat ulang beberapa saat lagi ya.',
        },
    },
    500: {
        eyebrow: 'Gangguan server',
        jpTag: 'サーバーエラー',
        title: 'Halaman belum dapat dimuat',
        description: 'Terjadi kendala sementara. Coba muat ulang halaman atau kembali ke beranda.',
        icon: CloudOffRoundedIcon,
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200',
        iconBoxClass: 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300',
    },
};

function ToriiLostIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-28 w-auto sm:h-32" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-rose-100/80 dark:fill-rose-950/40" />
            <path d="M40 112 L92 56 L124 90 L156 48 L204 112 Z" className="fill-emerald-100 dark:fill-emerald-950/60" />
            <path d="M84 65 L92 56 L101 66 L95 69 L92 65 L88 69 Z" className="fill-white/90 dark:fill-emerald-200/30" />
            <path d="M148 59 L156 48 L166 61 L160 63 L156 59 L152 63 Z" className="fill-white/90 dark:fill-emerald-200/30" />
            {/* Torii Gate */}
            <path d="M74 44 Q120 52 166 44 L168 51 Q120 58 72 51 Z" className="fill-rose-600 dark:fill-rose-500" />
            <rect x="82" y="57" width="76" height="6" rx="2" className="fill-rose-500 dark:fill-rose-400" />
            <rect x="92" y="50" width="8" height="62" rx="2" className="fill-rose-600 dark:fill-rose-500" />
            <rect x="140" y="50" width="8" height="62" rx="2" className="fill-rose-600 dark:fill-rose-500" />
            <rect x="117" y="50" width="6" height="10" className="fill-rose-700 dark:fill-rose-400" />
            {/* Path */}
            <path d="M108 112 Q120 96 132 112 Z" className="fill-amber-200/80 dark:fill-amber-900/50" />
            <line x1="28" y1="112" x2="212" y2="112" strokeWidth="3" strokeLinecap="round" className="stroke-slate-300 dark:stroke-slate-700" />
        </svg>
    );
}

function MaintenanceLanternIllustration() {
    return (
        <svg viewBox="0 0 240 130" className="mx-auto h-28 w-auto sm:h-32" aria-hidden="true">
            <circle cx="120" cy="64" r="46" className="fill-sky-100/80 dark:fill-sky-950/40" />
            {/* Hanging rope */}
            <line x1="72" y1="30" x2="168" y2="30" strokeWidth="3.5" strokeLinecap="round" className="stroke-slate-400 dark:stroke-slate-600" />
            <line x1="120" y1="30" x2="120" y2="42" strokeWidth="3" className="stroke-slate-500 dark:stroke-slate-500" />
            {/* Chochin Lantern */}
            <rect x="106" y="40" width="28" height="6" rx="2" className="fill-slate-800 dark:fill-slate-200" />
            <rect x="94" y="46" width="52" height="50" rx="22" className="fill-amber-400 dark:fill-amber-500" />
            <path d="M96 60 H144 M95 72 H145 M97 84 H143" strokeWidth="1.5" className="stroke-amber-600/40 dark:stroke-amber-800/40" />
            <rect x="108" y="96" width="24" height="5" rx="2" className="fill-slate-800 dark:fill-slate-200" />
            <text x="120" y="77" textAnchor="middle" className="fill-slate-900 text-[15px] font-black">準備</text>
            {/* Accent sparkles */}
            <circle cx="76" cy="64" r="3.5" className="fill-sky-400" />
            <circle cx="164" cy="54" r="4" className="fill-emerald-400" />
            <circle cx="166" cy="86" r="2.5" className="fill-amber-400" />
        </svg>
    );
}

function MiniKotobaCard({ kotoba }) {
    const [revealed, setRevealed] = useState(false);

    return (
        <button
            type="button"
            onClick={() => setRevealed((prev) => !prev)}
            aria-expanded={revealed}
            className="group mx-auto mt-6 flex w-full max-w-sm flex-col items-center rounded-2xl border-2 border-b-4 border-emerald-200 bg-emerald-50/70 px-4 py-3 text-center transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300/60 active:translate-y-0.5 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:hover:border-emerald-700"
        >
            <div className="flex w-full items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <span>Kotoba Mini</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <TouchAppRoundedIcon sx={{ fontSize: 13 }} />
                    {revealed ? 'Tutup arti' : 'Ketuk untuk arti'}
                </span>
            </div>
            <p className="mt-1 text-2xl font-black tracking-wide text-slate-900 dark:text-white" lang="ja">
                {kotoba.word}
            </p>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300" lang="ja">
                {kotoba.reading}
            </p>
            {revealed && (
                <div className="mt-2.5 w-full border-t border-emerald-200/80 pt-2 text-xs dark:border-emerald-800/60">
                    <p className="font-black text-emerald-800 dark:text-emerald-200">{kotoba.meaning}</p>
                    <p className="mt-0.5 font-medium text-slate-600 dark:text-slate-400">{kotoba.note}</p>
                </div>
            )}
        </button>
    );
}

export default function Status({ status = 500, home_url: homeUrl = '/' }) {
    const { auth } = usePage().props;
    const details = STATUS_CONTENT[status] || STATUS_CONTENT[500];
    const FallbackIcon = details.icon;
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
        <div className="relative flex min-h-screen flex-col items-center justify-between overflow-x-clip bg-[#F7FAF8] px-4 py-6 text-slate-900 transition-colors dark:bg-[#0b1121] dark:text-slate-100 sm:px-6 sm:py-8">
            <Head title={`${status} - ${details.title}`} />

            {/* Subtle Seigaiha Wave Footer Decor */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 bottom-0 h-28 opacity-[0.06] dark:opacity-[0.08]"
                style={{
                    backgroundImage: 'radial-gradient(circle at 20px 20px, #16a34a 2px, transparent 2px)',
                    backgroundSize: '28px 28px',
                }}
            />

            <header className="relative z-10 flex w-full max-w-xl items-center justify-center pt-2">
                <Link
                    href={homeUrl}
                    aria-label="TokuUp - Beranda"
                    className="rounded-xl p-1.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300/60"
                >
                    <BrandWordmark className="h-8 w-auto sm:h-9" />
                </Link>
            </header>

            <main className="relative z-10 my-auto w-full max-w-lg py-6">
                <section className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 sm:p-8">
                    {/* Background Watermark Status */}
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-4 top-2 select-none text-7xl font-black tracking-tighter text-slate-900/[0.04] dark:text-white/[0.04] sm:text-8xl"
                    >
                        {status}
                    </span>

                    {/* Status Pill Badge */}
                    <div className="flex justify-center">
                        <span className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-black uppercase tracking-wider ${details.badgeClass}`}>
                            {details.livePulse && (
                                <span className="relative flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-500 opacity-75 motion-reduce:animate-none" />
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-600 dark:bg-sky-400" />
                                </span>
                            )}
                            <span>{status} · {details.eyebrow}</span>
                        </span>
                    </div>

                    {/* Illustration */}
                    <div className="mt-5">
                        {status === 404 ? (
                            <ToriiLostIllustration />
                        ) : status === 503 ? (
                            <MaintenanceLanternIllustration />
                        ) : (
                            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-b-4 ${details.iconBoxClass}`}>
                                {FallbackIcon && <FallbackIcon sx={{ fontSize: 32 }} />}
                            </div>
                        )}
                    </div>

                    <p className="mt-2 text-xs font-extrabold tracking-widest text-slate-500 dark:text-slate-400" lang="ja">
                        {details.jpTag}
                    </p>

                    <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                        {details.title}
                    </h1>

                    <p className="mx-auto mt-2.5 max-w-md text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">
                        {details.description}
                    </p>

                    {details.kotoba && <MiniKotobaCard kotoba={details.kotoba} />}

                    {/* Action Buttons (Duolingo 3D Tactile) */}
                    <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                        <Link
                            href={homeUrl}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-brand-700 bg-brand-600 px-5 py-3 text-sm font-black text-white shadow-sm transition hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300/60 active:translate-y-0.5 active:border-b-2"
                        >
                            <HomeRoundedIcon sx={{ fontSize: 19 }} />
                            <span>{primaryLabel}</span>
                        </Link>

                        {isServerError ? (
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-300 bg-white px-5 py-3 text-sm font-black text-slate-800 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300/60 active:translate-y-0.5 active:border-b-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                            >
                                <RefreshRoundedIcon sx={{ fontSize: 19 }} />
                                <span>Muat ulang</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={goBack}
                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-slate-300 bg-white px-5 py-3 text-sm font-black text-slate-800 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300/60 active:translate-y-0.5 active:border-b-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                            >
                                <ArrowBackRoundedIcon sx={{ fontSize: 19 }} />
                                <span>Halaman sebelumnya</span>
                            </button>
                        )}
                    </div>
                </section>
            </main>

            <footer className="relative z-10 pb-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                © {new Date().getFullYear()} TokuUp · Belajar Bahasa Jepang Terstruktur
            </footer>
        </div>
    );
}
