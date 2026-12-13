import React, { useMemo, useState } from 'react';
import TokuSenseiDialog from './TokuSenseiDialog';
import TokuDialogStageEditor from './TokuDialogStageEditor';
import AddIcon from '@mui/icons-material/Add';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';

const inputClass = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white';

export const DEFAULT_CLASS_FEATURE_CARDS = [
    { key: 'siap', icon: '✎', title: 'Persiapan', subtitle: 'Buku tulis · pensil', color: '#78716C' },
    { key: 'review', icon: '↻', title: 'Review', subtitle: 'Gerbang — selesaikan dulu', color: '#059669' },
    { key: 'kanji', icon: '漢', title: 'Kanji · Moji-Goi', subtitle: 'Kanji + kata turunan', color: '#7C3AED' },
    { key: 'kotoba', icon: '詞', title: 'Kotoba · Moji-Goi', subtitle: 'Kosakata hari ini', color: '#DB2777' },
    { key: 'grammar', icon: '文', title: 'Grammar', subtitle: 'Pola kalimat baru', color: '#0284C7' },
    { key: 'dokkai', icon: '読', title: 'Dokkai', subtitle: 'Latihan membaca teks', color: '#4F46E5' },
    { key: 'kuis', icon: '?', title: 'Kuis Campuran', subtitle: '5 soal penutup', color: '#F97316' },
];

export const DEFAULT_CLASS_OPENING_LINES = [
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: null,
        text: 'Selamat datang! Aku Toku-Sensei, yang akan menemanimu belajar di kelas ini. Sensei jelaskan dulu cara belajarnya, ya.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'siap',
        text: 'Sebelum mulai, siapkan dulu perlengkapanmu: buku tulis khusus untuk latihan menulis kanji dan mencatat pola kalimat, dan pensil atau pulpen.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'review',
        text: 'Setiap hari dimulai dari Review. Kartu-kartu lamamu yang sudah waktunya diulang muncul di sini. Selesaikan ini dulu — fitur lain terkunci sampai Review-mu beres!',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'kanji',
        text: 'Lalu Moji-Goi bagian Kanji: kamu belajar kanji baru plus kata-kata turunannya. Setiap kartu langsung ada kuisnya — tebak kanji, arti, sampai tebak kanji di dalam kalimat.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'kotoba',
        text: 'Masih di Moji-Goi, bagian Kotoba: kosakata hari itu. Sama seperti Kanji, setiap kartu langsung diuji juga, biar kata-katanya nempel.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'grammar',
        text: 'Terus Grammar: pola kalimat baru. Di sini Sensei yang akan menjelaskan langsung di papan tulis, langkah demi langkah.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'dokkai',
        text: 'Lalu Dokkai: latihan membaca. Kamu membaca teks bahasa Jepang, lalu menjawab soal-soalnya — melatih pemahaman bacaan seperti di ujian JLPT yang asli.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'kuis',
        text: 'Terakhir, Kuis Campuran: 5 soal acak dari semua yang kamu pelajari hari itu. Ini penutupnya, biar makin yakin.',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
    {
        speaker: 'toku_sensei',
        speaker_label: 'Toku-Sensei',
        highlight_key: 'all',
        text: 'Begitu pola belajar setiap harinya di kelas ini. Selesaikan satu hari setiap hari, dan kamu siap menghadapi ujian JLPT. Yuk, mulai belajar!',
        characters: [{ role: 'toku_sensei', mascot_id: null, x: 78, y: 100, scale: 1, flip: false, z_index: 2 }],
    },
];

