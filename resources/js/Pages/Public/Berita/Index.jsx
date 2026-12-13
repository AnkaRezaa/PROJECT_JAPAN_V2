import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import GuestNavbar from '@/Components/Layout/GuestNavbar';
import GuestFooter from '@/Components/Layout/GuestFooter';
import SeoHead from '@/Components/SEO/SeoHead';
import NewsPreview from '@/Components/Features/News/NewsPreview';
import Pagination from '@/Components/Features/Table/Pagination';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';

export default function Index({ news, filters = {}, categories = [], seo }) {
    const [search, setSearch] = useState(filters.search || '');
    const [category, setCategory] = useState(filters.category || '');
    const [busy, setBusy] = useState(false);

    const runFilter = (nextSearch, nextCategory) => {
        if (busy) return;
        setBusy(true);
        router.get(route('public.news.index'), { search: nextSearch.trim(), category: nextCategory }, {
            preserveScroll: true,
            onFinish: () => setBusy(false),
        });
    };

    const submit = (event) => {
        event.preventDefault();
        runFilter(search, category);
    };

    const handleCategorySelect = (nextCategory) => {
        setCategory(nextCategory);
        runFilter(search, nextCategory);
    };

    const isFirstPage = (news?.current_page || 1) === 1;
    const hasFilter = Boolean((filters.search || '').trim() || filters.category);
    const items = news?.data || [];
    const featuredItem = isFirstPage && !hasFilter && items.length > 0 ? items[0] : null;
    const gridItems = featuredItem ? items.slice(1) : items;

    return (
        <>
            <SeoHead seo={seo} />
            <GuestNavbar />
            <main className="min-h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-white">
                {/* Editorial Blog Header */}
                <section className="border-b border-gray-200/80 bg-gradient-to-b from-emerald-50/70 via-white to-white px-4 py-10 dark:border-gray-800 dark:from-emerald-950/25 dark:via-gray-950 dark:to-gray-950 sm:px-6 lg:px-8 lg:py-14">
                    <div className="mx-auto max-w-6xl">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <AutoStoriesOutlinedIcon sx={{ fontSize: 15 }} />
                            TOKU-UP Blog &amp; Berita
                        </span>
                        <h1 className="mt-3 text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-4xl">
                            Artikel &amp; Berita Bahasa Jepang
                        </h1>
                        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-gray-600 dark:text-gray-300 sm:text-base">
                            Tips belajar JLPT &amp; JFT-Basic, panduan kanji dan kosakata, serta pembaruan terbaru dari platform TOKU-UP.
                        </p>

                        {/* Search & Category Pills */}
                        <form onSubmit={submit} className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="relative flex-1">
                                <SearchIcon sx={{ fontSize: 18 }} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="search"
                                    maxLength={150}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari artikel, tips JLPT, atau pengumuman..."
                                    aria-label="Cari berita"
                                    className="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={busy}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-bold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-60"
                            >
                                <SearchIcon aria-hidden="true" sx={{ fontSize: 18 }} />
                                {busy ? 'Mencari...' : 'Cari'}
                            </button>
                        </form>

                        {categories.length > 0 && (
                            <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filter kategori">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleCategorySelect('')}
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                                        category === ''
                                            ? 'bg-emerald-700 text-white shadow-xs'
                                            : 'border border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                                    }`}
                                >
                                    Semua
                                </button>
                                {categories.map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleCategorySelect(value)}
                                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                                            category === value
                                                ? 'bg-emerald-700 text-white shadow-xs'
                                                : 'border border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                                        }`}
                                    >
                                        {value.replaceAll('-', ' ')}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                    {/* Featured Article */}
                    {featuredItem && (
                        <article className="mb-10 grid overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-[1.15fr_1fr]">
                            {featuredItem.thumbnail_url ? (
                                <Link href={featuredItem.url} className="block overflow-hidden bg-gray-100 dark:bg-gray-800">
                                    <img
                                        src={featuredItem.thumbnail_url}
                                        alt={featuredItem.title}
                                        className="h-full min-h-[240px] max-h-[360px] w-full object-cover transition duration-300 hover:scale-[1.02]"
                                    />
                                </Link>
                            ) : (
                                <div className="flex min-h-[220px] items-center justify-center bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white">
                                    <AutoStoriesOutlinedIcon sx={{ fontSize: 56 }} className="opacity-80" />
                                </div>
                            )}
                            <div className="flex flex-col justify-center p-6 sm:p-8">
                                <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800 capitalize dark:bg-emerald-950 dark:text-emerald-300">
                                        {featuredItem.category ? featuredItem.category.replaceAll('-', ' ') : 'Artikel Pilihan'}
                                    </span>
                                    {featuredItem.published_label && (
                                        <span className="text-gray-500 dark:text-gray-400">{featuredItem.published_label}</span>
                                    )}
                                    {featuredItem.reading_time_minutes && (
                                        <span className="text-gray-400">· {featuredItem.reading_time_minutes} menit baca</span>
                                    )}
                                </div>
                                <h2 className="mt-3 text-xl font-black leading-snug text-gray-900 dark:text-white sm:text-2xl">
                                    <Link href={featuredItem.url} className="hover:text-emerald-700 dark:hover:text-emerald-300">
                                        {featuredItem.title}
                                    </Link>
                                </h2>
                                {featuredItem.excerpt && (
                                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                                        {featuredItem.excerpt}
                                    </p>
                                )}
                                <div className="mt-6">
                                    <Link
                                        href={featuredItem.url}
                                        className="inline-flex items-center gap-1.5 text-sm font-black text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
                                    >
                                        Baca Artikel
                                        <ArrowForwardIcon sx={{ fontSize: 17 }} />
                                    </Link>
                                </div>
                            </div>
                        </article>
                    )}

                    <section aria-label="Daftar berita" aria-busy={busy}>
                        {gridItems.length > 0 ? (
                            <div className="grid gap-x-7 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                                {gridItems.map((item) => <NewsPreview key={item.id} item={item} />)}
                            </div>
                        ) : !featuredItem ? (
                            <p role="status" className="py-16 text-center text-gray-600 dark:text-gray-300">
                                {filters.search || filters.category ? 'Tidak ada berita yang sesuai.' : 'Belum ada berita.'}
                            </p>
                        ) : null}
                        <Pagination
                            links={news.links}
                            className="mt-8 flex-wrap [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center dark:[&_a]:!text-gray-200 dark:[&_a.pointer-events-none]:!text-gray-500"
                        />
                    </section>
                </div>
            </main>
            <GuestFooter />
        </>
    );
}
