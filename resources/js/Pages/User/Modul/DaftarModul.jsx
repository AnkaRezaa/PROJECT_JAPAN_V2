import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, MotionConfig, motion, useDragControls } from 'framer-motion';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import theme from '@/Components/theme/themes';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import { playSoundEffect } from '@/Components/UI/SoundEffects';
import { useScrollLock } from '@/lib/scrollLock';
import Popper from '@mui/material/Popper';
import useMediaQuery from '@mui/material/useMediaQuery';
import LiveSessionDialog from '@/Components/Features/LiveClass/LiveSessionDialog';
import DayBulletPopup from '@/Components/Features/Roadmap/DayBulletPopup';
import TokuSenseiDialog from '@/Components/Features/TokuDialog/TokuSenseiDialog';
import { examCategoryLabel } from '@/Components/Features/ExamPortal/ExamPortalUI';

const DokkaiQuizRunner = lazy(() => import('@/Components/Features/DokkaiQuiz/DokkaiQuizRunner'));
const GrammarQuizPreviewDialog = lazy(() => import('@/Components/Features/GrammarQuiz/GrammarQuizPreviewDialog'));

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FindInPageIcon from '@mui/icons-material/FindInPage';
import GroupsIcon from '@mui/icons-material/Groups';
import LockIcon from '@mui/icons-material/Lock';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import QuizIcon from '@mui/icons-material/Quiz';
import SlideshowIcon from '@mui/icons-material/Slideshow';
import VideoCameraFrontIcon from '@mui/icons-material/VideoCameraFront';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';

const RESOURCE_COLORS = {
    day: { color: '#58cc02', shadow: '#46a302', foreground: '#2d3742', labelClass: 'text-[#397d08] dark:text-[#8ee34c]' },
    presentation: { color: '#2bc5b4', shadow: '#14998b', foreground: '#2d3742', labelClass: 'text-[#0f766e] dark:text-[#5eead4]' },
    live: { color: '#ff9600', shadow: '#d67800', foreground: '#2d3742', labelClass: 'text-[#c2410c] dark:text-[#fdba74]' },
    quiz: { color: '#ce82ff', shadow: '#a560d1', foreground: '#2d3742', labelClass: 'text-[#7c3aed] dark:text-[#d8b4fe]' },
    exam: { color: '#ffc800', shadow: '#d7a900', foreground: '#2d3742', labelClass: 'text-[#a16207] dark:text-[#fde047]' },
};

const todayInputValue = () => {
    const now = new Date();
    return new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 10);
};

const createCheckoutRequestKey = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();

    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
        const random = Math.floor(Math.random() * 16);
        const value = character === 'x' ? random : ((random & 0x3) | 0x8);

        return value.toString(16);
    });
};

const formatExamDate = (value) => {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(`${value}T00:00:00`));
};

