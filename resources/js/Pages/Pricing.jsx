import React, { useState, useMemo } from 'react';
import CourseRatingSummary from '@/Components/Features/CourseReviews/CourseRatingSummary';
import { Link, usePage } from '@inertiajs/react';
import { motion, useReducedMotion } from 'framer-motion';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckIcon from '@mui/icons-material/Check';
import GroupsIcon from '@mui/icons-material/Groups';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SchoolIcon from '@mui/icons-material/School';
import { SeigaihaBand } from '@/Components/JapaneseIcons';
import Button from '@/Components/UI/Button';
import Footer from '@/Components/Layout/GuestFooter';
import GuestNavbar from '@/Components/Layout/GuestNavbar';
import FallEffect from '@/Components/theme/FallEffect';
import SeoHead from '@/Components/SEO/SeoHead';
import GuidedTour from '@/Components/Features/Onboarding/GuidedTour';
import heroStaticImage from '@/../Images/Mount-Fuji-New.jpg';

const faqs = [
  {
    name: 'Apa perbedaan Kelas Mandiri dan Kelas Mentor?',
    desc: 'Kelas Mandiri aktif setelah pembayaran berhasil. Sementara itu, Kelas Mentor aktif setelah pendaftaran disetujui oleh mentor.',
  },
  {
    name: 'Apakah saya bisa mencoba kelas sebelum membeli?',
    desc: 'Bisa. Buat akun gratis untuk mencoba materi preview yang tersedia di setiap kelas.',
  },
  {
    name: 'Kapan masa akses mulai dihitung?',
    desc: 'Masa akses Kelas Mandiri dimulai setelah pembayaran berhasil. Untuk Kelas Mentor, masa akses dimulai setelah pendaftaran disetujui oleh mentor.',
  },
  {
    name: 'Apakah Access Key masih bisa digunakan?',
    desc: 'Bisa. Masukkan Access Key kelas melalui menu Profil untuk membuka akses belajar.',
  },
];

const comparisons = [
  { label: 'Aktivasi akses', independent: 'Otomatis setelah pembayaran', mentored: 'Setelah persetujuan kloter' },
  { label: 'Jadwal belajar', independent: 'Fleksibel mengikuti ritme siswa', mentored: 'Mengikuti jadwal kelas' },
  { label: 'Pendampingan', independent: 'Roadmap dan evaluasi mandiri', mentored: 'Roadmap, mentor, dan ruang kelas' },
];

const formatDuration = (days) => {
  if (!days) return 'Mengikuti ketentuan kelas';
  if (days >= 365) return `${Math.round(days / 365)} tahun`;
  if (days >= 30) return `${Math.round(days / 30)} bulan`;
  return `${days} hari`;
};

function ClassThumbnail({ program }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="aspect-[16/8] overflow-hidden bg-slate-800">
      {program.thumbnail_url && !failed ? (
        <img
          src={program.thumbnail_url}
          alt={program.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-brand-300">
          <SchoolIcon sx={{ fontSize: 48 }} />
        </div>
      )}
    </div>
  );
}

