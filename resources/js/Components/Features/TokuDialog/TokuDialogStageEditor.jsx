import React, { useRef, useState } from 'react';
import MascotPickerModal from './MascotPickerModal';
import { renderBoardMarkup, renderFeatureCardsList } from './TokuSenseiDialog';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FlipIcon from '@mui/icons-material/Flip';
import OpenWithIcon from '@mui/icons-material/OpenWith';

export default function TokuDialogStageEditor({
    characters = [],
    boardPreview = null,
    showBoard = false,
    featureCards = [],
    highlightKey = null,
    showFeatureCards = false,
    canCopyPrevious = false,
    onCopyPrevious,
    onChange,
}) {
    const stageRef = useRef(null);
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [draggingIdx, setDraggingIdx] = useState(null);
    const [pickerState, setPickerState] = useState({ open: false, targetIndex: null });

    const activeIdx = characters[selectedIdx] ? selectedIdx : 0;
    const selectedChar = characters[activeIdx] || null;

    const updateChar = (idx, patch) => {
        const next = characters.map((c, i) => (i === idx ? { ...c, ...patch } : c));
        onChange?.(next);
    };

    const removeChar = (idx) => {
        const next = characters.filter((_, i) => i !== idx);
        onChange?.(next);
        setSelectedIdx(Math.max(0, activeIdx - 1));
    };

    const handlePointerMove = (e) => {
        if (draggingIdx === null || !stageRef.current) return;
        const rect = stageRef.current.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const rawX = ((e.clientX - rect.left) / rect.width) * 100;
        const rawY = ((e.clientY - rect.top) / rect.height) * 100;

        const x = Math.round(Math.max(0, Math.min(100, rawX)) * 10) / 10;
        const y = Math.round(Math.max(15, Math.min(100, rawY)) * 10) / 10;

        updateChar(draggingIdx, { x, y });
    };

    const handleSelectMascot = (mascot) => {
        if (pickerState.targetIndex === null) {
            const role = mascot.character_key || 'toku_sensei';
            const defaultX = role === 'toku_san' ? 78 : characters.length === 0 ? 22 : 50;
            const next = [
                ...characters,
                {
                    mascot_id: mascot.id,
                    mascot_url: mascot.url,
                    mascot_name: mascot.name,
                    role,
                    x: defaultX,
                    y: 100,
                    scale: 1.0,
                    flip: false,
                    z_index: 2,
                },
            ];
            onChange?.(next);
            setSelectedIdx(next.length - 1);
        } else {
            updateChar(pickerState.targetIndex, {
                mascot_id: mascot.id,
                mascot_url: mascot.url,
                mascot_name: mascot.name,
                role: mascot.character_key || characters[pickerState.targetIndex]?.role || 'toku_sensei',
            });
        }
    };

    return (
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-gray-50/60 p-3 dark:border-gray-800 dark:bg-gray-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-gray-800 dark:text-gray-200">
                    <OpenWithIcon sx={{ fontSize: 15 }} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Panggung Visual (Seret / Drag Maskot Bebas)</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {canCopyPrevious && (
                        <button
                            type="button"
                            onClick={onCopyPrevious}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                        >
                            <ContentCopyIcon sx={{ fontSize: 13 }} />
                            <span>Salin Posisi Baris Sebelumnya</span>
                        </button>
                    )}
                    {characters.length < 4 && (
                        <button
                            type="button"
                            onClick={() => setPickerState({ open: true, targetIndex: null })}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                        >
                            <AddIcon sx={{ fontSize: 14 }} />
                            <span>Tambah Karakter</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Interactive Drag-and-Drop Stage */}
            <div
                ref={stageRef}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDraggingIdx(null)}
                onPointerCancel={() => setDraggingIdx(null)}
                className="relative aspect-[16/9] w-full touch-none select-none overflow-hidden rounded-2xl border-2 border-slate-700 bg-gradient-to-b from-[#f7e3b0] via-[#eec27f] via-60% to-[#a06a35]"
            >
                {showBoard && boardPreview && (
                    <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 max-h-[54%] overflow-hidden rounded-lg border-4 border-[#8a6a44] bg-gradient-to-b from-[#2e4a3a] to-[#27402f] px-3 py-2 font-japanese shadow-md">
                        {renderBoardMarkup(boardPreview)}
                    </div>
                )}

                {showFeatureCards && Array.isArray(featureCards) && featureCards.length > 0 && (
                    <div className="pointer-events-none">
                        {renderFeatureCardsList(featureCards, highlightKey, true)}
                    </div>
                )}

                {characters.length === 0 && (
                    <div className="flex h-full items-center justify-center px-4 text-center">
                        <p className="rounded-xl bg-slate-900/70 px-3 py-2 text-xs font-bold text-amber-100">
                            Belum ada maskot dipilih — otomatis pakai pose default karakter aktif, atau klik &quot;Tambah Karakter&quot;.
                        </p>
                    </div>
                )}

                {characters.map((char, idx) => {
                    const isSelected = idx === activeIdx;
                    const x = Number.isFinite(Number(char.x)) ? Number(char.x) : 50;
                    const y = Number.isFinite(Number(char.y)) ? Number(char.y) : 100;
                    const scale = Number.isFinite(Number(char.scale)) ? Number(char.scale) : 1;

                    return (
                        <div
                            key={`${char.mascot_id || 'char'}-${idx}`}
                            role="button"
                            tabIndex={0}
                            onPointerDown={(e) => {
                                e.stopPropagation();
                                e.currentTarget.setPointerCapture?.(e.pointerId);
                                setSelectedIdx(idx);
                                setDraggingIdx(idx);
                            }}
                            style={{
                                left: `${x}%`,
                                bottom: `${100 - y}%`,
                                zIndex: char.z_index || 2,
                                transform: `translateX(-50%) scale(${scale}) scaleX(${char.flip ? -1 : 1})`,
                                transformOrigin: 'bottom center',
                            }}
                            className={`absolute flex max-h-[68%] cursor-grab flex-col items-center active:cursor-grabbing ${
                                isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 rounded-xl bg-indigo-500/10' : ''
                            }`}
                            title="Seret untuk memindahkan posisi maskot"
                        >
                            {char.mascot_url ? (
                                <img
                                    src={char.mascot_url}
                                    alt={char.mascot_name || char.role}
                                    draggable={false}
                                    className="max-h-36 w-auto select-none object-contain sm:max-h-44"
                                />
                            ) : (
                                <div className="rounded-xl bg-slate-900/80 px-3 py-2 text-[11px] font-bold text-white">
                                    {char.role === 'toku_san' ? 'Toku-san (Default)' : 'Toku-Sensei (Default)'}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Selected Character Controls */}
            {selectedChar && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white p-2.5 text-xs dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setPickerState({ open: true, targetIndex: activeIdx })}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
                        >
                            Ganti Pose
                        </button>
                        {[
                            { label: 'Kiri', x: 22 },
                            { label: 'Tengah', x: 50 },
                            { label: 'Kanan', x: 78 },
                        ].map((preset) => (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() => updateChar(activeIdx, { x: preset.x, y: 100 })}
                                className="rounded-lg border border-gray-200 px-2 py-1 font-bold text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300"
                            >
                                {preset.label}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => updateChar(activeIdx, { flip: !selectedChar.flip })}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-bold ${
                                selectedChar.flip
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                    : 'border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300'
                            }`}
                        >
                            <FlipIcon sx={{ fontSize: 13 }} />
                            <span>Balik</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-600 dark:text-gray-300">
                            <span>Ukuran</span>
                            <input
                                type="range"
                                min="0.5"
                                max="1.6"
                                step="0.05"
                                value={selectedChar.scale ?? 1}
                                onChange={(e) => updateChar(activeIdx, { scale: Number(e.target.value) })}
                                className="w-20 accent-indigo-600"
                            />
                        </label>
                        <span className="font-mono text-[10px] text-gray-400">
                            ({Math.round(selectedChar.x)}%, {Math.round(selectedChar.y)}%)
                        </span>
                        <button
                            type="button"
                            onClick={() => removeChar(activeIdx)}
                            className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Hapus Karakter dari Baris Ini"
                        >
                            <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                        </button>
                    </div>
                </div>
            )}

            <MascotPickerModal
                open={pickerState.open}
                onClose={() => setPickerState({ open: false, targetIndex: null })}
                onSelect={handleSelectMascot}
                initialCharacterKey={
                    pickerState.targetIndex !== null
                        ? characters[pickerState.targetIndex]?.role || ''
                        : ''
                }
            />
        </div>
    );
}
