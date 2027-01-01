import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import AdminDialog from '@/Components/UI/AdminDialog';
import FormField, { formInputClass } from '@/Components/UI/FormField';
import LearningResourceCreateDialog from '@/Components/Features/Admin/LearningResourceCreateDialog';
import ModuleDayDialog from '@/Components/Features/Admin/ModuleDayDialog';
import SearchableSelect from '@/Components/UI/SearchableSelect';
import BuilderKuisGrammar from '@/Components/Features/GrammarQuiz/BuilderKuisGrammar';
import BuilderKuisDokkai from '@/Components/Features/DokkaiQuiz/Admin/BuilderKuisDokkai';
import TokuDialogEditor from '@/Components/Features/TokuDialog/TokuDialogEditor';
import UnifiedQuizGeneratorModal from '@/Components/Features/Quiz/Shared/UnifiedQuizGeneratorModal';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';

import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import SlideshowIcon from '@mui/icons-material/Slideshow';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';

const focusLabels = {
    roadmap: 'Roadmap',
    flashcard: 'Kuis Harian & Grammar',
    moji_goi: 'Moji-Goi (Kanji & Kotoba)',
    grammar: 'Kuis Grammar (Bunpo)',
    dokkai: 'Kuis Dokkai (Bacaan)',
    presentation: 'Presentasi Mingguan',
};

const focusPageCopy = {
    roadmap: {
        title: 'Roadmap',
        description: 'Susun Minggu, Hari, dan urutan belajar dalam satu kelas.',
        emptyProgram: 'Buka workspace roadmap kelas.',
    },
    presentation: {
        title: 'Presentasi',
        description: 'Kelola presentasi pembuka, sela Hari, dan penutup pada setiap Minggu.',
        emptyProgram: 'Kelola presentasi mingguan kelas ini.',
    },
    flashcard: {
        title: 'Kuis Harian & Grammar',
        description: 'Kelola materi Moji-Goi (Kanji & Kotoba), Grammar (Bunpo), dan Dokkai (Bacaan) untuk setiap Hari.',
        emptyProgram: 'Kelola latihan harian kelas ini.',
    },
    moji_goi: {
        title: 'Moji-Goi (Kanji & Kotoba)',
        description: 'Kelola kartu repetisi Kanji & Kotoba, sesi selang-seling, handwriting, dan soal kuis per Hari.',
        emptyProgram: 'Kelola materi Moji-Goi kelas ini.',
    },
    grammar: {
        title: 'Kuis Grammar (Bunpo)',
        description: 'Susun pola tata bahasa, transformasi kalimat, dan susun kata untuk setiap Hari.',
        emptyProgram: 'Kelola latihan grammar kelas ini.',
    },
    dokkai: {
        title: 'Kuis Dokkai (Bacaan)',
        description: 'Kelola teks bacaan JLPT beserta soal pemahaman untuk setiap Hari.',
        emptyProgram: 'Kelola latihan dokkai kelas ini.',
    },
};

const inputClass = 'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:ring-orange-900/30';