function PlanRow({ plan, auth, programSlug }) {
  const isMentored = plan.scope_type === 'kloter';
  const targetHref = auth?.user
    ? (programSlug ? route('user.modul.program', programSlug) : route('user.kelas.index'))
    : route('register');

  return (
    <div className="py-3.5 first:pt-1 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="text-xs font-bold text-white">{plan.name}</h4>
            <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${isMentored ? 'border-achievement-400/35 bg-achievement-400/10 text-achievement-100' : 'border-brand-300/35 bg-brand-300/10 text-brand-300'}`}>
              {plan.scope_label}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-400">{formatDuration(plan.duration_days)}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-black text-white">{plan.price_formatted}</p>
        </div>
      </div>
      {plan.description && <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-300">{plan.description}</p>}
      <Button
        href={targetHref}
        variant="outline"
        className="mt-2.5 min-h-10 w-full !rounded-xl !border-slate-700 !py-1.5 !text-xs !text-slate-200 hover:!border-brand-400 hover:!bg-slate-800 hover:!text-white"
      >
        {auth?.user ? (isMentored ? 'Pilih Kloter & Daftar' : 'Beli Akses Mandiri') : 'Daftar untuk Beli'}
      </Button>
    </div>
  );
}

function ClassContents({ modules = [] }) {
  if (modules.length === 0) {
    return <p className="text-sm text-slate-300">Materi preview sedang disiapkan.</p>;
  }

  return (
    <details className="group/details">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-black text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
        <span>Lihat isi kelas ({modules.length} Week)</span>
        <span className="text-lg text-brand-300 transition-transform group-open/details:rotate-45">+</span>
      </summary>
      <div className="mt-4 divide-y divide-slate-800 border-y border-slate-800">
        {modules.map((module) => (
          <div key={module.id} className="py-3">
            <p className="text-xs font-black uppercase text-brand-300">Week {module.week_number}</p>
            <p className="mt-1 text-sm font-bold text-white">{module.title}</p>
            <p className="mt-1 text-xs leading-5 text-slate-300">
              {module.presentations_count || 0} PPT
              {' · '}{module.flashcards_count || 0} set flashcard
              {' · '}{module.quizzes_count || 0} kuis
            </p>
          </div>
        ))}
      </div>
    </details>
  );
}

function ClassCard({ program, auth }) {
  const plans = program.payment_plans || [];
  const cheapestPlan = plans[0];
  const hasMentoredPlan = plans.some((p) => p.scope_type === 'kloter');
  const hasIndependentPlan = plans.some((p) => p.scope_type !== 'kloter');
  const trialHref = auth?.user
    ? route('user.modul.program', program.slug)
    : route('register');

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-800/40 transition-colors duration-300 hover:border-brand-400/40">
      <ClassThumbnail program={program} />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-300">
          {program.level && <span className="rounded-full border border-brand-300/30 bg-brand-300/10 px-2.5 py-0.5 text-brand-300">{program.level}</span>}
          {hasMentoredPlan && (
            <span className="rounded-full border border-achievement-400/30 bg-achievement-400/10 px-2.5 py-0.5 text-[11px] text-achievement-200">
              Bimbingan Mentor
            </span>
          )}
          {hasIndependentPlan && !hasMentoredPlan && (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] text-emerald-200">
              Belajar Mandiri
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-slate-400"><MenuBookIcon sx={{ fontSize: 16 }} />{program.weeks_count || 0} Week</span>
          {program.instructor_name && <span className="inline-flex min-w-0 items-center gap-1 text-slate-400"><GroupsIcon sx={{ fontSize: 16 }} /><span className="truncate">{program.instructor_name}</span></span>}
        </div>

        <h2 className="mt-4 text-xl font-black leading-snug text-white">{program.title}</h2>
        <CourseRatingSummary summary={program.review_summary} title={program.title} tone="dark" />
        {program.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-300">{program.description}</p>}

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand-400/20 bg-brand-400/5 px-3 py-2 text-xs font-semibold text-brand-200">
          <CheckIcon sx={{ fontSize: 16 }} className="text-brand-300" />
          <span>Trial 7 Hari Tersedia · Week 1 Terbuka Penuh</span>
        </div>

        <div className="mt-5 border-t border-slate-800 pt-4"><ClassContents modules={program.preview_modules} /></div>

        <div className="mt-5 flex flex-1 flex-col justify-end border-t border-slate-800 pt-5">
          <Button
            href={trialHref}
            className="min-h-11 w-full !rounded-xl !bg-brand-600 !text-white hover:!bg-brand-500 shadow-sm"
          >
            <PlayArrowIcon sx={{ fontSize: 18 }} className="mr-1" />
            {auth?.user ? 'Coba Gratis Minggu 1' : 'Daftar & Coba Gratis Minggu 1'}
          </Button>
          <p className="mt-2 text-center text-[11px] font-semibold text-slate-400">
            Akses materi & latihan Hari 1–7 tanpa komitmen biaya
          </p>

          {plans.length > 0 ? (
            <details className="group/plans mt-3 rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5 transition-colors">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-400">
                <div>
                  <span className="text-slate-400">Beli Akses mulai </span>
                  <span className="font-black text-white">{cheapestPlan.price_formatted}</span>
                </div>
                <span className="text-xs font-bold text-brand-300 transition-transform group-open/plans:rotate-45">+</span>
              </summary>
              <div className="mt-3 divide-y divide-slate-800 border-t border-slate-800 pt-1">
                {plans.map((plan) => (
                  <PlanRow key={plan.id} plan={plan} auth={auth} programSlug={program.slug} />
                ))}
              </div>
            </details>
          ) : (
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/40 p-3.5 text-center">
              <p className="text-xs font-bold text-white">Paket berbayar segera dibuka</p>
              <p className="mt-1 text-[11px] text-slate-400">Kamu tetap dapat menikmati preview Week 1 secara gratis.</p>
            </div>
          )}

          <Link
            href={route('public.classes.show', program.slug)}
            className="mt-3 text-center text-xs font-bold text-slate-400 hover:text-brand-300"
          >
            Lihat silabus kurikulum lengkap →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function Pricing({ programs = [], seo = {} }) {
  const { auth } = usePage().props;
  const [openFaq, setOpenFaq] = useState(null);
  const [modelFilter, setModelFilter] = useState('all');
  const reduceMotion = useReducedMotion();
  const reveal = reduceMotion
    ? {}
    : {
      initial: { opacity: 0, y: 20 },
      whileInView: { opacity: 1, y: 0 },
      viewport: { once: true, amount: 0.14 },
      transition: { duration: 0.5, ease: 'easeOut' },
    };

  const filteredPrograms = useMemo(() => {
    if (modelFilter === 'mentor') {
      return programs.filter((p) => (p.payment_plans || []).some((plan) => plan.scope_type === 'kloter'));
    }
    if (modelFilter === 'independent') {
      return programs.filter((p) => (p.payment_plans || []).some((plan) => plan.scope_type !== 'kloter'));
    }
    return programs;
  }, [programs, modelFilter]);

  return (
    <>
      <div className="hidden sm:block">
        <FallEffect />
      </div>
      <SeoHead seo={seo} />
      <GuestNavbar />

      <main className="overflow-hidden bg-white">
        <section className="relative isolate overflow-hidden border-b border-gray-100 bg-[#F7FAF8] px-5 py-16 sm:px-8 sm:py-20 lg:px-20 lg:py-24">
          <img
            src={heroStaticImage}
            alt="Pemandangan Gunung Fuji Jepang"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_35%] sm:object-center opacity-45"
          />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-white/85 via-white/55 to-white/95" />

          <div className="relative mx-auto max-w-4xl text-center">
            <h1 className="mx-auto mt-4 max-w-3xl break-words text-[2rem] font-black leading-tight text-ink-900 sm:text-4xl lg:text-5xl">Pilih Kelas dan Cara Belajar yang Sesuai dengan Kebutuhanmu.</h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ink-600 sm:text-base">Temukan pilihan kelas JLPT N3 di TokuUp. Mulai belajar secara mandiri atau dapatkan pendampingan mentor sesuai dengan kebutuhan dan ritme belajarmu.</p>
            
            <div className="mx-auto mt-9 grid min-w-0 max-w-xl grid-cols-3 gap-2.5 sm:gap-4">
              {[
                { label: 'Pilihan Kelas', value: `${programs.length} Program`, icon: <SchoolIcon sx={{ fontSize: 18 }} className="text-brand-700" /> },
                { label: 'Metode Belajar', value: 'Mandiri atau bersama mentor', icon: <GroupsIcon sx={{ fontSize: 18 }} className="text-emerald-700" /> },
                { label: 'Materi Belajar', value: 'Materi dan latihan pendukung pembelajaran', icon: <CheckIcon sx={{ fontSize: 18 }} className="text-achievement-700" /> },
              ].map(({ label, value, icon }) => (
                <div key={label} className="flex flex-col items-center justify-center rounded-2xl border border-white/90 bg-white/80 p-3 shadow-sm backdrop-blur-sm transition-all hover:border-brand-200 hover:shadow-md sm:p-4">
                  <div className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50/80 sm:h-8 sm:w-8">
                    {icon}
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-500 sm:text-[11px]">{label}</p>
                  <p className="mt-0.5 text-xs font-black text-ink-900 sm:text-sm">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <SeigaihaBand />

        <motion.section {...reveal} className="bg-slate-900 px-5 py-16 text-white sm:px-8 lg:px-20 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div><p className="text-xs font-black uppercase text-brand-300">Katalog Program</p><h2 className="mt-2 text-3xl font-black">Pilihan Kelas Aktif</h2><p className="mt-1.5 text-sm text-slate-300">Temukan kelas yang tepat untuk perjalanan belajarmu.</p></div>
              <p className="text-sm font-semibold text-slate-400">{filteredPrograms.length} dari {programs.length} kelas tampil</p>
            </div>

            <div className="mb-8 flex flex-wrap gap-2.5">
              {[
                { id: 'all', label: `Semua Kelas (${programs.length})` },
                { id: 'mentor', label: 'Bimbingan Mentor (Kloter)' },
                { id: 'independent', label: 'Belajar Mandiri (Self-Paced)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModelFilter(tab.id)}
                  className={`h-10 rounded-full px-4 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
                    modelFilter === tab.id
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filteredPrograms.length > 0 ? (
              <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredPrograms.map((program) => <ClassCard key={program.id} program={program} auth={auth} />)}
              </div>
            ) : (
              <div className="border border-dashed border-slate-700 px-6 py-16 text-center">
                <SchoolIcon className="text-brand-300" sx={{ fontSize: 40 }} />
                <h2 className="mt-4 text-lg font-black">Kelas tidak ditemukan untuk kategori ini</h2>
                <p className="mt-2 text-sm text-slate-300">Pilih tab Semua Kelas untuk melihat seluruh program yang tersedia.</p>
                <button
                  type="button"
                  onClick={() => setModelFilter('all')}
                  className="mt-4 text-xs font-bold text-brand-300 hover:underline"
                >
                  Lihat semua kelas
                </button>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-4 border-t border-slate-800 pt-8 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="font-black">Ingin Mencoba Materi TokuUp Terlebih Dahulu?</p><p className="mt-1 text-sm text-slate-300">Daftar gratis untuk mengakses materi preview dan latihan dasar sebelum memilih kelas.</p></div>
              <Button href={auth?.user ? (programs[0]?.slug ? route('user.modul.program', programs[0].slug) : '#pilihan-kelas') : route('register')} className="w-full !rounded-xl !bg-brand-600 !text-white hover:!bg-brand-500 sm:w-auto">Coba Gratis</Button>
            </div>
          </div>
        </motion.section>

        <motion.section {...reveal} className="bg-white px-5 py-16 sm:px-8 lg:px-20 lg:py-24">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-6 border-b border-gray-200 pb-8 md:grid-cols-[0.8fr_1.2fr] md:items-end">
              <div><p className="text-xs font-black uppercase text-learning-700">Bandingkan akses</p><h2 className="mt-3 text-3xl font-black text-ink-900">Belajar Mandiri atau Bersama Mentor?</h2></div>
              <p className="max-w-xl text-sm leading-7 text-ink-600 md:justify-self-end">Keduanya menggunakan kurikulum dan roadmap yang sama. Perbedaannya ada pada pengaturan jadwal belajar dan pendampingan mentor.</p>
            </div>

            <div className="mt-8 overflow-x-auto">
              <div className="min-w-[660px]">
                <div className="grid grid-cols-[0.8fr_1fr_1fr] border-b border-gray-200 pb-4 text-sm"><span className="font-bold text-ink-600">Perbandingan</span><span className="font-black text-brand-700">Kelas Mandiri</span><span className="font-black text-learning-700">Kelas Mentor</span></div>
                {comparisons.map((row) => (
                  <div key={row.label} className="grid grid-cols-[0.8fr_1fr_1fr] border-b border-gray-100 py-5 text-sm">
                    <span className="font-black text-ink-900">{row.label}</span>
                    <span className="flex items-start gap-2 pr-6 leading-6 text-ink-600"><CheckIcon sx={{ fontSize: 17 }} className="mt-0.5 shrink-0 text-brand-600" />{row.independent}</span>
                    <span className="flex items-start gap-2 leading-6 text-ink-600"><CheckIcon sx={{ fontSize: 17 }} className="mt-0.5 shrink-0 text-learning-600" />{row.mentored}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section {...reveal} className="bg-[#F7FAF8] px-5 py-16 sm:px-8 lg:px-20 lg:py-24">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <AccessTimeIcon className="text-brand-600" sx={{ fontSize: 30 }} />
              <h2 className="mt-4 text-3xl font-black text-ink-900">Pertanyaan Sebelum Memilih Kelas</h2>
              <p className="mt-4 text-sm leading-7 text-ink-600">Temukan jawaban tentang aktivasi kelas, materi preview, masa akses, dan Access Key.</p>
            </div>
            <div className="divide-y divide-gray-200 border-y border-gray-200">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={faq.name}>
                    <button type="button" className="flex w-full items-center justify-between gap-5 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600" onClick={() => setOpenFaq(isOpen ? null : index)} aria-expanded={isOpen}>
                      <span className="text-sm font-black text-ink-900 sm:text-base">{faq.name}</span>
                      <span className="shrink-0 text-xl text-brand-700">{isOpen ? '-' : '+'}</span>
                    </button>
                    {isOpen && <p className="max-w-2xl pb-5 text-sm leading-7 text-ink-600">{faq.desc}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>
      </main>

      <Footer />
      <GuidedTour pageKey="catalog" />
    </>
  );
}
