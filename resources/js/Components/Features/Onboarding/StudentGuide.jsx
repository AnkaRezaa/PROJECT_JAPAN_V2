import React, { useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import HelpOutlineRounded from '@mui/icons-material/HelpOutlineRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import MyLocationRounded from '@mui/icons-material/MyLocationRounded';
import { guideTopics, resolveUserPageKey } from './guideTopics';

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-sky-500';
const sessionPages = ['live_room', 'quick_quiz', 'mixed_quiz', 'quiz_runner', 'dokkai_runner', 'checkout'];

function visibleTarget(key) {
    if (!key) return null;
    return Array.from(document.querySelectorAll(`[data-tour="${key}"]`))
        .find((node) => !node.disabled && node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
}

function showTarget(node) {
    // Let the dialog release its focus trap and scroll lock before moving focus.
    window.setTimeout(() => {
        if (!node.isConnected) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!node.hasAttribute('tabindex') && node.tabIndex < 0) {
            node.tabIndex = -1;
            node.addEventListener('blur', () => node.removeAttribute('tabindex'), { once: true });
        }
        node.focus({ preventScroll: true });
        node.scrollIntoView({ block: node.offsetHeight > window.innerHeight ? 'start' : 'center', behavior: reduced ? 'instant' : 'smooth' });
        const ring = { outline: '4px solid #0284c7', outlineOffset: '3px' };
        node.animate?.([ring, ring], { duration: 3500 });
    }, 0);
}

export function GuideButton({ pageKey }) {
    const { auth } = usePage().props;
    const [open, setOpen] = useState(false);
    if (auth?.user?.role !== 'user') return null;

    return (
        <>
            <button type="button" title="Panduan Interaktif" aria-label="Panduan Interaktif" aria-haspopup="dialog"
                onKeyDown={(event) => event.stopPropagation()}
                onClick={() => setOpen(true)}
                className={`inline-grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-50 text-sky-800 hover:bg-sky-100 dark:bg-sky-950 dark:text-sky-200 ${focusRing}`}>
                <HelpOutlineRounded sx={{ fontSize: 22 }} />
            </button>
            {open && <StudentGuide pageKey={pageKey} onClose={() => setOpen(false)} />}
        </>
    );
}

export default function StudentGuide({ pageKey, onClose }) {
    const { component, url } = usePage();
    const current = pageKey || resolveUserPageKey(component, url);
    const [query, setQuery] = useState('');
    const topics = guideTopics(current, query);
    const [expanded, setExpanded] = useState(() => topics[0].pages.includes(current) ? topics[0].id : null);
    const list = useRef(null);
    const search = useRef(null);

    function filter(value) {
        setQuery(value);
        setExpanded(null);
        list.current.scrollTop = 0;
    }

    const hasLocalTopic = topics.some((topic) => topic.pages.includes(current));
    return (
        <Dialog open onClose={onClose} className="relative z-[2000]" data-student-guide>
            <DialogBackdrop className="fixed inset-0 bg-slate-950/40" />
            <div className="fixed inset-0 flex items-end justify-end sm:items-stretch">
                <DialogPanel
                    onKeyDown={(event) => {
                        // Keep number, space and Enter shortcuts out of the lesson behind the guide.
                        if (event.key !== 'Escape') event.stopPropagation();
                    }}
                    className="flex max-h-[92dvh] w-full min-w-0 flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl dark:bg-gray-900 dark:text-white sm:max-h-none sm:max-w-[27rem] sm:rounded-none">
                    <div className="relative shrink-0 border-b border-slate-200 bg-gradient-to-br from-sky-50 via-sky-50 to-emerald-50 px-5 pb-4 pt-5 dark:border-gray-700 dark:from-slate-800 dark:via-slate-800 dark:to-teal-950">
                        <div className="flex items-center gap-3">
                            <img src="/images/study/toku-guide.webp" alt="" width="64" height="64" className="h-14 w-14 object-contain" />
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-extrabold uppercase tracking-widest text-sky-800 dark:text-sky-300">TOKU-UP</p>
                                <DialogTitle className="text-xl font-extrabold tracking-tight">Panduan belajar</DialogTitle>
                            </div>
                            <button type="button" data-autofocus aria-label="Tutup panduan" onClick={onClose}
                                className={`grid h-10 w-10 place-items-center rounded-full hover:bg-sky-100 dark:hover:bg-slate-700 ${focusRing}`}>
                                <CloseRounded />
                            </button>
                        </div>
                        <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-sky-500 dark:border-gray-600 dark:bg-gray-900">
                            <SearchRounded className="text-slate-500 dark:text-slate-400" />
                            <input ref={search} aria-label="Cari topik panduan" placeholder="Cari kelas, nilai ujian, kode akses…" value={query}
                                onChange={(e) => filter(e.target.value)}
                                className="h-11 min-w-0 flex-1 truncate border-0 bg-transparent p-0 text-base placeholder:text-slate-500 focus:outline-none focus:ring-0 dark:placeholder:text-slate-400" />
                            {query && <button type="button" aria-label="Hapus pencarian" className={`h-10 w-9 rounded-lg ${focusRing}`}
                                onClick={() => { filter(''); search.current.focus(); }}><CloseRounded fontSize="small" /></button>}
                        </div>
                    </div>
                    <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                        <p aria-live="polite" className="pb-2 pt-5 text-xs font-extrabold text-slate-600 dark:text-slate-300">
                            {query.trim() ? `${topics.length} topik ditemukan` : hasLocalTopic ? 'Di halaman ini' : 'Topik bantuan'}
                        </p>
                        {!topics.length && (
                            <div className="py-6 text-center">
                                <p className="font-bold">Belum ada topik yang cocok</p>
                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Coba kata lain seperti “kelas” atau “ujian”.</p>
                                <button type="button" className={`mt-3 rounded-xl px-4 py-3 text-sm font-bold text-sky-700 dark:text-sky-300 ${focusRing}`}
                                    onClick={() => { filter(''); search.current.focus(); }}>Lihat semua topik</button>
                            </div>
                        )}
                        {topics.map((topic, index) => {
                            const active = topic.id === expanded;
                            const target = active && visibleTarget(topic.targets?.[current]);
                            const [href, action] = topic.link;
                            const canNavigate = active && !sessionPages.includes(current) && url !== href && url.split('?')[0] !== href;
                            const other = index > 0 && !topic.pages.includes(current) && topics[index - 1].pages.includes(current);
                            return (
                                <React.Fragment key={topic.id}>
                                    {!query.trim() && other && <h3 className="pb-2 pt-6 text-xs font-extrabold text-slate-600 dark:text-slate-300">Topik lainnya</h3>}
                                    <div className={active ? 'mb-2 rounded-2xl bg-sky-50 ring-1 ring-inset ring-sky-200 dark:bg-sky-950/40 dark:ring-sky-800' : 'border-b border-slate-100 dark:border-gray-800'}>
                                        <button type="button" aria-expanded={active} aria-controls={`guide-${topic.id}`}
                                            onClick={() => setExpanded(active ? null : topic.id)}
                                            className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-sm font-bold hover:text-sky-700 dark:hover:text-sky-300 ${focusRing}`}>
                                            {topic.title}
                                            <ExpandMoreRounded className={active ? 'rotate-180' : ''} fontSize="small" />
                                        </button>
                                        <div hidden={!active} id={`guide-${topic.id}`} className="px-3 pb-4">
                                            <ol className="space-y-3">
                                                {topic.steps.map((step, i) => (
                                                    <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                                                        <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-100 text-xs font-bold text-sky-800 dark:bg-sky-900 dark:text-sky-100">{i + 1}</span>
                                                        {step}
                                                    </li>
                                                ))}
                                            </ol>
                                            {target ? (
                                                <button type="button" className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-3 text-sm font-bold text-white hover:bg-sky-800 ${focusRing}`}
                                                    onClick={() => { onClose(); showTarget(target); }}>
                                                    <MyLocationRounded fontSize="small" /> Tunjukkan di halaman
                                                </button>
                                            ) : canNavigate && (
                                                <Link href={href} onClick={onClose} className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-3 text-sm font-bold text-white hover:bg-sky-800 ${focusRing}`}>
                                                    {action} <ArrowForwardRounded fontSize="small" />
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                </React.Fragment>
                            );
                        })}
                    </div>
                </DialogPanel>
            </div>
        </Dialog>
    );
}
