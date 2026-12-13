import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import CloseIcon from '@mui/icons-material/Close';
import ReplayIcon from '@mui/icons-material/Replay';

/**
 * Parser aman (tanpa HTML mentah) untuk penanda papan tulis:
 * [coret]...[/coret] -> dicoret kemerahan
 * [hijau]...[/hijau] -> hijau penekanan
 */
export function renderBoardMarkup(boardText) {
    if (!boardText) return null;

    const lines = String(boardText).split(/\r?\n/);
    const tokenRegex = /(\[coret\].*?\[\/coret\]|\[hijau\].*?\[\/hijau\])/g;

    return lines.map((line, lineIdx) => {
        const isHeading = lineIdx === 0 && /^(POLA KALIMAT|RUMUS|CATATAN)/i.test(line.trim());
        const parts = line.split(tokenRegex);

        return (
            <div
                key={lineIdx}
                className={isHeading ? 'text-[11px] font-black uppercase tracking-widest text-amber-300 mb-0.5' : 'text-sm sm:text-[15px] leading-relaxed text-[#f4f6ee]'}
            >
                {parts.map((part, pIdx) => {
                    if (part.startsWith('[coret]') && part.endsWith('[/coret]')) {
                        return (
                            <span key={pIdx} className="line-through text-rose-300 font-semibold">
                                {part.slice(7, -8)}
                            </span>
                        );
                    }
                    if (part.startsWith('[hijau]') && part.endsWith('[/hijau]')) {
                        return (
                            <span key={pIdx} className="font-bold text-emerald-300">
                                {part.slice(7, -8)}
                            </span>
                        );
                    }
                    return <React.Fragment key={pIdx}>{part}</React.Fragment>;
                })}
            </div>
        );
    });
}

const SPEAKER_BADGE = {
    toku_sensei: { label: 'Toku-Sensei', className: 'bg-[#d4af37] text-[#231a00]' },
    toku_san: { label: 'Toku-san', className: 'bg-[#58CC02] text-white' },
    narrator: { label: 'Narator', className: 'bg-sky-500 text-white' },
};

