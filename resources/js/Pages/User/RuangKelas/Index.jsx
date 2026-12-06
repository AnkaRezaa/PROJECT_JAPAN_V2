import React, { useEffect, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DeviceTestModal from '@/Components/Features/LiveClass/DeviceTestModal';

import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import KeyboardIcon from '@mui/icons-material/Keyboard';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SchoolIcon from '@mui/icons-material/School';
import SettingsVoiceIcon from '@mui/icons-material/SettingsVoice';
import StarIcon from '@mui/icons-material/Star';
import VideoCameraFrontIcon from '@mui/icons-material/VideoCameraFront';

function formatIndonesianTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const monthNames = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];

    const dayName = dayNames[date.getDay()];
    const dayNumber = date.getDate();
    const monthName = monthNames[date.getMonth()];
    const year = date.getFullYear();

    return `${hours}:${minutes} • ${dayName}, ${dayNumber} ${monthName} ${year}`;
}

export default function Index({
    activeSession = null,
    upcomingSessions = [],
    pastSessions = [],
    hasKloter = false,
    accessStatus = {},
    errors = {},
}) {
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isTestModalOpen, setIsTestModalOpen] = useState(false);
    const [copiedId, setCopiedId] = useState(null);

    const isPremium = accessStatus.is_premium ?? false;

    const { data, setData, post, processing } = useForm({
        join_code: '',
    });

    // Update jam real-time setiap detik
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const handleJoinByCode = (e) => {
        e.preventDefault();
        if (!data.join_code.trim()) return;
        post(route('user.live-classes.join-by-code'));
    };

    const handleCopySessionLink = (session) => {
        const fullUrl = `${window.location.origin}/user/live-classes/${session.join_code}`;
        navigator.clipboard.writeText(fullUrl).then(() => {
            setCopiedId(session.id);
            setTimeout(() => setCopiedId(null), 2500);
        });
    };

    return (
        <AuthenticatedLayout header={false}>
            <Head title="Kelas Live - TOKU-UP" />

            <main className="relative min-h-[calc(100vh-4rem)] bg-[#f7f9f8] pb-16 font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
                {/* Header Studio Live */}
                <header className="border-b-2 border-gray-200 bg-white px-4 py-3.5 dark:border-gray-800 dark:bg-gray-950 sm:px-6 lg:px-8">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-rose-200 bg-rose-100 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
                                <VideoCameraFrontIcon sx={{ fontSize: 22 }} />
                            </div>
                            <div>
                                <h1 className="text-base font-black tracking-tight text-gray-950 dark:text-white sm:text-lg">
                                    Kelas Live Toku-Up
                                </h1>
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                    Sesi Tatap Muka & Bimbingan Interaktif
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="hidden rounded-2xl border-2 border-gray-200 bg-gray-50 px-3.5 py-1.5 text-right dark:border-gray-800 dark:bg-gray-900 sm:block">
                                <p className="text-xs font-black tabular-nums text-gray-800 dark:text-gray-200">
                                    {formatIndonesianTime(currentTime)}
                                </p>
                                <p className="text-[10px] font-bold text-gray-400">Waktu Indonesia Barat (WIB)</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsTestModalOpen(true)}
                                className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-3.5 py-2 text-xs font-extrabold text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 active:translate-y-[1px] active:shadow-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827] dark:hover:border-rose-500/60"
                            >
                                <SettingsVoiceIcon sx={{ fontSize: 18 }} className="text-rose-500 dark:text-rose-400" />
                                <span className="hidden sm:inline">Uji Perangkat</span>
                                <span className="sm:hidden">Uji Mic</span>
                            </button>
                        </div>
                    </div>
                </header>

                <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
                    {errors.session && (
                        <div className="mb-6 rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 text-xs font-extrabold text-rose-800 shadow-[0_4px_0_0_#fda4af] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                            {errors.session}
                        </div>
                    )}

                    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                        {/* Kolom Kiri: Hero & Aksi Cepat */}
                        <section data-tour="live-schedule" className="space-y-6 lg:col-span-7">
                            <div>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                                    ライブ Live Studio
                                </span>
                                <h2 className="mt-2.5 text-xl font-black tracking-tight text-gray-950 dark:text-white sm:text-2xl">
                                    Ruang Bimbingan Live
                                </h2>
                                <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                                    Sesi tatap muka interaktif bersama mentor sesuai jadwal kloter belajar Anda.
                                </p>
                            </div>

                            {/* Card Sesi Live Hari Ini (Tiket Sesi Studio) */}
                            {activeSession ? (
                                <article className={`overflow-hidden rounded-3xl border-2 p-5 transition sm:p-6 ${
                                    activeSession.is_live
                                        ? 'border-rose-300 bg-rose-50/75 shadow-[0_6px_0_0_#fda4af] dark:border-rose-700/60 dark:bg-rose-950/30 dark:shadow-[0_6px_0_0_rgba(225,29,72,0.25)]'
                                        : 'border-gray-200 bg-white shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827]'
                                }`}>
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {activeSession.is_live ? (
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-black text-white">
                                                    <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                                                    LIVE SEKARANG
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-black text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                                                    <AccessTimeIcon sx={{ fontSize: 14 }} />
                                                    Jadwal Hari Ini: {activeSession.time_formatted}
                                                </span>
                                            )}
                                            <span className="text-xs font-extrabold text-gray-600 dark:text-gray-400">
                                                {activeSession.program?.title} • {activeSession.kloter?.nama}
                                            </span>
                                        </div>

                                        {activeSession.mentor && (
                                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-extrabold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                                Mentor {activeSession.mentor.username}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="mt-3.5 text-lg font-black text-gray-950 dark:text-white sm:text-xl">
                                        {activeSession.topic}
                                    </h3>

                                    <p className="mt-1 text-xs font-medium leading-relaxed text-gray-600 dark:text-gray-300">
                                        {activeSession.is_live
                                            ? 'Mentor sudah membuka ruang kelas. Bergabunglah sekarang untuk mengikuti sesi tatap muka.'
                                            : 'Sesi belum dimulai oleh mentor. Ruang kelas akan terbuka otomatis begitu mentor memulai sesi.'}
                                    </p>

                                    <div className="mt-5 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                                        <Link
                                            href={activeSession.join_url}
                                            className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-black uppercase tracking-wide transition active:translate-y-[2px] active:shadow-none sm:w-auto ${
                                                activeSession.is_live
                                                    ? 'bg-[#58CC02] text-white shadow-[0_5px_0_0_#46A302] hover:bg-[#4ec002]'
                                                    : 'bg-rose-500 text-white shadow-[0_5px_0_0_#be123c] hover:bg-rose-600'
                                            }`}
                                        >
                                            <PlayArrowIcon sx={{ fontSize: 18 }} />
                                            {activeSession.is_live ? 'Masuk Kelas Sekarang' : 'Buka Ruang Tunggu'}
                                        </Link>

                                        <button
                                            type="button"
                                            onClick={() => handleCopySessionLink(activeSession)}
                                            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-gray-200 bg-white px-4 text-xs font-extrabold text-gray-700 shadow-[0_3px_0_0_#e5e7eb] transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 active:translate-y-[1px] active:shadow-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:shadow-[0_3px_0_0_#111827] sm:w-auto"
                                        >
                                            {copiedId === activeSession.id ? (
                                                <>
                                                    <CheckCircleIcon sx={{ fontSize: 16 }} className="text-[#58CC02]" />
                                                    Tautan Tersalin
                                                </>
                                            ) : (
                                                <>
                                                    <ContentCopyIcon sx={{ fontSize: 16 }} />
                                                    Salin Tautan
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </article>
                            ) : null}

                            {/* Form Input Kode Kelas */}
                            <div data-tour="live-join-code" className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-[0_6px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_6px_0_0_#111827] sm:p-6">
                                <p className="text-[11px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">
                                    Masuk Melalui Kode atau Tautan
                                </p>

                                <form onSubmit={handleJoinByCode} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <div className="relative flex-1">
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                                            <KeyboardIcon sx={{ fontSize: 20 }} />
                                        </div>
                                        <input
                                            type="text"
                                            value={data.join_code}
                                            onChange={(e) => setData('join_code', e.target.value)}
                                            placeholder="Masukkan kode kelas (contoh: ABC-1234)"
                                            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-gray-50 pl-10 pr-4 text-sm font-bold text-gray-900 placeholder:text-gray-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-0 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:border-rose-500"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={processing || data.join_code.trim().length < 4}
                                        className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-500 px-6 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_0_#be123c] transition hover:bg-rose-600 active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Gabung
                                        <ArrowForwardIcon sx={{ fontSize: 16 }} />
                                    </button>
                                </form>

                                {errors.join_code && (
                                    <p className="mt-2 text-xs font-extrabold text-rose-600 dark:text-rose-400">
                                        {errors.join_code}
                                    </p>
                                )}
                            </div>

                            {/* Status Langganan / Gate Notice */}
                            {isPremium ? (
                                <div className="flex items-center gap-3.5 rounded-3xl border-2 border-[#58CC02]/45 bg-green-50/75 p-4 shadow-[0_5px_0_0_#d9f99d] dark:border-[#58CC02]/40 dark:bg-green-950/25 dark:shadow-[0_5px_0_0_rgba(88,204,2,0.18)]">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#58CC02] text-white">
                                        <CheckCircleIcon sx={{ fontSize: 20 }} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-black text-gray-900 dark:text-white">
                                            Akses Kelas Live Terbuka Penuh
                                        </p>
                                        <p className="text-xs font-medium text-gray-600 dark:text-gray-300">
                                            Status member Anda aktif. Anda dapat mengikuti seluruh sesi tatap muka dan bimbingan bersama mentor.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-amber-300 bg-amber-50/75 p-5 shadow-[0_5px_0_0_#fcd34d] dark:border-amber-700/60 dark:bg-amber-950/25 dark:shadow-[0_5px_0_0_rgba(180,83,9,0.28)] sm:flex-row sm:items-center">
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-amber-950">
                                            <StarIcon sx={{ fontSize: 20 }} />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-black text-gray-950 dark:text-white">
                                                Khusus Member Kloter Bimbingan
                                            </h3>
                                            <p className="mt-0.5 text-xs font-medium text-gray-600 dark:text-gray-300">
                                                {hasKloter
                                                    ? 'Tingkatkan paket untuk bergabung ke sesi tatap muka interaktif ini.'
                                                    : 'Daftar paket belajar ber-kloter untuk mendapatkan bimbingan mentor.'}
                                            </p>
                                        </div>
                                    </div>
                                    <Link
                                        href={route('katalog')}
                                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-amber-400 px-4 text-xs font-black uppercase tracking-wide text-amber-950 shadow-[0_4px_0_0_#d97706] transition hover:bg-amber-300 active:translate-y-[2px] active:shadow-none"
                                    >
                                        <LockOutlinedIcon sx={{ fontSize: 16 }} />
                                        Buka Paket Belajar
                                    </Link>
                                </div>
                            )}
                        </section>

                        {/* Kolom Kanan: Jadwal Sesi Selanjutnya */}
                        <aside className="space-y-4 lg:col-span-5">
                            <div className="flex items-center justify-between">
                                <h3 className="flex items-center gap-2 text-base font-black text-gray-950 dark:text-white">
                                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                                        <CalendarMonthIcon sx={{ fontSize: 18 }} />
                                    </span>
                                    Jadwal Sesi Selanjutnya
                                </h3>
                                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                    {upcomingSessions.length} Terjadwal
                                </span>
                            </div>

                            {upcomingSessions.length > 0 ? (
                                <div className="space-y-3">
                                    {upcomingSessions.map((session) => (
                                        <article
                                            key={session.id}
                                            className="group relative rounded-3xl border-2 border-gray-200 bg-white p-4 shadow-[0_5px_0_0_#e5e7eb] transition hover:border-rose-300 dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_5px_0_0_#111827] dark:hover:border-rose-500/60"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-black text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                                                    <CalendarMonthIcon sx={{ fontSize: 14 }} />
                                                    {session.date_formatted}
                                                </span>
                                                <span className="rounded-xl border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-black text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                                    {session.time_formatted}
                                                </span>
                                            </div>

                                            <h4 className="mt-2.5 text-sm font-black text-gray-900 group-hover:text-rose-600 dark:text-white dark:group-hover:text-rose-400">
                                                {session.topic}
                                            </h4>

                                            <div className="mt-2 flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                                                <span className="flex items-center gap-1.5 truncate">
                                                    <SchoolIcon sx={{ fontSize: 15 }} />
                                                    {session.program?.title} • {session.kloter?.nama}
                                                </span>
                                                {session.mentor && (
                                                    <span className="shrink-0 font-extrabold text-gray-700 dark:text-gray-300">
                                                        Mentor {session.mentor.username}
                                                    </span>
                                                )}
                                            </div>

                                            {session.starts_in_minutes !== null && session.starts_in_minutes > 0 && (
                                                <p className="mt-2 text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                                                    Mulai dalam {session.starts_in_minutes} menit lagi
                                                </p>
                                            )}

                                            <div className="mt-3 flex items-center justify-between border-t-2 border-gray-100 pt-2.5 dark:border-gray-800">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopySessionLink(session)}
                                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-xs font-extrabold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                                                >
                                                    {copiedId === session.id ? (
                                                        <>
                                                            <CheckCircleIcon sx={{ fontSize: 15 }} className="text-[#58CC02]" />
                                                            Tersalin
                                                        </>
                                                    ) : (
                                                        <>
                                                            <ContentCopyIcon sx={{ fontSize: 15 }} />
                                                            Salin Jadwal & Link
                                                        </>
                                                    )}
                                                </button>

                                                <Link
                                                    href={session.join_url}
                                                    className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-rose-50 px-3 text-xs font-black text-rose-600 transition hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                                                >
                                                    {session.is_live ? 'Masuk Kelas' : 'Buka Ruang Tunggu'}
                                                    <ArrowForwardIcon sx={{ fontSize: 14 }} />
                                                </Link>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-white p-8 text-center shadow-[0_5px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_5px_0_0_#111827]">
                                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-500 dark:bg-rose-950/60 dark:text-rose-300">
                                        <CalendarMonthIcon sx={{ fontSize: 24 }} />
                                    </div>
                                    <h4 className="mt-3 text-sm font-black text-gray-900 dark:text-white">
                                        Belum Ada Jadwal Sesi Live
                                    </h4>
                                    <p className="mt-1 text-xs font-medium leading-relaxed text-gray-500 dark:text-gray-400">
                                        {hasKloter
                                            ? 'Mentor akan memperbarui jadwal sebelum sesi tatap muka berikutnya dimulai. Cek kembali secara berkala.'
                                            : 'Anda belum terdaftar di kloter aktif. Pilih program pembelajaran untuk mendapatkan alokasi kloter bimbingan.'}
                                    </p>
                                </div>
                            )}

                            {/* Riwayat Sesi Terdahulu */}
                            {pastSessions.length > 0 && (
                                <details className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_4px_0_0_#e5e7eb] dark:border-gray-800 dark:bg-gray-900 dark:shadow-[0_4px_0_0_#111827]">
                                    <summary className="cursor-pointer text-xs font-black text-gray-800 dark:text-gray-200">
                                        Riwayat Sesi Terdahulu ({pastSessions.length})
                                    </summary>
                                    <div className="mt-3 divide-y-2 divide-gray-100 dark:divide-gray-800">
                                        {pastSessions.map((past) => (
                                            <div key={past.id} className="py-2.5 first:pt-0 last:pb-0">
                                                <p className="text-xs font-extrabold text-gray-800 dark:text-gray-200">
                                                    {past.topic}
                                                </p>
                                                <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                                                    {past.date_formatted} • {past.program?.title}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </details>
                            )}
                        </aside>
                    </div>
                </div>
            </main>

            {/* Modal Uji Kamera & Mic */}
            <DeviceTestModal
                isOpen={isTestModalOpen}
                onClose={() => setIsTestModalOpen(false)}
            />
        </AuthenticatedLayout>
    );
}
