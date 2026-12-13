import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmActionDialog, { useConfirmAction } from '@/Components/UI/ConfirmActionDialog';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import CloseIcon from '@mui/icons-material/Close';

const CHARACTER_LABELS = {
    toku_sensei: 'Toku-Sensei',
    toku_san: 'Toku-san',
    other: 'Lainnya',
};

const formatBytes = (bytes) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function MascotLibraryIndex({ mascots, categories = [], counts = {}, filters = {}, flash = {} }) {
    const { confirmState, openConfirm, closeConfirm } = useConfirmAction();
    const [searchText, setSearchText] = useState(filters.search || '');
    const [editingMascot, setEditingMascot] = useState(null);
    const [editName, setEditName] = useState('');
    const [editCharKey, setEditCharKey] = useState('toku_sensei');
    const [editCategory, setEditCategory] = useState('');
    const [editDefault, setEditDefault] = useState(false);
    const [editActive, setEditActive] = useState(true);
    const [editFile, setEditFile] = useState(null);
    const [updating, setUpdating] = useState(false);

    const uploadForm = useForm({
        name: '',
        character_key: 'toku_sensei',
        category: '',
        is_default: false,
        files: [],
    });

    const applyFilter = (next) => {
        router.get('/superadmin/mascots', {
            character_key: next.character_key ?? filters.character_key ?? '',
            category: next.category ?? filters.category ?? '',
            search: next.search ?? searchText ?? '',
        }, { preserveState: true, replace: true });
    };

    const handleUploadSubmit = (e) => {
        e.preventDefault();
        if (!uploadForm.data.files || uploadForm.data.files.length === 0) return;
        uploadForm.post('/superadmin/mascots', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                uploadForm.reset('name', 'category', 'is_default', 'files');
                const fileInput = document.getElementById('mascot-upload-input');
                if (fileInput) fileInput.value = '';
            },
        });
    };

    const openEditModal = (mascot) => {
        setEditingMascot(mascot);
        setEditName(mascot.name || '');
        setEditCharKey(mascot.character_key || 'toku_sensei');
        setEditCategory(mascot.category || '');
        setEditDefault(Boolean(mascot.is_default));
        setEditActive(Boolean(mascot.is_active));
        setEditFile(null);
    };

    const handleEditSubmit = (e) => {
        e.preventDefault();
        if (!editingMascot) return;
        setUpdating(true);

        const formData = new FormData();
        formData.append('name', editName);
        formData.append('character_key', editCharKey);
        formData.append('category', editCategory);
        formData.append('is_default', editDefault ? '1' : '0');
        formData.append('is_active', editActive ? '1' : '0');
        if (editFile) {
            formData.append('file', editFile);
        }

        router.post(`/superadmin/mascots/${editingMascot.id}`, formData, {
            preserveScroll: true,
            onSuccess: () => setEditingMascot(null),
            onFinish: () => setUpdating(false),
        });
    };

    const handleDelete = (mascot) => {
        openConfirm({
            title: `Hapus Maskot "${mascot.name}"?`,
            message: 'File gambar/GIF maskot akan dihapus dari server. Baris dialog yang memakai maskot ini akan otomatis beralih ke pose default.',
            confirmLabel: 'Hapus Maskot',
            variant: 'danger',
            onConfirm: () => {
                closeConfirm();
                router.delete(`/superadmin/mascots/${mascot.id}`, { preserveScroll: true });
            },
        });
    };

    const items = mascots?.data || [];
    const links = mascots?.links || [];

    return (
        <AuthenticatedLayout>
            <Head title="Pustaka Maskot — Toku-Sensei & Toku-san" />

            <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <AutoAwesomeIcon className="text-emerald-600 dark:text-emerald-400" sx={{ fontSize: 22 }} />
                            <h1 className="text-xl font-black text-gray-900 dark:text-white sm:text-2xl">
                                Pustaka Maskot Dialog
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
                            Kelola pose gambar & animasi (.webp, .gif, .png, .jpg) untuk dialog Pembuka Minggu dan Penjelasan Pola Kalimat.
                        </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                        Total Aset: {counts.all || 0} maskot
                    </div>
                </div>

                {flash?.success && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash.success}
                    </div>
                )}

                {/* Upload Form (Single atau Batch hingga 20 file) */}
                <form
                    onSubmit={handleUploadSubmit}
                    className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 sm:p-5"
                >
                    <h2 className="mb-3 flex items-center gap-2 text-sm font-black text-gray-900 dark:text-white">
                        <AddPhotoAlternateIcon sx={{ fontSize: 18 }} className="text-indigo-600 dark:text-indigo-400" />
                        <span>Unggah Maskot Baru (Satuan atau Massal maks. 20 file)</span>
                    </h2>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">
                                File Gambar / GIF / WebP <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="mascot-upload-input"
                                type="file"
                                multiple
                                accept=".webp,.gif,.png,.jpg,.jpeg,.avif"
                                onChange={(e) => uploadForm.setData('files', Array.from(e.target.files || []))}
                                className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1 file:text-xs file:font-bold file:text-white hover:file:bg-indigo-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                            />
                            <p className="mt-1 text-[10px] text-gray-400">
                                Format: WEBP (disarankan), GIF, PNG, JPG. Maks 5 MB/file.
                            </p>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">
                                Karakter
                            </label>
                            <select
                                value={uploadForm.data.character_key}
                                onChange={(e) => uploadForm.setData('character_key', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                            >
                                <option value="toku_sensei">Toku-Sensei</option>
                                <option value="toku_san">Toku-san (Murid)</option>
                                <option value="other">Lainnya</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">
                                Nama Pose (opsional jika banyak file)
                            </label>
                            <input
                                type="text"
                                value={uploadForm.data.name}
                                onChange={(e) => uploadForm.setData('name', e.target.value)}
                                placeholder="Mis. Toku-Sensei Menjelaskan"
                                disabled={(uploadForm.data.files?.length || 0) > 1}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">
                                Kategori / Ekspresi (opsional)
                            </label>
                            <input
                                type="text"
                                value={uploadForm.data.category}
                                onChange={(e) => uploadForm.setData('category', e.target.value)}
                                placeholder="Mis. mengajar, kaget, senang"
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                            />
                        </div>
                    </div>

                    {Object.keys(uploadForm.errors).length > 0 && (
                        <p className="mt-2 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {Object.values(uploadForm.errors)[0]}
                        </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
                            <input
                                type="checkbox"
                                checked={uploadForm.data.is_default}
                                onChange={(e) => uploadForm.setData('is_default', e.target.checked)}
                                disabled={(uploadForm.data.files?.length || 0) > 1}
                                className="rounded border-gray-300 text-indigo-600"
                            />
                            <span>Jadikan pose default untuk karakter ini</span>
                        </label>

                        <button
                            type="submit"
                            disabled={uploadForm.processing || (uploadForm.data.files?.length || 0) === 0}
                            className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {uploadForm.processing
                                ? 'Mengunggah...'
                                : `Unggah ${(uploadForm.data.files?.length || 0) > 1 ? `${uploadForm.data.files.length} Maskot` : 'Maskot'}`}
                        </button>
                    </div>
                </form>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: '', label: `Semua (${counts.all || 0})` },
                            { key: 'toku_sensei', label: `Toku-Sensei (${counts.toku_sensei || 0})` },
                            { key: 'toku_san', label: `Toku-san (${counts.toku_san || 0})` },
                            { key: 'other', label: `Lainnya (${counts.other || 0})` },
                        ].map((tab) => {
                            const active = (filters.character_key || '') === tab.key;
                            return (
                                <button
                                    key={tab.key || 'all'}
                                    type="button"
                                    onClick={() => applyFilter({ character_key: tab.key })}
                                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                                        active
                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {categories.length > 0 && (
                            <select
                                value={filters.category || ''}
                                onChange={(e) => applyFilter({ category: e.target.value })}
                                className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                            >
                                <option value="">Semua Kategori</option>
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        )}

                        <div className="relative">
                            <SearchIcon sx={{ fontSize: 16 }} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') applyFilter({ search: searchText });
                                }}
                                placeholder="Cari nama pose..."
                                className="rounded-xl border border-gray-200 bg-white py-1.5 pl-8 pr-3 text-xs font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                            />
                        </div>
                    </div>
                </div>

                {/* Paginated Grid with Lazy Loading */}
                {items.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
                        <p className="text-sm font-bold text-gray-600 dark:text-gray-300">
                            Belum ada maskot pada filter ini.
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            Silakan unggah aset gambar/GIF maskot di form di atas.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {items.map((mascot) => (
                            <div
                                key={mascot.id}
                                className={`flex flex-col justify-between rounded-2xl border bg-white p-3 shadow-xs transition dark:bg-gray-900 ${
                                    mascot.is_active
                                        ? 'border-gray-200 dark:border-gray-800'
                                        : 'border-rose-200 opacity-60 dark:border-rose-900/50'
                                }`}
                            >
                                <div className="relative mb-2 flex h-36 items-center justify-center overflow-hidden rounded-xl bg-amber-50/70 p-2 dark:bg-gray-800/60">
                                    <img
                                        src={mascot.url}
                                        alt={mascot.name}
                                        loading="lazy"
                                        className="max-h-full max-w-full object-contain"
                                    />
                                    {mascot.is_default && (
                                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-amber-950 shadow-2xs">
                                            <StarIcon sx={{ fontSize: 11 }} />
                                            Default
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <p className="truncate text-xs font-black text-gray-900 dark:text-white" title={mascot.name}>
                                        {mascot.name}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                            {CHARACTER_LABELS[mascot.character_key] || mascot.character_key}
                                        </span>
                                        {mascot.category && (
                                            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                {mascot.category}
                                            </span>
                                        )}
                                        <span className="ml-auto font-mono text-gray-400">
                                            {formatBytes(mascot.file_size)}
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(mascot)}
                                        className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-indigo-600 dark:text-gray-400 dark:hover:bg-gray-800"
                                        title="Edit Maskot"
                                    >
                                        <EditOutlinedIcon sx={{ fontSize: 16 }} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(mascot)}
                                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                        title="Hapus Maskot"
                                    >
                                        <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {links.length > 3 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                        {links.map((link, idx) => (
                            <button
                                key={idx}
                                type="button"
                                disabled={!link.url || link.active}
                                onClick={() => link.url && router.visit(link.url, { preserveState: true })}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                    link.active
                                        ? 'bg-emerald-600 text-white'
                                        : link.url
                                            ? 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200'
                                            : 'text-gray-400 opacity-50'
                                }`}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Edit Modal */}
            {editingMascot && (
                <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-gray-900/60 p-4 backdrop-blur-xs">
                    <form
                        onSubmit={handleEditSubmit}
                        className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gray-800 dark:bg-gray-900"
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-sm font-black text-gray-900 dark:text-white">Edit Maskot</h3>
                            <button type="button" onClick={() => setEditingMascot(null)} className="text-gray-400 hover:text-gray-700">
                                <CloseIcon sx={{ fontSize: 18 }} />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">Nama Pose</label>
                                <input
                                    type="text"
                                    required
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">Karakter</label>
                                    <select
                                        value={editCharKey}
                                        onChange={(e) => setEditCharKey(e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                                    >
                                        <option value="toku_sensei">Toku-Sensei</option>
                                        <option value="toku_san">Toku-san</option>
                                        <option value="other">Lainnya</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">Kategori</label>
                                    <input
                                        type="text"
                                        value={editCategory}
                                        onChange={(e) => setEditCategory(e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">Ganti File (Opsional)</label>
                                <input
                                    type="file"
                                    accept=".webp,.gif,.png,.jpg,.jpeg,.avif"
                                    onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                                    className="block w-full text-xs text-gray-600 dark:text-gray-300"
                                />
                            </div>

                            <div className="flex items-center gap-4 pt-1">
                                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                                    <input type="checkbox" checked={editDefault} onChange={(e) => setEditDefault(e.target.checked)} className="rounded border-gray-300 text-indigo-600" />
                                    <span>Pose Default</span>
                                </label>
                                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                                    <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} className="rounded border-gray-300 text-emerald-600" />
                                    <span>Aktif</span>
                                </label>
                            </div>
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button type="button" onClick={() => setEditingMascot(null)} className="rounded-xl px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 dark:text-gray-300">
                                Batal
                            </button>
                            <button type="submit" disabled={updating} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-50">
                                {updating ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <ConfirmActionDialog {...confirmState} onCancel={closeConfirm} />
        </AuthenticatedLayout>
    );
}
