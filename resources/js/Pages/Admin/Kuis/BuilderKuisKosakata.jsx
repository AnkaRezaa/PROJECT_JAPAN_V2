import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import QuizField, { TooltipHelp } from '@/Components/UI/QuizField';
import UnifiedQuizGeneratorModal from '@/Components/Features/Quiz/Shared/UnifiedQuizGeneratorModal';
import QuestionHighlightField from '@/Components/Features/Quiz/Shared/QuestionHighlightField';
import QuestionReadingField from '@/Components/Features/Quiz/Shared/QuestionReadingField';
import { appendVocabularyQuestionsFromDraft } from '@/Components/Features/Quiz/Shared/generatorDraftAdapters';

import SettingsIcon from '@mui/icons-material/Settings';
import AssessmentIcon from '@mui/icons-material/Assessment';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import MicNoneOutlinedIcon from '@mui/icons-material/MicNoneOutlined';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ShuffleIcon from '@mui/icons-material/Shuffle';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import BarChartIcon from '@mui/icons-material/BarChart';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import HelpOutlineIcon from '@mui/icons-material/HelpOutlineOutlined';
import DrawOutlinedIcon from '@mui/icons-material/DrawOutlined';
import StyleOutlinedIcon from '@mui/icons-material/StyleOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import KosakataQuizPreviewDialog from '@/Components/Features/Quiz/KosakataQuizPreviewDialog';
import {
    matchQuestionToCard,
    normalizePreviewFlashcards,
} from '@/Components/Features/Quiz/Shared/mojiGoiPreviewMapper';
import { OptionEditorRow, QuestionNavItem, AudioAttachmentField, UnifiedQuizBuilderShell, UnifiedQuestionEditorCanvas } from '@/Components/Features/Quiz/Shared';
import HandwritingFlashcardWorkspace from '@/Components/Features/Handwriting/HandwritingFlashcardWorkspace';
import { FlashcardEditorWorkspace } from '@/Pages/Admin/Flashcard/BuilderFlashcard';
import {
    QUESTION_TYPES,
    TYPE_COLORS,
    TYPE_LABELS,
    emptyQuestion,
    getQuestionError,
    normalizeQuestionType,
    normalizeQuestions,
} from '@/lib/quizHelpers';