function StatusBadge({ status = 'draft' }) {
    const published = status === 'published';

    return (
        <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
            published
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300'
        }`}>
            {published ? 'Terbit' : 'Draf'}
        </span>
    );
}

function ResourceStatus({ resources = [], emptyLabel = 'Belum dibuat' }) {
    if (resources.length === 0) {
        return <span className="text-xs font-bold text-gray-400">{emptyLabel}</span>;
    }

    const published = resources.filter((item) => item.status === 'published').length;
    const totalItems = resources.reduce((total, item) => total + Number(item.item_count || 0), 0);

    return (
        <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
            {resources.length} materi / {totalItems} butir / {published} terbit
        </span>
    );
}



function DailyPracticeRow({ module, day, onCreate, onGenerate, focused = false }) {
    const flashcardSets = day.flashcard_sets || [];
    const quizzes = day.quizzes || [];
    const primaryQuiz = quizzes[0] || null;
    const flashcardCount = flashcardSets.reduce(
        (total, set) => total + Number(set.item_count || 0),
        0,
    );
    const kanjiCardCount = flashcardSets.reduce(
        (total, set) => total + Number(set.kanji_count || 0),
        0,
    );
    const kotobaCardCount = flashcardSets.reduce(
        (total, set) => total + Number(set.kotoba_count ?? Math.max(0, Number(set.item_count || 0) - Number(set.kanji_count || 0))),
        0,
    );
    const questionCount = quizzes.reduce(
        (total, quiz) => total + Number(quiz.item_count || 0),
        0,
    );
    const kanjiQuestionCount = quizzes.reduce(
        (total, quiz) => total + Number(quiz.kanji_questions_count || 0),
        0,
    );
    const kotobaQuestionCount = quizzes.reduce(
        (total, quiz) => total + Number(quiz.kotoba_questions_count || 0),
        0,
    );
    const publishedQuizzes = quizzes.filter((item) => item.status === 'published').length;
    const publishedFlashcards = flashcardSets.filter((item) => item.status === 'published').length;
    const totalPublished = publishedQuizzes + publishedFlashcards;
    const hasMaterial = flashcardSets.length > 0;
    const hasQuiz = quizzes.length > 0;

    return (
        <div
            data-content-focus={focused ? 'flashcard' : undefined}
            className={`rounded-xl border p-3 transition ${
                focused
                    ? 'border-orange-400 ring-2 ring-orange-100 dark:ring-orange-900/30'
                    : 'border-gray-200 dark:border-gray-800'
            }`}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300">
                    <QuizOutlinedIcon sx={{ fontSize: 19 }} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black text-gray-900 dark:text-white">Kuis & Repetisi (Moji-Goi)</span>
                    <span className="block text-xs font-bold text-gray-500 dark:text-gray-400">
                        {flashcardCount} kartu repetisi / {questionCount} soal • {totalPublished} terbit
                    </span>
                    {(flashcardCount > 0 || questionCount > 0) && (
                        <span className="mt-0.5 block text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                            Kanji: {kanjiCardCount} kartu · {kanjiQuestionCount} soal | Kotoba: {kotobaCardCount} kartu · {kotobaQuestionCount} soal
                        </span>
                    )}
                </span>
                <div className="flex flex-wrap gap-2">
                    {onGenerate && (
                        <button
                            type="button"
                            onClick={() => onGenerate({ module, day })}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 text-xs font-black text-orange-700 transition hover:bg-orange-100 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300"
                        >
                            <AutoAwesomeIcon sx={{ fontSize: 15 }} />
                            Generate dari Bank Konten
                        </button>
                    )}
                    {flashcardSets[0] && (
                        <Link
                            href={route('admin.flashcards.builder', flashcardSets[0].id)}
                            className="inline-flex h-9 items-center rounded-lg border border-teal-300 bg-teal-50 px-3 text-xs font-black text-teal-700 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                        >
                            Builder Flashcard
                        </Link>
                    )}
                    {!hasMaterial && (
                        <button
                            type="button"
                            onClick={() => onCreate('flashcard', module, day)}
                            className="inline-flex h-9 items-center gap-1 rounded-lg border border-teal-200 px-3 text-xs font-black text-teal-700 dark:border-teal-900/50 dark:text-teal-300"
                        >
                            <AddIcon sx={{ fontSize: 15 }} />
                            Siapkan Flashcard
                        </button>
                    )}
                    {primaryQuiz ? (
                        <Link
                            href={route('admin.quizzes.builder', primaryQuiz.id)}
                            className="inline-flex h-9 items-center rounded-lg bg-gray-900 px-3 text-xs font-black text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                        >
                            Buka Builder
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={() => onCreate('quiz', module, day)}
                            className="inline-flex h-9 items-center rounded-lg bg-gray-900 px-3 text-xs font-black text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                        >
                            Buka Builder
                        </button>
                    )}
                </div>
            </div>
            <p className="mt-2 border-t border-gray-100 pt-2 text-xs font-semibold text-gray-400 dark:border-gray-800">
                {!hasMaterial && !hasQuiz
                    ? 'Belum ada materi repetisi maupun kuis checkpoint untuk Hari ini.'
                    : [
                        hasMaterial ? `Flashcard: ${flashcardSets[0]?.title || 'Set Utama'} (${flashcardSets[0]?.status === 'published' ? 'Terbit' : 'Draf'})` : null,
                        hasQuiz ? `Kuis: ${primaryQuiz?.title || 'Checkpoint'} (${primaryQuiz?.status === 'published' ? 'Terbit' : 'Draf'})` : null,
                    ].filter(Boolean).join(' • ')}
            </p>
        </div>
    );
}

function GrammarPracticeRow({ module, day, onOpen, focused = false }) {
    const grammarQuizzes = day.grammar_quizzes || [];
    const lessonCount = day.grammar_lesson_count || grammarQuizzes.length;
    const questionCount = grammarQuizzes.reduce(
        (total, quiz) => total + Number(quiz.item_count || 0),
        0,
    );
    const primaryQuiz = grammarQuizzes[0] || null;
    const hasGrammar = lessonCount > 0 || Boolean(primaryQuiz);
    const isPublished = primaryQuiz?.status === 'published';
    const publishedCount = grammarQuizzes.filter((item) => item.status === 'published').length;

    return (
        <div
            data-content-focus={focused ? 'grammar' : undefined}
            className={`rounded-xl border p-3 transition ${
                focused
                    ? 'border-sky-400 ring-2 ring-sky-100 dark:ring-sky-900/30'
                    : 'border-gray-200 dark:border-gray-800'
            }`}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-300">
                    <AutoStoriesIcon sx={{ fontSize: 19 }} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black text-gray-900 dark:text-white">Kuis Grammar</span>
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
                        {lessonCount} lesson grammar / {questionCount} soal • {publishedCount} terbit
                    </span>
                </span>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => onOpen({ module, day })}
                        className="inline-flex h-9 items-center rounded-lg bg-gray-900 px-3 text-xs font-black text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                    >
                        Buka Builder
                    </button>
                </div>
            </div>
            <p className="mt-2 border-t border-gray-100 pt-2 text-xs font-semibold text-gray-400 dark:border-gray-800">
                {!hasGrammar
                    ? 'Belum ada materi & kuis grammar untuk Hari ini.'
                    : (primaryQuiz?.pattern || primaryQuiz?.title)
                        ? `${primaryQuiz.pattern ? primaryQuiz.pattern : ''}${primaryQuiz.pattern && primaryQuiz.title ? ' — ' : ''}${primaryQuiz.title || ''} (${isPublished ? 'Terbit' : 'Draf'})`
                        : `Latihan grammar aktif (${isPublished ? 'Terbit' : 'Draf'})`}
            </p>
        </div>
    );
}

function DokkaiPracticeRow({ module, day, onOpen, focused = false }) {
    const dokkaiQuizzes = day.dokkai_quizzes || [];
    const lessonCount = day.dokkai_lesson_count || dokkaiQuizzes.length;
    const questionCount = dokkaiQuizzes.reduce(
        (total, quiz) => total + Number(quiz.item_count || 0),
        0,
    );
    const primaryQuiz = dokkaiQuizzes[0] || null;
    const hasDokkai = lessonCount > 0 || Boolean(primaryQuiz);
    const isPublished = primaryQuiz?.status === 'published';
    const publishedCount = dokkaiQuizzes.filter((item) => item.status === 'published').length;

    return (
        <div
            data-content-focus={focused ? 'dokkai' : undefined}
            className={`rounded-xl border p-3 transition ${
                focused
                    ? 'border-indigo-400 ring-2 ring-indigo-100 dark:ring-indigo-900/30'
                    : 'border-gray-200 dark:border-gray-800'
            }`}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-300">
                    <MenuBookIcon sx={{ fontSize: 19 }} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black text-gray-900 dark:text-white">Wacana Dokkai</span>
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
                        {lessonCount} wacana bacaan / {questionCount} soal • {publishedCount} terbit
                    </span>
                </span>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => onOpen({ module, day })}
                        className="inline-flex h-9 items-center rounded-lg bg-gray-900 px-3 text-xs font-black text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                    >
                        Buka Builder
                    </button>
                </div>
            </div>
            <p className="mt-2 border-t border-gray-100 pt-2 text-xs font-semibold text-gray-400 dark:border-gray-800">
                {!hasDokkai
                    ? 'Belum ada wacana & kuis Dokkai untuk Hari ini.'
                    : (primaryQuiz?.title)
                        ? `${primaryQuiz.jlpt_level ? `[${primaryQuiz.jlpt_level}] ` : ''}${primaryQuiz.title} (${isPublished ? 'Terbit' : 'Draf'})`
                        : `Wacana Dokkai aktif (${isPublished ? 'Terbit' : 'Draf'})`}
            </p>
        </div>
    );
}

function WeeklyPresentationRow({ module, focused = false }) {
    const presentations = Array.isArray(module.weekly_presentations)
        ? module.weekly_presentations
        : Object.values(module.weekly_presentations || {}).filter(Boolean);
    const slots = [
        ['opening', 'Awal'],
        ['after_day', 'Antar Day'],
        ['closing', 'Akhir'],
    ];

    return (
        <div
            data-content-focus={focused ? 'presentation' : undefined}
            className={`rounded-xl border transition ${
                focused
                    ? 'border-sky-400 ring-2 ring-sky-100 dark:ring-sky-900/30'
                    : 'border-gray-200 dark:border-gray-800'
            }`}
        >
            <div className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300">
                    <SlideshowIcon sx={{ fontSize: 19 }} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black text-gray-900 dark:text-white">Presentasi Mingguan</span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                        {slots.map(([slot, label]) => {
                            const count = presentations.filter((deck) => deck.week_slot === slot).length;

                            return (
                                <span
                                    key={slot}
                                    className="rounded-md bg-orange-50 px-2 py-1 text-[11px] font-bold text-orange-700 dark:bg-orange-900/20 dark:text-orange-300"
                                >
                                    {label}: {count}
                                </span>
                            );
                        })}
                    </span>
                </span>
                <Link
                    href={route('admin.modules.presentations.builder', module.id)}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 px-3 text-xs font-black text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                >
                    Buka Builder
                </Link>
            </div>
        </div>
    );
}

export default function ModulesIndex({ modules, levels = [], programs = [], filters = {}, exam_options = [] }) {
    const moduleItems = modules?.data || modules || [];
    const [selectedProgramId, setSelectedProgramId] = useState(filters.program_id || '');
    const [openModuleId, setOpenModuleId] = useState(filters.week_id ? Number(filters.week_id) : null);
    const [openDayId, setOpenDayId] = useState(filters.day_id ? Number(filters.day_id) : null);
    const [showModuleDialog, setShowModuleDialog] = useState(false);
    const [editingModule, setEditingModule] = useState(null);
    const [dayDialog, setDayDialog] = useState(null);
    const [resourceDialog, setResourceDialog] = useState(null);
    const [grammarBuilder, setGrammarBuilder] = useState(null);
    const [dokkaiBuilder, setDokkaiBuilder] = useState(null);
    const [dayGenerator, setDayGenerator] = useState(null);
    const [openingDialogModal, setOpeningDialogModal] = useState(null);
    const [savingOpeningDialog, setSavingOpeningDialog] = useState(false);
    const [openingDialogError, setOpeningDialogError] = useState('');
    const { confirmState, openConfirm, closeConfirm } = useConfirmAction();

    const { auth } = usePage().props;
    const isAdminGlobal = auth?.user?.admin_scope !== 'kloter';
    const selectedProgram = programs.find((program) => String(program.id) === String(selectedProgramId));
    const focus = filters.focus || 'roadmap';
    const pageCopy = focusPageCopy[focus] || focusPageCopy.roadmap;
    const isRoadmapFocus = focus === 'roadmap';
    const isPresentationFocus = focus === 'presentation';
    const isMojiGoiFocus = focus === 'moji_goi';
    const isGrammarFocus = focus === 'grammar';
    const isDokkaiFocus = focus === 'dokkai';
    const isPracticeFocus = ['flashcard', 'moji_goi', 'grammar', 'dokkai'].includes(focus);

    const moduleForm = useForm({
        program_pembelajaran_id: selectedProgramId || '',
        level_id: selectedProgram?.level_id || selectedProgram?.level?.id || '',
        title: '',
        week_number: '',
        description: '',
        status: 'draft',
    });

    useEffect(() => {
        if (moduleItems.length === 0) {
            setOpenModuleId(null);
            setOpenDayId(null);
            return;
        }

        const targetModule = moduleItems.find((module) => module.id === Number(filters.week_id))
            || moduleItems.find((module) => (module.days || []).some((day) => day.id === Number(filters.day_id)))
            || moduleItems[0];
        setOpenModuleId((current) => {
            if (filters.week_id || filters.day_id) return targetModule.id;

            return current && moduleItems.some((module) => module.id === current) ? current : targetModule.id;
        });

        const targetDay = (targetModule.days || []).find((day) => day.id === Number(filters.day_id))
            || targetModule.days?.[0];
        setOpenDayId((current) => filters.day_id ? targetDay?.id || null : current || targetDay?.id || null);
    }, [filters.day_id, filters.week_id, moduleItems.length]);

    const currentModules = useMemo(
        () => selectedProgramId ? moduleItems : [],
        [moduleItems, selectedProgramId],
    );

    const chooseProgram = (programId) => {
        setSelectedProgramId(programId);
        router.get(route('admin.modules.index'), {
            program_id: programId || undefined,
            focus,
        }, {
            preserveState: false,
            replace: true,
        });
    };

    const openCreateModule = () => {
        const program = programs.find((item) => String(item.id) === String(selectedProgramId));
        setEditingModule(null);
        moduleForm.setData({
            program_pembelajaran_id: selectedProgramId,
            level_id: program?.level_id || program?.level?.id || '',
            title: '',
            week_number: currentModules.length ? Math.max(...currentModules.map((module) => Number(module.week_number))) + 1 : 1,
            description: '',
            status: 'draft',
        });
        moduleForm.clearErrors();
        setShowModuleDialog(true);
    };

    const openEditModule = (module) => {
        setEditingModule(module);
        moduleForm.setData({
            program_pembelajaran_id: module.program?.id || '',
            level_id: module.level?.id || '',
            title: module.title,
            week_number: module.week_number,
            description: module.description || '',
            status: module.status || 'published',
        });
        moduleForm.clearErrors();
        setShowModuleDialog(true);
    };

    const submitModule = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setShowModuleDialog(false);
                moduleForm.reset();
            },
        };

        if (editingModule) {
            moduleForm.put(route('admin.modules.update', editingModule.id), options);
            return;
        }

        moduleForm.post(route('admin.modules.store'), options);
    };

    const warnAboutProgress = (label) => openConfirm({
        variant: 'warning',
        title: `${label} tidak dapat dihapus`,
        message: 'Sudah ada progres siswa. Untuk menyembunyikan materi tanpa menghapus progres, ubah statusnya menjadi Draf.',
        confirmLabel: 'Mengerti',
        cancelLabel: 'Tutup',
        onConfirm: closeConfirm,
    });

    const deleteModule = (module) => {
        if (module.has_progress) {
            return warnAboutProgress(`Minggu ${module.week_number}`);
        }

        const contentCount = Number(module.flashcard_count || 0)
            + Number(module.quiz_count || 0)
            + Number(module.presentation_count || 0);

        if (contentCount > 0 || Number(module.days_count || 0) > 0) {
            openConfirm({
                variant: 'warning',
                title: 'Minggu Masih Berisi Materi',
                message: 'Hapus atau pindahkan seluruh Hari dan materi sebelum menghapus Minggu.',
                confirmLabel: 'Mengerti',
                cancelLabel: 'Tutup',
                onConfirm: closeConfirm,
            });
            return;
        }

        openConfirm({
            variant: 'danger',
            title: `Hapus Minggu ${module.week_number}?`,
            message: 'Minggu ini akan dihapus dari roadmap kelas.',
            confirmLabel: 'Hapus Minggu',
            onConfirm: () => router.delete(route('admin.modules.destroy', module.id), {
                preserveScroll: true,
                onFinish: closeConfirm,
            }),
        });
    };

    const deleteDay = (module, day) => {
        if (day.has_progress) {
            return warnAboutProgress(`Hari ${day.day_number}`);
        }

        const realCards = (day.flashcard_sets || []).reduce((sum, s) => sum + Number(s.item_count || 0), 0);
        const realQuestions = (day.quizzes || []).reduce((sum, q) => sum + Number(q.item_count || 0), 0);
        const contentCount = Number(day.vocabulary_count || 0)
            + realCards
            + realQuestions
            + Number(day.grammar_lesson_count || 0)
            + Number(day.dokkai_lesson_count || 0)
            + (day.presentation_decks?.length || 0);

        if (contentCount > 0) {
            openConfirm({
                variant: 'warning',
                title: `Hari ${day.day_number} Masih Berisi Materi`,
                message: 'Hapus atau pindahkan seluruh materi sebelum menghapus Hari.',
                confirmLabel: 'Mengerti',
                cancelLabel: 'Tutup',
                onConfirm: closeConfirm,
            });
            return;
        }

        openConfirm({
            variant: 'danger',
            title: `Hapus Hari ${day.day_number}?`,
            message: `${day.title} akan dihapus dari Minggu ${module.week_number}.`,
            confirmLabel: 'Hapus Hari',
            onConfirm: () => router.delete(route('admin.module-days.destroy', day.id), {
                preserveScroll: true,
                onFinish: closeConfirm,
            }),
        });
    };

    const openResourceCreate = (type, module, day, options = {}) => {
        setResourceDialog({ type, module, day, ...options });
    };

    const applyDayGeneratedContent = async (draft, settings) => {
        if (!dayGenerator?.day) return;
        const targetDay = dayGenerator.day;
        const primaryQuiz = targetDay.quizzes?.[0] || null;
        const primaryFlashcardSet = targetDay.flashcard_sets?.[0] || null;

        await window.axios.post(
            route('admin.module-days.generate-content', targetDay.id),
            {
                quiz_id: primaryQuiz?.id || null,
                flashcard_set_id: primaryFlashcardSet?.id || null,
                sync_flashcards: settings?.syncFlashcards ?? true,
                draft,
            },
        );

        await new Promise((resolve) => {
            router.reload({
                only: ['modules'],
                preserveScroll: true,
                onFinish: () => resolve(),
            });
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${pageCopy.title} Kelas - TOKU-UP`} />

            <div className="min-h-screen bg-surface-muted">
                <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
                    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
                        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                            <div className="flex min-w-0 items-start gap-3">
                                <Link href={route('admin.programs.index')} title="Kembali ke daftar kelas" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-gray-500 dark:border-gray-700 dark:text-gray-300">
                                    <ArrowBackIcon sx={{ fontSize: 18 }} />
                                </Link>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-orange-600">
                                        <Link href={route('admin.programs.index')} className="hover:underline">Kelas</Link>
                                        <span>/</span>
                                        <span>{focusLabels[focus]}</span>
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-2.5">
                                        <h1 className="text-xl font-black text-gray-900 dark:text-white sm:text-2xl">
                                            {selectedProgram ? `${pageCopy.title} ${selectedProgram.title}` : 'Pilih Kelas'}
                                        </h1>
                                        {selectedProgram && (
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black uppercase tracking-wider ${
                                                selectedProgram.is_mentor
                                                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            }`}>
                                                {selectedProgram.is_mentor ? `🎓 Kelas Mentor (${selectedProgram.kloters_count || 0} Kloter)` : '📖 Belajar Mandiri'}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                                        {pageCopy.description}
                                    </p>
                                </div>
                            </div>

                            <div className={`grid w-full gap-2 lg:w-auto ${isRoadmapFocus ? 'sm:grid-cols-[minmax(0,280px)_auto]' : 'sm:w-[320px]'}`}>
                                <SearchableSelect
                                    value={selectedProgramId}
                                    onChange={chooseProgram}
                                    placeholder="Pilih kelas"
                                    searchPlaceholder="Cari kelas..."
                                    options={programs.map((program) => ({
                                        value: program.id,
                                        label: `${program.is_mentor ? '🎓' : '📖'} ${program.title}`,
                                        description: program.learning_type_label || (program.is_mentor ? 'Kelas Mentor (Bimbingan Guru)' : 'Kelas Mandiri (Self-Paced)'),
                                    }))}
                                />
                                {isRoadmapFocus && (
                                    <button type="button" onClick={openCreateModule} disabled={!selectedProgramId} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-40">
                                        <AddIcon sx={{ fontSize: 18 }} />
                                        Tambah Minggu
                                    </button>
                                )}
                            </div>
                        </div>

                        {selectedProgramId && (
                            <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3 dark:border-gray-800">
                                {[
                                    { key: 'roadmap', label: 'Roadmap' },
                                    { key: 'moji_goi', label: 'Moji-Goi (Kanji & Kotoba)' },
                                    { key: 'grammar', label: 'Kuis Grammar' },
                                    { key: 'dokkai', label: 'Kuis Dokkai' },
                                    ...(isAdminGlobal ? [{ key: 'presentation', label: 'Presentasi' }] : []),
                                ].map((tab) => {
                                    const active = focus === tab.key || (focus === 'flashcard' && tab.key === 'moji_goi');
                                    return (
                                        <Link
                                            key={tab.key}
                                            href={route('admin.modules.index', {
                                                program_id: selectedProgramId,
                                                focus: tab.key,
                                                week_id: openModuleId || undefined,
                                            })}
                                            className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                                                active
                                                    ? 'bg-orange-600 text-white shadow-xs'
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                                            }`}
                                        >
                                            {tab.label}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {!selectedProgramId && (
                        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {programs.map((program) => (
                                <button key={program.id} type="button" onClick={() => chooseProgram(String(program.id))} className="flex min-h-28 items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-orange-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-900/20">
                                        <MenuBookIcon sx={{ fontSize: 21 }} />
                                    </span>
                                    <span className="min-w-0">
                                        <div className="mb-1 flex items-center gap-1.5">
                                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                                                program.is_mentor
                                                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                            }`}>
                                                {program.is_mentor ? '🎓 Kelas Mentor' : '📖 Belajar Mandiri'}
                                            </span>
                                        </div>
                                        <span className="block font-black text-gray-900 dark:text-white">{program.title}</span>
                                        <span className="mt-1 block text-sm font-medium text-gray-500 dark:text-gray-400">{program.description || pageCopy.emptyProgram}</span>
                                    </span>
                                </button>
                            ))}
                        </section>
                    )}

                    {selectedProgramId && (
                        <section className="space-y-3">
                            {currentModules.map((module) => {
                                const moduleOpen = openModuleId === module.id;
                                const moduleSummary = isPresentationFocus
                                    ? `${module.presentation_count || 0} presentasi`
                                    : isPracticeFocus
                                        ? `${module.days_count || 0} Hari / ${module.flashcard_count || 0} set kartu / ${module.quiz_count || 0} kuis`
                                        : `${module.days_count || 0} Hari / ${module.flashcard_count || 0} set kartu / ${module.quiz_count || 0} kuis / ${module.presentation_count || 0} presentasi`;

                                return (
                                    <article key={module.id} className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                        <div className="flex items-center gap-3 p-3 sm:p-4">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setOpenModuleId(moduleOpen ? null : module.id);
                                                    if (!moduleOpen) setOpenDayId(module.days?.[0]?.id || null);
                                                }}
                                                aria-expanded={moduleOpen}
                                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                            >
                                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-xs font-black text-white">
                                                    M{module.week_number}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="flex flex-wrap items-center gap-2">
                                                        <span className="text-base font-black text-gray-900 dark:text-white">Minggu {module.week_number}: {module.title}</span>
                                                        <StatusBadge status={module.status} />
                                                    </span>
                                                    <span className="mt-1 block text-xs font-bold text-gray-400">
                                                        {moduleSummary}
                                                    </span>
                                                </span>
                                                <ExpandMoreIcon className={`shrink-0 text-gray-400 transition-transform ${moduleOpen ? 'rotate-180' : ''}`} />
                                            </button>
                                            {isRoadmapFocus && (
                                                <div className="hidden items-center gap-2 sm:flex">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setOpeningDialogError('');
                                                            setOpeningDialogModal({
                                                                module,
                                                                dialog: module.opening_dialog || {
                                                                    title: `Pembuka Minggu ${module.week_number} — ${module.title}`,
                                                                    lines: [],
                                                                },
                                                            });
                                                        }}
                                                        title="Atur Dialog Pembuka Minggu"
                                                        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-black transition ${
                                                            module.opening_dialog?.lines?.length > 0
                                                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                                                        }`}
                                                    >
                                                        <AutoAwesomeIcon sx={{ fontSize: 15 }} />
                                                        <span>Pembuka{module.opening_dialog?.lines?.length > 0 ? ` (${module.opening_dialog.lines.length})` : ''}</span>
                                                    </button>
                                                    <button type="button" onClick={() => openEditModule(module)} title="Edit Minggu" className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 dark:border-gray-700 dark:text-gray-300">
                                                        <EditOutlinedIcon sx={{ fontSize: 17 }} />
                                                    </button>
                                                    <button type="button" onClick={() => deleteModule(module)} title="Hapus Minggu" className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-600 dark:border-red-900/40">
                                                        <DeleteOutlineIcon sx={{ fontSize: 17 }} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                         {moduleOpen && (
                                             <div className="border-t border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40 sm:p-4">
                                                 {isRoadmapFocus && (
                                                     <>
                                                 <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                    <p className="text-xs font-black uppercase tracking-[0.18em] text-gray-400">Susunan Hari</p>
                                                    <div className="flex flex-wrap gap-2">
                                                        <button type="button" onClick={() => openEditModule(module)} className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-black text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 sm:hidden">Edit Minggu</button>
                                                        <button type="button" onClick={() => deleteModule(module)} title="Hapus Minggu" className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-white text-red-600 dark:border-red-900/40 dark:bg-gray-900 sm:hidden">
                                                            <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                                                        </button>
                                                        <button type="button" onClick={() => setDayDialog({ module, day: null })} className="inline-flex h-9 items-center gap-1 rounded-lg bg-gray-900 px-3 text-xs font-black text-white dark:bg-white dark:text-gray-900">
                                                            <AddIcon sx={{ fontSize: 15 }} />
                                                            Tambah Hari
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="mb-3">
                                                    <WeeklyPresentationRow module={module} focused={focus === 'presentation'} />
                                                </div>

                                                <Link
                                                    href={route('admin.vocabulary.index', {
                                                        program_id: module.program?.id,
                                                        module_id: module.id,
                                                    })}
                                                    className="mb-3 flex min-h-11 items-center justify-between rounded-xl border border-blue-100 bg-blue-50 px-3 text-sm font-black text-blue-700 transition hover:border-blue-300 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300"
                                                >
                                                    <span>Bank Kosakata Minggu Ini</span>
                                                    <span>Buka Bank</span>
                                                </Link>

                                                 <div className="space-y-2">
                                                    {(module.days || []).map((day) => {
                                                        const dayOpen = openDayId === day.id;
                                                        return (
                                                            <div key={day.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                                                                <div className="flex items-center gap-3 p-3">
                                                                    <button type="button" onClick={() => setOpenDayId(dayOpen ? null : day.id)} aria-expanded={dayOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                                                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-xs font-black text-white dark:bg-white dark:text-gray-900">H{day.day_number}</span>
                                                                     <span className="min-w-0 flex-1">
                                                                         <span className="flex flex-wrap items-center gap-2">
                                                                             <span className="truncate text-sm font-black text-gray-900 dark:text-white">{day.title}</span>
                                                                             <StatusBadge status={day.status} />
                                                                             {day.exam && <span className="max-w-full break-words rounded bg-sky-100 px-2 py-1 text-xs font-semibold text-sky-900 dark:bg-sky-950 dark:text-sky-200">{day.exam.title}{!day.exam.is_available ? ' (Tidak tersedia)' : ''}</span>}
                                                                             {!day.is_ready && (
                                                                                 <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                                                                     Belum siap
                                                                                 </span>
                                                                             )}
                                                                         </span>
                                                                         {!day.is_ready && <span className="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">Perlu flashcard atau kuis checkpoint terbit yang sudah berisi.</span>}
                                                                     </span>
                                                                        <ExpandMoreIcon className={`shrink-0 text-gray-400 transition-transform ${dayOpen ? 'rotate-180' : ''}`} />
                                                                    </button>
                                                                    <Menu as="div" className="relative shrink-0">
                                                                        <MenuButton
                                                                            type="button"
                                                                            title={`Menu aksi Hari ${day.day_number}`}
                                                                            aria-label={`Menu aksi Hari ${day.day_number}`}
                                                                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                                                        >
                                                                            <MoreVertIcon sx={{ fontSize: 18 }} />
                                                                        </MenuButton>
                                                                        <MenuItems
                                                                            anchor="bottom end"
                                                                            className="z-50 mt-1 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg focus:outline-none dark:border-gray-700 dark:bg-gray-900"
                                                                        >
                                                                            <MenuItem>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setDayGenerator({ module, day })}
                                                                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-black text-orange-700 data-[focus]:bg-orange-50 dark:text-orange-300 dark:data-[focus]:bg-orange-950/40"
                                                                                >
                                                                                    <AutoAwesomeIcon sx={{ fontSize: 16 }} />
                                                                                    Generate dari Bank Konten
                                                                                </button>
                                                                            </MenuItem>
                                                                            <MenuItem>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setDayDialog({ module, day })}
                                                                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold text-gray-700 data-[focus]:bg-gray-100 dark:text-gray-200 dark:data-[focus]:bg-gray-800"
                                                                                >
                                                                                    <EditOutlinedIcon sx={{ fontSize: 16 }} />
                                                                                    Edit Hari
                                                                                </button>
                                                                            </MenuItem>
                                                                            <MenuItem>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => deleteDay(module, day)}
                                                                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold text-red-600 data-[focus]:bg-red-50 dark:text-red-400 dark:data-[focus]:bg-red-950/40"
                                                                                >
                                                                                    <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                                                                                    Hapus Hari
                                                                                </button>
                                                                            </MenuItem>
                                                                        </MenuItems>
                                                                    </Menu>
                                                                </div>

                                                                 {dayOpen && (
                                                                     <div className="space-y-2 border-t border-gray-100 p-3 dark:border-gray-800">
                                                                         {day.description && <p className="pb-1 text-sm font-medium text-gray-500 dark:text-gray-400">{day.description}</p>}
                                                                         {!day.is_ready && (
                                                                             <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
                                                                                 Day ini belum dapat diselesaikan siswa. Terbitkan flashcard berisi kartu atau pilih kuis checkpoint berisi soal.
                                                                             </div>
                                                                         )}
                                                                        <button type="button" onClick={() => deleteDay(module, day)} className="mb-1 h-9 w-full rounded-lg border border-red-100 text-xs font-black text-red-600 dark:border-red-900/40 sm:hidden">
                                                                            Hapus Hari
                                                                        </button>
                                                                        <DailyPracticeRow
                                                                            module={module}
                                                                            day={day}
                                                                            onCreate={openResourceCreate}
                                                                            onGenerate={setDayGenerator}
                                                                            focused={focus === 'flashcard'}
                                                                        />
                                                                        <GrammarPracticeRow
                                                                            module={module}
                                                                            day={day}
                                                                            onOpen={setGrammarBuilder}
                                                                            focused={focus === 'flashcard'}
                                                                        />
                                                                        <DokkaiPracticeRow
                                                                            module={module}
                                                                            day={day}
                                                                            onOpen={setDokkaiBuilder}
                                                                            focused={focus === 'flashcard'}
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}

                                                    {(module.days || []).length === 0 && (
                                                        <button type="button" onClick={() => setDayDialog({ module, day: null })} className="w-full rounded-xl border border-dashed border-gray-300 bg-white px-5 py-8 text-center dark:border-gray-700 dark:bg-gray-900">
                                                            <span className="block text-sm font-black text-gray-700 dark:text-gray-200">Minggu ini belum memiliki Hari</span>
                                                            <span className="mt-1 block text-xs font-bold text-orange-600">Tambah Hari pertama</span>
                                                        </button>
                                                    )}
                                                 </div>
                                                     </>
                                                 )}

                                                 {isPresentationFocus && (
                                                     <div className="space-y-3">
                                                         <div>
                                                             <p className="text-xs font-black uppercase tracking-[0.18em] text-gray-400">Materi Presentasi</p>
                                                             <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">Atur deck dan posisinya di dalam Minggu ini.</p>
                                                         </div>
                                                         <WeeklyPresentationRow module={module} focused />
                                                     </div>
                                                 )}

                                                 {isPracticeFocus && (
                                                     <div className="space-y-3">
                                                         <div>
                                                             <p className="text-xs font-black uppercase tracking-[0.18em] text-gray-400">
                                                                 {isMojiGoiFocus
                                                                     ? 'Moji-Goi (Kanji & Kotoba) per Hari'
                                                                     : isGrammarFocus
                                                                         ? 'Kuis Grammar (Bunpo) per Hari'
                                                                         : isDokkaiFocus
                                                                             ? 'Kuis Dokkai (Bacaan) per Hari'
                                                                             : 'Latihan per Hari'}
                                                             </p>
                                                             <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                                                                 {pageCopy.description}
                                                             </p>
                                                         </div>

                                                         {(module.days || []).map((day) => (
                                                             <div key={day.id} className="border-b border-gray-200 pb-3 last:border-b-0 last:pb-0 dark:border-gray-800">
                                                                 <div className="mb-3 flex min-w-0 items-center gap-3">
                                                                     <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-xs font-black text-white dark:bg-white dark:text-gray-900">H{day.day_number}</span>
                                                                     <span className="min-w-0 flex-1">
                                                                         <span className="block truncate text-sm font-black text-gray-900 dark:text-white">{day.title}</span>
                                                                         {day.description && <span className="mt-0.5 block truncate text-xs font-semibold text-gray-400">{day.description}</span>}
                                                                     </span>
                                                                     <StatusBadge status={day.status} />
                                                                 </div>
                                                                 {(focus === 'flashcard' || isMojiGoiFocus) && (
                                                                     <DailyPracticeRow
                                                                         module={module}
                                                                         day={day}
                                                                         onCreate={openResourceCreate}
                                                                         onGenerate={setDayGenerator}
                                                                         focused
                                                                     />
                                                                 )}
                                                                 {(focus === 'flashcard' || isGrammarFocus) && (
                                                                     <div className={focus === 'flashcard' ? 'mt-2' : ''}>
                                                                         <GrammarPracticeRow module={module} day={day} onOpen={setGrammarBuilder} focused />
                                                                     </div>
                                                                 )}
                                                                 {(focus === 'flashcard' || isDokkaiFocus) && (
                                                                     <div className={focus === 'flashcard' ? 'mt-2' : ''}>
                                                                         <DokkaiPracticeRow module={module} day={day} onOpen={setDokkaiBuilder} focused />
                                                                     </div>
                                                                 )}
                                                             </div>
                                                         ))}

                                                         {(module.days || []).length === 0 && (
                                                             <div className="rounded-xl border border-dashed border-gray-300 bg-white px-5 py-8 text-center dark:border-gray-700 dark:bg-gray-900">
                                                                 <p className="text-sm font-black text-gray-700 dark:text-gray-200">Minggu ini belum memiliki Hari</p>
                                                                 <Link
                                                                     href={route('admin.modules.index', { program_id: selectedProgramId, focus: 'roadmap', week_id: module.id })}
                                                                     className="mt-2 inline-flex text-xs font-black text-orange-600"
                                                                 >
                                                                     Tambahkan Hari melalui Roadmap
                                                                 </Link>
                                                             </div>
                                                         )}
                                                     </div>
                                                 )}
                                             </div>
                                         )}
                                    </article>
                                );
                            })}

                             {currentModules.length === 0 && (
                                 isRoadmapFocus ? (
                                     <button type="button" onClick={openCreateModule} className="w-full rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-900">
                                         <MenuBookIcon sx={{ fontSize: 38 }} className="text-gray-300" />
                                         <span className="mt-3 block text-base font-black text-gray-800 dark:text-gray-100">Kelas ini belum memiliki Minggu</span>
                                         <span className="mt-1 block text-sm font-bold text-orange-600">Tambah Minggu pertama</span>
                                     </button>
                                 ) : (
                                     <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-900">
                                         <MenuBookIcon sx={{ fontSize: 38 }} className="text-gray-300" />
                                         <p className="mt-3 text-base font-black text-gray-800 dark:text-gray-100">Kelas ini belum memiliki Minggu</p>
                                         <Link
                                             href={route('admin.modules.index', { program_id: selectedProgramId, focus: 'roadmap' })}
                                             className="mt-2 inline-flex text-sm font-black text-orange-600"
                                         >
                                             Susun Minggu melalui Roadmap
                                         </Link>
                                     </div>
                                 )
                             )}
                        </section>
                    )}

                    {selectedProgramId && modules?.links && modules.links.length > 3 && (
                        <div className="flex flex-wrap justify-center gap-2">
                            {modules.links.map((link, index) => (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`rounded-xl px-4 py-2 text-sm font-bold ${link.active ? 'bg-orange-600 text-white' : 'border border-gray-200 bg-white text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400'} ${!link.url ? 'pointer-events-none opacity-50' : ''}`}
                                />
                            ))}
                        </div>
                    )}
                </main>
            </div>

            <AdminDialog
                open={showModuleDialog}
                onClose={() => {
                    moduleForm.clearErrors();
                    setShowModuleDialog(false);
                }}
                eyebrow={selectedProgram?.title || 'Kelas'}
                title={editingModule ? 'Edit Minggu' : 'Tambah Minggu'}
                description="Susun modul mingguan untuk alur belajar dan roadmap kelas."
                maxWidth="max-w-xl"
            >
                <form onSubmit={submitModule} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
                        <FormField
                            label="Urutan"
                            required
                            error={moduleForm.errors.week_number}
                            tooltip="Nomor urut minggu dalam kurikulum kelas."
                        >
                            <input
                                type="number"
                                min="1"
                                value={moduleForm.data.week_number}
                                onChange={(event) => {
                                    moduleForm.setData('week_number', event.target.value);
                                    if (moduleForm.errors.week_number) moduleForm.clearErrors('week_number');
                                }}
                                className={formInputClass(moduleForm.errors.week_number)}
                                required
                            />
                        </FormField>
                        <FormField
                            label="Judul Minggu"
                            required
                            error={moduleForm.errors.title}
                            tooltip="Topik atau tema utama yang dipelajari pada minggu ini."
                        >
                            <input
                                value={moduleForm.data.title}
                                onChange={(event) => {
                                    moduleForm.setData('title', event.target.value);
                                    if (moduleForm.errors.title) moduleForm.clearErrors('title');
                                }}
                                className={formInputClass(moduleForm.errors.title)}
                                placeholder="Contoh: Dasar Percakapan"
                                required
                            />
                        </FormField>
                    </div>

                    <FormField
                        label="Deskripsi"
                        error={moduleForm.errors.description}
                        tooltip="Target capaian belajar dan ringkasan kemampuan minggu ini."
                    >
                        <textarea
                            value={moduleForm.data.description}
                            onChange={(event) => {
                                moduleForm.setData('description', event.target.value);
                                if (moduleForm.errors.description) moduleForm.clearErrors('description');
                            }}
                            className={`${formInputClass(moduleForm.errors.description)} min-h-24`}
                            placeholder="Target capaian belajar minggu ini"
                        />
                    </FormField>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                            label="Level"
                            required={Boolean(selectedProgram?.level_id)}
                            error={moduleForm.errors.level_id}
                            tooltip="Tingkat kemahiran modul mingguan."
                        >
                            <select
                                value={moduleForm.data.level_id}
                                onChange={(event) => {
                                    moduleForm.setData('level_id', event.target.value);
                                    if (moduleForm.errors.level_id) moduleForm.clearErrors('level_id');
                                }}
                                className={formInputClass(moduleForm.errors.level_id)}
                                required={Boolean(selectedProgram?.level_id)}
                            >
                                <option value="">{selectedProgram?.level_id ? 'Pilih level' : 'Tanpa level (Kelas Umum)'}</option>
                                {levels.map((level) => (
                                    <option key={level.id} value={level.id}>{level.level_name}</option>
                                ))}
                            </select>
                        </FormField>

                        <FormField
                            label="Status"
                            required
                            error={moduleForm.errors.status}
                            tooltip="Terbit agar dapat diakses siswa atau Draf untuk proses persiapan."
                        >
                            <select
                                value={moduleForm.data.status}
                                onChange={(event) => {
                                    moduleForm.setData('status', event.target.value);
                                    if (moduleForm.errors.status) moduleForm.clearErrors('status');
                                }}
                                className={formInputClass(moduleForm.errors.status)}
                            >
                                <option value="draft">Draf</option>
                                <option value="published">Terbit</option>
                            </select>
                        </FormField>
                    </div>

                    <div className="flex justify-end gap-3 pt-3">
                        <button
                            type="button"
                            onClick={() => setShowModuleDialog(false)}
                            className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={moduleForm.processing}
                            className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-black text-white shadow-md shadow-orange-500/20 transition-colors hover:bg-orange-700 disabled:opacity-50"
                        >
                            {moduleForm.processing ? 'Menyimpan...' : 'Simpan Minggu'}
                        </button>
                    </div>
                </form>
            </AdminDialog>

            <ModuleDayDialog
                open={Boolean(dayDialog)}
                onClose={() => setDayDialog(null)}
                onCreated={({ module, day, openGenerator }) => {
                    setOpenModuleId(module.id);
                    setOpenDayId(day.id);
                    if (openGenerator) setDayGenerator({ module, day });
                }}
                module={dayDialog?.module}
                day={dayDialog?.day}
                examOptions={exam_options}
                nextDayNumber={dayDialog?.module?.days?.length
                    ? Math.max(...dayDialog.module.days.map((day) => Number(day.day_number))) + 1
                    : 1}
            />

            <LearningResourceCreateDialog
                open={Boolean(resourceDialog)}
                onClose={() => setResourceDialog(null)}
                resourceType={resourceDialog?.type}
                module={resourceDialog?.module}
                day={resourceDialog?.day}
                weekSlot={resourceDialog?.weekSlot}
                levels={levels}
                lockContext
            />

            <BuilderKuisGrammar
                open={Boolean(grammarBuilder)}
                module={grammarBuilder?.module}
                day={grammarBuilder?.day}
                onClose={() => {
                    setGrammarBuilder(null);
                    router.reload({ only: ['modules'] });
                }}
            />

            <BuilderKuisDokkai
                open={Boolean(dokkaiBuilder)}
                module={dokkaiBuilder?.module}
                day={dokkaiBuilder?.day}
                onClose={() => {
                    setDokkaiBuilder(null);
                    router.reload({ only: ['modules'] });
                }}
            />

            <UnifiedQuizGeneratorModal
                open={Boolean(dayGenerator)}
                onClose={() => setDayGenerator(null)}
                type="vocab"
                applyMode="append"
                onApplyDraft={applyDayGeneratedContent}
                initialData={{
                    quizId: dayGenerator?.day?.quizzes?.[0]?.id || null,
                    moduleDayId: dayGenerator?.day?.id || null,
                    level: dayGenerator?.module?.level?.level_name || selectedProgram?.level?.level_name,
                    hasContent: Boolean(
                        (dayGenerator?.day?.quizzes || []).some((q) => Number(q.item_count || 0) > 0)
                        || (dayGenerator?.day?.flashcard_sets || []).some((s) => Number(s.item_count || 0) > 0)
                    ),
                }}
            />

            <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />

            <AdminDialog
                open={Boolean(openingDialogModal)}
                onClose={() => setOpeningDialogModal(null)}
                title={openingDialogModal ? `Dialog Pembuka — Minggu ${openingDialogModal.module.week_number}` : 'Dialog Pembuka Minggu'}
                maxWidth="max-w-4xl"
            >
                {openingDialogModal && (
                    <div className="space-y-4">
                        {openingDialogError && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                                {openingDialogError}
                            </div>
                        )}
                        <TokuDialogEditor
                            mode="opening"
                            value={openingDialogModal.dialog}
                            defaultTitle={`Pembuka Minggu ${openingDialogModal.module.week_number} — ${openingDialogModal.module.title}`}
                            onChange={(nextDialog) => setOpeningDialogModal((prev) => (prev ? { ...prev, dialog: nextDialog } : prev))}
                        />
                        <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                            <button
                                type="button"
                                onClick={() => setOpeningDialogModal(null)}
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
                                        await window.axios.put(`/admin/modules/${openingDialogModal.module.id}/opening-dialog`, {
                                            opening_dialog: openingDialogModal.dialog,
                                        });
                                        setOpeningDialogModal(null);
                                        router.reload({ only: ['modules'] });
                                    } catch (err) {
                                        setOpeningDialogError(err.response?.data?.message || 'Gagal menyimpan Dialog Pembuka Minggu.');
                                    } finally {
                                        setSavingOpeningDialog(false);
                                    }
                                }}
                                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {savingOpeningDialog ? 'Menyimpan...' : 'Simpan Pembuka Minggu'}
                            </button>
                        </div>
                    </div>
                )}
            </AdminDialog>
        </AuthenticatedLayout>
    );
}