const dateInputValue = (date) => {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

function ExamDatePicker({ value, onChange }) {
    const initialDate = value ? new Date(`${value}T00:00:00`) : new Date();
    const [visibleMonth, setVisibleMonth] = useState(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
    const today = new Date();
    const todayValue = todayInputValue();
    const firstWeekday = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getDay();
    const dayCount = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
    const calendarCells = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: dayCount }, (_, index) => index + 1),
    ];
    const canGoPrevious = (
        visibleMonth.getFullYear() > today.getFullYear()
        || (
            visibleMonth.getFullYear() === today.getFullYear()
            && visibleMonth.getMonth() > today.getMonth()
        )
    );
    const monthLabel = new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
    }).format(visibleMonth);

    const moveMonth = (offset) => {
        setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
    };

    return (
        <div className="mt-4 rounded-2xl border border-gray-200 bg-gray-50/80 p-2.5 dark:border-gray-700 dark:bg-gray-950/70 min-[360px]:p-3 sm:mt-5 sm:p-4">
            <div className="flex items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => moveMonth(-1)}
                    disabled={!canGoPrevious}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-25 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-brand-300"
                    aria-label="Bulan sebelumnya"
                >
                    <ChevronLeftIcon />
                </button>
                <p className="text-sm font-black capitalize text-gray-900 dark:text-white">{monthLabel}</p>
                <button
                    type="button"
                    onClick={() => moveMonth(1)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white hover:text-brand-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-brand-300"
                    aria-label="Bulan berikutnya"
                >
                    <ChevronRightIcon />
                </button>
            </div>

            <div className="mt-2 grid grid-cols-7 text-center text-xs font-bold text-gray-600 dark:text-gray-300 sm:mt-3">
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                    <span key={day} className="py-1">{day}</span>
                ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-0.5 min-[360px]:gap-1">
                {calendarCells.map((day, index) => {
                    if (!day) return <span key={`empty-${index}`} className="aspect-square" />;

                    const candidate = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day);
                    const candidateValue = dateInputValue(candidate);
                    const isPast = candidateValue < todayValue;
                    const isSelected = candidateValue === value;
                    const isToday = candidateValue === todayValue;

                    return (
                        <button
                            key={candidateValue}
                            type="button"
                            disabled={isPast}
                            onClick={() => onChange(candidateValue)}
                            className={`aspect-square min-h-10 rounded-lg text-xs font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                                isSelected
                                    ? 'bg-brand-600 text-ink-900 shadow-[0_3px_0_#15803d]'
                                    : isToday
                                        ? 'border border-brand-300 bg-white text-brand-700 dark:border-green-700 dark:bg-gray-900 dark:text-green-200'
                                        : 'text-gray-700 hover:bg-white hover:text-brand-700 disabled:cursor-not-allowed disabled:text-gray-300 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-brand-300 dark:disabled:text-gray-700'
                            }`}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-gray-200 pt-2 text-[11px] dark:border-gray-800 min-[360px]:mt-3 min-[360px]:pt-3 min-[360px]:text-xs">
                <span className="font-semibold text-gray-500 dark:text-gray-400">Tanggal dipilih</span>
                <span className="font-black text-gray-900 dark:text-white">
                    {value ? formatExamDate(value) : 'Belum dipilih'}
                </span>
            </div>
        </div>
    );
}

function ExamTargetCard({ program, completedWeekCount, totalWeeks }) {
    const target = program?.exam_target;
    const [showForm, setShowForm] = useState(false);
    const { confirmState, openConfirm, closeConfirm, setConfirmProcessing } = useConfirmAction();
    const { data, setData, put, processing, errors, clearErrors } = useForm({
        exam_date: target?.exam_date || '',
    });

    const openForm = () => {
        setData('exam_date', target?.exam_date || '');
        clearErrors();
        setShowForm(true);
    };

    const submit = (event) => {
        event.preventDefault();
        put(route('user.modul.program.exam-target.update', program.slug), {
            preserveScroll: true,
            onSuccess: () => setShowForm(false),
        });
    };

    const requestDelete = () => {
        openConfirm({
            variant: 'danger',
            title: 'Hapus target ujian?',
            message: 'Tanggal target akan dihapus, tetapi progres roadmap tetap tersimpan.',
            confirmLabel: 'Hapus Target',
            onConfirm: () => {
                setConfirmProcessing(true);
                router.delete(route('user.modul.program.exam-target.destroy', program.slug), {
                    preserveScroll: true,
                    onFinish: () => {
                        setConfirmProcessing(false);
                        closeConfirm();
                    },
                });
            },
        });
    };

    const countdownLabel = target
        ? target.days_remaining < 0
            ? 'Tanggal telah lewat'
            : target.days_remaining === 0
                ? 'Hari ujian'
                : `${target.days_remaining} hari lagi`
        : null;

    return (
        <>
            <section className="mt-3 rounded-xl border border-white/80 bg-white/70 p-2.5 shadow-sm backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/70">
                {target ? (
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600 dark:bg-[#12351f] dark:text-green-200">
                            <CalendarMonthIcon sx={{ fontSize: 19 }} />
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-1.5">
                                <p className="text-sm font-black text-gray-900 dark:text-white">{countdownLabel}</p>
                                <span className="text-[10px] font-bold text-gray-400">{formatExamDate(target.exam_date)}</span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[10px] font-semibold leading-4 text-gray-500 dark:text-gray-400">
                                {target.pace_message}
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                            <button
                                type="button"
                                onClick={openForm}
                                title="Ubah target ujian"
                                aria-label="Ubah target ujian"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-brand-300"
                            >
                                <EditCalendarIcon sx={{ fontSize: 17 }} />
                            </button>
                            <button
                                type="button"
                                onClick={requestDelete}
                                title="Hapus target ujian"
                                aria-label="Hapus target ujian"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                            >
                                <DeleteOutlineIcon sx={{ fontSize: 17 }} />
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={openForm}
                        className="flex w-full items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400/50"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600 dark:bg-[#12351f] dark:text-green-200">
                            <CalendarMonthIcon sx={{ fontSize: 19 }} />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-xs font-black text-gray-800 dark:text-gray-100">Atur target ujian</span>
                            <span className="block truncate text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                                Dapatkan hitung mundur dan ritme belajar.
                            </span>
                        </span>
                        <EditCalendarIcon className="shrink-0 text-brand-500" sx={{ fontSize: 18 }} />
                    </button>
                )}
            </section>

            {typeof document !== 'undefined' && createPortal(
                <>
                    <AnimatePresence>
                        {showForm && (
                            <motion.div
                        className="fixed inset-0 z-[200] flex items-end justify-center bg-gray-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) setShowForm(false);
                        }}
                            >
                                <motion.form
                            onSubmit={submit}
                            className="max-h-[94dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl dark:bg-gray-900 min-[360px]:p-5 sm:max-h-[90dvh] sm:max-w-md sm:rounded-3xl"
                            initial={{ y: 40, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 40, opacity: 0 }}
                                >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.14em] text-brand-600 dark:text-brand-400">
                                        {program?.level || 'Target Ujian'}
                                    </p>
                                    <h2 className="mt-1 text-xl font-black text-gray-900 dark:text-white">Atur Target Ujian</h2>
                                    <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">
                                        Target ini bersifat pribadi dan tidak mengubah jadwal kelas.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-white"
                                    aria-label="Tutup"
                                >
                                    <CloseIcon />
                                </button>
                            </div>

                            <ExamDatePicker
                                value={data.exam_date}
                                onChange={(value) => {
                                    setData('exam_date', value);
                                    clearErrors('exam_date');
                                }}
                            />
                            {errors.exam_date && <span className="mt-1.5 block text-xs font-bold text-red-600">{errors.exam_date}</span>}

                            <div className="mt-3 rounded-xl bg-gray-50 px-3 py-2.5 text-xs font-semibold text-gray-600 dark:bg-gray-950 dark:text-gray-300">
                                Progress saat ini: <strong>{completedWeekCount} dari {totalWeeks} Minggu selesai</strong>
                            </div>

                            <div className="sticky -bottom-4 z-10 mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 bg-white/95 pt-3 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 min-[360px]:-bottom-5 sm:mt-5">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="h-11 rounded-xl border border-gray-200 text-sm font-black text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing || !data.exam_date}
                                    className="h-11 rounded-xl bg-brand-600 text-sm font-black text-white transition hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Target'}
                                </button>
                            </div>
                                </motion.form>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
                </>,
                document.body,
            )}
        </>
    );
}

function CourseAccessPanel({ program, processing, error, onCheckout }) {
    const plans = program?.payment_plans || [];
    const [selectedPlanId, setSelectedPlanId] = useState(() => plans[0]?.id || '');
    const [selectedKloterId, setSelectedKloterId] = useState('');
    const selectedPlan = plans.find((plan) => String(plan.id) === String(selectedPlanId)) || plans[0] || null;
    const isMentored = selectedPlan?.scope_type === 'kloter';
    const availableKloters = program?.available_kloters || [];
    const cohort = availableKloters.find((item) => String(item.id) === String(selectedKloterId));

    useEffect(() => {
        setSelectedPlanId(plans[0]?.id || '');
    }, [program?.id]);

    useEffect(() => {
        setSelectedKloterId(isMentored ? (availableKloters[0]?.id || '') : '');
    }, [isMentored, program?.id, availableKloters.length]);

    if (program?.has_class_access) {
        return (
            <aside className="rounded-2xl border border-emerald-200 bg-emerald-50/85 p-4 text-emerald-950 shadow-sm dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-100">
                <div className="flex items-center gap-2 text-sm font-black"><CheckCircleIcon sx={{ fontSize: 19 }} /> {program.cohort_phase === 'upcoming' ? 'Menunggu kloter' : program.cohort_phase === 'alumni' ? 'Alumni' : 'Kelas aktif'}</div>
                <p className="mt-2 text-sm leading-6 text-emerald-800 dark:text-emerald-200">Akses materi{program.is_lifetime ? ' permanen' : program.access_date_label && <> sampai {program.access_date_label}</>}.</p>
            </aside>
        );
    }

    if (program?.waiting_for_kloter) {
        return <aside className="rounded-2xl bg-sky-50 p-4 font-bold text-sky-900">{program.status}. Kamu tidak perlu membeli ulang.</aside>;
    }

    if (program?.waiting_for_approval) {
        return (
            <aside className="rounded-2xl border border-amber-200 bg-amber-50/85 p-4 text-amber-950 shadow-sm dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-100">
                <div className="flex items-center gap-2 text-sm font-black"><LockIcon sx={{ fontSize: 18 }} />Menunggu persetujuan mentor</div>
                <p className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-200">Pembayaran sudah diterima. Roadmap penuh terbuka setelah mentor menyetujui pendaftaran.</p>
            </aside>
        );
    }

    if (program?.refund_required) {
        return (
            <aside className="rounded-2xl border border-rose-200 bg-rose-50/85 p-4 text-rose-950 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-100">
                <div className="flex items-center gap-2 text-sm font-black"><LockIcon sx={{ fontSize: 18 }} />Pendaftaran tidak disetujui</div>
                <p className="mt-2 text-sm leading-6 text-rose-800 dark:text-rose-200">Tim TOKU-UP sedang menindaklanjuti refund pembayaran kelas mentor ini.</p>
            </aside>
        );
    }

    if (program?.access_state === 'unavailable') {
        return <aside className="rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Keanggotaan kelas belum aktif. Hubungi admin untuk memeriksa akses.</aside>;
    }
    if (!selectedPlan) {
        if (program?.trial?.completed) return null;
        return (
            <aside className="rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <p>Paket belum tersedia</p>
                <Link href={route('profile.edit', { tab: 'accessKey' })} className="mt-2 inline-flex min-h-11 items-center underline">
                    Gunakan Access Key
                </Link>
            </aside>
        );
    }

    const canCheckout = !isMentored || Boolean(selectedKloterId);

    return (
        <aside className="rounded-2xl border border-gray-200 bg-white/95 p-4 shadow-lg shadow-brand-950/5 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 lg:sticky lg:top-6">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[11px] font-black uppercase tracking-[0.14em] text-brand-600 dark:text-brand-300">{program?.access_state === 'expired' ? 'Perpanjang akses' : 'Buka akses kelas'}</p>
                    <p className="mt-1 text-xl font-black text-gray-950 dark:text-white">{selectedPlan.price_formatted}</p>
                    <p className="mt-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        {selectedPlan.is_lifetime ? (isMentored ? 'Materi permanen · Bimbingan sesuai jadwal kloter' : 'Akses materi permanen') : isMentored && cohort?.end_date_label ? <>Bimbingan sampai {cohort.end_date_label}. Akses materi tambahan {selectedPlan.duration_days} hari.</> : Number(selectedPlan.duration_days) > 0 ? `Akses ${selectedPlan.duration_days} hari` : 'Masa akses mengikuti paket'}
                    </p>
                </div>
                <WorkspacePremiumIcon className="text-brand-500 dark:text-brand-300" />
            </div>

            {plans.length > 1 && (
                <label className="mt-4 block text-xs font-bold text-gray-700 dark:text-gray-300">
                    Pilih paket
                    <select value={selectedPlan?.id || ''} onChange={(event) => setSelectedPlanId(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white">
                        {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} - {plan.price_formatted}</option>)}
                    </select>
                </label>
            )}

            {isMentored && (
                <label className="mt-4 block text-xs font-bold text-gray-700 dark:text-gray-300">
                    Pilih kloter dan mentor
                    <select value={selectedKloterId} onChange={(event) => setSelectedKloterId(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white">
                        {availableKloters.length > 0
                            ? availableKloters.map((kloter) => <option key={kloter.id} value={kloter.id}>{kloter.name} - {kloter.mentor_name || 'Mentor belum ditentukan'} - mulai {kloter.start_date_label}{kloter.remaining_seats !== null ? ` - sisa ${kloter.remaining_seats} kursi` : ''}</option>)
                            : <option value="">Belum ada kloter tersedia</option>}
                    </select>
                </label>
            )}

            {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}

            <button type="button" onClick={() => onCheckout(selectedPlan, selectedKloterId || null)} disabled={!canCheckout || processing} className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${theme.ctaBg} px-4 text-sm font-black text-white shadow-sm transition hover:brightness-95 disabled:cursor-wait disabled:opacity-60`}>
                {processing ? 'Membuka pembayaran...' : isMentored ? 'Daftar Kelas Mentor' : 'Buka Akses'}
                <PlayArrowIcon sx={{ fontSize: 18 }} />
            </button>
            <p className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">{program?.trial?.day_limit && (program.trial.can_claim || program.trial.claimed) ? `Hari 1–${program.trial.day_limit} tersedia gratis.` : program?.trial && !program.trial.claimed ? 'Pilih paket untuk mulai belajar.' : 'Materi Minggu 1 tersedia gratis.'}</p>
        </aside>
    );
}

function itemStatusLabel(item) {
    if (item.kind === 'live') return item.status === 'active' ? 'Live sekarang' : item.status === 'done' ? 'Selesai' : 'Terjadwal';
    if (item.status === 'done') return 'Selesai';
    if (item.status === 'active') return 'Lanjutkan';
    if (item.status === 'unavailable') return 'Belum tersedia';
    return 'Terkunci';
}

function nodeColors(item) {
    if (item.kind === 'live' && item.status === 'scheduled') {
        return {
            color: '#d1d5db',
            shadow: '#9ca3af',
            foreground: '#374151',
            labelClass: 'text-gray-700 dark:text-gray-300',
        };
    }
    if (['locked', 'unavailable'].includes(item.status)) {
        return {
            color: item.status === 'unavailable' ? '#f3f4f6' : '#e5e7eb',
            shadow: '#cbd5e1',
            foreground: '#9ca3af',
            labelClass: 'text-gray-500 dark:text-gray-400',
        };
    }

    return RESOURCE_COLORS[item.kind] || RESOURCE_COLORS.day;
}

function iconFor(item, size) {
    const foreground = nodeColors(item).foreground;

    if (item.status === 'done') {
        return <CheckCircleIcon sx={{ fontSize: size, color: foreground }} />;
    }

    if (['locked', 'unavailable'].includes(item.status)) {
        return <LockIcon sx={{ fontSize: size - 5, color: '#9ca3af' }} />;
    }

    if (item.kind === 'presentation') {
        return <SlideshowIcon sx={{ fontSize: size - 3, color: foreground }} />;
    }

    if (item.kind === 'live') {
        return <VideoCameraFrontIcon sx={{ fontSize: size - 3, color: foreground }} />;
    }

    if (item.kind === 'exam') {
        return <QuizIcon sx={{ fontSize: size - 3, color: foreground }} />;
    }

    if (item.kind === 'quiz') {
        return <QuizIcon sx={{ fontSize: size - 3, color: foreground }} />;
    }

    return (
        <span className="text-center" style={{ color: foreground }}>
            <span className="block text-[8px] font-black uppercase">Hari</span>
            <span className="block text-xl font-black leading-none">{item.dayNumber}</span>
        </span>
    );
}

function quizItem(day, available) {
    const checkpoint = day.checkpoint_summary;

    if (!checkpoint) {
        return {
            key: `quiz-empty-${day.id}`,
            kind: 'quiz',
            level: 'child',
            parentDayId: day.id,
            eyebrow: `Evaluasi Hari ${day.day_number}`,
            title: `Kuis Hari ${day.day_number}`,
            detail: 'Admin belum menambahkan kuis checkpoint.',
            status: 'unavailable',
            href: null,
        };
    }

    return {
        key: `quiz-${day.id}`,
        kind: 'quiz',
        level: 'child',
        parentDayId: day.id,
        eyebrow: `Evaluasi Hari ${day.day_number}`,
        title: 'Kuis',
        detail: null,
        status: !available || checkpoint.locked
            ? 'locked'
            : checkpoint.progress_status === 'passed'
                ? 'done'
                : 'active',
        progressStatus: checkpoint.progress_status,
        bestScore: checkpoint.best_score,
        hasQuiz: true,
        lockReason: checkpoint.lock_reason || day.quiz_locked_reason || day.lock_reason,
        href: day.quiz_url,
    };
}

function progressPercent(value) {
    return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function dayCompletionPercent(day) {
    if (day.status === 'done') return 100;
    if (day.status !== 'active') return 0;

    const mojiSteps = ['kanji', 'kotoba'].filter((focus) => hasMojiFocus(day.moji_goi, focus));
    if (mojiSteps.length) {
        const steps = mojiSteps.map((focus) => Boolean(day.moji_goi[`${focus}_done`]));
        (day.grammar_lessons || []).forEach((lesson) => steps.push(lesson.progress_status === 'passed'));
        return steps.length > 0 ? progressPercent(100 * steps.filter(Boolean).length / steps.length) : 0;
    }

    if (day.checkpoint_summary) {
        const required = [day.checkpoint_summary, ...(day.grammar_lessons || [])];
        return progressPercent(100 * required.filter((quiz) => quiz.progress_status === 'passed').length / required.length);
    }

    const { total, reviewed } = day.flashcard_summary || {};
    return total > 0 ? progressPercent(100 * reviewed / total) : 0;
}

const activityProgressColors = {
    vocabulary: 'bg-violet-600 dark:bg-violet-400',
    kanji: 'bg-violet-600 dark:bg-violet-400',
    kotoba: 'bg-pink-600 dark:bg-pink-400',
    grammar: 'bg-sky-600 dark:bg-sky-400',
    dokkai: 'bg-emerald-600 dark:bg-emerald-400',
    mixed: 'bg-amber-600 dark:bg-amber-400',
};

function ActivityProgress({ value, activity, label }) {
    const percent = progressPercent(value);

    return (
        <span className="mt-1.5 block">
            <span className="block text-xs font-medium text-gray-700 dark:text-gray-200">
                {label ?? (value == null ? 'Belum ada nilai' : `Nilai terbaik: ${percent}%`)}
            </span>
            <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <span className={`block h-full rounded-full ${activityProgressColors[activity]}`} style={{ width: `${percent}%` }} />
            </span>
        </span>
    );
}

function weeklyMainItems(week) {
    const items = [];
    const presentations = week.presentations || [];
    const liveSessions = week.live_sessions || (week.live_session ? [week.live_session] : []);

    liveSessions.forEach((liveSession) => {
        const schedule = liveSession.scheduled_at
            ? new Intl.DateTimeFormat('id-ID', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date(liveSession.scheduled_at))
            : 'Menunggu mentor';

        items.push({
            key: `live-${liveSession.id}`,
            kind: 'live',
            level: 'root',
            eyebrow: liveSession.status === 'live' ? 'Sedang berlangsung' : 'Kelas mentor',
            title: liveSession.deck_title || 'Ruang Kelas',
            weekLabel: `Minggu ${week.week_number}`,
            detail: `${schedule}${liveSession.mentor_name ? ` · ${liveSession.mentor_name}` : ''}`,
            status: liveSession.status === 'live' ? 'active' : liveSession.status === 'ended' ? 'done' : 'scheduled',
            href: liveSession.join_url,
            session: liveSession,
            mainPosition: 'center',
        });
    });
    const presentationItem = (presentation, eyebrow) => ({
        key: `presentation-${presentation.id}`,
        kind: 'presentation',
        level: 'root',
        eyebrow,
        title: presentation.title,
        detail: `${presentation.slides_count} slide`,
        status: presentation.locked ? 'locked' : 'active',
        lockReason: presentation.placement === 'closing'
            ? 'Selesaikan semua Day untuk membuka presentasi ini.'
            : presentation.placement === 'after_day'
                ? 'Selesaikan Day terkait untuk membuka presentasi ini.'
                : 'Minggu ini belum terbuka.',
        href: presentation.url,
        mainPosition: items.length % 2 === 0 ? 'left' : 'right',
    });

    presentations
        .filter((presentation) => presentation.placement === 'opening')
        .forEach((presentation) => items.push(presentationItem(
            presentation,
            `Pembuka Minggu ${week.week_number}`,
        )));

    const days = week.days || [];

    days.forEach((day) => {
        items.push({
            key: `day-${day.id}`,
            kind: 'day',
            level: 'root',
            dayId: day.id,
            dayNumber: day.day_number,
            eyebrow: `Hari ${day.day_number}`,
            title: day.title || `Materi Hari ${day.day_number}`,
            detail: null,
            status: day.status,
            progress: dayCompletionPercent(day),
            lockReason: day.lock_reason,
            day,
            mainPosition: items.length % 2 === 0 ? 'left' : 'right',
        });

        presentations
            .filter((presentation) => (
                presentation.placement === 'after_day'
                && Number(presentation.module_day_id) === Number(day.id)
            ))
            .forEach((presentation) => items.push(presentationItem(
                presentation,
                `Setelah Hari ${day.day_number}`,
            )));
    });

    presentations
        .filter((presentation) => presentation.placement === 'closing')
        .forEach((presentation) => items.push(presentationItem(
            presentation,
            `Penutup Minggu ${week.week_number}`,
        )));

    return items;
}

function dayChildItems(day) {
    const available = ['active', 'done'].includes(day.status);
    const moji = day.moji_goi || null;
    const hasKanji = hasMojiFocus(moji, 'kanji');
    const hasKotoba = hasMojiFocus(moji, 'kotoba');

    if (hasKanji || hasKotoba) {
        const rows = [];

        if (hasKanji) {
            const kanjiUnlocked = available && Boolean(moji.kanji_url);
            const kanjiCardPercent = moji.kanji_count > 0
                ? Math.round(((moji.kanji_known || 0) / moji.kanji_count) * 100)
                : 0;
            rows.push({
                key: `kanji-${day.id}`,
                kind: 'kanji',
                level: 'child',
                parentDayId: day.id,
                badgeLabel: '漢字 Kanji',
                title: moji.kanji_done ? 'Ulangi Sesi Kanji' : 'Kanji & Latihan Menulis',
                description: moji.kanji_count > 0
                    ? `${moji.kanji_known || 0}/${moji.kanji_count} kartu tuntas${moji.kanji_quiz_count > 0 ? ` · ${moji.kanji_quiz_count} soal kuis` : ''}`
                    : `${moji.kanji_quiz_count || 0} soal kuis kanji`,
                status: !kanjiUnlocked ? 'locked' : moji.kanji_done ? 'done' : 'active',
                progressStatus: moji.kanji_done ? 'passed' : (moji.kanji_best_score != null ? 'needs_retry' : 'not_started'),
                bestScore: moji.kanji_best_score,
                progressValue: moji.kanji_quiz_count > 0 ? (moji.kanji_best_score ?? 0) : kanjiCardPercent,
                progressLabel: moji.kanji_best_score != null
                    ? `Nilai terbaik Kanji: ${progressPercent(moji.kanji_best_score)}%`
                    : moji.kanji_quiz_count > 0 ? 'Kuis belum dikerjakan'
                    : (moji.kanji_count > 0 ? `${moji.kanji_known || 0}/${moji.kanji_count} kartu tuntas` : 'Belum ada nilai'),
                activityKey: 'kanji',
                hasQuiz: true,
                lockReason: day.quiz_locked_reason || day.lock_reason,
                href: kanjiUnlocked ? moji.kanji_url : null,
            });
        }

        if (hasKotoba) {
            const kotobaUnlocked = available && Boolean(moji.kotoba_url);
            const kotobaCardPercent = moji.kotoba_count > 0
                ? Math.round(((moji.kotoba_known || 0) / moji.kotoba_count) * 100)
                : 0;
            rows.push({
                key: `kotoba-${day.id}`,
                kind: 'kotoba',
                level: 'child',
                parentDayId: day.id,
                badgeLabel: '言葉 Kotoba',
                title: moji.kotoba_done ? 'Ulangi Sesi Kotoba' : 'Kotoba & Pengantar Kata',
                description: moji.kotoba_count > 0
                    ? `${moji.kotoba_known || 0}/${moji.kotoba_count} kartu tuntas${moji.kotoba_quiz_count > 0 ? ` · ${moji.kotoba_quiz_count} soal kuis` : ''}`
                    : `${moji.kotoba_quiz_count || 0} soal kuis kotoba`,
                status: !kotobaUnlocked ? 'locked' : moji.kotoba_done ? 'done' : 'active',
                progressStatus: moji.kotoba_done ? 'passed' : (moji.kotoba_best_score != null ? 'needs_retry' : 'not_started'),
                bestScore: moji.kotoba_best_score,
                progressValue: moji.kotoba_quiz_count > 0 ? (moji.kotoba_best_score ?? 0) : kotobaCardPercent,
                progressLabel: moji.kotoba_best_score != null
                    ? `Nilai terbaik Kotoba: ${progressPercent(moji.kotoba_best_score)}%`
                    : moji.kotoba_quiz_count > 0 ? 'Kuis belum dikerjakan'
                    : (moji.kotoba_count > 0 ? `${moji.kotoba_known || 0}/${moji.kotoba_count} kartu tuntas` : 'Belum ada nilai'),
                activityKey: 'kotoba',
                hasQuiz: true,
                lockReason: day.quiz_locked_reason || day.lock_reason,
                href: kotobaUnlocked ? moji.kotoba_url : null,
            });
        }

        return rows;
    }

    return [quizItem(day, available)];
}

function hasMojiFocus(moji, focus) {
    return moji?.[`${focus}_count`] > 0 || moji?.[`${focus}_quiz_count`] > 0;
}

function DayFourArcRing({ day, locked }) {
    const kanjiDone = Boolean(day?.moji_goi?.kanji_done);
    const kotobaDone = Boolean(day?.moji_goi?.kotoba_done);
    const grammarLessons = day?.grammar_lessons || [];
    const grammarDoneCount = grammarLessons.filter((lesson) => lesson.done).length;
    const grammarRatio = grammarLessons.length > 0 ? grammarDoneCount / grammarLessons.length : 0;
    const dokkaiLessons = day?.dokkai_lessons || [];
    const hasDokkai = dokkaiLessons.length > 0;
    const dokkaiDoneCount = dokkaiLessons.filter((lesson) => lesson.done).length;
    const dokkaiRatio = hasDokkai ? dokkaiDoneCount / dokkaiLessons.length : 0;
    const mixedDone = Boolean(day?.mixed_quiz_summary?.is_done);

    const segments = [
        ...(hasMojiFocus(day.moji_goi, 'kanji') ? [{ key: 'kanji', ratio: kanjiDone ? 1 : 0, color: '#7C3AED' }] : []),
        ...(hasMojiFocus(day.moji_goi, 'kotoba') ? [{ key: 'kotoba', ratio: kotobaDone ? 1 : 0, color: '#DB2777' }] : []),
        ...(grammarLessons.length ? [{ key: 'grammar', ratio: grammarRatio, color: '#0284C7' }] : []),
        ...(hasDokkai ? [{ key: 'dokkai', ratio: dokkaiRatio, color: '#10B981' }] : []),
        { key: 'mixed', ratio: mixedDone ? 1 : 0, color: '#F97316' },
    ];

    const slot = 100 / segments.length;
    const gap = 4;
    const segLen = slot - gap;
    const paleRail = locked ? 'rgba(148, 163, 184, 0.35)' : 'rgba(203, 213, 225, 0.72)';

    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 76 76"
            className="pointer-events-none absolute -inset-[7px] h-[calc(100%+14px)] w-[calc(100%+14px)] -rotate-90 fill-none"
        >
            {segments.map((seg, idx) => {
                const offset = -(idx * slot + gap / 2);
                const fillLen = seg.ratio > 0 ? Math.max(2, segLen * Math.min(1, seg.ratio)) : 0;
                return (
                    <React.Fragment key={seg.key}>
                        <circle
                            cx="38"
                            cy="38"
                            r="34"
                            pathLength="100"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={`${segLen} ${100 - segLen}`}
                            strokeDashoffset={offset}
                            stroke={paleRail}
                        />
                        {fillLen > 0 && (
                            <circle
                                cx="38"
                                cy="38"
                                r="34"
                                pathLength="100"
                                strokeWidth="4.5"
                                strokeLinecap="round"
                                strokeDasharray={`${fillLen} ${100 - fillLen}`}
                                strokeDashoffset={offset}
                                stroke={seg.color}
                            />
                        )}
                    </React.Fragment>
                );
            })}
        </svg>
    );
}

function PathNodeCircle({ item, selected = false, size = 68 }) {
    const colors = nodeColors(item);
    const active = item.status === 'active';
    const locked = ['locked', 'unavailable'].includes(item.status);
    const day = item.kind === 'day' ? item.day : null;
    const dayCompleted = day?.status === 'done';
    const resolvedBg = dayCompleted ? '#059669' : colors.color;
    const resolvedShadow = dayCompleted ? '#047857' : colors.shadow;

    return (
        <span
            className={`relative z-10 flex shrink-0 items-center justify-center rounded-full border-[3px] border-white transition-transform duration-200 group-hover:scale-105 group-active:translate-y-1 dark:border-gray-950 ${
                locked ? 'bg-gray-200 shadow-[0_6px_0_#cbd5e1] dark:bg-gray-800 dark:shadow-[0_6px_0_#374151]' : ''
            }`}
            style={{
                width: `${size}px`,
                height: `${size}px`,
                backgroundColor: locked ? undefined : resolvedBg,
                boxShadow: locked ? undefined : `0 6px 0 ${resolvedShadow}`,
                outline: selected
                    ? `4px solid ${resolvedBg}88`
                    : active
                        ? `3px solid ${resolvedBg}55`
                        : 'none',
            }}
        >
            {active && item.kind !== 'day' && (
                <motion.span
                    className="absolute -inset-2 rounded-full border-2"
                    style={{ borderColor: `${colors.color}55` }}
                    animate={{ scale: [0.92, 1.12], opacity: [0.75, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                    aria-hidden="true"
                />
            )}
            {item.kind === 'day' && <DayFourArcRing day={day} locked={locked} />}
            {item.kind === 'day' && dayCompleted && (
                <span
                    aria-label="Semua 4 aktivitas hari selesai"
                    className="absolute -right-2 -top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-sm dark:border-gray-950"
                >
                    <CheckCircleIcon sx={{ fontSize: 15 }} />
                </span>
            )}
            {iconFor(item, size <= 48 ? 23 : 32)}
        </span>
    );
}

function StatusBadge({ item, className = '' }) {
    return (
        <span className={`${className} inline-flex rounded-full px-2 py-0.5 text-[9px] font-black ${
            item.status === 'done'
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : item.status === 'active'
                    ? 'bg-brand-100 text-brand-700 dark:bg-[#12351f] dark:text-green-200'
                    : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
        }`}>
            {itemStatusLabel(item)}
        </span>
    );
}

function PathNode({ item, selected, onDayToggle, onLiveOpen }) {
    const locked = ['locked', 'unavailable'].includes(item.status);
    const className = `group relative inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400 ${
        locked ? 'cursor-not-allowed' : ''
    }`;

    if (item.kind === 'live') {
        return (
            <button type="button" className={className} aria-label={`Detail ${item.title}`} onClick={() => onLiveOpen(item.key)}>
                <PathNodeCircle item={item} />
            </button>
        );
    }

    if (item.kind === 'day') {
        return (
            <button
                type="button"
                data-tour={item.status === 'active' ? 'roadmap-day-active' : 'roadmap-day-node'}
                onClick={(event) => !locked && onDayToggle(item.dayId, event.currentTarget)}
                disabled={locked}
                aria-label={`Hari ${item.dayNumber}: ${itemStatusLabel(item)}, progres ${item.progress}%`}
                aria-expanded={selected}
                aria-controls={`day-materials-${item.dayId}`}
                aria-current={item.status === 'active' ? 'step' : undefined}
                className={className}
            >
                <PathNodeCircle item={item} selected={selected} />
                {!locked && (
                    <span className={`absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-sm transition-transform dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 ${selected ? 'rotate-180' : ''}`}>
                        <ExpandMoreIcon sx={{ fontSize: 17 }} />
                    </span>
                )}
            </button>
        );
    }

    if (!locked && item.href) {
        return (
            <Link href={item.href} aria-current={item.status === 'active' ? 'step' : undefined} className={className}>
                <PathNodeCircle item={item} />
            </Link>
        );
    }

    return (
        <div className={className}>
            <PathNodeCircle item={item} />
        </div>
    );
}

function PathNodeLabel({ item, onDayToggle, selected, onLiveOpen }) {
    const showStatus = item.status !== 'done';
    const hasExtraInfo = showStatus || (item.kind !== 'day' && item.detail);
    const colors = nodeColors(item);
    const locked = ['locked', 'unavailable'].includes(item.status);

    if (item.kind === 'live') {
        const isLive = item.status === 'active';
        const isScheduled = item.status === 'scheduled';
        const cardClassName = `relative mt-2.5 block w-44 overflow-hidden rounded-xl border px-2.5 py-2 text-left shadow-md transition min-[380px]:w-48 sm:mt-3 sm:w-56 sm:px-3 ${
            isLive
                ? 'border-green-300 bg-white shadow-green-900/10 hover:-translate-y-0.5 hover:border-green-400 dark:border-green-800 dark:bg-gray-900'
                : isScheduled
                    ? 'border-gray-300 bg-gray-50 shadow-gray-900/5 dark:border-gray-600 dark:bg-gray-800'
                    : 'border-orange-200 bg-white/95 shadow-orange-900/5 dark:border-orange-900/70 dark:bg-gray-900'
        }`;
        const cardContent = (
            <>
                <span className={`absolute inset-y-0 left-0 w-1 ${isLive ? 'bg-green-500' : isScheduled ? 'bg-gray-400' : 'bg-orange-500'}`} />
                <div className="flex items-center justify-between gap-1.5 pl-1">
                    <span className={`truncate text-[9px] font-black uppercase tracking-[0.12em] ${colors.labelClass}`}>
                        {item.weekLabel} · Live
                    </span>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-black uppercase ${
                        isLive
                            ? 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                            : isScheduled
                                ? 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                                : 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                    }`}>
                        {isLive && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" aria-hidden="true" />}
                        {isLive ? 'Live' : item.status === 'done' ? 'Selesai' : 'Terjadwal'}
                    </span>
                </div>
                <h3 className="mt-1 line-clamp-1 pl-1 text-xs font-black text-gray-900 dark:text-white sm:text-sm">
                    {item.title}
                </h3>
                <p className="mt-0.5 line-clamp-1 pl-1 text-[9px] font-semibold text-gray-500 dark:text-gray-400 sm:text-[10px]">
                    {item.detail}
                </p>
                <span className="mt-1 flex items-center gap-0.5 pl-1 text-[10px] font-bold text-green-700 dark:text-green-300">
                    Lihat detail <ChevronRightIcon sx={{ fontSize: 14 }} aria-hidden="true" />
                </span>
            </>
        );

        return <button type="button" onClick={() => onLiveOpen(item.key)} className={`${cardClassName} hover:-translate-y-0.5 hover:border-green-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-600`}>{cardContent}</button>;
    }

    const labelInner = (
        <>
            <p className={`text-[11px] font-black sm:text-xs ${colors.labelClass}`}>
                {item.eyebrow}
            </p>
            <h3 className="mt-0.5 line-clamp-2 text-xs font-black leading-4 text-gray-900 dark:text-white sm:text-sm sm:leading-5">
                {item.title}
            </h3>

            {hasExtraInfo && (
                <>
                    <div className="mt-1 flex min-h-5 flex-wrap items-center justify-center gap-1 sm:hidden">
                        {item.kind !== 'day' && item.detail && (
                            <span className="line-clamp-1 text-[9px] font-semibold text-gray-500 dark:text-gray-400">
                                {item.detail}
                            </span>
                        )}
                        {showStatus && <StatusBadge item={item} />}
                    </div>

                    <div className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 hidden min-w-32 max-w-52 -translate-x-1/2 translate-y-1 rounded-xl border border-white/80 bg-white/95 px-2.5 py-2 text-center opacity-0 shadow-lg shadow-black/10 backdrop-blur-md transition duration-200 group-hover/node:translate-y-0 group-hover/node:opacity-100 group-focus-within/node:translate-y-0 group-focus-within/node:opacity-100 dark:border-gray-700 dark:bg-gray-900/95 sm:block">
                        {item.kind !== 'day' && item.detail && (
                            <p className="whitespace-nowrap text-[10px] font-bold text-gray-600 dark:text-gray-300">
                                {item.detail}
                            </p>
                        )}
                        {showStatus && (
                            <StatusBadge
                                item={item}
                                className={item.kind !== 'day' && item.detail ? 'mt-1.5' : ''}
                            />
                        )}
                    </div>
                </>
            )}
        </>
    );

    const baseClass = "relative mt-2.5 w-32 text-center transition min-[380px]:w-36 sm:mt-3 sm:w-44";

    if (item.kind === 'day') {
        return (
            <button
                type="button"
                onClick={(event) => !locked && onDayToggle?.(item.dayId, event.currentTarget)}
                disabled={locked}
                aria-expanded={selected}
                aria-controls={`day-materials-${item.dayId}`}
                className={`${baseClass} rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                    locked ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:opacity-90 active:scale-95'
                }`}
            >
                {labelInner}
            </button>
        );
    }

    if (!locked && item.href) {
        return (
            <Link
                href={item.href}
                className={`${baseClass} block rounded-lg hover:opacity-90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400`}
            >
                {labelInner}
            </Link>
        );
    }

    return (
        <div className={baseClass}>
            {labelInner}
        </div>
    );
}

function resolveBookLevelBadge(program = {}, levelOverride = null) {
    if (levelOverride) {
        const match = String(levelOverride).match(/\b(N[1-5](?:\s*-\s*N[1-5])?)\b/i);
        if (match) return match[1].replace(/\s+/g, '').toUpperCase();
    }
    const raw = String(program?.level || '').trim();
    const jlptMatch = raw.match(/\b(N[1-5](?:\s*-\s*N[1-5])?)\b/i);
    if (jlptMatch) return jlptMatch[1].replace(/\s+/g, '').toUpperCase();
    if (/ssw/i.test(raw) || program?.curriculum?.code === 'ssw') return 'SSW';
    if (/jft/i.test(raw) || program?.curriculum?.code === 'jft') return 'JFT';
    return raw ? raw.slice(0, 5).toUpperCase() : 'JLPT';
}

function SoumatomeNodeBadge({ type = 'kanji', levelOverride = null, locked = false }) {
    const { props } = usePage();
    const program = props?.program || {};
    const badgeText = resolveBookLevelBadge(program, levelOverride);

    const BADGE_IMAGES = {
        kanji: '/images/nodes/soumatome-kanji.webp',
        bunpo: '/images/nodes/soumatome-bunpo.webp',
        dokkai: '/images/nodes/soumatome-dokkai.webp',
        mixed: '/images/nodes/soumatome-mixed.webp',
    };

    const PILL_COLORS = {
        kanji: 'bg-[#433282]',
        bunpo: 'bg-[#005f8a]',
        dokkai: 'bg-[#00633f]',
    };

    const src = BADGE_IMAGES[type] || BADGE_IMAGES.kanji;
    const pillBg = PILL_COLORS[type];

    return (
        <span className="relative flex h-[62px] w-[50px] min-[380px]:h-[70px] min-[380px]:w-[56px] sm:h-[78px] sm:w-[62px] shrink-0 items-center justify-center select-none">
            <img
                src={src}
                alt={`Soumatome ${type}`}
                className={`h-full w-full object-contain drop-shadow-sm transition-transform group-hover:scale-105 ${
                    locked ? 'grayscale opacity-60' : ''
                }`}
                loading="lazy"
            />
            {type !== 'mixed' && pillBg && (
                <span
                    aria-hidden="true"
                    className={`absolute top-[9%] right-[10%] flex h-[13%] min-w-[34%] max-w-[44%] items-center justify-center rounded-[4px] px-1 text-[7px] min-[380px]:text-[8px] sm:text-[9.5px] font-black tracking-tight text-white shadow-xs select-none pointer-events-none transition-transform group-hover:scale-105 ${pillBg} ${
                        locked ? 'grayscale opacity-60' : ''
                    }`}
                >
                    {badgeText}
                </span>
            )}
        </span>
    );
}

function quizProgressLabel(lesson) {
    if (lesson.progress_status === 'passed') return 'Selesai';
    if (lesson.progress_status === 'needs_retry') return 'Coba lagi';
    return 'Belum dimulai';
}

function DayGrammarLessons({ dayId, lessons, enabled, onOpenGrammarQuiz, index }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const requestRef = useRef(null);
    const completed = lessons.filter((lesson) => lesson.progress_status === 'passed').length;
    const nextLesson = lessons.find((lesson) => lesson.progress_status !== 'passed');
    const singleLesson = lessons.length === 1 ? lessons[0] : null;

    useEffect(() => () => requestRef.current?.abort(), []);

    const open = async () => {
        if (!enabled || !onOpenGrammarQuiz || requestRef.current) return;
        const request = new AbortController();
        requestRef.current = request;
        setLoading(true);
        setError(false);

        try {
            const quiz = await loadDayGrammarLesson((nextLesson ?? lessons[0]).id, request.signal);
            if (!request.signal.aborted) onOpenGrammarQuiz(quiz, { dayId, lessons, review: !nextLesson });
        } catch {
            if (!request.signal.aborted) setError(true);
        } finally {
            requestRef.current = null;
            if (!request.signal.aborted) setLoading(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
            <button type="button" data-day-grammar disabled={!enabled || !onOpenGrammarQuiz || loading}
                aria-busy={loading} onClick={open}
                className="flex min-h-[68px] w-full items-center gap-3 rounded-lg border border-sky-200 bg-white p-2.5 text-left transition-colors hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-75 dark:border-sky-900/70 dark:bg-gray-800 dark:hover:bg-sky-950/30 sm:px-4">
                <span aria-hidden="true" className="shrink-0"><SoumatomeNodeBadge type="bunpo" /></span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-gray-900 dark:text-white">Grammar</span>
                    {singleLesson && <span className="block break-words text-sm font-semibold text-sky-900 dark:text-sky-100">{singleLesson.pattern}</span>}
                    {!nextLesson && <span className="block text-xs font-semibold text-sky-800 dark:text-sky-200">Grammar selesai</span>}
                    <ActivityProgress activity="grammar" value={100 * completed / lessons.length} label={`${completed}/${lessons.length} selesai`} />
                </span>
                <ChevronRightIcon className="shrink-0 text-sky-800 dark:text-sky-200" />
            </button>
            {loading && <p role="status" className="mt-1 px-2 text-xs text-gray-600 dark:text-gray-300">Memuat Grammar...</p>}
            {error && <p role="alert" className="mt-1 px-2 text-xs font-semibold text-red-700 dark:text-red-300">Grammar gagal dimuat. Coba lagi.</p>}
        </motion.div>
    );
}

async function loadDayGrammarLesson(id, signal) {
    const { data } = await window.axios.get(`/user/grammar-quizzes/${id}`, { signal });
    if (Number(data?.lesson?.id) !== Number(id) || !data.lesson.stages?.some((stage) => stage.questions?.length)) {
        throw new Error('Materi Grammar tidak tersedia.');
    }
    return data.lesson;
}

export function DayDetailContent({ day, onClose, mobile = false, dragControls = null, onOpenGrammarQuiz = null, dokkaiPreview = null, onRetryDokkai = null, onOpenDokkai = null }) {
    const items = dayChildItems(day);
    const dokkaiQuiz = dokkaiPreview?.payload?.quiz;
    const completed = day.status === 'done';
    const grammarLessons = day.grammar_lessons || [];
    const hasGrammar = grammarLessons.length > 0;
    const recommendedId = ['active', 'done'].includes(day.status)
        ? items.find((item) => item.status === 'active' && item.progressStatus !== 'passed')?.key
        : null;

    return (
        <div
            id={`day-materials-${day.id}`}
            className={`flex min-h-0 flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-900 ${
                mobile
                    ? 'max-h-[85dvh] rounded-t-3xl border-t border-x border-[#dce8df] pb-[max(12px,env(safe-area-inset-bottom))] dark:border-gray-700'
                    : 'max-h-[min(36rem,calc(100dvh-24px))] rounded-2xl border border-[#dce8df] shadow-[0_18px_50px_-24px_rgba(45,55,66,0.32)] dark:border-gray-700'
            }`}
        >
            {mobile && (
                <div
                    onPointerDown={(e) => dragControls?.start(e)}
                    className={`flex shrink-0 cursor-grab touch-none justify-center pt-3 pb-1.5 active:cursor-grabbing ${
                        completed
                            ? 'bg-emerald-50 dark:bg-emerald-950/30'
                            : 'bg-[#f1fbe9] dark:bg-green-950/25'
                    }`}
                >
                    <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600 transition-colors" />
                </div>
            )}
            <div
                onPointerDown={(e) => {
                    if (e.target.closest('button')) return;
                    dragControls?.start(e);
                }}
                className={`flex shrink-0 items-start justify-between gap-3 border-b px-4 py-2.5 sm:px-6 sm:py-4 ${mobile ? 'touch-none cursor-grab active:cursor-grabbing' : ''} ${
                completed
                    ? 'border-emerald-200 bg-emerald-50 text-[#2d3742] dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-white'
                    : 'border-[#d7edc8] bg-[#f1fbe9] text-[#2d3742] dark:border-green-900 dark:bg-green-950/25 dark:text-white'
            }`}>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className={`inline-flex rounded-full px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-extrabold ${
                            completed
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                : 'bg-[#dff6cb] text-[#397d08] dark:bg-green-900/60 dark:text-green-200'
                        }`}>
                            Hari {day.day_number}
                        </span>
                        <span className="text-[11px] sm:text-xs font-bold text-gray-500 dark:text-gray-300">
                            {completed ? 'Selesai' : 'Jalur belajar'}
                        </span>
                    </div>
                    <h3 className="mt-1 text-base sm:text-lg font-extrabold leading-snug text-[#2d3742] dark:text-white">
                        {day.title || `Hari ${day.day_number}`}
                    </h3>
                    {day.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs font-medium leading-4 sm:leading-5 text-gray-600 dark:text-gray-300" title={day.description}>
                            {day.description}
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup detail Hari"
                    className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-black/5 bg-white/80 text-gray-600 shadow-sm transition hover:bg-white hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 dark:border-white/10 dark:bg-gray-900/70 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                    <CloseIcon sx={{ fontSize: 18 }} />
                </button>
            </div>

            <div role="region" aria-label="Aktivitas Hari" tabIndex={0}
                className="min-h-0 flex-1 touch-pan-y space-y-2 overflow-y-auto overscroll-contain bg-[#f8faf8] p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400 dark:bg-gray-900 min-[380px]:p-3 sm:space-y-2.5 sm:p-4">
                {day.exam_summary && (() => {
                    const exam = day.exam_summary;
                    const unlocked = !exam.locked && Boolean(exam.url);
                    const content = <>
                        <QuizIcon className="shrink-0 text-amber-700 dark:text-amber-300" />
                        <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                                <span>{exam.type === 'simulation' ? 'Simulasi Ujian' : 'Latihan Ujian'}</span>
                                <span>{examCategoryLabel(exam)}</span>
                            </span>
                            <span className="mt-1 block break-words text-sm font-bold text-gray-900 dark:text-white">{exam.title}</span>
                            {!unlocked && <span className="mt-1 block text-xs text-gray-600 dark:text-gray-300">{exam.lock_reason}</span>}
                        </span>
                        {unlocked ? <ChevronRightIcon className="shrink-0 text-gray-600 dark:text-gray-300" /> : <LockIcon className="shrink-0 text-gray-500 dark:text-gray-300" />}
                    </>;
                    const className = 'flex min-h-16 items-center gap-3 rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-900 dark:bg-gray-800';
                    return unlocked
                        ? <Link href={exam.url} className={`${className} transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 dark:hover:bg-amber-950/30`}>{content}</Link>
                        : <div aria-disabled="true" className={className}>{content}</div>;
                })()}
                {items.map((item, index) => {
                    const locked = ['locked', 'unavailable'].includes(item.status);
                    const passed = item.progressStatus === 'passed';
                    const recommended = recommendedId === item.key;
                    const isKotobaRow = item.kind === 'kotoba';
                    const badgeLabel = item.badgeLabel || 'Kosakata';
                    const rowTitle = item.kind === 'kanji' || item.kind === 'kotoba'
                        ? item.title
                        : (passed ? 'Ulangi Kuis Kosakata' : 'Kuis Kosakata & Repetisi');
                    const rowDescription = item.description
                        || (passed ? 'Flashcard kosakata, kanji, dan repetisi harian.' : 'Hafalan flashcard dan latihan kosakata harian.');
                    const row = (
                        <>
                            <SoumatomeNodeBadge type="kanji" locked={locked} />
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-1.5">
                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        isKotobaRow
                                            ? 'bg-pink-200 text-pink-950 dark:bg-pink-900 dark:text-pink-100'
                                            : 'bg-violet-200 text-violet-950 dark:bg-violet-800 dark:text-violet-50'
                                    }`}>
                                        {badgeLabel}
                                    </span>
                                    <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">
                                        {locked ? item.status === 'unavailable' ? 'Belum tersedia' : 'Terkunci' : passed ? 'Selesai' : item.progressStatus === 'needs_retry' ? 'Coba lagi' : item.progressLabel === 'Kuis belum dikerjakan' ? 'Kuis belum dikerjakan' : item.progressValue > 0 ? 'Sedang belajar' : 'Belum dimulai'}
                                    </span>
                                </span>
                                <span className="mt-1 block line-clamp-2 break-words text-xs font-extrabold leading-tight text-[#2d3742] dark:text-white min-[380px]:text-[13px] sm:text-sm" title={rowTitle}>
                                    {rowTitle}
                                </span>
                                {recommended && (
                                    <span className={`mt-0.5 block text-[10px] font-bold ${
                                        isKotobaRow ? 'text-pink-700 dark:text-pink-300' : 'text-violet-800 dark:text-violet-200'
                                    }`}>
                                        Lanjutkan berikutnya
                                    </span>
                                )}
                                {!locked && (
                                    <span className="mt-0.5 block line-clamp-2 text-[10px] min-[380px]:text-xs font-medium leading-4 text-gray-600 dark:text-gray-300">
                                        {rowDescription}
                                    </span>
                                )}
                                {locked && (
                                    <span className="mt-0.5 block line-clamp-2 text-[10px] min-[380px]:text-xs font-medium leading-4 text-gray-500 dark:text-gray-400">
                                        {item.lockReason || 'Materi belum tersedia.'}
                                    </span>
                                )}
                                {item.hasQuiz && (
                                    <ActivityProgress
                                        activity={item.activityKey || 'vocabulary'}
                                        value={item.progressValue ?? item.bestScore}
                                        label={item.progressLabel}
                                    />
                                )}
                            </span>
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                locked
                                    ? 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'
                                    : isKotobaRow
                                        ? 'bg-pink-100 text-pink-900 transition group-hover:bg-pink-200 dark:bg-pink-900/70 dark:text-pink-100'
                                        : 'bg-violet-100 text-violet-900 transition group-hover:bg-violet-200 dark:bg-violet-900 dark:text-violet-100'
                            }`}>
                                {locked
                                    ? <LockIcon sx={{ fontSize: 20 }} />
                                    : <ChevronRightIcon sx={{ fontSize: 24 }} />}
                            </span>
                        </>
                    );
                    const className = `group flex min-h-[68px] sm:min-h-[82px] w-full items-center gap-2.5 min-[380px]:gap-3 sm:gap-3.5 rounded-xl border p-2.5 min-[380px]:p-3 sm:px-4 sm:py-3 text-left transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 ${
                        locked
                            ? 'cursor-not-allowed border-gray-200 bg-gray-50 focus-visible:ring-gray-200/70 dark:border-gray-700 dark:bg-gray-800'
                            : isKotobaRow
                                ? 'border-pink-200 bg-white shadow-[0_3px_0_#fbcfe8] hover:-translate-y-0.5 hover:border-pink-300 hover:bg-pink-50/40 hover:shadow-[0_4px_0_#f9a8d4] active:translate-y-0.5 active:shadow-none focus-visible:ring-pink-200/70 dark:border-pink-900/70 dark:bg-gray-800 dark:hover:bg-pink-950/20'
                                : 'border-violet-200 bg-white shadow-[0_3px_0_#ddd6fe] hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50/40 hover:shadow-[0_4px_0_#c4b5fd] active:translate-y-0.5 active:shadow-none focus-visible:ring-violet-200/70 dark:border-violet-900/70 dark:bg-gray-800 dark:hover:bg-violet-950/20'
                    }`;

                    return (
                        <motion.div
                            key={item.key}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            transition={{ delay: index * 0.06 }}
                        >
                            {!locked && item.href ? (
                                <Link href={item.href} className={className}>{row}</Link>
                            ) : (
                                <div className={className}>{row}</div>
                            )}
                        </motion.div>
                    );
                })}

                {hasGrammar && <DayGrammarLessons
                    key={day.id}
                    dayId={day.id}
                    lessons={grammarLessons}
                    enabled={['active', 'done'].includes(day.status)}
                    onOpenGrammarQuiz={onOpenGrammarQuiz}
                    index={items.length}
                />}

                {day.dokkai_lessons && day.dokkai_lessons.map((dokkai, dokkaiIdx) => {
                    const isDone = dokkai.done;
                    return (
                        <motion.button
                            key={`dokkai-${dokkai.id}`}
                            type="button"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: (items.length + Number(hasGrammar) + dokkaiIdx) * 0.06 }}
                            onClick={() => {
                                onClose?.();
                                onOpenDokkai?.(dokkai.id);
                            }}
                            className="group flex min-h-[76px] sm:min-h-[82px] w-full items-center gap-2.5 min-[380px]:gap-3 sm:gap-3.5 rounded-xl border border-emerald-200 bg-white p-2.5 min-[380px]:p-3 text-left shadow-[0_3px_0_#a7f3d0] transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-[0_4px_0_#6ee7b7] active:translate-y-0.5 active:scale-[0.98] active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200/70 dark:border-emerald-800 dark:bg-gray-800 dark:hover:bg-emerald-950/20 sm:px-4 sm:py-3"
                        >
                            <span className="relative shrink-0 flex items-center justify-center">
                                <SoumatomeNodeBadge type="dokkai" levelOverride={dokkai.jlpt_level} />
                                {isDone && (
                                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs z-10">
                                        <CheckCircleIcon sx={{ fontSize: 13 }} />
                                    </span>
                                )}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-950 dark:bg-emerald-800 dark:text-emerald-50">Dokkai</span>
                                    {dokkai.jlpt_level && <span className="rounded-full border border-gray-300 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:border-gray-600 dark:text-gray-200">{dokkai.jlpt_level}</span>}
                                    <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">{quizProgressLabel(dokkai)}</span>
                                </span>
                                <span className="mt-1 block line-clamp-2 break-words text-xs font-extrabold leading-tight text-[#2d3742] dark:text-white min-[380px]:text-[13px] sm:text-sm" title={dokkai.title}>
                                    {dokkai.title}
                                </span>
                                {dokkai.sub_title && (
                                    <span className="mt-0.5 block line-clamp-2 text-[10px] font-medium leading-4 text-gray-600 dark:text-gray-300 min-[380px]:text-xs" title={dokkai.sub_title}>
                                        {dokkai.sub_title}
                                    </span>
                                )}
                                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-200">
                                    {Number(dokkai.estimated_reading_time) > 0 && <span className="inline-flex items-center gap-1"><AccessTimeIcon sx={{ fontSize: 14 }} />{dokkai.estimated_reading_time} menit baca</span>}
                                    <span className="font-bold text-amber-600 dark:text-amber-400">+{dokkai.xp_reward || 80} XP</span>
                                </span>
                                <ActivityProgress activity="dokkai" value={dokkai.best_score} />
                            </span>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-900 transition group-hover:bg-emerald-200 dark:bg-emerald-900 dark:text-emerald-100">
                                <ChevronRightIcon sx={{ fontSize: 24 }} />
                            </span>
                        </motion.button>
                    );
                })}
                {/* Tombol Ekosistem Baru: Kuis Campuran Hari Ini (Revisi Oktober Fuad) */}
                {(() => {
                    const mixedSummary = day.mixed_quiz_summary;
                    const isMixedLocked = mixedSummary ? mixedSummary.locked : (['locked', 'unavailable'].includes(day.status) || Boolean(day.checkpoint_summary?.locked));
                    const isMixedDone = Boolean(mixedSummary?.is_done);
                    const mixedProgress = mixedSummary?.progress_status;
                    const mixedStatusText = isMixedLocked
                        ? (day.status === 'unavailable' ? 'Belum tersedia' : 'Terkunci')
                        : (isMixedDone
                            ? 'Selesai'
                            : (mixedProgress === 'needs_retry' ? 'Coba lagi' : 'Belum dimulai'));
                    const mixedLockReason = mixedSummary?.lock_reason || day.lock_reason || 'Selesaikan materi sebelumnya terlebih dahulu.';

                    const mixedRow = (
                        <>
                            <span className="relative shrink-0 flex items-center justify-center">
                                <SoumatomeNodeBadge type="mixed" locked={isMixedLocked} />
                                {isMixedDone && (
                                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs z-10">
                                        <CheckCircleIcon sx={{ fontSize: 13 }} />
                                    </span>
                                )}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-950 dark:bg-amber-800 dark:text-amber-50">Kuis Campuran</span>
                                    <span className="rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.2 text-[9px] font-black text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">10 Soal</span>
                                    <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">{mixedStatusText}</span>
                                </span>
                                <span className="mt-1 block line-clamp-2 break-words text-xs font-extrabold leading-tight text-[#2d3742] dark:text-white min-[380px]:text-[13px] sm:text-sm" title={isMixedDone ? 'Ulangi Kuis Campuran' : `Evaluasi Campuran Hari ${day.day_number}`}>
                                    {isMixedDone ? 'Ulangi Kuis Campuran' : `Evaluasi Campuran Hari ${day.day_number}`}
                                </span>
                                {!isMixedLocked && (
                                    <span className="mt-0.5 block line-clamp-2 text-[10px] font-medium leading-4 text-gray-600 dark:text-gray-300 min-[380px]:text-xs">
                                        Latihan gabungan materi yang tersedia.
                                    </span>
                                )}
                                {isMixedLocked && (
                                    <span className="mt-0.5 block line-clamp-2 text-[10px] min-[380px]:text-xs font-medium leading-4 text-gray-500 dark:text-gray-400">
                                        {mixedLockReason}
                                    </span>
                                )}
                                {mixedSummary && <ActivityProgress activity="mixed" value={mixedSummary.best_score} />}
                            </span>
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                isMixedLocked
                                    ? 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300'
                                    : 'bg-amber-100 text-amber-900 transition group-hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100'
                            }`}>
                                {isMixedLocked
                                    ? <LockIcon sx={{ fontSize: 20 }} />
                                    : <ChevronRightIcon sx={{ fontSize: 24 }} />}
                            </span>
                        </>
                    );

                    const mixedClassName = `group flex min-h-[68px] sm:min-h-[82px] w-full items-center gap-2.5 min-[380px]:gap-3 sm:gap-3.5 rounded-xl border p-2.5 min-[380px]:p-3 text-left transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200/70 sm:px-4 sm:py-3 ${
                        isMixedLocked
                            ? 'cursor-not-allowed border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800'
                            : 'border-amber-200 bg-linear-to-r from-amber-50/60 to-orange-50/40 shadow-[0_3px_0_#fde68a] hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-[0_4px_0_#fcd34d] active:translate-y-0.5 active:shadow-none dark:border-amber-900/60 dark:from-gray-800 dark:to-amber-950/20'
                    }`;

                    return (
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: (items.length + Number(hasGrammar) + (day.dokkai_lessons?.length || 0)) * 0.06 }}
                        >
                            {!isMixedLocked ? (
                                <Link
                                    href={route('user.kuis-campuran.show', day.id)}
                                    className={mixedClassName}
                                >
                                    {mixedRow}
                                </Link>
                            ) : (
                                <div className={mixedClassName}>
                                    {mixedRow}
                                </div>
                            )}
                        </motion.div>
                    );
                })()}

            </div>
        </div>
    );
}

function DesktopDayPopover({ day, anchorEl, onClose, onOpenGrammarQuiz, onOpenDokkai }) {
    const popperRef = useRef(null);
    const [panel, setPanel] = useState(null);
    const [showDetail, setShowDetail] = useState(false);

    useEffect(() => {
        setShowDetail(false);
    }, [day?.id]);

    useEffect(() => {
        if (!panel || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => popperRef.current?.update());
        observer.observe(panel);
        return () => observer.disconnect();
    }, [panel]);

    return (
        <Popper
            open={Boolean(anchorEl)}
            anchorEl={anchorEl}
            placement="right-start"
            popperRef={popperRef}
            popperOptions={{ strategy: 'fixed' }}
            modifiers={[
                { name: 'offset', options: { offset: [0, 14] } },
                { name: 'flip', options: { fallbackPlacements: ['left-start', 'bottom', 'top'], padding: 12 } },
                { name: 'preventOverflow', options: { padding: 12, altAxis: true, tether: false } },
            ]}
            sx={{ zIndex: 1400 }}
        >
            <div ref={setPanel} className={showDetail ? 'w-[min(420px,calc(100vw-24px))]' : 'w-auto'}>
                {showDetail ? (
                    <DayDetailContent day={day} onClose={onClose} onOpenGrammarQuiz={onOpenGrammarQuiz} onOpenDokkai={onOpenDokkai} />
                ) : (
                    <DayBulletPopup
                        day={day}
                        onClose={onClose}
                        onOpenGrammarQuiz={onOpenGrammarQuiz}
                        onOpenDokkai={onOpenDokkai}
                        onShowFullDetail={() => setShowDetail(true)}
                    />
                )}
            </div>
        </Popper>
    );
}

function MobileDaySheet({ day, onClose, onOpenGrammarQuiz, onOpenDokkai }) {
    const dragControls = useDragControls();
    const [showDetail, setShowDetail] = useState(false);

    useScrollLock(true);

    useEffect(() => {
        setShowDetail(false);
    }, [day?.id]);

    if (typeof document === 'undefined') return null;

    if (!showDetail) {
        return createPortal(
            <motion.div
                className="fixed inset-0 z-[9999] flex items-center justify-end pr-3 sm:hidden pointer-events-auto"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
            >
                <button
                    type="button"
                    aria-label="Tutup menu Hari"
                    onClick={onClose}
                    className="fixed inset-0 bg-black/35 backdrop-blur-[2px] transition-opacity"
                />
                <div className="relative z-10 max-h-[85dvh] overflow-y-auto py-2">
                    <DayBulletPopup
                        day={day}
                        onClose={onClose}
                        onOpenGrammarQuiz={onOpenGrammarQuiz}
                        onOpenDokkai={onOpenDokkai}
                        onShowFullDetail={() => setShowDetail(true)}
                    />
                </div>
            </motion.div>,
            document.body,
        );
    }

    return createPortal(
        <motion.div
            className="fixed inset-0 z-[9999] flex flex-col justify-end sm:hidden pointer-events-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <button
                type="button"
                aria-label="Tutup detail Hari"
                onClick={onClose}
                className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
            />
            <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                drag="y"
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.05, bottom: 0.6 }}
                onDragEnd={(_event, info) => {
                    if (info.offset.y > 80 || info.velocity.y > 350) {
                        onClose();
                    }
                }}
                role="dialog"
                aria-modal="true"
                aria-label={`Materi Hari ${day.day_number}`}
                className="relative z-10 w-full max-h-[85dvh] flex flex-col"
            >
                <DayDetailContent day={day} onClose={onClose} mobile dragControls={dragControls} onOpenGrammarQuiz={onOpenGrammarQuiz} onOpenDokkai={onOpenDokkai} />
            </motion.div>
        </motion.div>,
        document.body,
    );
}

const PATH_ROW_HEIGHT = 164;
const PATH_NODE_CENTER_Y = 34;

function pathX(index) {
    return 50 - (Math.sin(index * 1.12) * 16);
}

function connectorColor(previousItem, item) {
    if (previousItem.status === 'done' && item.status === 'done') {
        return '#22c55e';
    }

    if (previousItem.status === 'active' || item.status === 'active') {
        return '#58cc02';
    }

    return '#cbd5e1';
}

function connectorPath(fromIndex, toIndex) {
    const x1 = pathX(fromIndex);
    const x2 = pathX(toIndex);
    const y1 = (fromIndex * PATH_ROW_HEIGHT) + PATH_NODE_CENTER_Y;
    const y2 = (toIndex * PATH_ROW_HEIGHT) + PATH_NODE_CENTER_Y;
    const middleY = (y1 + y2) / 2;

    return `M ${x1} ${y1} C ${x1} ${middleY}, ${x2} ${middleY}, ${x2} ${y2}`;
}

function PathConnector({ items }) {
    if (items.length < 2) {
        return null;
    }

    const height = ((items.length - 1) * PATH_ROW_HEIGHT) + (PATH_NODE_CENTER_Y * 2);

    return (
        <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-4 z-0 h-auto w-full overflow-visible sm:top-6"
            viewBox={`0 0 100 ${height}`}
            preserveAspectRatio="none"
            style={{ height: `${height}px` }}
        >
            {items.slice(0, -1).map((item, index) => {
                const nextItem = items[index + 1];
                const locked = ['locked', 'unavailable'].includes(nextItem.status);

                return (
                    <g key={`connector-${item.key}-${nextItem.key}`}>
                        <path
                            d={connectorPath(index, index + 1)}
                            fill="none"
                            stroke="rgba(148, 163, 184, 0.22)"
                            strokeLinecap="round"
                            strokeWidth="10"
                            vectorEffect="non-scaling-stroke"
                        />
                        <motion.path
                            d={connectorPath(index, index + 1)}
                            fill="none"
                            stroke={connectorColor(item, nextItem)}
                            strokeDasharray={locked ? '5 9' : '1 0'}
                            strokeLinecap="round"
                            strokeWidth="4"
                            vectorEffect="non-scaling-stroke"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: locked ? 0.55 : 0.9 }}
                            transition={{ duration: 0.45, delay: index * 0.05 }}
                        />
                    </g>
                );
            })}
        </svg>
    );
}

export function DuolingoPath({ week, selectedDayId, dayAnchorEl, onDayToggle, onOpenGrammarQuiz, onOpenDokkai }) {
    const items = weeklyMainItems(week);
    const desktop = useMediaQuery('(min-width: 640px)', { noSsr: true });
    const [liveItemKey, setLiveItemKey] = useState(null);
    const selectedLive = items.find((item) => item.kind === 'live' && item.key === liveItemKey);
    const selectedDay = items.find((item) => item.dayId === selectedDayId) || null;

    useEffect(() => {
        if (!selectedDay) return undefined;

        const closeOnEscape = (event) => {
            if (event.key === 'Escape') onDayToggle(selectedDay.dayId);
        };

        window.addEventListener('keydown', closeOnEscape);

        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [onDayToggle, selectedDay]);

    return (
        <div className="relative mx-auto w-full max-w-3xl py-3 sm:py-6">
            <PathConnector items={items} />

            {selectedDay && (
                <button
                    type="button"
                    aria-label="Tutup detail Hari"
                    onClick={() => onDayToggle(selectedDay.dayId)}
                    className="fixed inset-0 z-30 hidden bg-gray-950/15 backdrop-blur-[2px] dark:bg-black/35 sm:block"
                />
            )}

            {items.map((item, index) => {
                const x = pathX(index);
                const selected = item.dayId === selectedDayId;

                return (
                    <div
                        key={item.key}
                        className={`relative overflow-visible ${selected ? 'z-50' : 'z-10'}`}
                        style={{ height: `${PATH_ROW_HEIGHT}px` }}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.94 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ delay: index * 0.035 }}
                            className="group/node absolute top-0 flex -translate-x-1/2 flex-col items-center"
                            style={{ left: `${x}%` }}
                        >
                            <PathNode item={item} selected={selected} onDayToggle={onDayToggle} onLiveOpen={setLiveItemKey} />
                            <PathNodeLabel item={item} onDayToggle={onDayToggle} selected={selected} onLiveOpen={setLiveItemKey} />
                        </motion.div>

                    </div>
                );
            })}
            {selectedLive && <LiveSessionDialog open onClose={() => setLiveItemKey(null)} item={selectedLive} />}

            {desktop && selectedDay && dayAnchorEl && (
                <DesktopDayPopover
                    day={selectedDay.day}
                    anchorEl={dayAnchorEl}
                    onClose={() => onDayToggle(selectedDay.dayId)}
                    onOpenGrammarQuiz={onOpenGrammarQuiz}
                    onOpenDokkai={onOpenDokkai}
                />
            )}

            <AnimatePresence initial={false}>
                {!desktop && selectedDay && (
                    <MobileDaySheet
                        key={`sheet-${selectedDay.dayId}`}
                        day={selectedDay.day}
                        onClose={() => onDayToggle(selectedDay.dayId)}
                        onOpenGrammarQuiz={onOpenGrammarQuiz}
                        onOpenDokkai={onOpenDokkai}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

function WeekRoadmapSection({ week, expanded, onToggle, onOpenDokkai, onOpenGrammarQuiz, activeGrammarDayId, onOpenWeekDialog }) {
    const days = week.days || [];
    const [selectedDayId, setSelectedDayId] = useState(null);
    const [dayAnchorEl, setDayAnchorEl] = useState(null);
    const locked = ['locked', 'unavailable'].includes(week.status);
    const canExpand = !locked || Boolean(week.live_session);
    const completedDays = week.completed_days ?? days.filter((day) => day.status === 'done').length;
    const progress = days.length > 0 ? Math.round((completedDays / days.length) * 100) : 0;

    useEffect(() => {
        setSelectedDayId(null);
        setDayAnchorEl(null);
    }, [week.id]);

    const toggleDay = (dayId, anchorEl = null) => {
        const isClosing = selectedDayId === dayId;

        playSoundEffect(isClosing ? 'close' : 'open');
        setSelectedDayId(isClosing ? null : dayId);
        setDayAnchorEl(isClosing ? null : anchorEl);
    };

    return (
        <section className="mx-auto mb-5 max-w-4xl sm:mb-7">
            <button
                type="button"
                onClick={() => {
                    if (!canExpand) return;

                    playSoundEffect(expanded ? 'close' : 'open');
                    if (expanded) {
                        setSelectedDayId(null);
                        setDayAnchorEl(null);
                    }
                    onToggle();
                }}
                disabled={!canExpand}
                aria-expanded={expanded}
                className={`relative flex min-h-[76px] w-full items-center gap-3 overflow-hidden rounded-2xl border px-3 py-3 text-left shadow-lg shadow-brand-900/5 transition sm:px-5 ${
                    week.status === 'active'
                        ? 'border-brand-300 bg-white hover:border-brand-500 hover:shadow-xl dark:border-green-800 dark:bg-gray-900 dark:hover:border-green-700'
                        : week.status === 'done'
                            ? 'border-emerald-200 bg-white/90 hover:border-emerald-300 dark:border-emerald-900/60 dark:bg-gray-900'
                            : 'border-white/70 bg-white/75 hover:border-gray-200 dark:border-gray-800 dark:bg-gray-900/75'
                } ${!canExpand ? 'cursor-not-allowed opacity-75' : 'hover:-translate-y-0.5'}`}
            >
                <span className={`absolute inset-y-0 left-0 w-1.5 ${
                    week.status === 'done'
                        ? 'bg-emerald-500'
                        : week.status === 'active'
                            ? 'bg-[#58cc02]'
                            : 'bg-gray-300 dark:bg-gray-700'
                }`} />
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                    week.status === 'done'
                        ? 'bg-emerald-600 text-white'
                        : week.status === 'active'
                            ? 'bg-[#58cc02] text-[#2d3742] shadow-[0_4px_0_#46a302]'
                            : 'bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                }`}>
                    {week.status === 'done'
                        ? <CheckCircleIcon sx={{ fontSize: 24 }} />
                        : locked
                            ? <LockIcon sx={{ fontSize: 21 }} />
                            : week.week_number}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                        <span className="block text-xs font-black text-brand-700 dark:text-brand-300">
                            Minggu {week.week_number}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                            week.status === 'done'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : week.status === 'active'
                                    ? 'bg-brand-100 text-brand-700 dark:bg-[#12351f] dark:text-green-200'
                                    : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                        }`}>
                            {week.access_expired ? 'Akses berakhir' : itemStatusLabel(week)}
                        </span>
                    </span>
                    <span className="block truncate text-sm font-black text-gray-900 sm:text-base dark:text-white">
                        {week.display_title || week.title}
                    </span>
                    {!locked && days.length > 0 ? (
                        <span className="mt-1.5 flex items-center gap-3">
                            <span className="h-1.5 max-w-sm flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                <span className={`block h-full rounded-full ${week.status === 'done' ? 'bg-progress-complete' : 'bg-[#58cc02]'}`} style={{ width: `${progress}%` }} />
                            </span>
                            <span className="shrink-0 text-[10px] font-bold text-gray-500 dark:text-gray-400">{completedDays}/{days.length} Hari</span>
                        </span>
                    ) : (
                        <span className="mt-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">{completedDays > 0 && <strong>{completedDays}/{days.length} hari selesai. </strong>}{week.lock_reason}</span>
                    )}
                </span>
                {!locked && week.opening_dialog?.lines?.length > 0 && (
                    <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpenWeekDialog?.(week);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                onOpenWeekDialog?.(week);
                            }
                        }}
                        className="hidden shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 sm:inline-flex"
                        title="Putar Ulang Pembuka Minggu"
                    >
                        <AutoAwesomeIcon sx={{ fontSize: 13 }} />
                        <span>Putar Pembuka</span>
                    </span>
                )}
                {canExpand && (
                    <ExpandMoreIcon className={`shrink-0 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} sx={{ fontSize: 24 }} />
                )}
            </button>

            <AnimatePresence initial={false}>
                {expanded && canExpand && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="mt-3 rounded-2xl border border-[#cedbd2] bg-[#f1f6f3]/90 px-2 py-3 shadow-[0_18px_44px_-34px_rgba(45,55,66,0.45)] backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/45 min-[380px]:px-3 sm:mt-4 sm:px-6 sm:py-6">
                            <DuolingoPath
                                week={week}
                                selectedDayId={activeGrammarDayId === selectedDayId ? null : selectedDayId}
                                dayAnchorEl={dayAnchorEl}
                                onDayToggle={toggleDay}
                                onOpenGrammarQuiz={onOpenGrammarQuiz}
                                onOpenDokkai={onOpenDokkai}
                            />

                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}

function DokkaiProgramDrawer({ open, onClose, dokkaiItems = [], onSelectDokkai, loadingId = null }) {
    useScrollLock(open);

    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (typeof document === 'undefined') return null;

    const completedCount = dokkaiItems.filter((item) => item.done).length;
    const totalCount = dokkaiItems.length;

    return createPortal(
        <AnimatePresence>
            {open && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Dokkai Corner - Wacana Modul"
                    className="fixed inset-0 z-[10000] flex justify-end bg-black/50 backdrop-blur-xs transition-opacity"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) onClose();
                    }}
                >
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
                        className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl dark:bg-gray-900"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Drawer Header */}
                        <div className="flex items-start justify-between border-b border-emerald-100 bg-emerald-50/90 p-4 sm:p-5 dark:border-emerald-900/50 dark:bg-emerald-950/40">
                            <div className="flex items-start gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-[0_2px_0_#065f46]">
                                    <FindInPageIcon sx={{ fontSize: 24 }} />
                                </span>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-full bg-emerald-200/80 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-950 dark:bg-emerald-800 dark:text-emerald-50">
                                            Dokkai Corner
                                        </span>
                                        <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                            読解 · Pemahaman Teks
                                        </span>
                                    </div>
                                    <h2 className="mt-1 text-base font-black text-gray-900 sm:text-lg dark:text-white">
                                        Wacana Bacaan Modul
                                    </h2>
                                    <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
                                        {completedCount} dari {totalCount} wacana selesai
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                                aria-label="Tutup"
                            >
                                <CloseIcon sx={{ fontSize: 20 }} />
                            </button>
                        </div>

                        {/* Drawer Body - List Wacana */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                            {dokkaiItems.length === 0 ? (
                                <div className="py-12 text-center text-sm font-semibold text-gray-500 dark:text-gray-400">
                                    Belum ada wacana Dokkai yang diterbitkan pada program ini.
                                </div>
                            ) : (
                                dokkaiItems.map((item) => {
                                    const isLoading = loadingId === item.id;
                                    const isDone = item.done;
                                    const isLocked = item.locked;

                                    return (
                                        <button
                                            key={`dokkai-item-${item.id}`}
                                            type="button"
                                            disabled={isLocked || isLoading}
                                            onClick={() => onSelectDokkai(item.id)}
                                            className={`group relative flex w-full flex-col rounded-2xl border p-4 text-left transition ${
                                                isLocked
                                                    ? 'cursor-not-allowed border-gray-200 bg-gray-50/80 opacity-70 dark:border-gray-800 dark:bg-gray-800/40'
                                                    : isDone
                                                        ? 'border-emerald-200 bg-white hover:border-emerald-400 hover:shadow-md dark:border-emerald-900/60 dark:bg-gray-800'
                                                        : 'border-emerald-300 bg-white shadow-xs hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md dark:border-emerald-800 dark:bg-gray-800'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                                        Minggu {item.week_number} · Hari {item.day_number}
                                                    </span>
                                                    {item.jlpt_level && (
                                                        <span className="rounded-md border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-black text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">
                                                            {item.jlpt_level}
                                                        </span>
                                                    )}
                                                    {isDone && (
                                                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                                                            Selesai ({item.best_score}%)
                                                        </span>
                                                    )}
                                                </div>

                                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                                    isLocked
                                                        ? 'bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-400'
                                                        : isDone
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                            : 'bg-emerald-500 text-white'
                                                }`}>
                                                    {isLoading ? (
                                                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                                    ) : isLocked ? (
                                                        <LockIcon sx={{ fontSize: 15 }} />
                                                    ) : isDone ? (
                                                        <CheckCircleIcon sx={{ fontSize: 17 }} />
                                                    ) : (
                                                        <ChevronRightIcon sx={{ fontSize: 18 }} />
                                                    )}
                                                </span>
                                            </div>

                                            <h3 className="mt-2 text-sm font-black text-gray-900 sm:text-base dark:text-white">
                                                {item.title}
                                            </h3>
                                            {item.sub_title && (
                                                <p className="mt-0.5 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                                                    {item.sub_title}
                                                </p>
                                            )}

                                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                                                {Number(item.estimated_reading_time) > 0 && (
                                                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                                                        <AccessTimeIcon sx={{ fontSize: 13 }} />
                                                        {item.estimated_reading_time} menit baca
                                                    </span>
                                                )}
                                                <span className="font-bold text-amber-600 dark:text-amber-400">
                                                    +{item.xp_reward || 80} XP
                                                </span>
                                                {isLocked && (
                                                    <span className="text-[10px] text-rose-600 dark:text-rose-400">
                                                        {item.lock_reason || 'Terkunci'}
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body,
    );
}

function LibraryShortcut({ program, onOpenDokkaiDrawer }) {
    const hasVocab = Boolean(program?.resources?.vocabulary_url);
    const dokkaiCount = Number(program?.resources?.dokkai_count || 0);
    const dokkaiCompleted = Number(program?.resources?.dokkai_completed_count || 0);

    if (!hasVocab && dokkaiCount === 0) return null;

    return (
        <div data-tour="roadmap-library" className="mb-5 grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 xl:hidden">
            {hasVocab && (
                <Link
                    href={program.resources.vocabulary_url}
                    className="group flex min-h-[58px] items-center gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/75 p-2.5 backdrop-blur-sm transition hover:border-amber-300 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40 dark:border-amber-900/60 dark:bg-amber-950/25 dark:hover:border-amber-700 dark:hover:bg-amber-950/40"
                >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-amber-950 shadow-[0_2px_0_#b45309]">
                        <AutoStoriesIcon sx={{ fontSize: 20 }} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-black text-gray-900 dark:text-white">
                            Pustaka Materi
                        </span>
                        <span className="block truncate text-[10px] font-semibold text-gray-600 dark:text-gray-400">
                            Kosakata & Kanji ({program.resources.vocabulary_count || 0})
                        </span>
                    </span>
                    <ChevronRightIcon
                        className="text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-600"
                        sx={{ fontSize: 20 }}
                    />
                </Link>
            )}

            {dokkaiCount > 0 && (
                <button
                    type="button"
                    onClick={onOpenDokkaiDrawer}
                    className="group flex min-h-[58px] items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/75 p-2.5 text-left backdrop-blur-sm transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/40 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40"
                >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-[0_2px_0_#047857]">
                        <FindInPageIcon sx={{ fontSize: 20 }} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-black text-gray-900 dark:text-white">
                            Dokkai Corner
                        </span>
                        <span className="block truncate text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                            {dokkaiCompleted > 0 ? `${dokkaiCompleted}/${dokkaiCount} Selesai` : `${dokkaiCount} Wacana`}
                        </span>
                    </span>
                    <ChevronRightIcon
                        className="text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600"
                        sx={{ fontSize: 20 }}
                    />
                </button>
            )}
        </div>
    );
}

function DesktopLibraryPanel({ program, open, onToggle, onOpenDokkaiDrawer }) {
    const hasVocab = Boolean(program?.resources?.vocabulary_url);
    const dokkaiCount = Number(program?.resources?.dokkai_count || 0);
    const dokkaiCompleted = Number(program?.resources?.dokkai_completed_count || 0);

    if (!hasVocab && dokkaiCount === 0) return null;

    return (
        <aside className="sticky top-20 hidden xl:block">
            <AnimatePresence initial={false} mode="wait">
                {open ? (
                    <motion.div
                        key="library-panel"
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 12 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="w-[280px] overflow-hidden rounded-2xl border border-amber-200/80 bg-white/95 shadow-xl shadow-amber-950/5 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/95"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-amber-100 bg-amber-50/80 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/35">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-amber-950 shadow-[0_2px_0_#b45309]">
                                <AutoStoriesIcon sx={{ fontSize: 20 }} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-black text-gray-900 dark:text-white">
                                    Pustaka & Dokkai
                                </span>
                                <span className="mt-0.5 block text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                                    Pusat pengayaan materi
                                </span>
                            </span>
                            <button
                                type="button"
                                onClick={onToggle}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white hover:text-amber-700 dark:text-gray-400 dark:hover:bg-gray-800"
                                aria-label="Tutup Pustaka"
                                title="Tutup Pustaka"
                            >
                                <ChevronRightIcon sx={{ fontSize: 18 }} />
                            </button>
                        </div>

                        <div className="space-y-4 p-3.5">
                            {/* Seksi 1: Pustaka Kosakata & Kanji */}
                            {hasVocab && (
                                <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                            Kosakata & Kanji
                                        </span>
                                        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-black text-amber-900 shadow-xs dark:bg-gray-800 dark:text-amber-200">
                                            {program.resources.vocabulary_count || 0} Entri
                                        </span>
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-1">
                                        {['Kosakata', 'Kanji', 'Bunpo'].map((label) => (
                                            <span
                                                key={label}
                                                className="rounded-md border border-amber-200/80 bg-white/80 px-1.5 py-0.5 text-[9px] font-bold text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                            >
                                                {label}
                                            </span>
                                        ))}
                                    </div>
                                    <Link
                                        href={program.resources.vocabulary_url}
                                        className="mt-3 flex h-8.5 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 text-xs font-black text-amber-950 shadow-[0_2px_0_#b45309] transition hover:bg-amber-300 active:translate-y-0.5 active:shadow-none"
                                    >
                                        Buka Kosakata
                                        <ChevronRightIcon sx={{ fontSize: 16 }} />
                                    </Link>
                                </div>
                            )}

                            {/* Seksi 2: Dokkai Corner */}
                            {dokkaiCount > 0 && (
                                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                                            <FindInPageIcon sx={{ fontSize: 14 }} />
                                            Dokkai Corner
                                        </span>
                                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                                            {dokkaiCompleted}/{dokkaiCount} Selesai
                                        </span>
                                    </div>
                                    <p className="mt-1.5 text-[11px] leading-4 text-gray-600 dark:text-gray-300">
                                        Latihan pemahaman wacana, furigana interaktif, dan eviden teks.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={onOpenDokkaiDrawer}
                                        className="mt-3 flex h-8.5 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-black text-white shadow-[0_2px_0_#065f46] transition hover:bg-emerald-500 active:translate-y-0.5 active:shadow-none"
                                    >
                                        Buka Koleksi Dokkai
                                        <ChevronRightIcon sx={{ fontSize: 16 }} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                ) : (
                    <motion.button
                        key="library-rail"
                        type="button"
                        onClick={onToggle}
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{ duration: 0.16 }}
                        className="group flex w-full flex-col items-center gap-2 rounded-2xl border border-amber-200/80 bg-white/95 px-1 py-3 text-amber-900 shadow-lg shadow-amber-950/5 backdrop-blur-md transition hover:border-amber-300 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40 dark:border-amber-900/60 dark:bg-gray-900/95 dark:text-amber-200 dark:hover:border-amber-700 dark:hover:bg-amber-950/40"
                        aria-label="Buka Pustaka & Dokkai"
                        aria-expanded="false"
                        title="Buka Pustaka & Dokkai"
                    >
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-amber-950 shadow-[0_2px_0_#b45309] transition-transform group-hover:-translate-y-0.5">
                            <AutoStoriesIcon sx={{ fontSize: 18 }} />
                        </span>
                        {dokkaiCount > 0 && (
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-[0_2px_0_#065f46]">
                                <FindInPageIcon sx={{ fontSize: 16 }} />
                            </span>
                        )}
                        <span className="[writing-mode:vertical-rl] text-[9px] font-black uppercase tracking-[0.14em] text-gray-600 dark:text-gray-300">
                            Pustaka · Dokkai
                        </span>
                    </motion.button>
                )}
            </AnimatePresence>
        </aside>
    );
}

function classStatus(program) {
    if (program?.cohort_phase === 'upcoming') return 'Menunggu kloter';
    if (program?.cohort_phase === 'alumni') return 'Alumni';
    if (program?.has_class_access) return 'Kelas aktif';
    if (program?.access_state !== 'trial') return program?.status;
    if (program.trial?.completed) return 'Uji coba selesai';
    if (program.trial?.can_claim) return 'Uji coba tersedia';
    if (program.trial?.claimed && program.trial.day_limit) return 'Uji coba aktif';
    if (program.trial && !program.trial.claimed) return 'Pilih paket';
    return 'Minggu 1 gratis';
}

export default function DaftarModul({ weeks = [], program = null, back_url = null }) {
    const [confirmedGrammar, setConfirmedGrammar] = useState({});
    const displayWeeks = weeks.length > 0 ? weeks.map((week) => ({
        ...week,
        days: (week.days || []).map((day) => ({
            ...day,
            grammar_lessons: (day.grammar_lessons || []).map((lesson) => {
                if (lesson.progress_status === 'passed' || !confirmedGrammar[lesson.id]) return lesson;
                const result = confirmedGrammar[lesson.id];
                return {
                    ...lesson,
                    best_score: Math.max(lesson.best_score ?? 0, result.score),
                    progress_status: result.passed ? 'passed' : 'needs_retry',
                    done: result.passed,
                };
            }),
        })),
    })) : [{
        id: 'empty',
        display_title: 'Roadmap belum tersedia',
        week_number: 1,
        status: 'unavailable',
        lock_reason: 'Admin belum menambahkan Minggu.',
        days: [],
    }];
    const defaultExpandedWeekId = displayWeeks.find((week) => week.status === 'active')?.id
        || displayWeeks.find((week) => Boolean(week.live_session))?.id
        || [...displayWeeks].reverse().find((week) => week.status === 'done')?.id
        || null;
    const [expandedWeekId, setExpandedWeekId] = useState(defaultExpandedWeekId);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [checkoutProcessing, setCheckoutProcessing] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');
    const [thumbnailFailed, setThumbnailFailed] = useState(false);
    const [activeDokkaiQuiz, setActiveDokkaiQuiz] = useState(null);
    const [grammarFlow, setGrammarFlow] = useState(null);
    const nextGrammarRequest = useRef(null);

    useEffect(() => () => nextGrammarRequest.current?.abort(), []);
    const [loadingDokkaiId, setLoadingDokkaiId] = useState(null);
    const [dokkaiDrawerOpen, setDokkaiDrawerOpen] = useState(false);

    const nextDokkaiInDay = useMemo(() => {
        const currentId = Number(activeDokkaiQuiz?.quiz?.id);
        if (!currentId) return null;
        for (const week of displayWeeks) {
            for (const day of week.days || []) {
                const lessons = day.dokkai_lessons || [];
                const currentIdx = lessons.findIndex((item) => Number(item.id) === currentId);
                if (currentIdx !== -1) {
                    if (lessons.length <= 1) return null;
                    const nextUnfinished = lessons.find((item) => Number(item.id) !== currentId && !item.done);
                    const target = nextUnfinished ?? lessons[currentIdx + 1] ?? null;
                    return target ? { id: target.id, title: target.title } : null;
                }
            }
        }
        return null;
    }, [activeDokkaiQuiz?.quiz?.id, displayWeeks]);

    const handleOpenDokkai = async (quizId) => {
        nextGrammarRequest.current?.abort();
        setGrammarFlow(null);
        try {
            setLoadingDokkaiId(quizId);
            const { data } = await window.axios.get(`/user/dokkai-quizzes/${quizId}`);
            if (!data?.quiz?.id) {
                throw new Error('Payload Dokkai tidak valid.');
            }
            setDokkaiDrawerOpen(false);
            setActiveDokkaiQuiz(data);
            return true;
        } catch (err) {
            console.error('Gagal memuat materi Dokkai:', err);
            return false;
        } finally {
            setLoadingDokkaiId(null);
        }
    };

    const handleOpenGrammarQuiz = (quiz, { dayId, lessons, review }) => {
        setActiveDokkaiQuiz(null);
        setGrammarFlow({
            dayId, quiz, review, ids: lessons.map((lesson) => lesson.id),
            passedIds: lessons.filter((lesson) => lesson.progress_status === 'passed').map((lesson) => lesson.id),
            continuation: null,
        });
    };

    const closeGrammar = () => {
        nextGrammarRequest.current?.abort();
        nextGrammarRequest.current = null;
        setGrammarFlow(null);
        router.reload({ only: ['weeks', 'auth', 'progress'] });
    };

    const openNextGrammar = async (nextId) => {
        if (nextGrammarRequest.current) return;
        const request = new AbortController();
        nextGrammarRequest.current = request;
        setGrammarFlow((flow) => flow && { ...flow, continuation: { status: 'loading', nextId } });
        try {
            const quiz = await loadDayGrammarLesson(nextId, request.signal);
            if (!request.signal.aborted) {
                setGrammarFlow((flow) => flow && { ...flow, quiz, continuation: null });
            }
        } catch {
            if (!request.signal.aborted) {
                setGrammarFlow((flow) => flow && { ...flow, continuation: { status: 'error', nextId } });
            }
        } finally {
            if (nextGrammarRequest.current === request) nextGrammarRequest.current = null;
        }
    };

    const handleGrammarSaved = ({ passed, score }) => {
        if (!grammarFlow) return;
        const quizId = grammarFlow.quiz.id;
        setConfirmedGrammar((results) => {
            const previous = results[quizId];
            return { ...results, [quizId]: {
                passed: previous?.passed || passed,
                score: Math.max(previous?.score ?? 0, score),
            } };
        });
        if (!passed || grammarFlow.review) return;

        const passedIds = [...new Set([...grammarFlow.passedIds, quizId])];
        const nextId = grammarFlow.ids.find((id) => !passedIds.includes(id));
        setGrammarFlow((flow) => flow && { ...flow, passedIds, continuation: nextId ? null : { status: 'complete' } });
        if (nextId) void openNextGrammar(nextId);
    };

    const [programOpeningOpen, setProgramOpeningOpen] = useState(false);
    const [programOpeningSeenLocal, setProgramOpeningSeenLocal] = useState(false);
    const [openingDialogModule, setOpeningDialogModule] = useState(null);
    const [seenOpeningIds, setSeenOpeningIds] = useState(() => new Set());

    useScrollLock(Boolean(activeDokkaiQuiz));
    const completedDays = displayWeeks.reduce((sum, week) => sum + (week.completed_days || 0), 0);
    const completedWeekCount = displayWeeks.filter((week) => week.status === 'done').length;
    const roadmapProgress = displayWeeks.length > 0
        ? Math.round((completedWeekCount / displayWeeks.length) * 100)
        : 0;
    const activeWeek = displayWeeks.find((week) => week.status === 'active');

    const hasProgramOpening = Boolean(program?.opening_dialog?.lines?.length > 0);

    const markProgramOpeningSeen = () => {
        if (!program?.id) return;
        setProgramOpeningSeenLocal(true);
        if (!program.opening_dialog_seen) {
            window.axios?.post(`/user/programs/${program.id}/opening-dialog-seen`).catch(() => {});
        }
    };

    const markOpeningDialogSeen = (week) => {
        if (!week?.id) return;
        setSeenOpeningIds((prev) => new Set(prev).add(week.id));
        if (!week.opening_dialog_seen) {
            window.axios?.post(`/user/modules/${week.id}/opening-dialog-seen`).catch(() => {});
        }
    };

    // Prioritas 1: Pembuka Kelas otomatis tampil 1x sebelum Pembuka Minggu
    useEffect(() => {
        if (!hasProgramOpening) return;
        if (program?.opening_dialog_seen || programOpeningSeenLocal) return;
        setProgramOpeningOpen(true);
        markProgramOpeningSeen();
    }, [program?.id, hasProgramOpening]);

    // Prioritas 2: Pembuka Minggu tampil setelah Pembuka Kelas selesai/dilewati
    useEffect(() => {
        if (programOpeningOpen) return;
        if (hasProgramOpening && !program?.opening_dialog_seen && !programOpeningSeenLocal) return;
        if (!activeWeek || !activeWeek.opening_dialog?.lines?.length) return;
        if (activeWeek.opening_dialog_seen || seenOpeningIds.has(activeWeek.id)) return;
        setOpeningDialogModule(activeWeek);
        markOpeningDialogSeen(activeWeek);
    }, [activeWeek?.id, programOpeningOpen, hasProgramOpening, program?.opening_dialog_seen, programOpeningSeenLocal]);
    const activeDay = activeWeek?.days?.find((day) => day.status === 'active');
    const liveSessionSignature = displayWeeks
        .map((week) => `${week.live_session?.id || ''}:${week.live_session?.status || ''}`)
        .join('|');
    const nextAction = activeWeek
        ? `Lanjutkan Minggu ${activeWeek.week_number}${activeDay ? `, Hari ${activeDay.day_number}` : ''}`
        : completedWeekCount === displayWeeks.length
            ? 'Semua Minggu sudah selesai'
            : 'Belum ada Minggu yang dapat dibuka';

    useEffect(() => {
        setExpandedWeekId((current) => weeks.some((week) => week.id === current)
            ? current : defaultExpandedWeekId);
    }, [defaultExpandedWeekId, program?.id]);

    useEffect(() => {
        setThumbnailFailed(false);
    }, [program?.thumbnail_url]);

    useEffect(() => {
        setLibraryOpen(window.localStorage.getItem('toku-up:roadmap-library-open') === 'true');
    }, []);

    useEffect(() => {
        window.localStorage.setItem('toku-up:roadmap-library-open', String(libraryOpen));
    }, [libraryOpen]);

    useEffect(() => {
        if (!libraryOpen) return undefined;

        const closeOnEscape = (event) => {
            if (event.key === 'Escape') setLibraryOpen(false);
        };

        window.addEventListener('keydown', closeOnEscape);

        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [libraryOpen]);

    useEffect(() => {
        if (!program?.kloter) return undefined;

        const hasVisibleSession = displayWeeks.some((week) => Boolean(week.live_session));

        const interval = window.setInterval(() => {
            if (document.visibilityState !== 'visible') return;
            router.reload({ only: ['weeks'], preserveScroll: true, preserveState: true });
        }, hasVisibleSession ? 30000 : 60000);

        return () => window.clearInterval(interval);
    }, [liveSessionSignature, program?.kloter?.id]);

    const startCheckout = async (plan, kloterId = null) => {
        setCheckoutError('');
        setCheckoutProcessing(true);
        const storageKey = `midtrans:checkout-intent:${plan.id}:${kloterId || 'mandiri'}`;

        try {
            const submitCheckout = (requestKey) => window.axios.post(route('payments.midtrans.checkout'), {
                payment_plan_id: plan.id,
                checkout_request_key: requestKey,
                kloter_belajar_id: kloterId,
            });
            let requestKey = window.sessionStorage?.getItem(storageKey) || createCheckoutRequestKey();
            window.sessionStorage?.setItem(storageKey, requestKey);
            let response;

            try {
                response = await submitCheckout(requestKey);
            } catch (error) {
                if (error.response?.status !== 410) throw error;

                requestKey = createCheckoutRequestKey();
                window.sessionStorage?.setItem(storageKey, requestKey);
                response = await submitCheckout(requestKey);
            }

            const transactionCode = response.data?.transaction_code;
            if (!transactionCode) throw new Error('Checkout tidak mengembalikan kode transaksi. Silakan coba lagi.');

            window.sessionStorage?.removeItem(storageKey);
            window.sessionStorage?.setItem(
                `midtrans:${transactionCode}`,
                JSON.stringify({ snapToken: response.data.snap_token, redirectUrl: response.data.redirect_url }),
            );
            window.location.href = route('user.checkout', { transactionCode });
        } catch (error) {
            if ([409, 410].includes(error.response?.status)) window.sessionStorage?.removeItem(storageKey);

            setCheckoutError(error.response?.data?.message || error.message || 'Gagal memulai pembayaran Midtrans.');
        } finally {
            setCheckoutProcessing(false);
        }
    };

    return (
        <MotionConfig reducedMotion="user">
        <AuthenticatedLayout header={false}>
            <Head title={`${program?.title || 'Roadmap'} - TOKU-UP`} />

            <div className="relative min-h-[100dvh] overflow-x-clip bg-[#e7efea] text-gray-900 transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(88,204,2,0.07)_0%,transparent_32%),linear-gradient(240deg,rgba(255,200,0,0.055)_0%,transparent_34%),repeating-linear-gradient(90deg,rgba(45,55,66,0.045)_0_1px,transparent_1px_82px),repeating-linear-gradient(0deg,rgba(45,55,66,0.04)_0_1px,transparent_1px_82px)] dark:bg-[linear-gradient(120deg,rgba(88,204,2,0.07)_0%,transparent_28%),linear-gradient(240deg,rgba(255,200,0,0.045)_0%,transparent_30%)]" />
                <div className="pointer-events-none absolute left-4 top-40 hidden text-[13rem] font-black leading-none text-brand-900/[0.045] dark:text-white/[0.035] lg:block">道</div>
                <div className="pointer-events-none absolute right-8 top-[560px] hidden text-[12rem] font-black leading-none text-amber-900/[0.05] dark:text-white/[0.03] lg:block">週</div>

                <header className="relative z-10 px-4 pb-3 pt-5 sm:px-6 sm:pb-5 sm:pt-7 lg:px-20">
                    <div className="mx-auto max-w-4xl">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            {back_url ? (
                                <Link
                                    href={back_url}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/70 bg-white/75 px-3 text-xs font-black text-gray-600 shadow-sm transition hover:border-brand-200 hover:text-brand-600 dark:border-gray-800 dark:bg-gray-900/75 dark:text-gray-300"
                                >
                                    <ArrowBackIcon sx={{ fontSize: 16 }} />
                                    Pilih Program
                                </Link>
                            ) : <span />}
                            <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-brand-600/10 px-3 text-[11px] font-black uppercase tracking-[0.12em] text-brand-600">
                                <AutoStoriesIcon sx={{ fontSize: 15 }} />
                                {[program?.curriculum?.name, program?.level].filter(Boolean).join(' ') || 'Program belajar'}
                            </span>
                        </div>

                        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
                            <div className="min-w-0">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                                    <div className="relative aspect-video w-full max-w-xs overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-amber-500 shadow-lg shadow-brand-950/15 sm:w-56">
                                        {program?.thumbnail_url && !thumbnailFailed ? (
                                            <img src={program.thumbnail_url} alt={program.title} className="h-full w-full object-cover" onError={() => setThumbnailFailed(true)} />
                                        ) : <AutoStoriesIcon className="absolute inset-0 m-auto text-white" sx={{ fontSize: 48 }} />}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                                                {classStatus(program)}
                                            </span>
                                            {program?.access_mode_label && <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-gray-600 dark:bg-gray-900/80 dark:text-gray-300">{program.access_mode_label}</span>}
                                        </div>
                                        <h1 className="mt-3 text-2xl font-black text-gray-900 sm:text-3xl dark:text-white">{program?.title || 'Roadmap Mingguan'}</h1>
                                        {program?.slug && <nav aria-label="Navigasi kelas" className="mt-3 flex gap-5 text-sm font-semibold">
                                            <span aria-current="page" className="inline-flex min-h-[44px] items-center border-b-2 border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300">Materi</span>
                                            <Link href={route('user.kelas.reviews.index', program.slug)} className="inline-flex min-h-[44px] items-center text-gray-600 hover:text-emerald-700 dark:text-gray-300">Ulasan</Link>
                                        </nav>}
                                        {program?.description && <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-300">{program.description}</p>}
                                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-gray-500 dark:text-gray-400">
                                            {program?.instructor_name && <span className="inline-flex items-center gap-1.5"><GroupsIcon sx={{ fontSize: 16 }} />{program.instructor_name}</span>}
                                            <span className="inline-flex items-center gap-1.5"><MenuBookIcon sx={{ fontSize: 16 }} />{program?.lessons || displayWeeks.length} Minggu</span>
                                            {hasProgramOpening && (
                                                <button
                                                    type="button"
                                                    onClick={() => setProgramOpeningOpen(true)}
                                                    className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                >
                                                    <AutoAwesomeIcon sx={{ fontSize: 14 }} />
                                                    <span>Putar Pembuka Kelas</span>
                                                </button>
                                            )}
                                        </div>
                                        {program?.other_class_active && (
                                            <p className="mt-3 text-sm font-semibold text-sky-800 dark:text-sky-200">Paket aktifmu berlaku untuk kelas lain.</p>
                                        )}
                                        {program?.access_state === 'expired' && (
                                            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                                                <p className="font-black">Akses kelas berakhir pada {program.access_date_label}.</p>
                                                <p className="mt-1">{completedDays > 0 ? <>{completedDays} hari belajar selesai. Progres kamu tetap tersimpan. </> : null}Perpanjang akses untuk melanjutkan belajar.</p>
                                                <Link className="mt-2 inline-block font-bold underline underline-offset-4" href={route('profile.edit', { tab: 'accessKey' })}>Gunakan Access Key</Link>
                                            </div>
                                        )}
                                        {program?.trial?.can_claim && (
                                            <Link href={route('user.trials.claim', program.id)} method="post" as="button" type="button"
                                                className="mt-4 min-h-11 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white">
                                                Coba gratis Hari 1–{program.trial.day_limit}
                                            </Link>
                                        )}
                                        {program?.trial?.claimed && (
                                            <div className="mt-4 space-y-2 text-sm font-bold">
                                                <p>{program.trial.completed_days} dari {program.trial.total_days} hari selesai</p>
                                                {program.trial.completed && (
                                                    <div className="space-y-2">
                                                        {!program.payment_plan && <p className="text-amber-800 dark:text-amber-200">Paket belum tersedia</p>}
                                                        <Link href={program.payment_plan ? route('public.classes.show', program.slug) + '#pilihan-akses' : route('profile.edit', { tab: 'accessKey' })}
                                                            className="inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-4 text-white">
                                                            {program.payment_plan ? 'Lihat Paket Berlangganan' : 'Gunakan Access Key'}
                                                        </Link>
                                                    </div>
                                                )}
                                                <a href="#roadmap" className="block text-brand-700 underline dark:text-brand-300">
                                                    {program.trial.completed ? (program.trial.day_limit ? `Ulangi Hari 1–${program.trial.day_limit}` : 'Ulangi Minggu 1') : `Lanjut Hari ${program.trial.next_day}`}
                                                </a>
                                            </div>
                                        )}
                                        {program?.access_state === 'trial' && !program.trial && <a href="#roadmap" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-brand-200 bg-white/75 px-3.5 text-sm font-black text-brand-700 hover:bg-brand-50 dark:border-green-900/70 dark:bg-gray-900/75 dark:text-green-200"><PlayArrowIcon sx={{ fontSize: 18 }} />Coba Minggu 1</a>}
                                    </div>
                                </div>

                                {program?.has_class_access && (
                                    <div className="mt-5 max-w-xl">
                                        <div className="flex items-center justify-between text-xs font-bold text-gray-500 dark:text-gray-400">
                                            <span>{completedWeekCount} dari {displayWeeks.length} Minggu selesai</span>
                                            <span>{roadmapProgress}%</span>
                                        </div>
                                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/80 shadow-inner dark:bg-gray-800">
                                            <motion.div className="h-full rounded-full bg-[#58cc02]" initial={{ width: 0 }} animate={{ width: `${roadmapProgress}%` }} transition={{ duration: 0.45, ease: 'easeOut' }} />
                                        </div>
                                        {program?.id && <ExamTargetCard program={program} completedWeekCount={completedWeekCount} totalWeeks={displayWeeks.length} />}
                                    </div>
                                )}
                            </div>

                            <CourseAccessPanel program={program} processing={checkoutProcessing} error={checkoutError} onCheckout={startCheckout} />
                        </div>

                        {program?.has_class_access && program?.kloter && (
                            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                <span className="font-black text-gray-700 dark:text-gray-200">{program.kloter.nama}</span>
                                {program.cohort_phase === 'ongoing' && <span>· Minggu {program.kloter.minggu_aktif}</span>}
                                <span>· Bimbingan mulai {program.kloter.tanggal_mulai_label}{program.kloter.tanggal_selesai_label && <> sampai {program.kloter.tanggal_selesai_label}</>}</span>
                            </div>
                        )}
                    </div>
                </header>

                <main id="roadmap" className="relative z-10 px-3 pb-8 pt-3 sm:px-6 sm:pb-14 sm:pt-5">
                    <div
                        className={`mx-auto max-w-7xl xl:grid xl:items-start xl:gap-5 ${
                            program?.resources?.vocabulary_url || Number(program?.resources?.dokkai_count || 0) > 0
                                ? libraryOpen
                                    ? 'xl:grid-cols-[minmax(0,1fr)_280px]'
                                    : 'xl:grid-cols-[minmax(0,1fr)_52px]'
                                : 'xl:grid-cols-1'
                        }`}
                    >
                        <div className="min-w-0">
                            <LibraryShortcut
                                program={program}
                                onOpenDokkaiDrawer={() => setDokkaiDrawerOpen(true)}
                            />

                            {displayWeeks.map((week) => (
                                <WeekRoadmapSection
                                    key={week.id}
                                    week={week}
                                    expanded={expandedWeekId === week.id}
                                    onToggle={() => setExpandedWeekId((current) => current === week.id ? null : week.id)}
                                    onOpenDokkai={handleOpenDokkai}
                                    onOpenGrammarQuiz={handleOpenGrammarQuiz}
                                    activeGrammarDayId={grammarFlow?.dayId}
                                    onOpenWeekDialog={(targetWeek) => setOpeningDialogModule(targetWeek)}
                                />
                            ))}
                        </div>

                        <DesktopLibraryPanel
                            program={program}
                            open={libraryOpen}
                            onToggle={() => setLibraryOpen((current) => !current)}
                            onOpenDokkaiDrawer={() => setDokkaiDrawerOpen(true)}
                        />
                    </div>
                </main>

                <DokkaiProgramDrawer
                    open={dokkaiDrawerOpen}
                    onClose={() => setDokkaiDrawerOpen(false)}
                    dokkaiItems={program?.resources?.dokkai_items || []}
                    onSelectDokkai={handleOpenDokkai}
                    loadingId={loadingDokkaiId}
                />

                {activeDokkaiQuiz && typeof document !== 'undefined' && createPortal(
                    <div role="dialog" aria-modal="true" aria-label="Kuis Dokkai" className="fixed inset-0 z-[10000] flex flex-col overflow-y-auto overscroll-contain bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white">
                        <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm font-semibold">Memuat wacana Dokkai...</div>}>
                            <DokkaiQuizRunner
                                key={activeDokkaiQuiz.quiz?.id}
                                quiz={activeDokkaiQuiz.quiz}
                                paragraphs={activeDokkaiQuiz.paragraphs}
                                vocabularies={activeDokkaiQuiz.vocabularies}
                                questions={activeDokkaiQuiz.questions}
                                nextDokkai={nextDokkaiInDay}
                                loadingNextDokkai={Boolean(nextDokkaiInDay && loadingDokkaiId === nextDokkaiInDay.id)}
                                onNextDokkai={nextDokkaiInDay ? () => handleOpenDokkai(nextDokkaiInDay.id) : null}
                                onClose={() => {
                                    setActiveDokkaiQuiz(null);
                                    router.reload({ only: ['weeks', 'program', 'auth', 'progress'] });
                                }}
                                onSubmitAttempt={async (attemptPayload) => {
                                    const quizId = attemptPayload?.quiz_id || activeDokkaiQuiz?.quiz?.id;
                                    const endpoint = `/user/dokkai-quizzes/${quizId}/submit`;

                                    const axiosClient = (typeof window !== 'undefined' && window.axios) ? window.axios : (await import('axios')).default;
                                    const { data } = await axiosClient.post(endpoint, {
                                        answers: attemptPayload.answers || {},
                                        submission_token: attemptPayload.submission_token,
                                    }, { timeout: 20000 });

                                    router.reload({ only: ['weeks', 'program', 'auth', 'progress'], preserveState: true, preserveScroll: true });

                                    return data;
                                }}
                                persist={true}
                            />
                        </Suspense>
                    </div>,
                    document.body,
                )}

                {grammarFlow && (
                    <Suspense fallback={<div role="status" className="fixed inset-0 z-50 grid place-items-center bg-white/90 text-gray-900">Memuat Grammar...</div>}>
                        <GrammarQuizPreviewDialog
                            open
                            quiz={grammarFlow.quiz}
                            persist
                            onClose={closeGrammar}
                            onLessonSaved={handleGrammarSaved}
                            sequenceProgress={`${grammarFlow.passedIds.length}/${grammarFlow.ids.length} selesai`}
                            continuation={grammarFlow.continuation}
                            onRetryNext={() => openNextGrammar(grammarFlow.continuation.nextId)}
                        />
                    </Suspense>
                )}

                <TokuSenseiDialog
                    open={programOpeningOpen}
                    dialog={program?.opening_dialog}
                    showBoard={false}
                    showFeatureCards={true}
                    finishLabel="Mulai Belajar"
                    onComplete={() => setProgramOpeningOpen(false)}
                    onSkip={() => setProgramOpeningOpen(false)}
                />

                <TokuSenseiDialog
                    open={Boolean(openingDialogModule)}
                    dialog={openingDialogModule?.opening_dialog}
                    showBoard={false}
                    finishLabel="Mulai Minggu Ini"
                    onComplete={() => setOpeningDialogModule(null)}
                    onSkip={() => setOpeningDialogModule(null)}
                />
            </div>
        </AuthenticatedLayout>
        </MotionConfig>
    );
}