export default function QuizBuilder({
    quiz,
    questions: initialQuestions = [],
    flashcardWorkspace = null,
    open = true,
    isModal = false,
    onClose = null,
}) {
    const builderReturnUrl = quiz?.module?.program_pembelajaran_id
        ? route('admin.modules.index', {
            program_id: quiz.module.program_pembelajaran_id,
            week_id: quiz.module.id,
            day_id: quiz.day?.id,
            focus: 'roadmap',
        })
        : route('admin.programs.index');
    const [activeIndex, setActiveIndex] = useState(0);
    const [sidebarFilter, setSidebarFilter] = useState('all');
    const [activeTab, setActiveTab] = useState(
        flashcardWorkspace?.sets?.length ? 'flashcards' : 'questions',
    );
    const [activeFlashcardSetId, setActiveFlashcardSetId] = useState(
        flashcardWorkspace?.sets?.[0]?.id ?? null,
    );
    const [importProcessing, setImportProcessing] = useState(false);
    const [importPreview, setImportPreview] = useState(null);
    const [importError, setImportError] = useState('');
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [showImportDialog, setShowImportDialog] = useState(false);
    const [showVocabularyGenerate, setShowVocabularyGenerate] = useState(false);
    const [showStudentPreview, setShowStudentPreview] = useState(false);
    const [showValidation, setShowValidation] = useState(false);
    const [statusError, setStatusError] = useState('');
    const [generatingTypeOneKey, setGeneratingTypeOneKey] = useState(null);
    const importInputRef = useRef(null);
    const pendingSaveSyncRef = useRef(false);
    const initialForm = {
        time_limit: quiz?.time_limit ?? '',
        passing_score: quiz?.passing_score ?? 70,
        shuffle_questions: Boolean(quiz?.shuffle_questions),
        shuffle_options: Boolean(quiz?.shuffle_options),
        max_attempts: quiz?.max_attempts ?? '',
        explanation_display: quiz?.explanation_display || 'after_answer',
        questions: initialQuestions.length ? normalizeQuestions(initialQuestions, quiz?.type) : [],
        deleted_question_ids: [],
    };
    const cleanSnapshotRef = useRef(JSON.stringify(initialForm));

    const { data, setData, post, processing, recentlySuccessful, errors, clearErrors } = useForm(initialForm);
    const { confirmState, openConfirm, closeConfirm, setConfirmProcessing } = useConfirmAction();

    const activeQ = data.questions[activeIndex] || data.questions[0] || emptyQuestion(quiz?.type || 'multiple_choice');
    const canRemoveQuestion = data.questions.length > 1 || quiz?.status === 'draft';
    const editorQuestions = data.questions.filter((question) => question.id || question.question_text?.trim());
    const flashcardSets = flashcardWorkspace?.sets || [];
    const allDayFlashcards = useMemo(
        () => flashcardSets.flatMap((set) => set.flashcards || []),
        [flashcardSets],
    );
    const activeFlashcardSet = flashcardSets.find((set) => set.id === activeFlashcardSetId)
        || flashcardSets[0]
        || null;
    const handleGenerateTypeOne = (flashcardId = null) => {
        const actionKey = flashcardId ? `card-${flashcardId}` : 'all';
        requestUnsavedAction(() => {
            setGeneratingTypeOneKey(actionKey);
            pendingSaveSyncRef.current = true;
            router.post(
                route('admin.quizzes.questions.generate-type-one', quiz.id),
                flashcardId ? { flashcard_id: flashcardId } : {},
                {
                    preserveScroll: true,
                    onFinish: () => setGeneratingTypeOneKey(null),
                    onError: () => {
                        pendingSaveSyncRef.current = false;
                    },
                },
            );
        });
    };

    const optLabels = ['A', 'B', 'C', 'D'];
    const questionErrors = useMemo(() => data.questions.map(getQuestionError), [data.questions]);
    const firstQuestionError = questionErrors.find(Boolean);
    const currentSnapshot = useMemo(() => JSON.stringify(data), [data]);
    const hasUnsavedChanges = currentSnapshot !== cleanSnapshotRef.current;

    useEffect(() => {
        if (hasUnsavedChanges && !pendingSaveSyncRef.current) return;
        const normalized = initialQuestions.length ? normalizeQuestions(initialQuestions, quiz?.type) : [];
        const syncedState = {
            time_limit: quiz?.time_limit ?? '',
            passing_score: quiz?.passing_score ?? 70,
            shuffle_questions: Boolean(quiz?.shuffle_questions),
            shuffle_options: Boolean(quiz?.shuffle_options),
            max_attempts: quiz?.max_attempts ?? '',
            explanation_display: quiz?.explanation_display || 'after_answer',
            questions: normalized,
            deleted_question_ids: [],
        };
        setData(syncedState);
        cleanSnapshotRef.current = JSON.stringify(syncedState);
        pendingSaveSyncRef.current = false;
    }, [initialQuestions]);

    useEffect(() => {
        if (activeIndex > data.questions.length - 1) {
            setActiveIndex(Math.max(0, data.questions.length - 1));
        }
    }, [activeIndex, data.questions.length]);

    useEffect(() => {
        const handleBeforeUnload = (event) => {
            if (!hasUnsavedChanges) return;
            event.preventDefault();
            event.returnValue = '';
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [hasUnsavedChanges]);

    const requestUnsavedAction = (action, config = {}) => {
        if (!hasUnsavedChanges) {
            action();
            return;
        }

        openConfirm({
            variant: 'warning',
            title: 'Ada Perubahan Belum Disimpan',
            message: 'Perubahan terakhir di builder belum dipublish. Lanjutkan aksi ini?',
            confirmLabel: 'Lanjutkan',
            ...config,
            onConfirm: () => {
                closeConfirm();
                action();
            },
        });
    };

    const updateQuestion = (index, field, value) => {
        clearErrors();
        const updated = [...data.questions];
        updated[index] = { ...updated[index], [field]: value };
        setData('questions', updated);
    };

    const moveQuestion = (fromIndex, direction) => {
        const toIndex = fromIndex + direction;
        if (toIndex < 0 || toIndex >= data.questions.length) return;
        const nextQuestions = [...data.questions];
        const temp = nextQuestions[fromIndex];
        nextQuestions[fromIndex] = nextQuestions[toIndex];
        nextQuestions[toIndex] = temp;
        setData('questions', nextQuestions);
        setActiveIndex(toIndex);
    };


    const updateOption = (qIndex, optIndex, value) => {
        clearErrors();
        const updated = [...data.questions];
        const opts = [...(updated[qIndex].options || ['', '', '', ''])];
        const previousValue = opts[optIndex];
        opts[optIndex] = value;
        const shouldUpdateCorrect = Boolean(previousValue?.trim()) && updated[qIndex].correct_answer === previousValue;
        updated[qIndex] = {
            ...updated[qIndex],
            options: opts,
            correct_answer: shouldUpdateCorrect ? value : updated[qIndex].correct_answer,
        };
        setData('questions', updated);
    };

    const updateOptionReading = (qIndex, optIndex, value) => {
        clearErrors();
        const updated = [...data.questions];
        const readings = [...(updated[qIndex].option_readings || ['', '', '', ''])];
        readings[optIndex] = value;
        updated[qIndex] = { ...updated[qIndex], option_readings: readings };
        setData('questions', updated);
    };

    const setCorrectAnswer = (qIndex, value) => {
        clearErrors();
        const updated = [...data.questions];
        updated[qIndex] = { ...updated[qIndex], correct_answer: value };
        setData('questions', updated);
    };

    const changeQuestionType = (index, newType) => {
        clearErrors();
        const updated = [...data.questions];
        const nextDefaults = emptyQuestion(newType);
        updated[index] = {
            ...updated[index],
            type: newType,
            options: newType === 'multiple_choice' && Array.isArray(updated[index].options) && updated[index].options.length
                ? updated[index].options
                : nextDefaults.options,
            option_readings: newType === 'multiple_choice' && Array.isArray(updated[index].option_readings) && updated[index].option_readings.length
                ? updated[index].option_readings
                : nextDefaults.option_readings,
        };
        setData('questions', updated);
    };

    const addQuestion = (type) => {
        clearErrors();
        const newQ = emptyQuestion(type || quiz?.type || 'multiple_choice');
        newQ.order = data.questions.length;
        setData('questions', [...data.questions, newQ]);
        setActiveIndex(data.questions.length);
    };

    const removeQuestion = (index) => {
        if (!canRemoveQuestion || !data.questions[index]) return;
        clearErrors();
        const removed = data.questions[index];
        if (Number(removed?.attempts_count || 0) > 0) {
            openConfirm({
                variant: 'warning',
                title: 'Soal Tidak Dapat Dihapus',
                message: 'Soal ini sudah memiliki riwayat pengerjaan siswa sehingga dikunci untuk menjaga integritas nilai. Anda masih dapat mengedit teks atau penjelasannya.',
                details: [{ label: 'Riwayat jawaban', value: `${removed.attempts_count} attempt` }],
                confirmLabel: 'Mengerti',
                cancelLabel: 'Tutup',
                onConfirm: closeConfirm,
            });
            return;
        }
        const updated = data.questions.filter((_, i) => i !== index);
        setData((current) => ({
            ...current,
            questions: updated,
            deleted_question_ids: removed?.id
                ? Array.from(new Set([...(current.deleted_question_ids || []), removed.id]))
                : (current.deleted_question_ids || []),
        }));
        if (activeIndex >= updated.length) setActiveIndex(Math.max(0, updated.length - 1));
    };

    const duplicateQuestion = (index) => {
        clearErrors();
        const target = data.questions[index];
        if (!target) return;
        const cloned = JSON.parse(JSON.stringify(target));
        delete cloned.id;
        cloned.source_type = null;
        cloned.source_id = null;
        cloned.generation_mode = null;
        cloned.matched_card = null;
        cloned.attempts_count = 0;
        cloned.correct_count = 0;
        cloned.correct_rate = null;
        const nextQuestions = [...data.questions];
        nextQuestions.splice(index + 1, 0, cloned);
        setData('questions', nextQuestions.map((q, idx) => ({ ...q, order: idx })));
        setActiveIndex(index + 1);
    };

    const handleSave = () => {
        if (firstQuestionError) {
            setShowValidation(true);
            const invalidIndex = questionErrors.findIndex(Boolean);
            setActiveTab('questions');
            setActiveIndex(invalidIndex);
            openConfirm({
                variant: 'warning',
                title: 'Soal Belum Lengkap',
                message: firstQuestionError,
                details: [{ label: 'Nomor soal', value: `Q${invalidIndex + 1}` }],
                confirmLabel: 'Perbaiki',
                cancelLabel: 'Tutup',
                onConfirm: closeConfirm,
            });
            return;
        }

        pendingSaveSyncRef.current = true;
        post(route('admin.quizzes.builder.update', quiz.id), {
            preserveScroll: true,
            onSuccess: (page) => {
                const serverQuestions = Array.isArray(page?.props?.questions) ? page.props.questions : null;
                if (serverQuestions) {
                    const serverQuiz = page?.props?.quiz || quiz;
                    const normalized = serverQuestions.length ? normalizeQuestions(serverQuestions, serverQuiz?.type) : [];
                    const syncedState = {
                        time_limit: serverQuiz?.time_limit ?? '',
                        passing_score: serverQuiz?.passing_score ?? 70,
                        shuffle_questions: Boolean(serverQuiz?.shuffle_questions),
                        shuffle_options: Boolean(serverQuiz?.shuffle_options),
                        max_attempts: serverQuiz?.max_attempts ?? '',
                        explanation_display: serverQuiz?.explanation_display || 'after_answer',
                        questions: normalized,
                        deleted_question_ids: [],
                    };
                    setData(syncedState);
                    cleanSnapshotRef.current = JSON.stringify(syncedState);
                } else {
                    cleanSnapshotRef.current = JSON.stringify(data);
                }
                pendingSaveSyncRef.current = false;
                setShowValidation(false);
            },
            onError: () => {
                pendingSaveSyncRef.current = false;
                setShowValidation(true);
            },
        });
    };

    const toggleQuizStatus = () => {
        setStatusError('');
        const nextStatus = quiz?.status === 'published' ? 'draft' : 'published';
        requestUnsavedAction(() => openConfirm({
            variant: nextStatus === 'published' ? 'success' : 'warning',
            title: nextStatus === 'published' ? 'Publish Kuis?' : 'Ubah ke Draft?',
            message: nextStatus === 'published'
                ? 'Kuis akan tersedia mengikuti aturan akses dan progres Day.'
                : 'Kuis akan disembunyikan sementara dari user.',
            confirmLabel: nextStatus === 'published' ? 'Publish' : 'Ubah ke Draft',
            onConfirm: () => {
                setConfirmProcessing(true);
                router.patch(route('admin.quizzes.status', quiz.id), { status: nextStatus }, {
                    preserveScroll: true,
                    onError: (statusErrors) => setStatusError(statusErrors.status || 'Status kuis tidak dapat diperbarui. Coba lagi.'),
                    onFinish: closeConfirm,
                });
            },
        }), {
            title: 'Simpan Soal Terlebih Dahulu',
            message: 'Status tidak dapat diubah sebelum perubahan soal disimpan.',
        });
    };

    const deleteQuiz = () => {
        if (quiz.attempt_count > 0) {
            openConfirm({
                variant: 'warning',
                title: 'Riwayat siswa dilindungi',
                message: quiz.status === 'published' ? 'Gunakan Ubah ke Draft untuk menyembunyikan kuis.' : 'Kuis sudah disembunyikan sebagai draf.',
                details: [{ label: 'Jumlah pengerjaan', value: String(quiz.attempt_count) }],
                confirmLabel: 'Mengerti',
                onConfirm: closeConfirm,
            });
            return;
        }
        requestUnsavedAction(() => openConfirm({
            variant: 'danger',
            title: 'Hapus Kuis Day?',
            message: 'Kuis, soal, dan data terkait akan dihapus. Aksi ini tidak dapat dibatalkan.',
            confirmLabel: 'Hapus Kuis',
            details: [
                { label: 'Day', value: quiz?.day?.title || '-' },
                { label: 'Soal', value: `${data.questions.length} soal` },
            ],
            onConfirm: () => router.delete(route('admin.quizzes.destroy', quiz.id), {
                onError: (errors) => setStatusError(errors.quiz || 'Kuis gagal dihapus.'),
                onFinish: closeConfirm,
            }),
        }), {
            title: 'Perubahan Belum Disimpan',
            message: 'Simpan atau batalkan perubahan soal sebelum menghapus kuis.',
        });
    };

    const openStudentPreview = () => {
        setShowStudentPreview(true);
    };

    const previewImportFile = async (file, input) => {
        const payload = new FormData();
        payload.append('import_file', file);
        setImportProcessing(true);
        setImportError('');
        setImportPreview(null);

        try {
            const response = await window.axios.post(
                route('admin.quizzes.questions.import.preview', quiz.id),
                payload,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );

            setImportPreview({
                ...response.data,
                file,
                file_name: file.name,
                file_size: file.size,
            });
        } catch (error) {
            const message = error.response?.data?.message
                || error.response?.data?.errors?.import_file?.[0]
                || 'Gagal membaca file import. Pastikan format dan header template benar.';
            setImportError(message);
        } finally {
            setImportProcessing(false);
            input.value = '';
        }
    };

    const handleImportQuestions = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const input = event.target;
        setShowImportDialog(false);

        const importNow = () => previewImportFile(file, input);

        if (hasUnsavedChanges) {
            input.value = '';
            requestUnsavedAction(importNow, {
                title: 'Preview Import Soal?',
                message: 'File akan dicek dulu sebelum disimpan. Simpan perubahan manual dulu jika masih diperlukan.',
                confirmLabel: 'Cek File',
            });
            return;
        }

        importNow();
    };

    const handleConfirmImport = () => {
        if (!importPreview?.file || importPreview.valid_count <= 0) return;

        const payload = new FormData();
        payload.append('import_file', importPreview.file);
        setImportProcessing(true);
        setImportError('');

        router.post(route('admin.quizzes.questions.import', quiz.id), payload, {
            forceFormData: true,
            preserveScroll: true,
            preserveState: 'errors',
            onSuccess: () => {
                setImportPreview(null);
                setImportError('');
            },
            onError: (importErrors) => setImportError(importErrors.import_file || 'Impor soal gagal. Coba lagi.'),
            onFinish: () => setImportProcessing(false),
        });
    };




    const totalPoints = editorQuestions.reduce(
        (total, question) => total + Math.max(1, Number(question.points || 1)),
        0,
    );
    const renderEditor = () => {
        const qType = activeQ.type || 'multiple_choice';

        return (
            <UnifiedQuestionEditorCanvas
                questionNumber={activeIndex + 1}
                title={`Editor Soal Q${activeIndex + 1}`}
                subtitle={`${activeQ.points || 1} poin · ${TYPE_LABELS[qType] || qType}`}
                speechText={activeQ.question_reading || activeQ.question_text}
                canDelete={canRemoveQuestion && Number(activeQ.attempts_count || 0) === 0}
                onDuplicate={() => duplicateQuestion(activeIndex)}
                onDelete={() => removeQuestion(activeIndex)}
                extraActions={
                    <div className="flex flex-wrap items-center gap-2">
                        {questionErrors[activeIndex] && (
                            <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-black uppercase text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300">Belum lengkap</span>
                        )}
                        <select
                            value={qType}
                            onChange={(e) => changeQuestionType(activeIndex, e.target.value)}
                            className="rounded-xl border border-gray-200 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 focus:outline-none cursor-pointer dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        >
                            {QUESTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                        <label className="flex items-center gap-1.5">
                            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                <span>Poin</span>
                                <TooltipHelp text="Bobot poin nilai yang didapatkan siswa jika menjawab soal ini dengan benar." />
                            </span>
                            <input
                                type="number"
                                min="1"
                                max="1000"
                                value={activeQ.points || 1}
                                onChange={(event) => updateQuestion(activeIndex, 'points', Number(event.target.value))}
                                className="h-8 w-16 rounded-xl border border-gray-200 bg-white px-2 text-xs font-black text-gray-800 outline-none focus:border-emerald-400 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                            />
                        </label>
                    </div>
                }
            >
                    {errors.questions && (
                        <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm font-bold text-brand-700 dark:border-brand-900/50 dark:bg-brand-900/20 dark:text-brand-300">
                            {errors.questions}
                        </div>
                    )}
                    {/* ─── Listening: Audio URL ─── */}
                    {qType === 'listening' && (
                        <AudioAttachmentField
                            audioUrl={activeQ.audio_url || ''}
                            onChange={(url) => updateQuestion(activeIndex, 'audio_url', url)}
                        />
                    )}

                    {/* ─── Question Text ─── */}
                    <div>
                        <QuizField
                            label={qType === 'listening' ? 'Question After Listening' : qType === 'fill_blank' ? 'Sentence (use ___ for blank)' : 'Question Text'}
                            required
                            error={errors[`questions.${activeIndex}.question_text`] || (showValidation && !activeQ.question_text?.trim() ? 'Pertanyaan wajib diisi.' : null)}
                            tooltip={qType === 'fill_blank' ? 'Tuliskan kalimat soal dan gunakan tanda ___ untuk bagian kosong yang harus diisi siswa.' : 'Pertanyaan atau kalimat pokok soal yang akan dijawab peserta kuis.'}
                            labelClassName="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500"
                        >
                            <div className="relative">
                                <textarea
                                    value={activeQ.question_text}
                                    onChange={(e) => updateQuestion(activeIndex, 'question_text', e.target.value)}
                                    placeholder={
                                        qType === 'fill_blank'
                                            ? 'Contoh: 彼は___に行きました。'
                                            : qType === 'listening'
                                            ? 'Contoh: 音声で言っていることは何ですか？'
                                            : 'Contoh: Pilih cara baca yang benar untuk 経済'
                                    }
                                    lang="ja"
                                    className={`w-full min-h-[100px] rounded-xl border p-4 text-base font-japanese font-medium outline-none transition-all resize-none ${
                                        (errors[`questions.${activeIndex}.question_text`] || (showValidation && !activeQ.question_text?.trim()))
                                            ? 'border-rose-400 bg-rose-50/40 text-rose-900 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 dark:bg-rose-950/20 dark:text-rose-200'
                                            : 'border-transparent bg-gray-50 text-gray-900 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 dark:bg-gray-800/50 dark:text-white dark:focus:border-emerald-500 dark:focus:bg-gray-950'
                                    }`}
                                />
                            </div>
                        </QuizField>
                        <div className="mt-3">
                            <QuestionHighlightField text={activeQ.question_text} value={activeQ.highlight_text} onChange={(value) => updateQuestion(activeIndex, 'highlight_text', value)} error={errors[`questions.${activeIndex}.highlight_text`]} />
                        </div>
                        <QuestionReadingField
                            value={activeQ.question_reading}
                            showReading={activeQ.show_question_reading ?? false}
                            onReadingChange={(value) => updateQuestion(activeIndex, 'question_reading', value)}
                            onVisibilityChange={(value) => updateQuestion(activeIndex, 'show_question_reading', value)}
                            error={errors[`questions.${activeIndex}.show_question_reading`] || errors[`questions.${activeIndex}.question_reading`]}
                        />
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {qType !== 'listening' && (
                                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5 dark:border-amber-900/60 dark:bg-amber-950/20">
                                    <span className="min-w-0">
                                        <span className="block text-xs font-black text-gray-900 dark:text-white">
                                            Tipe 1: Soal Cara Baca (Nonaktifkan Audio)
                                        </span>
                                        <span className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                                            Sembunyikan speaker & TTS sebelum siswa menjawab.
                                        </span>
                                    </span>
                                    <input
                                        type="checkbox"
                                        checked={activeQ.stage === 'word_to_reading'}
                                        onChange={(e) => updateQuestion(activeIndex, 'stage', e.target.checked ? 'word_to_reading' : null)}
                                        className="h-4 w-4 shrink-0 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                                    />
                                </label>
                            )}
                            <label className={`flex items-center justify-between gap-3 rounded-xl border border-violet-200/80 bg-violet-50/50 px-3.5 py-2.5 dark:border-violet-900/60 dark:bg-violet-950/20 ${qType === 'listening' ? 'sm:col-span-2' : ''}`}>
                                <span className="min-w-0">
                                    <span className="block text-xs font-black text-gray-900 dark:text-white">
                                        Kelompok Soal Moji-Goi
                                    </span>
                                    <span className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                                        {activeQ.matched_card
                                            ? `Otomatis mengikuti kartu ${activeQ.matched_card.content_type === 'kanji' ? 'Kanji' : 'Kotoba'}: ${activeQ.matched_card.word}`
                                            : 'Fallback grup jika soal belum cocok ke kartu materi hari ini.'}
                                    </span>
                                </span>
                                <select
                                    value={activeQ.content_type || ''}
                                    onChange={(e) => updateQuestion(activeIndex, 'content_type', e.target.value || null)}
                                    className="h-9 rounded-lg border border-violet-200 bg-white px-2.5 text-xs font-black text-gray-900 dark:border-violet-800 dark:bg-gray-900 dark:text-white"
                                >
                                    <option value="">Otomatis (Ikuti Kartu)</option>
                                    <option value="kanji">Kanji (漢字)</option>
                                    <option value="kosakata">Kotoba (言葉)</option>
                                </select>
                            </label>
                            {allDayFlashcards.length > 0 && (
                                <label className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 sm:col-span-2 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                                    <span className="min-w-0">
                                        <span className="block text-xs font-black text-gray-900 dark:text-white">
                                            Tautan Kartu Sesi Selang-Seling (Opsional)
                                        </span>
                                        <span className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                                            {activeQ.matched_card
                                                ? `Saat ini terpetakan ke kartu "${activeQ.matched_card.word}" (${activeQ.matched_card.content_type === 'kanji' ? 'Sesi Kanji' : 'Sesi Kotoba'}).`
                                                : 'Biarkan otomatis untuk mencocokkan kata dari teks soal, atau pilih kartu secara manual.'}
                                        </span>
                                    </span>
                                    <select
                                        value={(() => {
                                            if (!activeQ.source_id) return '';
                                            if (activeQ.source_type === 'flashcard') return String(activeQ.source_id);
                                            if (activeQ.source_type === 'vocabulary') {
                                                const match = allDayFlashcards.find((c) => Number(c.vocabulary_id) === Number(activeQ.source_id));
                                                return match ? String(match.id) : '';
                                            }
                                            return '';
                                        })()}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            const nextQuestions = data.questions.map((item, idx) => {
                                                if (idx !== activeIndex) return item;
                                                if (!val) {
                                                    return { ...item, source_type: null, source_id: null, generation_mode: null, matched_card: null };
                                                }
                                                const picked = allDayFlashcards.find((c) => String(c.id) === val);
                                                const pickedType = picked?.vocabulary?.content_type === 'kanji' ? 'kanji' : 'kosakata';
                                                return {
                                                    ...item,
                                                    source_type: 'flashcard',
                                                    source_id: Number(val),
                                                    generation_mode: null,
                                                    content_type: pickedType,
                                                    matched_card: picked
                                                        ? { word: picked.front_text, content_type: pickedType }
                                                        : null,
                                                };
                                            });
                                            setData('questions', nextQuestions);
                                        }}
                                        className="h-9 max-w-[220px] rounded-lg border border-emerald-200 bg-white px-2.5 text-xs font-black text-gray-900 dark:border-emerald-800 dark:bg-gray-900 dark:text-white"
                                    >
                                        <option value="">Otomatis (Cocokkan Kata)</option>
                                        {allDayFlashcards.map((card) => (
                                            <option key={card.id} value={card.id}>
                                                {card.vocabulary?.content_type === 'kanji' ? '[Kanji]' : '[Kotoba]'} {card.front_text} — {card.back_text}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                        </div>
                    </div>

                    {/* ─── Multiple Choice: Options Grid ─── */}
                    {qType === 'multiple_choice' && (
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                                    <span>Pilihan Jawaban</span>
                                    <span className="text-rose-500 font-black">*</span>
                                    <TooltipHelp text="Opsi pilihan jawaban kuis. Klik lingkaran centang di sisi kanan salah satu opsi untuk menetapkannya sebagai kunci jawaban benar." />
                                </span>
                            </div>
                            {showValidation && (
                                (!activeQ.correct_answer || !activeQ.options?.includes(activeQ.correct_answer)) ? (
                                    <p className="mb-2 text-xs font-bold text-rose-500">
                                        {!activeQ.correct_answer ? 'Pilih salah satu opsi sebagai kunci jawaban benar.' : 'Jawaban benar harus sama dengan salah satu opsi.'}
                                    </p>
                                ) : activeQ.options?.filter((o) => o?.trim()).length < 2 ? (
                                    <p className="mb-2 text-xs font-bold text-rose-500">
                                        Minimal 2 pilihan jawaban harus diisi.
                                    </p>
                                ) : null
                            )}
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {(activeQ.options || ['', '', '', '']).map((opt, optIdx) => (
                                    <OptionEditorRow
                                        key={optIdx}
                                        index={optIdx}
                                        label={optLabels[optIdx]}
                                        value={opt}
                                        reading={activeQ.option_readings?.[optIdx] || ''}
                                        isCorrect={Boolean(activeQ.correct_answer && activeQ.correct_answer === opt && opt.trim() !== '')}
                                        showReading={true}
                                        onTextChange={(val) => updateOption(activeIndex, optIdx, val)}
                                        onReadingChange={(val) => updateOptionReading(activeIndex, optIdx, val)}
                                        onSelectCorrect={() => setCorrectAnswer(activeIndex, opt)}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ─── Fill in Blank: Answer Input ─── */}
                    {qType === 'fill_blank' && (
                        <div className="space-y-4">
                            <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 dark:bg-purple-900/20 dark:border-purple-900/40">
                                <p className="text-[10px] font-black text-purple-500 uppercase tracking-widest mb-3">Preview Soal</p>
                                <p className="text-lg font-bold text-gray-900 dark:text-white leading-relaxed">
                                    {activeQ.question_text
                                        ? activeQ.question_text.split('___').map((part, i, arr) => (
                                            <React.Fragment key={i}>
                                                {part}
                                                {i < arr.length - 1 && (
                                                    <span className="inline-block mx-1 px-4 py-1 bg-white dark:bg-gray-950 border-2 border-dashed border-purple-400 dark:border-purple-700 rounded-lg text-purple-600 dark:text-purple-300 font-black text-sm">
                                                        {activeQ.correct_answer || '?'}
                                                    </span>
                                                )}
                                            </React.Fragment>
                                        ))
                                        : <span className="text-gray-300">Tulis kalimat dengan ___ ...</span>
                                    }
                                </p>
                            </div>
                            <div>
                                <QuizField
                                    label="Jawaban Benar (isi dari blank)"
                                    required
                                    error={errors[`questions.${activeIndex}.correct_answer`] || (showValidation && !activeQ.correct_answer?.trim() ? 'Jawaban benar wajib diisi.' : null)}
                                    tooltip="Kata atau frasa yang benar untuk mengisi bagian kalimat yang kosong (___)."
                                    labelClassName="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400"
                                >
                                    <input
                                        type="text"
                                        value={activeQ.correct_answer}
                                        onChange={(e) => updateQuestion(activeIndex, 'correct_answer', e.target.value)}
                                        placeholder="Contoh: 学校"
                                        className={`w-full h-14 rounded-xl px-4 text-lg font-bold focus:outline-none focus:ring-4 ${
                                            (errors[`questions.${activeIndex}.correct_answer`] || (showValidation && !activeQ.correct_answer?.trim()))
                                                ? 'border-2 border-rose-400 bg-rose-50/40 text-rose-900 focus:border-rose-500 focus:ring-rose-500/20'
                                                : 'border-2 border-purple-300 dark:border-purple-800 bg-white dark:bg-gray-950 text-purple-900 dark:text-purple-200 focus:border-purple-500 focus:ring-purple-500/20'
                                        }`}
                                    />
                                </QuizField>
                                <input
                                    type="text"
                                    value={activeQ.correct_answer_reading || ''}
                                    onChange={(e) => updateQuestion(activeIndex, 'correct_answer_reading', e.target.value)}
                                    placeholder="Cara baca kana (opsional)"
                                    className="mt-2 h-11 w-full rounded-xl border border-sky-100 bg-sky-50/60 px-4 text-sm font-medium text-sky-900 outline-none focus:border-sky-300 dark:border-sky-900/40 dark:bg-sky-950/20 dark:text-sky-200"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                    <span>Hint (Opsional)</span>
                                    <TooltipHelp text="Petunjuk membaca atau arti tambahan yang dapat dilihat siswa saat mengerjakan latihan." />
                                </label>
                                <input
                                    type="text"
                                    value={(activeQ.options && activeQ.options[0]) || ''}
                                    onChange={(e) => {
                                        const updated = [...data.questions];
                                        updated[activeIndex] = { ...updated[activeIndex], options: [e.target.value] };
                                        setData('questions', updated);
                                    }}
                                    placeholder="e.g. がっこう (petunjuk membaca)"
                                    className="w-full h-12 rounded-xl border border-transparent bg-gray-50 px-4 text-sm font-medium text-gray-600 outline-none focus:border-gray-300 focus:bg-white focus:ring-4 focus:ring-gray-500/10 dark:bg-gray-800/50 dark:text-gray-300 dark:focus:border-gray-600 dark:focus:bg-gray-950"
                                />
                            </div>
                        </div>
                    )}

                    {/* ─── Listening: Answer (same as MC or direct) ─── */}
                    {qType === 'listening' && (
                        <div className="space-y-4">
                            <div>
                                <QuizField
                                    label="Jawaban Benar"
                                    required
                                    error={errors[`questions.${activeIndex}.correct_answer`] || (showValidation && !activeQ.correct_answer?.trim() ? 'Jawaban benar wajib diisi.' : null)}
                                    tooltip="Kata atau frasa yang benar sesuai audio yang didengarkan siswa."
                                    labelClassName="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400"
                                >
                                    <input
                                        type="text"
                                        value={activeQ.correct_answer}
                                        onChange={(e) => updateQuestion(activeIndex, 'correct_answer', e.target.value)}
                                        placeholder="Contoh: 天気予報"
                                        className={`w-full h-14 rounded-xl px-4 text-lg font-bold focus:outline-none focus:ring-4 ${
                                            (errors[`questions.${activeIndex}.correct_answer`] || (showValidation && !activeQ.correct_answer?.trim()))
                                                ? 'border-2 border-rose-400 bg-rose-50/40 text-rose-900 focus:border-rose-500 focus:ring-rose-500/20'
                                                : 'border-2 border-emerald-300 dark:border-emerald-800 bg-white dark:bg-gray-950 text-emerald-900 dark:text-emerald-200 focus:border-emerald-500 focus:ring-emerald-500/20'
                                        }`}
                                    />
                                </QuizField>
                            </div>
                            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                                <HelpOutlineIcon className="text-emerald-500" sx={{ fontSize: 18 }} />
                                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Siswa akan mendengarkan audio, lalu mengetikkan jawaban. Cocok untuk latihan <strong>dictation</strong> atau <strong>comprehension</strong>.</p>
                            </div>
                        </div>
                    )}

                    {/* ─── Explanation (all types) ─── */}
                    <div>
                        <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            <span>Explanation for Correct Answer</span>
                            <TooltipHelp text="Penjelasan materi yang muncul setelah siswa menjawab, menerangkan alasan jawaban tersebut benar atau salah." />
                        </label>
                        <textarea
                            value={activeQ.explanation || ''}
                            onChange={(e) => updateQuestion(activeIndex, 'explanation', e.target.value)}
                            placeholder="Contoh: 経済 (keizai) berarti ekonomi."
                            className="w-full min-h-[80px] rounded-xl border border-transparent bg-gray-50 p-4 text-sm font-medium text-gray-500 outline-none transition-all resize-none focus:border-brand-100 focus:bg-white focus:ring-4 focus:ring-focus/10 dark:bg-gray-800/50 dark:text-gray-300 dark:focus:border-brand-900/30 dark:focus:bg-gray-950"
                        />
                        <input
                            type="text"
                            value={activeQ.explanation_reading || ''}
                            onChange={(e) => updateQuestion(activeIndex, 'explanation_reading', e.target.value)}
                            placeholder="Cara baca kana untuk teks Jepang pada pembahasan (opsional)"
                            className="mt-2 h-11 w-full rounded-xl border border-sky-100 bg-sky-50/60 px-4 text-sm font-medium text-sky-900 outline-none focus:border-sky-300 dark:border-sky-900/40 dark:bg-sky-950/20 dark:text-sky-200"
                        />
                </div>
            </UnifiedQuestionEditorCanvas>
        );
    };
    const renderSettings = () => (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 space-y-6">
                <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2"><SettingsIcon sx={{ fontSize: 20 }} className="text-brand-700" /> Pengaturan Kuis</h2>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                            <TimerOutlinedIcon sx={{ fontSize: 12 }} />
                            <span>Batas Waktu (Menit)</span>
                            <TooltipHelp text="Alokasi batas waktu pengerjaan kuis dalam menit (maksimal 1440 menit / 24 jam). Kosongkan untuk tanpa batas waktu." />
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="1440"
                            value={data.time_limit ?? ''}
                            onChange={(e) => setData('time_limit', e.target.value)}
                            className="w-full h-12 rounded-xl border border-transparent bg-gray-50 px-4 text-sm font-bold text-gray-900 outline-none focus:border-brand-100 focus:bg-white focus:ring-4 focus:ring-focus/10 dark:bg-gray-800/50 dark:text-white dark:focus:border-brand-900/30 dark:focus:bg-gray-950"
                            placeholder="Kosong = tanpa batas"
                        />
                        {errors.time_limit && <p className="mt-1 text-[10px] font-bold text-red-600">{errors.time_limit}</p>}
                    </div>
                    <div>
                        <label className="mb-2 flex items-center gap-1.5 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                            <TrendingUpIcon sx={{ fontSize: 12 }} />
                            <span>Nilai Lulus (%)</span>
                            <span className="text-rose-500 font-black">*</span>
                            <TooltipHelp text="Persentase skor minimal yang harus diraih siswa untuk dinyatakan lulus kuis ini." />
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="100"
                            value={data.passing_score ?? 70}
                            onChange={(e) => setData('passing_score', e.target.value)}
                            className="w-full h-12 rounded-xl border border-transparent bg-gray-50 px-4 text-sm font-bold text-gray-900 outline-none focus:border-brand-100 focus:bg-white focus:ring-4 focus:ring-focus/10 dark:bg-gray-800/50 dark:text-white dark:focus:border-brand-900/30 dark:focus:bg-gray-950"
                            placeholder="Default 70"
                        />
                        {errors.passing_score && <p className="mt-1 text-[10px] font-bold text-red-600">{errors.passing_score}</p>}
                    </div>
                </div>

                <div className="border-t border-gray-100 dark:border-gray-800 pt-6 space-y-5">
                    <div className="flex items-center gap-2">
                        <ShuffleIcon className="text-brand-600 dark:text-brand-400" sx={{ fontSize: 18 }} />
                        <h3 className="text-xs font-black uppercase tracking-widest text-gray-700 dark:text-gray-200">
                            Pengaturan Lanjutan Kuis
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 transition hover:border-brand-300 dark:border-gray-700 dark:bg-gray-800/50">
                            <span className="min-w-0">
                                <span className="block text-xs font-black text-gray-900 dark:text-white">Acak Urutan Soal</span>
                                <span className="block text-[11px] font-medium text-gray-500 dark:text-gray-400">Urutan soal diacak tiap sesi siswa.</span>
                            </span>
                            <input
                                type="checkbox"
                                checked={Boolean(data.shuffle_questions)}
                                onChange={(e) => setData('shuffle_questions', e.target.checked)}
                                className="h-5 w-5 shrink-0 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                            />
                        </label>

                        <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 transition hover:border-brand-300 dark:border-gray-700 dark:bg-gray-800/50">
                            <span className="min-w-0">
                                <span className="block text-xs font-black text-gray-900 dark:text-white">Acak Urutan Opsi</span>
                                <span className="block text-[11px] font-medium text-gray-500 dark:text-gray-400">Opsi pilihan ganda diacak bersama furigana.</span>
                            </span>
                            <input
                                type="checkbox"
                                checked={Boolean(data.shuffle_options)}
                                onChange={(e) => setData('shuffle_options', e.target.checked)}
                                className="h-5 w-5 shrink-0 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                            />
                        </label>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                <span>Batas Percobaan</span>
                                <TooltipHelp text="Jumlah maksimal pengerjaan kuis yang diperbolehkan per siswa. Kosongkan jika tanpa batas." />
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="100"
                                value={data.max_attempts ?? ''}
                                onChange={(e) => setData('max_attempts', e.target.value)}
                                className="w-full h-12 rounded-xl border border-transparent bg-gray-50 px-4 text-sm font-bold text-gray-900 outline-none focus:border-brand-100 focus:bg-white focus:ring-4 focus:ring-focus/10 dark:bg-gray-800/50 dark:text-white dark:focus:border-brand-900/30 dark:focus:bg-gray-950"
                                placeholder="Kosong = tanpa batas"
                            />
                            {errors.max_attempts && <p className="mt-1 text-[10px] font-bold text-red-600">{errors.max_attempts}</p>}
                        </div>

                        <div>
                            <label className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                <span>Tampilan Pembahasan</span>
                                <TooltipHelp text="Atur kapan penjelasan soal ditampilkan kepada siswa." />
                            </label>
                            <select
                                value={data.explanation_display || 'after_answer'}
                                onChange={(e) => setData('explanation_display', e.target.value)}
                                className="w-full h-12 rounded-xl border border-transparent bg-gray-50 px-4 text-sm font-bold text-gray-900 outline-none focus:border-brand-100 focus:bg-white focus:ring-4 focus:ring-focus/10 dark:bg-gray-800/50 dark:text-white dark:focus:border-brand-900/30 dark:focus:bg-gray-950"
                            >
                                <option value="after_answer">Langsung setelah jawab</option>
                                <option value="after_finish">Setelah kuis selesai</option>
                                <option value="never">Jangan tampilkan</option>
                            </select>
                            {errors.explanation_display && <p className="mt-1 text-[10px] font-bold text-red-600">{errors.explanation_display}</p>}
                        </div>
                    </div>
                </div>

                <div className="border-t border-gray-100 pt-6 dark:border-gray-800">
                    <div className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Lokasi latihan</p>
                        <p className="mt-1 text-sm font-black text-gray-900 dark:text-white">Week {quiz?.module?.week_number || '-'} - {quiz?.module?.title || 'Modul'}</p>
                        <p className="mt-1 text-xs font-bold text-gray-500 dark:text-gray-400">Hari {quiz?.day?.day_number || '-'} - {quiz?.day?.title || 'Day'}</p>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${quiz?.status === 'published' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'}`}>
                                {quiz?.status === 'published' ? 'Published' : 'Draft'}
                            </span>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={toggleQuizStatus}
                                    disabled={quiz?.status !== 'published' && editorQuestions.length === 0}
                                    title={quiz?.status !== 'published' && editorQuestions.length === 0 ? 'Tambahkan minimal 1 soal sebelum menerbitkan kuis.' : undefined}
                                    className="h-10 rounded-xl border border-gray-200 px-4 text-xs font-black text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                >
                                    {quiz?.status === 'published' ? 'Ubah ke Draft' : 'Publish Kuis'}
                                </button>
                                <button type="button" onClick={deleteQuiz} className="h-10 rounded-xl border border-red-200 px-4 text-xs font-black text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/20">
                                    Hapus Kuis
                                </button>
                            </div>
                        </div>
                        {quiz?.status !== 'published' && editorQuestions.length === 0 && (
                            <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                Tambahkan minimal 1 soal valid dan simpan sebelum kuis dapat dipublikasikan.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
    const renderAnalysis = () => {
        const qCount = editorQuestions.length;
        const mcCount = editorQuestions.filter(q => (q.type || 'multiple_choice') === 'multiple_choice').length;
        const fillCount = editorQuestions.filter(q => q.type === 'fill_blank').length;
        const listenCount = editorQuestions.filter(q => q.type === 'listening').length;
        const filledCount = editorQuestions.filter((question) => !getQuestionError(question)).length;

        const normalizedCards = normalizePreviewFlashcards(allDayFlashcards);
        const cardCoverage = normalizedCards.map((card) => {
            const linked = editorQuestions.filter((q) => matchQuestionToCard(q, normalizedCards)?.id === card.id);
            const hasType1 = linked.some((q) => q.stage === 'word_to_reading' || q.generation_mode === 'word_to_reading');
            const hasType2 = linked.some((q) => q.stage !== 'word_to_reading' && q.stage !== 'sentence_kanji' && q.generation_mode !== 'word_to_reading');
            const hasType3 = Boolean(
                card.reading
                && card.example_sentence
                && card.front_text
                && String(card.example_sentence).includes(String(card.front_text)),
            );
            return {
                card,
                linkedCount: linked.length,
                hasType1,
                hasType2,
                hasType3,
            };
        });

        const kanjiCards = cardCoverage.filter((item) => item.card.content_type === 'kanji');
        const kotobaCards = cardCoverage.filter((item) => item.card.content_type !== 'kanji');
        const kanjiQuestionsCount = editorQuestions.filter((q) => {
            const matched = matchQuestionToCard(q, normalizedCards);
            return (matched?.content_type || q.content_type) === 'kanji';
        }).length;
        const kotobaQuestionsCount = qCount - kanjiQuestionsCount;
        const unlinkedCount = editorQuestions.filter((q) => !matchQuestionToCard(q, normalizedCards)).length;

        return (
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                        { label: 'Total Soal', value: qCount, color: 'text-brand-700' },
                        { label: 'Kanji / Kotoba', value: `${kanjiQuestionsCount} / ${kotobaQuestionsCount}`, color: 'text-violet-600 dark:text-violet-400' },
                        { label: 'Kartu Kanji / Kotoba', value: `${kanjiCards.length} / ${kotobaCards.length}`, color: 'text-emerald-600' },
                        { label: 'Belum Tertaut Kartu', value: unlinkedCount, color: unlinkedCount > 0 ? 'text-amber-600' : 'text-gray-600 dark:text-gray-300' },
                    ].map((item, i) => (
                        <div key={i} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-5 text-center">
                            <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">{item.label}</p>
                            <p className={`text-2xl font-black ${item.color}`}>{item.value}</p>
                        </div>
                    ))}
                </div>

                {/* Completeness */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2"><BarChartIcon sx={{ fontSize: 18 }} className="text-brand-700" /> Kelengkapan Soal</h3>
                        <span className="text-xs font-bold text-gray-500 dark:text-gray-400">MC: {mcCount} · Fill: {fillCount} · Listening: {listenCount}</span>
                    </div>
                    <div className="w-full h-3 bg-gray-100 dark:bg-gray-800 rounded-full mb-3">
                        <div className="h-3 bg-brand-600 rounded-full transition-all" style={{ width: `${qCount > 0 ? (filledCount / qCount) * 100 : 0}%` }}></div>
                    </div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">{filledCount}/{qCount} soal terisi lengkap ({qCount > 0 ? Math.round((filledCount / qCount) * 100) : 0}%)</p>
                </div>

                {/* Per-Card Sesi Selang-Seling Coverage */}
                {cardCoverage.length > 0 && (
                    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                        <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-sm font-black text-gray-900 dark:text-white">Cakupan Kartu Sesi Selang-Seling (Tipe 1 / 2 / 3)</h3>
                                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                                    Tipe 1: Cara Baca · Tipe 2: Arti/Pilihan · Tipe 3: Contoh Kalimat Otomatis (butuh reading + front_text ada di example_sentence).
                                </p>
                            </div>
                            {cardCoverage.some((item) => !item.hasType1 && Boolean(item.card.reading)) && (
                                <button
                                    type="button"
                                    disabled={generatingTypeOneKey !== null}
                                    onClick={() => handleGenerateTypeOne(null)}
                                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-50"
                                >
                                    <AddIcon sx={{ fontSize: 16 }} />
                                    {generatingTypeOneKey === 'all' ? 'Membuat Tipe 1...' : 'Aktifkan Semua Tipe 1'}
                                </button>
                            )}
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[680px] text-sm">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-800/50 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                                        <th className="px-5 py-3 text-left">Kartu</th>
                                        <th className="px-4 py-3 text-center">Sesi</th>
                                        <th className="px-4 py-3 text-center">Soal Tertaut</th>
                                        <th className="px-4 py-3 text-center">Tipe 1</th>
                                        <th className="px-4 py-3 text-center">Tipe 2</th>
                                        <th className="px-4 py-3 text-center">Tipe 3</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cardCoverage.map(({ card, linkedCount, hasType1, hasType2, hasType3 }) => (
                                        <tr key={card.id} className="border-t border-gray-50 dark:border-gray-800">
                                            <td className="px-5 py-3 font-bold text-gray-900 dark:text-white">
                                                {card.front_text} <span className="font-normal text-xs text-gray-500">— {card.back_text}</span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${card.content_type === 'kanji' ? 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'}`}>
                                                    {card.content_type === 'kanji' ? 'Kanji' : 'Kotoba'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center font-bold">
                                                {linkedCount === 0
                                                    ? <span className="text-[10px] font-black text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded">0 soal</span>
                                                    : <span className="text-gray-700 dark:text-gray-300">{linkedCount}</span>}
                                            </td>
                                            <td className="px-4 py-3 text-center text-xs font-black">
                                                {hasType1 ? (
                                                    <span className="text-emerald-600 dark:text-emerald-400">✓</span>
                                                ) : card.reading ? (
                                                    <button
                                                        type="button"
                                                        disabled={generatingTypeOneKey !== null}
                                                        onClick={() => handleGenerateTypeOne(card.id)}
                                                        className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-black text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                                                    >
                                                        {generatingTypeOneKey === `card-${card.id}` ? '...' : '+ Tipe 1'}
                                                    </button>
                                                ) : (
                                                    <span className="text-[10px] font-semibold text-gray-400" title="Isi reading kartu untuk membuat soal Tipe 1">Reading kosong</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center text-xs font-black">{hasType2 ? '✓' : '—'}</td>
                                            <td className="px-4 py-3 text-center text-xs font-black">{hasType3 ? '✓' : '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Per-Question Analysis Table */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-gray-100 dark:border-gray-800">
                        <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2"><TrendingUpIcon sx={{ fontSize: 18 }} className="text-brand-700" /> Item Analysis</h3>
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">Analisis tiap soal: data akan terisi setelah ada percobaan siswa</p>
                    </div>
                    <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-sm">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-gray-800/50 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                                <th className="px-5 py-3 text-left">#</th>
                                <th className="px-5 py-3 text-left">Tipe</th>
                                <th className="px-5 py-3 text-left">Soal</th>
                                <th className="px-5 py-3 text-center">Persentase benar</th>
                                <th className="px-5 py-3 text-center">Benar / Attempt</th>
                                <th className="px-5 py-3 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {editorQuestions.map((q, i) => {
                                const isFilled = !getQuestionError(q);
                                const typeConf = TYPE_LABELS[q.type || 'multiple_choice'];
                                const typeColor = TYPE_COLORS[q.type || 'multiple_choice'];
                                return (
                                    <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50 dark:bg-gray-800/50">
                                        <td className="px-5 py-3 font-black text-gray-400 dark:text-gray-500">Q{i + 1}</td>
                                        <td className="px-5 py-3"><span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${typeColor}`}>{typeConf}</span></td>
                                        <td className="px-5 py-3 font-medium text-gray-700 dark:text-gray-300 truncate max-w-[200px]">{q.question_text || <span className="text-gray-300 italic">Kosong</span>}</td>
                                        <td className="px-5 py-3 text-center font-bold text-gray-600 dark:text-gray-300">
                                            {q.correct_rate === null || q.correct_rate === undefined ? '-' : `${q.correct_rate}%`}
                                        </td>
                                        <td className="px-5 py-3 text-center font-bold text-gray-600 dark:text-gray-300">
                                            {q.attempts_count ? `${q.correct_count}/${q.attempts_count}` : '-'}
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            {isFilled
                                                ? <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded">Siap</span>
                                                : <span className="text-[10px] font-black text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-0.5 rounded">Belum Lengkap</span>
                                            }
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    </div>
                </div>

                <div className="bg-brand-50 dark:bg-brand-900/20 border border-brand-200 rounded-2xl p-5 flex items-start gap-3">
                    <HelpOutlineIcon className="text-brand-500 shrink-0 mt-0.5" sx={{ fontSize: 18 }} />
                    <div>
                        <p className="text-sm font-bold text-brand-900 dark:text-emerald-300">Tentang Item Analysis</p>
                        <p className="text-xs text-brand-700 dark:text-brand-400 mt-1 leading-relaxed">
                            <strong>Persentase benar</strong>: Bagian jawaban yang benar, dari 0% sampai 100%.<br />
                            <strong>Benar / Attempt</strong>: Jumlah jawaban benar dibandingkan seluruh percobaan pada soal itu.
                        </p>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <UnifiedQuizBuilderShell
            open={open}
            isModal={isModal}
            title={quiz?.title || 'Editor Kuis Kosakata'}
            subtitle={`Minggu ${quiz?.module?.week_number || '-'} · Hari ${quiz?.day?.day_number || '-'} · ${quiz?.type || 'Kosakata'}`}
            categoryBadge="Kosakata Builder"
            status={quiz?.status || 'draft'}
            savedAt={recentlySuccessful ? 'Baru saja' : ''}
            saving={processing}
            hasUnsavedChanges={hasUnsavedChanges}
            onBack={showVocabularyGenerate ? undefined : () =>
                requestUnsavedAction(() => {
                    if (onClose) {
                        onClose();
                    } else {
                        router.visit(builderReturnUrl);
                    }
                }, {
                    title: 'Keluar dari Builder?',
                    message: 'Perubahan terakhir belum dipublish. Keluar sekarang?',
                })
            }
            onSave={handleSave}
            onToggleStatus={toggleQuizStatus}
            publishDisabled={editorQuestions.length === 0}
            publishDisabledReason="Tambahkan minimal 1 soal sebelum menerbitkan kuis."
            onPreview={openStudentPreview}
            onImport={() => setShowImportDialog(true)}
            importLabel={importProcessing ? 'Memeriksa Soal...' : 'Impor Soal'}
            extraActions={
                activeTab === 'questions' && (
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setShowAddMenu((value) => !value)}
                            className="flex h-9 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-black text-gray-700 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        >
                            <AddIcon sx={{ fontSize: 16 }} />
                            <span>Tambah Soal</span>
                        </button>
                        {showAddMenu && (
                            <div className="absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-2xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900">
                                <p className="px-3 pb-2 pt-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                                    Tambah soal
                                </p>
                                {QUESTION_TYPES.map((type) => (
                                    <button
                                        type="button"
                                        key={type.value}
                                        onClick={() => {
                                            addQuestion(type.value);
                                            setShowAddMenu(false);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                                    >
                                        <AddIcon sx={{ fontSize: 15 }} />
                                        {type.label}
                                    </button>
                                ))}
                                <div className="my-2 border-t border-gray-100 dark:border-gray-800" />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAddMenu(false);
                                        setShowVocabularyGenerate(true);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                                >
                                    <ShuffleIcon sx={{ fontSize: 15 }} />
                                    Generator Soal
                                </button>
                                <div className="my-2 border-t border-gray-100 dark:border-gray-800" />
                                <a
                                    href={route('admin.quizzes.questions.template', {
                                        quiz: quiz.id,
                                        format: 'xlsx',
                                    })}
                                    onClick={() => setShowAddMenu(false)}
                                    className="block rounded-xl px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                                >
                                    Unduh Template Excel
                                </a>
                                <a
                                    href={route('admin.quizzes.questions.template', {
                                        quiz: quiz.id,
                                        format: 'csv',
                                    })}
                                    onClick={() => setShowAddMenu(false)}
                                    className="block rounded-xl px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                                >
                                    Unduh Template CSV
                                </a>
                            </div>
                        )}
                    </div>
                )
            }
            tabs={[
                {
                    id: 'questions',
                    label: 'Soal Kuis',
                    icon: FormatListBulletedIcon,
                    count: data.questions.length,
                },
                {
                    id: 'flashcards',
                    label: 'Materi Repetisi',
                    icon: StyleOutlinedIcon,
                    count: flashcardSets.reduce((total, set) => total + (set.flashcards?.length || 0), 0),
                },
                {
                    id: 'handwriting',
                    label: 'Handwriting',
                    icon: DrawOutlinedIcon,
                },
                {
                    id: 'settings',
                    label: 'Pengaturan',
                    icon: SettingsIcon,
                },
                {
                    id: 'analysis',
                    label: 'Analisis',
                    icon: AssessmentIcon,
                },
            ]}
            activeTab={activeTab}
            onTabChange={(newTab) => {
                const leavesQuestionForm =
                    ['questions', 'settings', 'analysis'].includes(activeTab) &&
                    ['flashcards', 'handwriting'].includes(newTab);
                if (leavesQuestionForm) {
                    requestUnsavedAction(() => setActiveTab(newTab), {
                        title: `Buka ${newTab}?`,
                        message: 'Simpan perubahan soal terlebih dahulu agar tidak hilang.',
                        confirmLabel: 'Lanjutkan',
                    });
                    return;
                }
                setActiveTab(newTab);
            }}
            unstyled={true}
            extraModals={
                <>
                    <input
                        ref={importInputRef}
                        type="file"
                        accept=".csv,.txt,.xlsx"
                        className="sr-only"
                        onChange={handleImportQuestions}
                    />
                    {showImportDialog && (
                        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm">
                            <div role="dialog" aria-modal="true" aria-label="Impor Soal Kuis" className="w-full max-w-lg rounded-3xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-600">Impor Massal</p>
                                        <h2 className="mt-1 text-lg font-black text-gray-900 dark:text-white">Impor Soal dari CSV / Excel</h2>
                                        <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                                            Unggah file template (.xlsx atau .csv) untuk mengecek pratinjau sebelum soal disimpan ke kuis ini.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowImportDialog(false)}
                                        className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-black text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    >
                                        Tutup
                                    </button>
                                </div>
                                <div className="mt-5 rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/40 p-5 text-center dark:border-emerald-800 dark:bg-emerald-950/20">
                                    <UploadFileIcon className="mx-auto text-emerald-600" sx={{ fontSize: 32 }} />
                                    <p className="mt-2 text-xs font-bold text-gray-700 dark:text-gray-200">
                                        Pilih file soal (.xlsx, .csv, atau .txt)
                                    </p>
                                    <button
                                        type="button"
                                        disabled={importProcessing}
                                        onClick={() => importInputRef.current?.click()}
                                        className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                        <UploadFileIcon sx={{ fontSize: 16 }} />
                                        {importProcessing ? 'Memeriksa File...' : 'Pilih File CSV / Excel'}
                                    </button>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 text-xs dark:border-gray-800">
                                    <span className="font-bold text-gray-500 dark:text-gray-400">Belum punya formatnya?</span>
                                    <div className="flex flex-wrap gap-2">
                                        <a
                                            href={route('admin.quizzes.questions.template', { quiz: quiz.id, format: 'xlsx' })}
                                            className="rounded-lg border border-gray-200 px-3 py-1.5 font-black text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                        >
                                            Template Excel (.xlsx)
                                        </a>
                                        <a
                                            href={route('admin.quizzes.questions.template', { quiz: quiz.id, format: 'csv' })}
                                            className="rounded-lg border border-gray-200 px-3 py-1.5 font-black text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                        >
                                            Template CSV (.csv)
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <KosakataQuizPreviewDialog
                        open={showStudentPreview}
                        onClose={() => setShowStudentPreview(false)}
                        day={quiz?.day}
                        quiz={{
                            id: quiz?.id || 'draft-preview',
                            title: quiz?.title || 'Kuis Kosakata',
                            time_limit: data.time_limit,
                            passing_score: data.passing_score,
                            shuffle_questions: Boolean(data.shuffle_questions),
                            shuffle_options: Boolean(data.shuffle_options),
                            explanation_display: data.explanation_display || 'after_answer',
                            handwriting_enabled: quiz?.handwriting_enabled ?? quiz?.day?.handwriting_enabled ?? true,
                            handwriting_mode: quiz?.handwriting_mode || quiz?.day?.handwriting_mode || 'guided_then_blank',
                        }}
                        questions={data.questions}
                        flashcards={allDayFlashcards}
                    />
                    <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
                </>
            }
        >
            <Head title="Editor Kuis & Repetisi - TOKU-UP" />
            <div className="space-y-6">
                {importError && !importPreview && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{importError}</p>}
                {statusError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{statusError}</p>}
                {activeTab === 'questions' ? (
                    <div className="grid gap-6 lg:grid-cols-12 items-start">
                        {/* Kolom Kiri: Sidebar Navigator (4 cols) */}
                        <div className="lg:col-span-4 rounded-2xl border border-gray-200 bg-white p-3 shadow-xs dark:border-gray-800 dark:bg-gray-900">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5 px-1 dark:border-gray-800">
                                <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Daftar Soal ({editorQuestions.length})
                                </span>
                                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                    Total Poin: {totalPoints}
                                </span>
                            </div>
                            <div className="mt-2.5 flex flex-wrap gap-1 px-1">
                                {[
                                    { id: 'all', label: 'Semua' },
                                    { id: 'kanji', label: 'Kanji' },
                                    { id: 'kotoba', label: 'Kotoba' },
                                    { id: 'unlinked', label: 'Belum Tertaut' },
                                ].map((pill) => (
                                    <button
                                        key={pill.id}
                                        type="button"
                                        onClick={() => setSidebarFilter(pill.id)}
                                        className={`rounded-md px-2 py-1 text-[10px] font-black transition ${
                                            sidebarFilter === pill.id
                                                ? 'bg-brand-600 text-white'
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                                        }`}
                                    >
                                        {pill.label}
                                    </button>
                                ))}
                            </div>
                            <div className="mt-3 max-h-[640px] space-y-2 overflow-y-auto pr-1">
                                {data.questions.map((q, i) => {
                                    const resolvedFocus = q.matched_card?.content_type || q.content_type || null;
                                    const isUnlinked = !q.matched_card;
                                    if (sidebarFilter === 'kanji' && resolvedFocus !== 'kanji') return null;
                                    if (sidebarFilter === 'kotoba' && resolvedFocus === 'kanji') return null;
                                    if (sidebarFilter === 'unlinked' && !isUnlinked) return null;

                                    const tLabel = TYPE_LABELS[q.type || 'multiple_choice'];
                                    const stageBadge = (q.stage === 'word_to_reading' || q.generation_mode === 'word_to_reading')
                                        ? 'Tipe 1 (Cara Baca)'
                                        : (q.stage === 'sentence_kanji' ? 'Tipe 3 (Kalimat)' : 'Tipe 2');
                                    const itemError = questionErrors[i];
                                    const isReady = !itemError && Boolean(q.question_text?.trim()) && Boolean(q.correct_answer);
                                    return (
                                        <QuestionNavItem
                                            key={i}
                                            index={i}
                                            isSelected={activeIndex === i}
                                            isReady={isReady}
                                            title={q.question_text || 'Pertanyaan baru...'}
                                            subtitle={[
                                                q.matched_card
                                                    ? `${q.matched_card.content_type === 'kanji' ? 'Kanji' : 'Kotoba'} · ${q.matched_card.word}`
                                                    : (q.content_type === 'kanji' ? 'Kanji' : q.content_type === 'kosakata' ? 'Kotoba' : 'Belum tertaut'),
                                                stageBadge,
                                                `${q.points || 1} poin`,
                                                Number(q.attempts_count || 0) > 0 ? `${q.attempts_count} attempt · terkunci` : null,
                                            ].filter(Boolean).join(' · ')}
                                            typeLabel={tLabel}
                                            canMoveUp={i > 0}
                                            canMoveDown={i < data.questions.length - 1}
                                            canDuplicate={true}
                                            canDelete={canRemoveQuestion && Number(q.attempts_count || 0) === 0}
                                            onSelect={() => setActiveIndex(i)}
                                            onMoveUp={() => moveQuestion(i, -1)}
                                            onMoveDown={() => moveQuestion(i, 1)}
                                            onDuplicate={() => duplicateQuestion(i)}
                                            onDelete={() => removeQuestion(i)}
                                        />
                                    );
                                })}
                            </div>
                        </div>

                        {/* Kolom Kanan: Editor Kanvas In-Place (8 cols) */}
                        <div className="min-w-0 lg:col-span-8">
                            {data.questions.length > 0 ? renderEditor() : (
                                <div className="space-y-3 border-y border-gray-200 py-5 dark:border-gray-700">
                                    {errors.questions && <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">{errors.questions}</p>}
                                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Belum ada soal.</p>
                                    <button type="button" onClick={() => addQuestion(quiz?.type || 'multiple_choice')} className="min-h-11 rounded-lg bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800">Tambah Soal</button>
                                </div>
                            )}
                        </div>
                    </div>
                ) : activeTab === 'settings' ? (
                    renderSettings()
                ) : activeTab === 'analysis' ? (
                    renderAnalysis()
                ) : activeTab === 'handwriting' ? (
                    <HandwritingFlashcardWorkspace
                        sets={flashcardSets}
                        module={quiz?.module}
                        day={quiz?.day}
                    />
                ) : (
                <div className="space-y-4">
                    <div className="mx-auto max-w-7xl">
                        {flashcardSets.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto border-b border-gray-200 py-3 dark:border-gray-800">
                                {flashcardSets.map((set) => (
                                    <button
                                        key={set.id}
                                        type="button"
                                        onClick={() => setActiveFlashcardSetId(set.id)}
                                        className={`shrink-0 rounded-xl px-4 py-2 text-sm font-black ${
                                            activeFlashcardSet?.id === set.id
                                                ? 'bg-emerald-600 text-white'
                                                : 'border border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                                        }`}
                                    >
                                        {set.title}
                                    </button>
                                ))}
                            </div>
                        )}
                        {activeFlashcardSet ? (
                            <FlashcardEditorWorkspace
                                key={activeFlashcardSet.id}
                                set={activeFlashcardSet}
                                vocabulary={flashcardWorkspace?.vocabulary || {}}
                                filters={flashcardWorkspace?.filters || {}}
                                quizzes={[quiz]}
                                embedded
                                hostRoute={route('admin.quizzes.builder', quiz.id)}
                            />
                        ) : (
                            <div className="my-8 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-900">
                                <StyleOutlinedIcon className="text-gray-300" sx={{ fontSize: 42 }} />
                                <h2 className="mt-3 text-lg font-black text-gray-900 dark:text-white">Flashcard Day belum dibuat</h2>
                                <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                                    Buat set flashcard untuk Day ini dari halaman Roadmap, lalu kembali ke editor latihan.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => router.visit(builderReturnUrl)}
                                    className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-black text-white transition-colors hover:bg-emerald-700"
                                >
                                    Kembali ke Roadmap
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
<UnifiedQuizGeneratorModal open={showVocabularyGenerate} onClose={() => setShowVocabularyGenerate(false)} type="vocab"
                initialData={{ quizId: quiz.id, level: quiz?.module?.level?.level_name, hasContent: data.questions.some(q => q.question_text?.trim()) }}
                applyMode="append"
                onApplyDraft={generated => {
                    const questions = appendVocabularyQuestionsFromDraft(generated, data.questions, quiz?.type);
                    setData('questions', questions);
                    setActiveIndex(questions.length - generated.questions.length);
                    setActiveTab('questions');
                    clearErrors();
                }} />
            {importPreview && (
                <div className="fixed inset-0 z-[110] flex items-end overflow-y-auto bg-gray-950/60 p-0 backdrop-blur-sm sm:items-center sm:justify-center sm:p-4">
                    <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900">
                        <div className="border-b border-gray-100 p-5 dark:border-gray-800 sm:p-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.25em] text-brand-600">Preview Import</p>
                                    <h2 className="mt-1 text-2xl font-black text-gray-900 dark:text-white">Cek Soal Sebelum Import</h2>
                                    <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                                        {importPreview.file_name} - {Math.max(1, Math.round((importPreview.file_size || 0) / 1024))} KB
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setImportPreview(null)}
                                    className="h-10 rounded-xl border border-gray-200 px-4 text-sm font-black text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                >
                                    Tutup
                                </button>
                            </div>
                            {importError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-200">{importError}</p>}
                            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Total Baris</p>
                                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white">{importPreview.total_rows}</p>
                                </div>
                                <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-900/20">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Valid</p>
                                    <p className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-300">{importPreview.valid_count}</p>
                                </div>
                                <div className="rounded-2xl bg-brand-50 p-4 dark:bg-brand-900/20">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-red-600">Error</p>
                                    <p className="mt-1 text-2xl font-black text-brand-700 dark:text-brand-300">{importPreview.invalid_count}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1.3fr_1fr]">
                            <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Contoh Soal Valid</h3>
                                    {importPreview.has_more_valid_rows && <span className="text-xs font-bold text-gray-400">Menampilkan 10 pertama</span>}
                                </div>
                                <div className="space-y-3">
                                    {(importPreview.valid_rows || []).length === 0 && (
                                        <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm font-bold text-gray-400 dark:border-gray-700">
                                            Tidak ada soal valid dari file ini.
                                        </div>
                                    )}
                                    {(importPreview.valid_rows || []).map((row) => (
                                        <div key={`valid-${row.row}`} className="rounded-2xl border border-gray-100 p-4 shadow-sm dark:border-gray-800">
                                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-black text-gray-500 dark:bg-gray-800 dark:text-gray-300">Baris {row.row}</span>
                                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${TYPE_COLORS[row.type] || TYPE_COLORS.multiple_choice}`}>
                                                    {TYPE_LABELS[row.type] || row.type}
                                                </span>
                                            </div>
                                            <p className="text-sm font-black text-gray-900 dark:text-white">{row.question_text}</p>
                                            {row.question_reading && row.show_question_reading === true && <p lang="ja" className="mt-1 text-sm text-sky-700 dark:text-sky-300">{row.question_reading}</p>}
                                            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">Bantuan baca: {row.show_question_reading === true ? 'Aktif' : 'Nonaktif'}</p>
                                            <p className="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">Jawaban: {row.correct_answer}</p>
                                            {Array.isArray(row.options) && row.options.length > 0 && (
                                                 <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">Opsi: {row.options.join(' | ')}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="min-h-0 overflow-y-auto border-t border-gray-100 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-950/40 sm:p-6 lg:border-l lg:border-t-0">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">Catatan Error</h3>
                                    {importPreview.has_more_errors && <span className="text-xs font-bold text-gray-400">Menampilkan 30 pertama</span>}
                                </div>
                                <div className="space-y-2">
                                    {(importPreview.errors || []).length === 0 && (
                                        <div className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                                            Tidak ada error. File siap diimport.
                                        </div>
                                    )}
                                    {(importPreview.errors || []).map((error) => (
                                        <div key={`error-${error.row}-${error.message}`} className="rounded-2xl border border-red-100 bg-white p-4 dark:border-red-900/30 dark:bg-gray-900">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-red-500">Baris {error.row}</p>
                                            <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">{error.message}</p>
                                            {error.question_text && <p className="mt-1 truncate text-xs text-gray-400">{error.question_text}</p>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 border-t border-gray-100 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400">
                                Baris error akan dilewati. Hanya soal valid yang disimpan ke database.
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setImportPreview(null)}
                                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-black text-gray-600 dark:border-gray-700 dark:text-gray-300"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmImport}
                                    disabled={importProcessing || importPreview.valid_count <= 0}
                                    className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-black text-white shadow-lg shadow-brand-500/20 transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {importProcessing ? 'Import...' : `Import ${importPreview.valid_count} Soal`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </UnifiedQuizBuilderShell>
    );
}