export default function TokuDialogEditor({
    mode = 'opening', // 'opening' | 'grammar' | 'class_opening'
    value,
    onChange,
    defaultTitle = '',
}) {
    const dialog = value && typeof value === 'object' ? value : { title: defaultTitle, lines: [] };
    const lines = Array.isArray(dialog.lines) ? dialog.lines : [];
    const featureCards = Array.isArray(dialog.feature_cards) ? dialog.feature_cards : [];
    const [activeLineIdx, setActiveLineIdx] = useState(0);
    const [showPreview, setShowPreview] = useState(false);
    const [cardsOpen, setCardsOpen] = useState(false);

    const safeIdx = lines[activeLineIdx] ? activeLineIdx : 0;
    const activeLine = lines[safeIdx] || null;
    const isGrammar = mode === 'grammar';
    const isClassOpening = mode === 'class_opening';

    const updateDialog = (patch) => {
        onChange?.({
            title: dialog.title ?? defaultTitle ?? '',
            lines,
            ...(isClassOpening ? { feature_cards: featureCards } : {}),
            ...patch,
        });
    };

    const addLine = () => {
        const previousLine = lines[lines.length - 1];
        const nextLines = [
            ...lines,
            {
                speaker: 'toku_sensei',
                speaker_label: 'Toku-Sensei',
                text: '',
                ...(isGrammar ? { board: '' } : {}),
                characters: previousLine?.characters ? JSON.parse(JSON.stringify(previousLine.characters)) : [],
            },
        ];
        updateDialog({ lines: nextLines });
        setActiveLineIdx(nextLines.length - 1);
    };

    const updateLine = (idx, patch) => {
        const next = lines.map((line, i) => (i === idx ? { ...line, ...patch } : line));
        updateDialog({ lines: next });
    };

    const removeLine = (idx) => {
        const next = lines.filter((_, i) => i !== idx);
        updateDialog({ lines: next });
        setActiveLineIdx(Math.max(0, Math.min(safeIdx, next.length - 1)));
    };

    const moveLine = (idx, dir) => {
        const target = idx + dir;
        if (target < 0 || target >= lines.length) return;
        const next = [...lines];
        const temp = next[idx];
        next[idx] = next[target];
        next[target] = temp;
        updateDialog({ lines: next });
        setActiveLineIdx(target);
    };

    const copyPreviousPositions = () => {
        if (safeIdx <= 0 || !lines[safeIdx - 1]) return;
        const prevChars = JSON.parse(JSON.stringify(lines[safeIdx - 1].characters || []));
        updateLine(safeIdx, { characters: prevChars });
    };

    const effectiveBoardPreview = useMemo(() => {
        if (!isGrammar) return null;
        for (let i = safeIdx; i >= 0; i -= 1) {
            const b = lines[i]?.board;
            if (b && String(b).trim() !== '') return b;
        }
        return null;
    }, [isGrammar, lines, safeIdx]);

    const previewPayload = useMemo(() => ({
        title: dialog.title || defaultTitle,
        ...(isClassOpening ? { feature_cards: featureCards } : {}),
        lines: lines.filter((l) => l.text?.trim()),
    }), [dialog.title, defaultTitle, isClassOpening, featureCards, lines]);

    return (
        <div className="space-y-4">
            {/* Title Chip */}
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div>
                    <label className="mb-1 block text-xs font-bold text-gray-700 dark:text-gray-300">
                        Judul Chip Dialog (Opsional)
                    </label>
                    <input
                        type="text"
                        value={dialog.title || ''}
                        onChange={(e) => updateDialog({ title: e.target.value })}
                        placeholder={
                            isGrammar
                                ? 'Mis. Pola Kalimat — 〜なければならない'
                                : isClassOpening
                                    ? 'Mis. Pembuka Kelas JLPT N3'
                                    : 'Mis. Pembuka Minggu 1 — Rumah & Dapur'
                        }
                        className={inputClass}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={addLine}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white hover:bg-indigo-700"
                    >
                        <AddIcon sx={{ fontSize: 16 }} />
                        <span>Tambah Baris</span>
                    </button>
                    {previewPayload.lines.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowPreview(true)}
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        >
                            <PlayArrowIcon sx={{ fontSize: 16 }} />
                            <span>Pratinjau Dialog</span>
                        </button>
                    )}
                </div>
            </div>

            {isClassOpening && (
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/30 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => setCardsOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 text-xs font-black text-gray-900 dark:text-white"
                        >
                            <ExpandMoreIcon sx={{ fontSize: 17 }} className={`transition-transform ${cardsOpen ? 'rotate-180' : ''}`} />
                            <span>Kartu Alur Fitur di Sisi Kiri ({featureCards.length} Kartu)</span>
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => {
                                    updateDialog({
                                        feature_cards: JSON.parse(JSON.stringify(DEFAULT_CLASS_FEATURE_CARDS)),
                                        lines: JSON.parse(JSON.stringify(DEFAULT_CLASS_OPENING_LINES)),
                                    });
                                    setActiveLineIdx(0);
                                    setCardsOpen(true);
                                }}
                                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-gray-900 dark:text-indigo-300"
                            >
                                Muat Template Lengkap (7 Kartu + 9 Dialog)
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const nextKey = `card_${featureCards.length + 1}`;
                                    updateDialog({
                                        feature_cards: [
                                            ...featureCards,
                                            { key: nextKey, icon: '★', title: `Fitur ${featureCards.length + 1}`, subtitle: '', color: '#4F46E5' },
                                        ],
                                    });
                                    setCardsOpen(true);
                                }}
                                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                            >
                                + Tambah Kartu
                            </button>
                        </div>
                    </div>

                    {cardsOpen && (
                        <div className="mt-3 space-y-2 border-t border-indigo-100 pt-3 dark:border-indigo-900/40">
                            {featureCards.length === 0 ? (
                                <p className="text-xs text-gray-500">
                                    Belum ada kartu fitur. Klik &quot;Muat Template 7 Kartu&quot; untuk mengisi alur standar TokuUp.
                                </p>
                            ) : (
                                featureCards.map((card, cIdx) => (
                                    <div key={card.key || cIdx} className="grid gap-2 rounded-xl border border-gray-200 bg-white p-2 sm:grid-cols-[56px_1fr_1fr_76px_auto] sm:items-center dark:border-gray-800 dark:bg-gray-900">
                                        <input
                                            type="text"
                                            value={card.icon || ''}
                                            onChange={(e) => {
                                                const next = featureCards.map((c, i) => (i === cIdx ? { ...c, icon: e.target.value } : c));
                                                updateDialog({ feature_cards: next });
                                            }}
                                            placeholder="★"
                                            className="rounded-lg border border-gray-200 px-2 py-1 text-center text-xs font-bold dark:border-gray-700 dark:bg-gray-950"
                                            title="Ikon / Kanji singkat"
                                        />
                                        <input
                                            type="text"
                                            value={card.title || ''}
                                            onChange={(e) => {
                                                const next = featureCards.map((c, i) => (i === cIdx ? { ...c, title: e.target.value } : c));
                                                updateDialog({ feature_cards: next });
                                            }}
                                            placeholder="Judul fitur"
                                            className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-bold dark:border-gray-700 dark:bg-gray-950"
                                        />
                                        <input
                                            type="text"
                                            value={card.subtitle || ''}
                                            onChange={(e) => {
                                                const next = featureCards.map((c, i) => (i === cIdx ? { ...c, subtitle: e.target.value } : c));
                                                updateDialog({ feature_cards: next });
                                            }}
                                            placeholder="Deskripsi singkat"
                                            className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs dark:border-gray-700 dark:bg-gray-950"
                                        />
                                        <input
                                            type="color"
                                            value={card.color || '#4F46E5'}
                                            onChange={(e) => {
                                                const next = featureCards.map((c, i) => (i === cIdx ? { ...c, color: e.target.value } : c));
                                                updateDialog({ feature_cards: next });
                                            }}
                                            className="h-7 w-full cursor-pointer rounded border border-gray-200 bg-white dark:border-gray-700"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => updateDialog({ feature_cards: featureCards.filter((_, i) => i !== cIdx) })}
                                            className="rounded p-1 text-rose-500 hover:bg-rose-50"
                                            title="Hapus kartu"
                                        >
                                            <DeleteOutlineIcon sx={{ fontSize: 15 }} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            )}

            {lines.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/70 p-5 text-center dark:border-gray-800 dark:bg-gray-900/50">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">
                        Belum ada baris dialog. Jika dikosongkan, fitur ini tidak tampil di sisi siswa.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-12">
                    {/* Left: Line Navigator */}
                    <div className="space-y-1.5 lg:col-span-4">
                        {lines.map((line, idx) => {
                            const isActive = idx === safeIdx;
                            return (
                                <div
                                    key={idx}
                                    onClick={() => setActiveLineIdx(idx)}
                                    className={`cursor-pointer rounded-xl border p-2.5 transition ${
                                        isActive
                                            ? 'border-indigo-400 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/40'
                                            : 'border-gray-200 bg-white hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-[11px] font-black text-indigo-700 dark:text-indigo-300">
                                            Baris #{idx + 1} · {line.speaker === 'toku_san' ? 'Toku-san' : line.speaker === 'narrator' ? 'Narator' : 'Toku-Sensei'}
                                        </span>
                                        <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                                            <button type="button" disabled={idx === 0} onClick={() => moveLine(idx, -1)} className="rounded p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-30">
                                                <ArrowUpwardIcon sx={{ fontSize: 14 }} />
                                            </button>
                                            <button type="button" disabled={idx === lines.length - 1} onClick={() => moveLine(idx, 1)} className="rounded p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-30">
                                                <ArrowDownwardIcon sx={{ fontSize: 14 }} />
                                            </button>
                                            <button type="button" onClick={() => removeLine(idx)} className="rounded p-0.5 text-rose-500 hover:bg-rose-50">
                                                <DeleteOutlineIcon sx={{ fontSize: 14 }} />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="mt-1 truncate text-xs text-gray-600 dark:text-gray-300">
                                        {line.text || '(Teks dialog kosong)'}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    {/* Right: Active Line & Drag-and-Drop Stage */}
                    {activeLine && (
                        <div className="space-y-3 lg:col-span-8">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-gray-700 dark:text-gray-300">
                                        Pembicara (Baris #{safeIdx + 1})
                                    </label>
                                    <select
                                        value={activeLine.speaker || 'toku_sensei'}
                                        onChange={(e) => {
                                            const speaker = e.target.value;
                                            const label = speaker === 'toku_san' ? 'Toku-san' : speaker === 'narrator' ? 'Narator' : 'Toku-Sensei';
                                            updateLine(safeIdx, { speaker, speaker_label: label });
                                        }}
                                        className={inputClass}
                                    >
                                        <option value="toku_sensei">Toku-Sensei</option>
                                        <option value="toku_san">Toku-san</option>
                                        <option value="narrator">Narator</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-gray-700 dark:text-gray-300">
                                        Label Nama di Kotak Dialog
                                    </label>
                                    <input
                                        type="text"
                                        value={activeLine.speaker_label || ''}
                                        onChange={(e) => updateLine(safeIdx, { speaker_label: e.target.value })}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-bold text-gray-700 dark:text-gray-300">
                                    Teks Dialog
                                </label>
                                <textarea
                                    rows={3}
                                    value={activeLine.text || ''}
                                    onChange={(e) => updateLine(safeIdx, { text: e.target.value })}
                                    placeholder="Ketik kalimat yang diucapkan karakter pada baris ini..."
                                    className={`${inputClass} font-japanese`}
                                />
                            </div>

                            {isGrammar && (
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-gray-700 dark:text-gray-300">
                                        Tulisan di Papan Tulis (Tulis LENGKAP; kosongkan bila tidak berubah)
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={activeLine.board || ''}
                                        onChange={(e) => updateLine(safeIdx, { board: e.target.value })}
                                        placeholder={'POLA KALIMAT\n〜なければならない ＝ harus …\n[coret]✗ 行くなければならない[/coret]\n[hijau]行かなければならない[/hijau]'}
                                        className={`${inputClass} font-mono text-xs`}
                                    />
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Penanda: <code className="font-bold text-rose-500">[coret]...[/coret]</code> dicoret merah · <code className="font-bold text-emerald-600">[hijau]...[/hijau]</code> teks hijau.
                                    </p>
                                </div>
                            )}

                            {isClassOpening && featureCards.length > 0 && (
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-gray-700 dark:text-gray-300">
                                        Sorot Kartu Fitur Saat Baris Ini Tampil (Opsional)
                                    </label>
                                    <select
                                        value={activeLine.highlight_key || ''}
                                        onChange={(e) => updateLine(safeIdx, { highlight_key: e.target.value || null })}
                                        className={inputClass}
                                    >
                                        <option value="">Tidak ada sorotan khusus</option>
                                        <option value="all">★ Sorot Semua Kartu</option>
                                        {featureCards.map((card) => (
                                            <option key={card.key} value={card.key}>
                                                {card.icon} {card.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <TokuDialogStageEditor
                                characters={activeLine.characters || []}
                                boardPreview={effectiveBoardPreview}
                                showBoard={isGrammar}
                                featureCards={featureCards}
                                highlightKey={activeLine.highlight_key || null}
                                showFeatureCards={isClassOpening}
                                canCopyPrevious={safeIdx > 0}
                                onCopyPrevious={copyPreviousPositions}
                                onChange={(chars) => updateLine(safeIdx, { characters: chars })}
                            />
                        </div>
                    )}
                </div>
            )}

            <TokuSenseiDialog
                open={showPreview}
                dialog={previewPayload}
                showBoard={isGrammar}
                showFeatureCards={isClassOpening}
                finishLabel="Tutup Pratinjau"
                onComplete={() => setShowPreview(false)}
                onSkip={() => setShowPreview(false)}
            />
        </div>
    );
}
