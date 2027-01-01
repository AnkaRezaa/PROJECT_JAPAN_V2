import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmActionDialog from '@/Components/UI/ConfirmActionDialog';
import AdminDialog from '@/Components/UI/AdminDialog';
import FormField from '@/Components/UI/FormField';
import TokuDialogEditor from '@/Components/Features/TokuDialog/TokuDialogEditor';

import AddIcon from '@mui/icons-material/Add';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import GroupsIcon from '@mui/icons-material/Groups';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import SearchIcon from '@mui/icons-material/Search';
import SchoolIcon from '@mui/icons-material/School';
import SlideshowIcon from '@mui/icons-material/Slideshow';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import VideoCameraFrontIcon from '@mui/icons-material/VideoCameraFront';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import StyleOutlinedIcon from '@mui/icons-material/StyleOutlined';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';

const emptyForm = {
    learning_type: 'mandiri',
    curriculum_track_id: '',
    level_id: '',
    title: '',
    description: '',
    instructor_name: '',
    thumbnail_url: '',
    thumbnail_file: null,
    status: 'draft',
    sort_order: 1,
};

const inputClass = 'w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-900 outline-none transition focus:border-focus focus:ring-4 focus:ring-brand-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:ring-brand-900/30';

function StatusBadge({ status }) {
    const isPublished = status === 'published';

    return (
        <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ${isPublished ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300'}`}>
            {isPublished ? 'Terbit' : 'Draf'}
        </span>
    );
}

function Field({ label, tooltip, hint, error, required = false, children, wide = false }) {
    return (
        <FormField label={label} tooltip={tooltip} hint={hint} error={error} required={required} wide={wide}>
            {children}
        </FormField>
    );
}

const optionCardTones = {
    orange: {
        card: 'hover:border-orange-300 hover:bg-orange-50/70 dark:hover:border-orange-800 dark:hover:bg-orange-950/20',
        icon: 'bg-orange-600',
        badge: 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300',
    },
    charcoal: {
        card: 'hover:border-gray-400 hover:bg-gray-50 dark:hover:border-gray-600 dark:hover:bg-gray-800',
        icon: 'bg-gray-900 dark:bg-gray-700',
        badge: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    },
    sky: {
        card: 'hover:border-sky-300 hover:bg-sky-50/70 dark:hover:border-sky-800 dark:hover:bg-sky-950/20',
        icon: 'bg-sky-600',
        badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
    },
    teal: {
        card: 'hover:border-teal-300 hover:bg-teal-50/70 dark:hover:border-teal-800 dark:hover:bg-teal-950/20',
        icon: 'bg-teal-600',
        badge: 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300',
    },
    indigo: {
        card: 'hover:border-indigo-300 hover:bg-indigo-50/70 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/20',
        icon: 'bg-indigo-600',
        badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300',
    },
    violet: {
        card: 'hover:border-violet-300 hover:bg-violet-50/70 dark:hover:border-violet-800 dark:hover:bg-violet-950/20',
        icon: 'bg-violet-600',
        badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
    },
};

function OptionCard({ href, icon, label, description, badge = null, tone = 'orange' }) {
    const colors = optionCardTones[tone] || optionCardTones.orange;
    const className = `group flex min-h-16 w-full cursor-pointer items-center justify-start rounded-xl border border-gray-200 bg-white p-3 text-left transition duration-200 dark:border-gray-700 dark:bg-gray-900 sm:p-3.5 ${colors.card}`;
    const content = (
        <>
            <span className={`mr-3 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white ${colors.icon}`}>
                {icon}
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-black text-gray-900 dark:text-white">{label}</span>
                    {badge && (
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-black tracking-wide ${colors.badge}`}>
                            {badge}
                        </span>
                    )}
                </span>
                <span className="mt-0.5 block text-xs font-medium leading-4 text-gray-500 dark:text-gray-400">{description}</span>
            </span>
            <ChevronRightIcon className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-600 dark:text-gray-600" sx={{ fontSize: 20 }} />
        </>
    );

    return (
        <Link href={href} className={className}>{content}</Link>
    );
}

function ProgramCard({ program, onManage }) {
    const [thumbnailBroken, setThumbnailBroken] = useState(false);
    const showThumbnail = Boolean(program.thumbnail_url) && !thumbnailBroken;

    return (
        <article className="min-w-0 overflow-hidden rounded-[1.4rem] border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="relative h-44 overflow-hidden bg-gradient-to-br from-orange-500 to-rose-600">
                {showThumbnail ? (
                    <img
                        src={program.thumbnail_url}
                        alt={program.title}
                        onError={() => setThumbnailBroken(true)}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/80">
                        <ImageOutlinedIcon sx={{ fontSize: 54 }} />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950/80 via-gray-950/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                    <div className="mb-2 flex flex-wrap gap-1.5 sm:gap-2">
                        <StatusBadge status={program.status} />
                        <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider backdrop-blur ${
                            program.is_mentor
                                ? 'bg-indigo-600/90 text-white shadow-sm'
                                : 'bg-emerald-600/90 text-white shadow-sm'
                        }`}>
                            {program.is_mentor ? `🎓 Kelas Mentor (${program.kloters_count} Kloter)` : '📖 Belajar Mandiri'}
                        </span>
                        {program.curriculum_track && <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-black text-white backdrop-blur">{program.curriculum_track.name}</span>}
                        {program.level && <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-black text-white backdrop-blur">{program.level.level_name}</span>}
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-white line-clamp-2 leading-tight">{program.title}</h2>
                </div>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
                <p className="line-clamp-2 text-sm font-semibold text-gray-500 dark:text-gray-400">{program.description || 'Belum ada deskripsi.'}</p>
                <div className="grid gap-2 text-sm font-bold text-gray-600 dark:text-gray-300">
                    <div className="flex items-center gap-2">
                        <span className={`inline-block h-2 w-2 rounded-full ${program.is_mentor ? 'bg-indigo-500' : 'bg-emerald-500'}`} />
                        <span className="text-xs font-black uppercase tracking-wider text-gray-400">Model:</span>
                        <span className={`text-xs font-black ${program.is_mentor ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {program.is_mentor ? `Bimbingan Guru (${program.kloters_count} Kloter)` : 'Roadmap Belajar Mandiri'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <GroupsIcon sx={{ fontSize: 18 }} className="text-gray-400" />
                        {program.instructor_name || 'Pengajar belum diisi'}
                    </div>
                    <div className="flex items-center gap-2">
                        <MenuBookIcon sx={{ fontSize: 18 }} className="text-gray-400" />
                        {program.modules_count || 0} minggu terbit
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => onManage(program)}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-black text-white shadow-sm shadow-brand-500/20 transition-colors hover:bg-brand-700"
                >
                    <MenuBookIcon sx={{ fontSize: 18 }} />
                    Kelola Isi
                </button>
            </div>
        </article>
    );
}

export default function ManajemenKelas({ programs = {}, tracks = [], levels = [], filters = {} }) {
    const { auth } = usePage().props;
    const isAdminGlobal = auth?.user?.admin_scope !== 'kloter';
    const rows = programs.data || [];
    const mentorPrograms = rows.filter((p) => p.is_mentor);
    const mandiriPrograms = rows.filter((p) => !p.is_mentor);
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [type, setType] = useState(filters.type || 'all');
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [managingProgram, setManagingProgram] = useState(null);
    const [programOpeningModal, setProgramOpeningModal] = useState(null);
    const [savingOpeningDialog, setSavingOpeningDialog] = useState(false);
    const [openingDialogError, setOpeningDialogError] = useState('');
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState('');
    const thumbnailFileInputRef = useRef(null);
    const form = useForm(emptyForm);
    const selectedTrack = tracks.find((track) => String(track.id) === String(form.data.curriculum_track_id));
    const requiresLevel = selectedTrack?.code === 'jlpt';
    const availableLevels = levels.filter((level) => (
        String(level.curriculum_track_id) === String(form.data.curriculum_track_id)
    ));

    const openCreate = () => {
        setEditing(null);
        setThumbnailPreviewUrl('');
        form.setData(emptyForm);
        setShowForm(true);
    };

    const openEdit = (program) => {
        setEditing(program);
        form.setData({
            learning_type: program.learning_type,
            curriculum_track_id: program.curriculum_track_id || '',
            level_id: program.level_id || '',
            title: program.title || '',
            description: program.description || '',
            instructor_name: program.instructor_name || '',
            thumbnail_url: program.thumbnail_url || '',
            thumbnail_file: null,
            status: program.status || 'published',
            sort_order: program.sort_order || 1,
        });
        setThumbnailPreviewUrl(program.thumbnail_url || '');
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditing(null);
        setThumbnailPreviewUrl('');
        form.reset();
    };

    useEffect(() => () => {
        if (thumbnailPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(thumbnailPreviewUrl);
        }
    }, [thumbnailPreviewUrl]);

    const selectThumbnailFile = (event) => {
        const file = event.target.files?.[0] || null;

        form.setData((current) => ({
            ...current,
            thumbnail_file: file,
            thumbnail_url: '',
        }));
        setThumbnailPreviewUrl(file ? URL.createObjectURL(file) : '');
    };

    const setThumbnailUrl = (event) => {
        const thumbnailUrl = event.target.value;

        form.setData((current) => ({
            ...current,
            thumbnail_file: null,
            thumbnail_url: thumbnailUrl,
        }));
        if (thumbnailFileInputRef.current) {
            thumbnailFileInputRef.current.value = '';
        }
        setThumbnailPreviewUrl(thumbnailUrl);
    };

    const submitFilters = (event, overrideType) => {
        if (event) event.preventDefault();
        const activeType = overrideType !== undefined ? overrideType : type;
        router.get(route('admin.programs.index'), {
            search: search || undefined,
            status: status !== 'all' ? status : undefined,
            type: activeType !== 'all' ? activeType : undefined,
        }, { preserveState: true, replace: true });
    };

    const submitForm = (event) => {
        event.preventDefault();
        const options = { preserveScroll: true, forceFormData: true, onSuccess: closeForm };

        if (editing) {
            form.transform((data) => ({
                ...data,
                _method: 'put',
                level_id: data.level_id || null,
            }));
            form.post(route('admin.programs.update', editing.id), options);
            return;
        }

        form.transform((data) => ({
            ...data,
            level_id: data.level_id || null,
        }));
        form.post(route('admin.programs.store'), options);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        router.delete(route('admin.programs.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Admin - Kelas" />

            <div className="min-h-screen bg-surface-muted">
                <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                    <section className="overflow-hidden rounded-[1.5rem] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-5 shadow-sm dark:border-orange-900/30 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
                        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                            <div className="flex items-start gap-4">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white">
                                    <SchoolIcon sx={{ fontSize: 25 }} />
                                </div>
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.28em] text-brand-700">Pengelolaan Kelas</p>
                                    <h1 className="mt-1 text-3xl font-black text-gray-900 dark:text-white">Manajemen Kelas</h1>
                                    <p className="mt-2 max-w-2xl text-sm font-semibold text-gray-500 dark:text-gray-400">
                                        Atur thumbnail, judul, pengajar, status, dan urutan kelas yang tampil di halaman user.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <a
                                    href={route('admin.manual') + '#page=16'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-700 shadow-xs transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                    title="Buka Bab 3: Buku Panduan Alur Kurikulum & Modul (PDF)"
                                >
                                    <MenuBookIcon sx={{ fontSize: 18 }} />
                                    <span>Panduan Modul</span>
                                </a>
                                {isAdminGlobal && (
                                    <Link
                                        href={route('admin.levels.index')}
                                        className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 text-sm font-black text-gray-700 shadow-xs transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-brand-800 dark:hover:bg-brand-950/30 dark:hover:text-brand-300"
                                        title="Kelola Jalur Kurikulum dan Level Pembelajaran"
                                    >
                                        <LayersOutlinedIcon sx={{ fontSize: 18 }} />
                                        <span>Jalur & Level</span>
                                    </Link>
                                )}
                                <button onClick={openCreate} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 text-sm font-black text-white shadow-sm shadow-brand-500/20 transition-colors hover:bg-brand-700">
                                    <AddIcon sx={{ fontSize: 18 }} />
                                    Tambah Kelas
                                </button>
                            </div>
                        </div>
                    </section>

                    <section className="space-y-3 rounded-[1.35rem] border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3 dark:border-gray-800">
                            {[
                                { value: 'all', label: 'Semua Kelas' },
                                { value: 'mentor', label: '🎓 Kelas Mentor (Ada Guru)' },
                                { value: 'mandiri', label: '📖 Belajar Mandiri (Self-Paced)' },
                            ].map((tab) => (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() => {
                                        setType(tab.value);
                                        submitFilters(null, tab.value);
                                    }}
                                    className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                                        type === tab.value
                                            ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <form onSubmit={submitFilters} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_170px_170px_auto]">
                            <label className="flex h-11 items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 dark:border-gray-700 dark:bg-gray-950">
                                <SearchIcon sx={{ fontSize: 18 }} className="text-gray-400" />
                                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kelas atau pengajar..." className="w-full border-0 bg-transparent text-sm font-semibold outline-none focus:ring-0 dark:text-white" />
                            </label>
                            <select value={type} onChange={(event) => setType(event.target.value)} className="h-11 rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold dark:border-gray-700 dark:bg-gray-950 dark:text-white">
                                <option value="all">Semua Tipe</option>
                                <option value="mentor">🎓 Kelas Mentor</option>
                                <option value="mandiri">📖 Belajar Mandiri</option>
                            </select>
                            <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold dark:border-gray-700 dark:bg-gray-950 dark:text-white">
                                <option value="all">Semua Status</option>
                                <option value="published">Terbit</option>
                                <option value="draft">Draf</option>
                            </select>
                            <button className="h-11 rounded-2xl bg-gray-950 px-5 text-sm font-black text-white dark:bg-white dark:text-gray-950">Filter</button>
                        </form>
                    </section>

                    {rows.length > 0 ? (
                        <div className="space-y-8">
                            {(type === 'all' || type === 'mentor') && (
                                <section className="space-y-4">
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200/70 pb-3 dark:border-gray-800">
                                        <div className="flex items-center gap-2.5">
                                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                                                <SchoolIcon sx={{ fontSize: 20 }} />
                                            </span>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h2 className="text-lg font-black text-gray-900 dark:text-white">Kelas Mentor (Bimbingan Guru)</h2>
                                                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-black text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                                        {mentorPrograms.length} Kelas
                                                    </span>
                                                </div>
                                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Kelas berjadwal dengan alokasi kloter siswa dan live class tatap muka bersama mentor.</p>
                                            </div>
                                        </div>
                                    </div>

                                    {mentorPrograms.length > 0 ? (
                                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                            {mentorPrograms.map((program) => (
                                                <ProgramCard key={program.id} program={program} onManage={setManagingProgram} />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-dashed border-gray-200 bg-white/60 p-6 text-center text-xs font-bold text-gray-400 dark:border-gray-800 dark:bg-gray-900/40">
                                            Belum ada kelas mentor pada filter ini.
                                        </div>
                                    )}
                                </section>
                            )}

                            {(type === 'all' || type === 'mandiri') && (
                                <section className="space-y-4">
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200/70 pb-3 dark:border-gray-800">
                                        <div className="flex items-center gap-2.5">
                                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                                                <MenuBookIcon sx={{ fontSize: 20 }} />
                                            </span>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h2 className="text-lg font-black text-gray-900 dark:text-white">Kelas Belajar Mandiri (Self-Paced)</h2>
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                        {mandiriPrograms.length} Kelas
                                                    </span>
                                                </div>
                                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Roadmap belajar mandiri fleksibel tanpa pembagian kloter atau jadwal live bimbingan.</p>
                                            </div>
                                        </div>
                                    </div>

                                    {mandiriPrograms.length > 0 ? (
                                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                            {mandiriPrograms.map((program) => (
                                                <ProgramCard key={program.id} program={program} onManage={setManagingProgram} />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-dashed border-gray-200 bg-white/60 p-6 text-center text-xs font-bold text-gray-400 dark:border-gray-800 dark:bg-gray-900/40">
                                            Belum ada kelas belajar mandiri pada filter ini.
                                        </div>
                                    )}
                                </section>
                            )}
                        </div>
                    ) : (
                        <section className="rounded-[1.4rem] border border-dashed border-gray-300 bg-white px-6 py-14 text-center dark:border-gray-700 dark:bg-gray-900">
                            <SchoolIcon sx={{ fontSize: 44 }} className="text-gray-300" />
                            <h2 className="mt-4 text-lg font-black text-gray-900 dark:text-white">Belum ada kelas</h2>
                            <p className="mt-2 text-sm font-medium text-gray-500 dark:text-gray-400">Buat kelas pertama sebagai wadah roadmap mingguan.</p>
                        </section>
                    )}

                    {programs.links && programs.links.length > 3 && (
                        <div className="flex flex-wrap justify-center gap-2">
                            {programs.links.map((link, index) => (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${link.active ? 'bg-brand-600 text-white shadow-md' : 'border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400'} ${!link.url ? 'pointer-events-none opacity-50' : ''}`}
                                />
                            ))}
                        </div>
                    )}
                </main>
            </div>

            <AnimatePresence>
                {managingProgram && (() => {
                    const summary = managingProgram.content_summary || {};
                    const weeksCount = Number(summary.weeks_count ?? managingProgram.modules_count ?? 0);
                    const daysCount = Number(summary.days_count ?? 0);
                    const examsCount = Number(summary.exams_count ?? 0);
                    const kanjiCardsCount = Number(summary.kanji_cards_count ?? 0);
                    const kotobaCardsCount = Number(summary.kotoba_cards_count ?? 0);
                    const mojiGoiQuestionsCount = Number(summary.moji_goi_questions_count ?? 0);
                    const grammarLessonsCount = Number(summary.grammar_lessons_count ?? 0);
                    const grammarQuestionsCount = Number(summary.grammar_questions_count ?? 0);
                    const dokkaiPassagesCount = Number(summary.dokkai_passages_count ?? 0);
                    const dokkaiQuestionsCount = Number(summary.dokkai_questions_count ?? 0);
                    const presentationsCount = Number(summary.presentations_count ?? 0);
                    const liveSessionsCount = Number(summary.live_sessions_count ?? 0);

                    return (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-x-0 bottom-0 top-16 z-[75] flex items-stretch justify-end bg-gray-950/55 backdrop-blur-sm"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setManagingProgram(null);
                                }
                            }}
                        >
                            <motion.section
                                initial={{ x: '100%' }}
                                animate={{ x: 0 }}
                                exit={{ x: '100%' }}
                                transition={{ type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="manage-class-title"
                                className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-gray-200 bg-white p-5 shadow-2xl dark:border-gray-800 dark:bg-gray-900 sm:p-6"
                            >
                                <div className="sticky top-0 z-10 -mx-5 -mt-5 flex items-start justify-between gap-4 border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 sm:-mx-6 sm:-mt-6 sm:px-6">
                                    <div className="min-w-0">
                                        <p className="text-xs font-black uppercase tracking-[0.2em] text-brand-700">Kelola Isi Kelas</p>
                                        <h2 id="manage-class-title" className="mt-1 truncate text-xl font-black text-gray-900 dark:text-white">
                                            {managingProgram.title}
                                        </h2>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                                                managingProgram.is_mentor
                                                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            }`}>
                                                {managingProgram.is_mentor ? `🎓 Kelas Mentor (${managingProgram.kloters_count || 0} Kloter)` : '📖 Belajar Mandiri (Self-Paced)'}
                                            </span>
                                            <StatusBadge status={managingProgram.status} />
                                            {managingProgram.level?.level_name && (
                                                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                    {managingProgram.level.level_name}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setManagingProgram(null)}
                                        aria-label="Tutup panel kelola kelas"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                                    >
                                        <CloseIcon sx={{ fontSize: 19 }} />
                                    </button>
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-2">
                                    <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-gray-800 dark:bg-gray-950/50">
                                        <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Roadmap</p>
                                        <p className="mt-0.5 text-xs font-black text-gray-900 dark:text-white">
                                            {weeksCount} Minggu · {daysCount} Hari
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-teal-100 bg-teal-50/50 px-3 py-2 dark:border-teal-900/40 dark:bg-teal-950/20">
                                        <p className="text-[10px] font-black uppercase tracking-wider text-teal-600 dark:text-teal-400">Moji-Goi</p>
                                        <p className="mt-0.5 text-xs font-black text-gray-900 dark:text-white">
                                            Kanji {kanjiCardsCount} · Kotoba {kotobaCardsCount}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 dark:border-indigo-900/40 dark:bg-indigo-950/20">
                                        <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Bunpo &amp; Dokkai</p>
                                        <p className="mt-0.5 text-xs font-black text-gray-900 dark:text-white">
                                            {grammarLessonsCount} Bunpo · {dokkaiPassagesCount} Dokkai
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-sky-100 bg-sky-50/50 px-3 py-2 dark:border-sky-900/40 dark:bg-sky-950/20">
                                        <p className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">PPT &amp; Ujian</p>
                                        <p className="mt-0.5 text-xs font-black text-gray-900 dark:text-white">
                                            {presentationsCount} PPT · {examsCount} Ujian
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-5 space-y-4">
                                    <div className="space-y-2">
                                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Struktur &amp; Pembelajaran</p>
                                        <OptionCard
                                            href={route('admin.modules.index', { program_id: managingProgram.id, focus: 'roadmap' })}
                                            icon={<AccountTreeIcon sx={{ fontSize: 20 }} />}
                                            label="Roadmap Kelas"
                                            badge={`${weeksCount} Minggu · ${daysCount} Hari`}
                                            description="Susun Week, Day, urutan belajar, dan tautan ujian evaluasi."
                                            tone="orange"
                                        />

                                        {managingProgram.is_mentor && (
                                            <OptionCard
                                                href={route('admin.live-classes.create', { program_id: managingProgram.id })}
                                                icon={<VideoCameraFrontIcon sx={{ fontSize: 20 }} />}
                                                label="Ruang Kelas & Sesi Live"
                                                badge={`${managingProgram.kloters_count || 0} Kloter · ${liveSessionsCount} Sesi`}
                                                description="Jadwalkan atau mulai sesi live tatap muka bersama kloter."
                                                tone="charcoal"
                                            />
                                        )}

                                        {isAdminGlobal && (
                                            <OptionCard
                                                href={route('admin.modules.index', { program_id: managingProgram.id, focus: 'presentation' })}
                                                icon={<SlideshowIcon sx={{ fontSize: 20 }} />}
                                                label="Materi Presentasi"
                                                badge={`${presentationsCount} Deck`}
                                                description="Kelola deck PPT pembuka, sela hari, dan penutup mingguan."
                                                tone="sky"
                                            />
                                        )}
                                    </div>

                                    <div className="space-y-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Kuis &amp; Latihan Harian</p>
                                        <OptionCard
                                            href={route('admin.modules.index', { program_id: managingProgram.id, focus: 'moji_goi' })}
                                            icon={<StyleOutlinedIcon sx={{ fontSize: 20 }} />}
                                            label="Moji-Goi (Kanji & Kotoba)"
                                            badge={`Kanji ${kanjiCardsCount} · Kotoba ${kotobaCardsCount} · ${mojiGoiQuestionsCount} Soal`}
                                            description="Kelola flashcard repetisi, sesi selang-seling Kanji & Kotoba, handwriting, dan soal kuis."
                                            tone="teal"
                                        />
                                        <OptionCard
                                            href={route('admin.modules.index', { program_id: managingProgram.id, focus: 'grammar' })}
                                            icon={<AutoStoriesIcon sx={{ fontSize: 20 }} />}
                                            label="Kuis Grammar (Bunpo)"
                                            badge={`${grammarLessonsCount} Lesson · ${grammarQuestionsCount} Soal`}
                                            description="Susun pola tata bahasa, transformasi kalimat, dan susun kata per hari."
                                            tone="indigo"
                                        />
                                        <OptionCard
                                            href={route('admin.modules.index', { program_id: managingProgram.id, focus: 'dokkai' })}
                                            icon={<ArticleOutlinedIcon sx={{ fontSize: 20 }} />}
                                            label="Kuis Dokkai (Bacaan)"
                                            badge={`${dokkaiPassagesCount} Wacana · ${dokkaiQuestionsCount} Soal`}
                                            description="Kelola teks wacana bacaan JLPT beserta soal pemahaman per hari."
                                            tone="violet"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const prog = managingProgram;
                                                setManagingProgram(null);
                                                setOpeningDialogError('');
                                                setProgramOpeningModal({
                                                    program: prog,
                                                    dialog: prog.opening_dialog || {
                                                        title: `Pembuka Kelas ${prog.title}`,
                                                        feature_cards: [],
                                                        lines: [],
                                                    },
                                                });
                                            }}
                                            className="flex w-full items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                                        >
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                                                <AutoAwesomeIcon sx={{ fontSize: 20 }} />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-sm font-black text-gray-900 dark:text-white">Pembuka Kelas / Bulanan</span>
                                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                                                        {managingProgram.opening_dialog?.lines?.length > 0
                                                            ? `${managingProgram.opening_dialog.lines.length} Baris`
                                                            : 'Opsional'}
                                                    </span>
                                                </span>
                                                <span className="mt-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
                                                    Atur dialog Toku-Sensei &amp; kartu alur fitur saat siswa pertama kali masuk kelas ini.
                                                </span>
                                            </span>
                                        </button>
                                    </div>
                                </div>

                                <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-auto grid grid-cols-2 gap-3 border-t border-gray-100 bg-white/95 px-5 pb-5 pt-4 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95 sm:-mx-6 sm:-mb-6 sm:px-6 sm:pb-6">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const program = managingProgram;
                                            setManagingProgram(null);
                                            openEdit(program);
                                        }}
                                        className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-black text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                    >
                                        <EditOutlinedIcon sx={{ fontSize: 16 }} />
                                        Edit Info
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const program = managingProgram;
                                            setManagingProgram(null);
                                            setDeleteTarget(program);
                                        }}
                                        className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-100 px-3 py-2 text-xs font-black text-brand-600 transition hover:bg-brand-50 dark:border-brand-900/40 dark:hover:bg-brand-950/20"
                                    >
                                        <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                                        Hapus Kelas
                                    </button>
                                </div>
                            </motion.section>
                        </motion.div>
                    );
                })()}
            </AnimatePresence>

            {showForm && (
                <AdminDialog
                    open={showForm}
                    onClose={closeForm}
                    eyebrow="Pengaturan Kelas"
                    title={editing ? 'Edit Kelas' : 'Tambah Kelas'}
                    maxWidth="max-w-5xl"
                    contentClassName="p-0"
                >
                    <form onSubmit={submitForm} className="flex min-h-0 flex-1 flex-col overflow-hidden">
                        <div className="grid flex-1 overflow-y-auto lg:grid-cols-[330px_minmax(0,1fr)]">
                            <aside className="bg-gradient-to-br from-orange-500 to-rose-600 p-4 sm:p-5 lg:p-6 text-white shrink-0">
                                <p className="text-[11px] font-black uppercase tracking-[0.25em] text-white/75">Preview Tampilan</p>
                                <div className="mt-3 sm:mt-4 overflow-hidden rounded-[1.2rem] bg-white/15 shadow-xl backdrop-blur">
                                    <div className="relative h-36 sm:h-44 bg-white/10">
                                        {thumbnailPreviewUrl ? (
                                            <img src={thumbnailPreviewUrl} alt={form.data.title || 'Preview kelas'} className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-white/70">
                                                <ImageOutlinedIcon sx={{ fontSize: 48 }} />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-t from-gray-950/80 to-transparent" />
                                        <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4">
                                            <h3 className="text-base sm:text-lg font-black line-clamp-1">{form.data.title || 'Judul Kelas'}</h3>
                                            {(form.data.instructor_name || !editing) && <p className="text-xs font-bold text-white/80">{form.data.instructor_name || 'Nama pengajar'}</p>}
                                        </div>
                                    </div>
                                    <div className="p-3 sm:p-4">
                                        {(form.data.description || !editing) && <p className="line-clamp-2 text-xs sm:text-sm font-semibold text-white/80">{form.data.description || 'Deskripsi kelas akan tampil di sini.'}</p>}
                                    </div>
                                </div>
                            </aside>

                            <div className="p-4 sm:p-6 space-y-4">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Field label="Judul Kelas" required error={form.errors.title} tooltip="Nama resmi program atau kelas pembelajaran yang tampil pada roadmap dan katalog." wide>
                                        <input
                                            value={form.data.title}
                                            onChange={(event) => {
                                                form.setData('title', event.target.value);
                                                form.clearErrors('title');
                                            }}
                                            placeholder="Contoh: JLPT N4 Mingguan atau SSW Careworker"
                                            className={`${inputClass} ${form.errors.title ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        />
                                    </Field>
                                    <Field label="Tipe kelas" required error={form.errors.learning_type} hint={editing?.learning_type_lock_reason}>
                                        <select aria-label="Tipe kelas" value={form.data.learning_type} disabled={form.processing || Boolean(editing && !editing.can_change_learning_type)}
                                            onChange={event => { form.setData('learning_type', event.target.value); form.clearErrors('learning_type'); }} className={inputClass}>
                                            <option value="mandiri">Mandiri</option><option value="mentor">Mentor</option>
                                        </select>
                                    </Field>
                                    <Field label="Nama Pengajar" error={form.errors.instructor_name} tooltip="Nama sensei / instruktur penanggung jawab materi kelas.">
                                        <input
                                            value={form.data.instructor_name}
                                            onChange={(event) => {
                                                form.setData('instructor_name', event.target.value);
                                                form.clearErrors('instructor_name');
                                            }}
                                            placeholder="Masukkan nama pengajar"
                                            className={`${inputClass} ${form.errors.instructor_name ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        />
                                    </Field>
                                    <Field label="Jalur Kurikulum" required error={form.errors.curriculum_track_id} tooltip="Kategori kurikulum (misal: JLPT, Persiapan Kerja SSW, Bahasa Jepang Umum).">
                                        <select
                                            value={form.data.curriculum_track_id}
                                            onChange={(event) => {
                                                form.setData((current) => ({
                                                    ...current,
                                                    curriculum_track_id: event.target.value,
                                                    level_id: '',
                                                }));
                                                form.clearErrors('curriculum_track_id', 'level_id');
                                            }}
                                            className={`${inputClass} ${form.errors.curriculum_track_id ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        >
                                            <option value="">Pilih jalur</option>
                                            {tracks.map((track) => <option key={track.id} value={track.id}>{track.name}</option>)}
                                        </select>
                                    </Field>
                                    <Field label="Level" required={requiresLevel} error={form.errors.level_id}
                                        hint={requiresLevel && !availableLevels.length ? 'Belum ada level JLPT. Tambahkan level di Kelola Level.' : undefined}>
                                        <select
                                            aria-label="Level kelas"
                                            value={form.data.level_id}
                                            onChange={(event) => {
                                                form.setData('level_id', event.target.value);
                                                form.clearErrors('level_id');
                                            }}
                                            disabled={!form.data.curriculum_track_id}
                                            className={`${inputClass} ${form.errors.level_id ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        >
                                            <option value="" disabled={requiresLevel}>
                                                {!form.data.curriculum_track_id
                                                    ? 'Pilih jalur kurikulum dulu'
                                                    : requiresLevel
                                                        ? 'Pilih level'
                                                        : 'Tanpa Level'}
                                            </option>
                                            {availableLevels.map((level) => <option key={level.id} value={level.id}>{level.level_name}</option>)}
                                        </select>
                                    </Field>
                                    <Field label="Status" required error={form.errors.status} tooltip="Terbit agar dapat diakses siswa atau Draf untuk proses persiapan materi.">
                                        <select
                                            value={form.data.status}
                                            onChange={(event) => {
                                                form.setData('status', event.target.value);
                                                form.clearErrors('status');
                                            }}
                                            className={`${inputClass} ${form.errors.status ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        >
                                            <option value="published">Terbit</option>
                                            <option value="draft">Draf</option>
                                        </select>
                                    </Field>
                                    <Field label="Urutan Tampil" required error={form.errors.sort_order} tooltip="Urutan posisi kelas saat ditampilkan pada katalog program siswa.">
                                        <input
                                            type="number"
                                            min="1"
                                            value={form.data.sort_order}
                                            onChange={(event) => {
                                                form.setData('sort_order', event.target.value);
                                                form.clearErrors('sort_order');
                                            }}
                                            className={`${inputClass} ${form.errors.sort_order ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        />
                                    </Field>
                                    <Field label="Thumbnail Kelas" error={form.errors.thumbnail_url || form.errors.thumbnail_file} wide tooltip="Gambar sampul kartu kelas. Bisa diunggah langsung atau menggunakan link gambar eksternal.">
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <label className="block rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-3 transition hover:border-orange-300 hover:bg-orange-50 dark:border-gray-700 dark:bg-gray-950 dark:hover:border-orange-800 dark:hover:bg-orange-950/20">
                                                <span className="mb-2 flex items-center gap-2 text-xs font-black text-gray-800 dark:text-gray-100">
                                                    <ImageOutlinedIcon sx={{ fontSize: 17 }} /> Unggah Gambar
                                                </span>
                                                <input
                                                    ref={thumbnailFileInputRef}
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp"
                                                    onChange={selectThumbnailFile}
                                                    className="block w-full text-xs font-semibold text-gray-600 file:mr-2 file:rounded-lg file:border-0 file:bg-orange-100 file:px-2.5 file:py-1.5 file:text-xs file:font-black file:text-orange-700 hover:file:bg-orange-200 dark:text-gray-300 dark:file:bg-orange-900/30 dark:file:text-orange-300"
                                                />
                                                <span className="mt-1.5 block text-[11px] font-medium text-gray-500 dark:text-gray-400">PNG, JPG, WebP. Maks 5MB.</span>
                                            </label>
                                            <label className="block">
                                                <span className="mb-2 block text-xs font-black text-gray-800 dark:text-gray-100">URL Gambar Eksternal</span>
                                                <input type="text" inputMode="url" value={form.data.thumbnail_url} onChange={setThumbnailUrl} placeholder="https://contoh.com/thumbnail.webp" className={inputClass} />
                                                <span className="mt-1.5 block text-[11px] font-medium text-gray-500 dark:text-gray-400">Gunakan link langsung file gambar.</span>
                                            </label>
                                        </div>
                                    </Field>
                                    <Field label="Deskripsi" error={form.errors.description} wide tooltip="Ringkasan penjelasan kelas yang menarik bagi calon peserta.">
                                        <textarea
                                            rows="3"
                                            value={form.data.description}
                                            onChange={(event) => {
                                                form.setData('description', event.target.value);
                                                form.clearErrors('description');
                                            }}
                                            placeholder="Ringkasan isi dan target pembelajaran kelas..."
                                            className={`${inputClass} min-h-24 ${form.errors.description ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''}`}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-gray-100 bg-white/95 px-4 py-3 sm:px-6 sm:py-4 backdrop-blur dark:border-gray-800 dark:bg-gray-900/95">
                            <button type="button" onClick={closeForm} className="h-10 sm:h-11 w-full sm:w-auto rounded-xl border border-gray-200 px-5 text-xs sm:text-sm font-black text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
                                Batal
                            </button>
                            <button type="submit" disabled={form.processing} className="h-10 sm:h-11 w-full sm:w-auto rounded-xl bg-brand-600 px-6 text-xs sm:text-sm font-black text-white shadow-sm shadow-brand-500/20 transition hover:bg-brand-700 disabled:opacity-50">
                                {form.processing ? 'Menyimpan...' : 'Simpan Kelas'}
                            </button>
                        </div>
                    </form>
                </AdminDialog>
            )}

            <ConfirmActionDialog
                show={Boolean(deleteTarget)}
                variant="danger"
                title="Hapus Kelas?"
                message="Kelas hanya bisa dihapus jika belum memiliki modul atau konten terkait."
                details={[
                    { label: 'Kelas', value: deleteTarget?.title },
                    { label: 'Pengajar', value: deleteTarget?.instructor_name || deleteTarget?.instructor || '-' },
                ]}
                confirmLabel="Hapus"
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />

            <AdminDialog
                open={Boolean(programOpeningModal)}
                onClose={() => setProgramOpeningModal(null)}
                title={programOpeningModal ? `Pembuka Kelas — ${programOpeningModal.program.title}` : 'Pembuka Kelas'}
                maxWidth="max-w-4xl"
            >
                {programOpeningModal && (
                    <div className="space-y-4">
                        {openingDialogError && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                                {openingDialogError}
                            </div>
                        )}
                        <TokuDialogEditor
                            mode="class_opening"
                            value={programOpeningModal.dialog}
                            defaultTitle={`Pembuka Kelas ${programOpeningModal.program.title}`}
                            onChange={(nextDialog) => setProgramOpeningModal((prev) => (prev ? { ...prev, dialog: nextDialog } : prev))}
                        />
                        <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                            <button
                                type="button"
                                onClick={() => setProgramOpeningModal(null)}
                                className="rounded-xl px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 dark:text-gray-300"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={savingOpeningDialog}
                                onClick={async () => {
                                    setSavingOpeningDialog(true);
                                    setOpeningDialogError('');
                                    try {
                                        await window.axios.put(`/admin/programs/${programOpeningModal.program.id}/opening-dialog`, {
                                            opening_dialog: programOpeningModal.dialog,
                                        });
                                        setProgramOpeningModal(null);
                                        router.reload({ only: ['programs'] });
                                    } catch (err) {
                                        setOpeningDialogError(err.response?.data?.message || 'Gagal menyimpan Dialog Pembuka Kelas.');
                                    } finally {
                                        setSavingOpeningDialog(false);
                                    }
                                }}
                                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {savingOpeningDialog ? 'Menyimpan...' : 'Simpan Pembuka Kelas'}
                            </button>
                        </div>
                    </div>
                )}
            </AdminDialog>
        </AuthenticatedLayout>
    );
}
