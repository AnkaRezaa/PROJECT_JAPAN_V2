import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';

export default function MascotPickerModal({ open, onClose, onSelect, initialCharacterKey = '' }) {
    const [characterKey, setCharacterKey] = useState(initialCharacterKey);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [mascotsPage, setMascotsPage] = useState(null);

    useEffect(() => {
        if (!open) return;
        setCharacterKey(initialCharacterKey || '');
        setPage(1);
    }, [open, initialCharacterKey]);

    useEffect(() => {
        if (!open) return;
        let active = true;
        setLoading(true);

        window.axios
            .get('/admin/mascots/library', {
                params: {
                    page,
                    character_key: characterKey || undefined,
                    search: search.trim() || undefined,
                },
            })
            .then((res) => {
                if (!active) return;
                setMascotsPage(res.data?.mascots || null);
            })
            .catch(() => {
                if (!active) return;
                setMascotsPage(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [open, page, characterKey, search]);

    if (!open || typeof document === 'undefined') return null;

    const items = mascotsPage?.data || [];
    const currentPage = mascotsPage?.current_page || 1;
    const lastPage = mascotsPage?.last_page || 1;

    return createPortal(
        <div className="fixed inset-0 z-[10060] flex items-center justify-center bg-gray-900/65 p-4 backdrop-blur-xs">
            <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                    <div>
                        <h3 className="text-sm font-black text-gray-900 dark:text-white">
                            Pilih Pose Maskot dari Pustaka
                        </h3>
                        <p className="text-[11px] text-gray-400">
                            Klik maskot untuk dipasang ke panggung dialog.
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800">
                        <CloseIcon sx={{ fontSize: 18 }} />
                    </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5 dark:border-gray-800 dark:bg-gray-950/40">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: '', label: 'Semua' },
                            { key: 'toku_sensei', label: 'Toku-Sensei' },
                            { key: 'toku_san', label: 'Toku-san' },
                            { key: 'other', label: 'Lainnya' },
                        ].map((tab) => (
                            <button
                                key={tab.key || 'all'}
                                type="button"
                                onClick={() => {
                                    setCharacterKey(tab.key);
                                    setPage(1);
                                }}
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                    characterKey === tab.key
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative">
                        <SearchIcon sx={{ fontSize: 15 }} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari nama pose..."
                            className="rounded-lg border border-gray-200 bg-white py-1 pl-8 pr-3 text-xs font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="py-12 text-center text-xs font-bold text-gray-400">Memuat pustaka maskot...</div>
                    ) : items.length === 0 ? (
                        <div className="py-12 text-center text-xs font-semibold text-gray-500">
                            Belum ada maskot aktif. Unggah maskot terlebih dahulu di menu <strong>Pustaka Maskot</strong>.
                        </div>
                    ) : (
                        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                            {items.map((mascot) => (
                                <button
                                    key={mascot.id}
                                    type="button"
                                    onClick={() => {
                                        onSelect?.(mascot);
                                        onClose?.();
                                    }}
                                    className="group flex flex-col items-center rounded-xl border border-gray-200 bg-white p-2 text-left transition hover:border-emerald-400 hover:ring-2 hover:ring-emerald-200 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-emerald-600"
                                >
                                    <div className="relative mb-1.5 flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-amber-50/70 p-1 dark:bg-gray-800/70">
                                        <img
                                            src={mascot.url}
                                            alt={mascot.name}
                                            loading="lazy"
                                            className="max-h-full max-w-full object-contain transition group-hover:scale-105"
                                        />
                                        {mascot.is_default && (
                                            <StarIcon sx={{ fontSize: 13 }} className="absolute left-1 top-1 text-amber-500" />
                                        )}
                                    </div>
                                    <span className="w-full truncate text-center text-[11px] font-bold text-gray-800 dark:text-gray-200">
                                        {mascot.name}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {lastPage > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5 text-xs dark:border-gray-800">
                        <span className="font-semibold text-gray-500">
                            Halaman {currentPage} dari {lastPage}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="rounded-lg border border-gray-200 px-3 py-1 font-bold disabled:opacity-40 dark:border-gray-700"
                            >
                                Sebelumnya
                            </button>
                            <button
                                type="button"
                                disabled={currentPage >= lastPage}
                                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                                className="rounded-lg border border-gray-200 px-3 py-1 font-bold disabled:opacity-40 dark:border-gray-700"
                            >
                                Berikutnya
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}