export function renderFeatureCardsList(cards = [], highlightKey = null, compact = false) {
    if (!Array.isArray(cards) || cards.length === 0) return null;
    const hasHighlight = Boolean(highlightKey);
    const isAll = highlightKey === 'all';

    return (
        <div
            className={`absolute left-3 top-3 z-10 flex flex-col gap-1 overflow-y-auto pr-0.5 ${
                compact ? 'w-[54%] max-h-[88%]' : 'w-[58%] max-h-[90%] sm:left-4'
            }`}
        >
            {cards.map((card, idx) => {
                const isActive = isAll || (hasHighlight && card.key === highlightKey);
                const isDimmed = hasHighlight && !isAll && !isActive;
                const color = card.color || '#4F46E5';

                return (
                    <div
                        key={card.key || idx}
                        style={{ borderColor: color }}
                        className={`flex items-center gap-2 rounded-xl border-2 bg-[#fffdf6]/95 px-2 py-1 shadow-xs transition-all duration-300 ${
                            isActive
                                ? 'scale-[1.03] opacity-100 shadow-md ring-2 ring-[#d4af37]/70'
                                : isDimmed
                                    ? 'scale-[0.97] opacity-40'
                                    : 'opacity-95'
                        }`}
                    >
                        <span
                            style={{ backgroundColor: color }}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white"
                        >
                            {card.icon || '★'}
                        </span>
                        <div className="min-w-0 leading-tight">
                            <div className="truncate text-[11px] font-black text-[#26314d] sm:text-xs">
                                {card.title}
                            </div>
                            {card.subtitle && (
                                <div className="truncate text-[9px] font-semibold text-gray-500 sm:text-[10px]">
                                    {card.subtitle}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function TokuSenseiDialog({
    open,
    dialog,
    showBoard = false,
    showFeatureCards = false,
    onComplete,
    onSkip,
    finishLabel = 'Lanjut Belajar',
}) {
    const lines = useMemo(() => (Array.isArray(dialog?.lines) ? dialog.lines : []), [dialog]);
    const [lineIndex, setLineIndex] = useState(0);
    const [typedCount, setTypedCount] = useState(0);

    // Reset saat dialog dibuka atau data berubah
    useEffect(() => {
        if (!open) return;
        setLineIndex(0);
        setTypedCount(0);
    }, [open, dialog]);

    // Preload selektif hanya aset maskot yang digunakan pada dialog ini
    useEffect(() => {
        if (!open || lines.length === 0) return;
        const urls = new Set();
        lines.forEach((line) => {
            (line.characters || []).forEach((char) => {
                if (char?.mascot_url) urls.add(char.mascot_url);
            });
        });
        urls.forEach((url) => {
            const img = new Image();
            img.src = url;
        });
    }, [open, lines]);

    const currentLine = lines[lineIndex] || null;
    const fullText = currentLine?.text || '';
    const isTyping = typedCount < fullText.length;
    const isLastLine = lineIndex >= lines.length - 1;

    // Efek ketik huruf per huruf
    useEffect(() => {
        if (!open || !currentLine) return;
        if (typedCount >= fullText.length) return;

        const timer = window.setTimeout(() => {
            setTypedCount((prev) => Math.min(fullText.length, prev + 1));
        }, 22);

        return () => window.clearTimeout(timer);
    }, [open, currentLine, typedCount, fullText.length]);

    const handleAdvance = useCallback(() => {
        if (isTyping) {
            setTypedCount(fullText.length);
            return;
        }
        if (!isLastLine) {
            setLineIndex((prev) => prev + 1);
            setTypedCount(0);
        } else {
            onComplete?.();
        }
    }, [isTyping, fullText.length, isLastLine, onComplete]);

    // Navigasi keyboard: Escape untuk tutup, ArrowRight/Enter/Space untuk lanjut
    useEffect(() => {
        if (!open) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') {
                onSkip ? onSkip() : onComplete?.();
                return;
            }
            const tag = e.target?.tagName;
            if (e.key === 'ArrowRight') {
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
                    return;
                }
                e.preventDefault();
                handleAdvance();
                return;
            }
            if (e.key === 'Enter' || e.key === ' ') {
                if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'A') {
                    return;
                }
                e.preventDefault();
                handleAdvance();
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [open, onSkip, onComplete, handleAdvance]);

    // Isi papan tulis mewarisi isian terakhir yang terisi sampai baris saat ini
    const activeBoardText = useMemo(() => {
        if (!showBoard) return null;
        for (let i = lineIndex; i >= 0; i -= 1) {
            const b = lines[i]?.board;
            if (b && String(b).trim() !== '') {
                return b;
            }
        }
        return null;
    }, [showBoard, lines, lineIndex]);

    if (!open || lines.length === 0 || typeof document === 'undefined') return null;

    const handleReplay = () => {
        setLineIndex(0);
        setTypedCount(0);
    };

    const speakerMeta = SPEAKER_BADGE[currentLine?.speaker] || SPEAKER_BADGE.toku_sensei;
    const speakerLabel = currentLine?.speaker_label || speakerMeta.label;
    const characters = Array.isArray(currentLine?.characters) ? currentLine.characters : [];
    const progressPercent = Math.round(((lineIndex + 1) / lines.length) * 100);

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label={dialog?.title || 'Dialog Toku-Sensei'}
            className="fixed inset-0 z-[10070] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-5"
        >
            <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-3xl border-2 border-[#2b2b2b] bg-[#1c2a4a] shadow-2xl">
                {/* Panggung Visual Novel */}
                <div
                    className={`relative w-full overflow-hidden bg-gradient-to-b ${
                        showFeatureCards
                            ? 'min-h-[300px] aspect-[16/10] sm:aspect-[16/9] from-[#fdf3d7] via-[#f7e3b0] to-[#eec27f]'
                            : 'aspect-[16/10] sm:aspect-[16/9] from-[#f7e3b0] via-[#eec27f] via-60% to-[#a06a35]'
                    }`}
                >
                    {/* Tombol Tutup Minimalis */}
                    <button
                        type="button"
                        onClick={() => (onSkip ? onSkip() : onComplete?.())}
                        aria-label="Lewati"
                        title="Lewati"
                        className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#141e37]/80 text-white transition hover:bg-[#141e37]"
                    >
                        <CloseIcon sx={{ fontSize: 18 }} />
                    </button>

                    {/* Papan Tulis (khusus Mode Penjelasan Pola Kalimat) */}
                    {showBoard && activeBoardText && (
                        <div className="absolute left-3 right-3 top-3 z-10 max-h-[48%] overflow-y-auto rounded-lg border-[6px] border-[#8a6a44] bg-gradient-to-b from-[#2e4a3a] to-[#27402f] px-3.5 py-2.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.45),0_4px_10px_rgba(0,0,0,0.25)] font-japanese sm:left-4 sm:right-4 sm:px-4 sm:py-3">
                            {renderBoardMarkup(activeBoardText)}
                        </div>
                    )}

                    {/* Kartu Alur Fitur (khusus Mode Pembuka Kelas) */}
                    {showFeatureCards && Array.isArray(dialog?.feature_cards) && dialog.feature_cards.length > 0 && (
                        renderFeatureCardsList(dialog.feature_cards, currentLine?.highlight_key || null)
                    )}

                    {/* Multi-Maskot dengan Koordinat Bebas (%) */}
                    {characters.map((char, cIdx) => {
                        if (!char?.mascot_url) return null;
                        const isSpeaking = char.role === currentLine?.speaker;
                        const x = Number.isFinite(Number(char.x)) ? Number(char.x) : 50;
                        const y = Number.isFinite(Number(char.y)) ? Number(char.y) : 100;
                        const scale = Number.isFinite(Number(char.scale)) ? Number(char.scale) : 1;

                        return (
                            <img
                                key={`${char.mascot_id || 'm'}-${cIdx}`}
                                src={char.mascot_url}
                                alt={char.mascot_name || char.role || 'Maskot'}
                                className={`pointer-events-none absolute w-auto max-w-[44%] select-none object-contain transition-all duration-200 ${
                                    showBoard && activeBoardText ? 'max-h-[52%]' : 'max-h-[72%]'
                                } ${
                                    isSpeaking ? 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.28)]' : 'opacity-95'
                                }`}
                                style={{
                                    left: `${x}%`,
                                    bottom: `${100 - y}%`,
                                    zIndex: char.z_index || 2,
                                    transform: `translateX(-50%) scale(${scale}) scaleX(${char.flip ? -1 : 1})`,
                                    transformOrigin: 'bottom center',
                                }}
                            />
                        );
                    })}
                </div>

                {/* Kotak Dialog (HTML Mockup + Sentuhan Duolingo) */}
                <div
                    role="button"
                    tabIndex={0}
                    onClick={handleAdvance}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleAdvance();
                        }
                    }}
                    className="relative min-h-[124px] cursor-pointer border-t-[3px] border-[#d4af37] bg-gradient-to-b from-[#16233f] to-[#0e1830] px-4 pb-4 pt-6 text-left outline-none sm:px-5"
                >
                    <span
                        className={`absolute -top-3.5 left-4 rounded-md px-3.5 py-1 text-xs font-black tracking-wide shadow-sm ${speakerMeta.className}`}
                    >
                        {speakerLabel}
                    </span>

                    <p className="min-h-[48px] whitespace-pre-line font-japanese text-sm leading-relaxed text-[#f5f1e6] sm:text-base">
                        {fullText.slice(0, typedCount)}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-3">
                        {/* Progress bar Duolingo */}
                        <div className="relative h-2 w-28 overflow-hidden rounded-full bg-[#2b3b5e] sm:w-36">
                            <div
                                className="h-full rounded-full bg-[#58CC02] transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        {isLastLine && !isTyping ? (
                            <div
                                className="flex items-center gap-2"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    onClick={handleReplay}
                                    aria-label="Putar Ulang"
                                    title="Putar Ulang"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-[#16233f] text-[#d4af37] transition hover:bg-[#d4af37]/15"
                                >
                                    <ReplayIcon sx={{ fontSize: 18 }} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onComplete?.()}
                                    className="rounded-2xl bg-[#58CC02] px-5 py-2 text-xs font-black uppercase tracking-wide text-white shadow-[0_3px_0_0_#46A302] transition hover:brightness-105 active:translate-y-0.5 active:shadow-none"
                                >
                                    {finishLabel}
                                </button>
                            </div>
                        ) : (
                            <span className="animate-pulse text-sm font-black text-[#d4af37]">▾</span>
                        )}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
