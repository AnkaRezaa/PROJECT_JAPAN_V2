import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import ArticleBody from '@/Components/Features/News/ArticleBody';
import JapaneseReading from '@/Components/Features/Learning/JapaneseReading';
import GuestNavbar from '@/Components/Layout/GuestNavbar';
import GuestFooter from '@/Components/Layout/GuestFooter';
import SeoHead from '@/Components/SEO/SeoHead';

function NewsLayout({ publicView, children }) {
    return publicView ? <><GuestNavbar />{children}<GuestFooter /></> : <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}

export default function NewsShow({ newsItem, relatedNews = [], publicView = false, seo = {} }) {
    const { props } = usePage();
    const hidePublicMarketing = Boolean(props.featureFlags?.hidePublicMarketing);
    const registerHref = hidePublicMarketing ? '/daftar-beta' : '/register';
    const registerLabel = hidePublicMarketing ? 'Daftar Beta Gratis' : 'Daftar Gratis Sekarang';

    const bodyContainerRef = useRef(null);
    const [tocHeadings, setTocHeadings] = useState([]);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const container = bodyContainerRef.current;
        if (!container) return;
        const nodes = Array.from(container.querySelectorAll('h2, h3'));
        const parsed = nodes
            .map((el, idx) => {
                const text = (el.textContent || '').trim();
                if (!text) return null;
                if (!el.id) {
                    const slug = text
                        .toLowerCase()
                        .replace(/[^\p{L}\p{N}]+/gu, '-')
                        .replace(/^-+|-+$/g, '');
                    el.id = slug ? `sec-${slug}-${idx}` : `sec-${idx}`;
                }
                return {
                    id: el.id,
                    text,
                    level: el.tagName.toLowerCase(),
                };
            })
            .filter(Boolean);
        setTocHeadings(parsed.length >= 2 ? parsed : []);
    }, [newsItem?.id, newsItem?.body]);

    const handleCopyLink = async () => {
        if (typeof window === 'undefined') return;
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Fallback silent
        }
    };

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${newsItem.title} — ${shareUrl}`)}`;

    const images = newsItem.attachments.filter((item) => item.file_type === 'image');
    const documents = newsItem.attachments.filter((item) => item.file_type === 'document');
    const videos = newsItem.attachments.filter((item) => item.file_type === 'video_embed');
    const cover = newsItem.thumbnail_url || newsItem.cover_url || images[0]?.url;

    return (
        <NewsLayout publicView={publicView}>
            {publicView ? <SeoHead seo={seo} /> : <Head title={newsItem.seo_title || `${newsItem.title} - TOKU-UP News`}>
                <meta name="description" content={newsItem.seo_description || newsItem.excerpt || 'Berita terbaru dari TOKU-UP.'} />
            </Head>}

            <main className={`min-h-screen pb-16 dark:bg-gray-950 ${publicView ? 'bg-white [overflow-wrap:anywhere]' : 'bg-transparent'}`}>
                <article>
                    <header className="border-b border-gray-100 bg-gray-50 py-8 dark:border-gray-800 dark:bg-gray-900/40">
                        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                            <Link href={route(publicView ? 'public.news.index' : 'user.news.index')} className="inline-flex min-h-11 items-center gap-2 text-sm font-black text-brand-600 dark:text-brand-400">
                                <ArrowBackIcon sx={{ fontSize: 18 }} />
                                Kembali ke Portal Berita
                            </Link>
                            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                                    <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-700 dark:bg-[#12351f] dark:text-green-200">{newsItem.category?.replaceAll('-', ' ') || 'platform'}</span>
                                    <AccessTimeIcon sx={{ fontSize: 15 }} />
                                    {newsItem.published_label || 'TOKU-UP News'}
                                    <span aria-hidden="true">·</span>
                                    <span>{newsItem.reading_time_minutes || 1} menit baca</span>
                                </div>

                                {/* Share Buttons */}
                                <div className="flex items-center gap-2">
                                    <a
                                        href={whatsappHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                    >
                                        <ShareOutlinedIcon sx={{ fontSize: 15 }} />
                                        <span>WhatsApp</span>
                                    </a>
                                    <button
                                        type="button"
                                        onClick={handleCopyLink}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                                    >
                                        <ContentCopyIcon sx={{ fontSize: 14 }} />
                                        <span>{copied ? 'Tautan disalin!' : 'Salin Link'}</span>
                                    </button>
                                </div>
                            </div>

                            <h1 className="mt-4 max-w-4xl text-3xl font-black leading-tight text-gray-900 dark:text-white md:text-5xl">
                                {newsItem.title}
                            </h1>
                            {newsItem.excerpt && (
                                <p className="mt-5 max-w-3xl text-base leading-relaxed text-gray-500 dark:text-gray-400 md:text-lg">
                                    {newsItem.excerpt}
                                </p>
                            )}
                        </div>
                    </header>

                    {cover && (
                        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
                            <figure>
                                <img src={cover} alt={newsItem.cover_image_alt || newsItem.title} className="max-h-[520px] w-full rounded-3xl object-cover shadow-sm" />
                                {newsItem.cover_image_caption && <figcaption className="mt-3 text-sm text-gray-500 dark:text-gray-400">{newsItem.cover_image_caption}</figcaption>}
                            </figure>
                        </div>
                    )}

                    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8">
                        <div className="min-w-0">
                            <div ref={bodyContainerRef}>
                                <ArticleBody html={newsItem.body} className={publicView ? 'public-news-body' : ''} />
                            </div>

                            {newsItem.reading_blocks?.length > 0 && (
                                <section className="mt-8 space-y-4 border-t border-gray-100 pt-8 dark:border-gray-800">
                                    <div>
                                        <h2 className="text-lg font-black text-gray-900 dark:text-white">Bantuan Baca</h2>
                                        {!publicView && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Romaji dan terjemahan mengikuti pengaturan akun Anda.</p>}
                                    </div>
                                    {newsItem.reading_blocks.map((block, index) => (
                                        <div key={`${block.japanese}-${index}`} className="rounded-2xl border border-sky-100 bg-sky-50/50 p-5 dark:border-sky-900/40 dark:bg-sky-950/20">
                                            <JapaneseReading {...block} className="text-lg font-bold leading-8 text-gray-900 dark:text-white" />
                                        </div>
                                    ))}
                                </section>
                            )}

                            {images.length > 1 && (
                                <section className="mt-10">
                                    <h2 className="text-lg font-black text-gray-900 dark:text-white">Galeri</h2>
                                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        {images.slice(1).map((item) => (
                                            <img key={item.id} src={item.url} alt={item.file_name} className="aspect-[16/10] rounded-2xl object-cover" />
                                        ))}
                                    </div>
                                </section>
                            )}

                            {videos.length > 0 && (
                                <section className="mt-10 space-y-4">
                                    <h2 className="text-lg font-black text-gray-900 dark:text-white">Video Terkait</h2>
                                    {videos.map((item) => (
                                        <a key={item.id} href={item.video_embed_url} target="_blank" rel="noreferrer" className="block rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm font-bold text-brand-600 dark:border-gray-800 dark:bg-gray-900 dark:text-brand-400">
                                            {item.video_embed_url}
                                        </a>
                                    ))}
                                </section>
                            )}

                            {/* Public Blog CTA Banner */}
                            {publicView && (
                                <section className="mt-12 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-amber-50/60 p-6 shadow-xs dark:border-emerald-900/60 dark:from-emerald-950/40 dark:via-gray-900 dark:to-gray-900 sm:p-8">
                                    <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                        Mulai Belajar di TOKU-UP
                                    </span>
                                    <h2 className="mt-3 text-xl font-black text-gray-900 dark:text-white sm:text-2xl">
                                        Siap praktek langsung materi JLPT &amp; JFT-Basic?
                                    </h2>
                                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                                        Gabung dan ikuti roadmap belajar harian, flashcard interaktif, latihan Dokkai, hingga simulasi ujian lengkap.
                                    </p>
                                    <div className="mt-5 flex flex-wrap items-center gap-3">
                                        <Link
                                            href={registerHref}
                                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white transition hover:bg-emerald-800"
                                        >
                                            <span>{registerLabel}</span>
                                            <ArrowForwardIcon sx={{ fontSize: 17 }} />
                                        </Link>
                                        <Link
                                            href="/roadmap"
                                            className="inline-flex h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                                        >
                                            Lihat Roadmap Belajar
                                        </Link>
                                    </div>
                                </section>
                            )}
                        </div>

                        <aside className="space-y-6">
                            {tocHeadings.length > 0 && (
                                <nav aria-label="Daftar isi artikel" className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                    <h2 className="text-sm font-black uppercase tracking-wider text-gray-900 dark:text-white">Daftar Isi</h2>
                                    <ul className="mt-3 space-y-2 text-sm">
                                        {tocHeadings.map((item) => (
                                            <li key={item.id} className={item.level === 'h3' ? 'pl-3' : ''}>
                                                <a
                                                    href={`#${item.id}`}
                                                    className="block leading-snug text-gray-600 transition hover:text-emerald-700 dark:text-gray-300 dark:hover:text-emerald-400"
                                                >
                                                    {item.text}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </nav>
                            )}

                            {documents.length > 0 && (
                                <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                    <h2 className="text-sm font-black uppercase tracking-wider text-gray-900 dark:text-white">Lampiran</h2>
                                    <div className="mt-4 space-y-3">
                                        {documents.map((item) => (
                                            <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-gray-100 p-3 text-sm font-bold text-gray-700 hover:text-brand-600 dark:border-gray-800 dark:text-gray-300 dark:hover:text-brand-400">
                                                <AttachFileIcon sx={{ fontSize: 18 }} />
                                                <span className="min-w-0 truncate">{item.file_name}</span>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                <h2 className="text-sm font-black uppercase tracking-wider text-gray-900 dark:text-white">Ditulis oleh</h2>
                                <p className="mt-3 text-sm font-bold text-gray-700 dark:text-gray-300">{newsItem.author_name || 'TOKU-UP'}</p>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{newsItem.reading_time_minutes || 1} menit waktu baca</p>
                            </div>

                            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                                <h2 className="text-sm font-black uppercase tracking-wider text-gray-900 dark:text-white">Berita Lainnya</h2>
                                <div className="mt-4 space-y-4">
                                    {relatedNews.map((item) => (
                                        <Link key={item.id} href={publicView ? item.url : route('user.news.show', item.slug || item.id)} className="block border-b border-gray-100 pb-4 last:border-0 last:pb-0 dark:border-gray-800">
                                            <p className="text-sm font-black leading-snug text-gray-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400">{item.title}</p>
                                            <p className="mt-1 text-xs font-bold text-gray-400">{item.published_label}</p>
                                        </Link>
                                    ))}
                                    {relatedNews.length === 0 && (
                                        <p className="text-sm text-gray-400">Belum ada rekomendasi lain.</p>
                                    )}
                                </div>
                            </div>
                        </aside>
                    </div>
                </article>
            </main>
        </NewsLayout>
    );
}
