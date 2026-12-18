import React from 'react';
import { usePage } from '@inertiajs/react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import AssignmentIcon from '@mui/icons-material/Assignment';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BoltIcon from '@mui/icons-material/Bolt';
import CheckIcon from '@mui/icons-material/Check';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import HeadsetIcon from '@mui/icons-material/Headset';
import ListAltIcon from '@mui/icons-material/ListAlt';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import SchoolIcon from '@mui/icons-material/School';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import { DarumaIcon, SakuraIcon, ScrollIcon, ToriiIcon } from '@/Components/JapaneseIcons';
import Button from '@/Components/UI/Button';
import GuestNavbar from '@/Components/Layout/GuestNavbar';
import Footer from '@/Components/Layout/GuestFooter';
import SocialLinks from '@/Components/Marketing/SocialLinks';
import PromoPopup from '@/Components/Marketing/PromoPopup';
import FallEffect from '@/Components/theme/FallEffect';
import SeoHead from '@/Components/SEO/SeoHead';
import heroStaticImage from '@/../Images/Mount-Fuji-New.jpg';
import fujiSmall from '@/../Images/fuji-960.webp';
import fujiMedium from '@/../Images/fuji-1600.webp';
import fujiLarge from '@/../Images/fuji-2400.webp';
import { Link } from '@inertiajs/react';
import NewsPreview from '@/Components/Features/News/NewsPreview';
import CourseRatingSummary from '@/Components/Features/CourseReviews/CourseRatingSummary';

const sampleFlashcards = [
  {
    kanji: '挑戦',
    furigana: 'ちょうせん',
    meaning: 'Tantangan / Menantang diri',
    sentence: '新しい目標に果敢に挑戦する。',
    sentenceMeaning: 'Berani menantang diri untuk meraih target baru.',
    level: 'JLPT N3',
  },
  {
    kanji: '継続',
    furigana: 'けいぞく',
    meaning: 'Keberlanjutan / Konsistensi',
    sentence: '毎日の学習を継続することが合格の鍵だ。',
    sentenceMeaning: 'Melanjutkan belajar setiap hari adalah kunci kelulusan.',
    level: 'JLPT N3',
  },
  {
    kanji: '把握',
    furigana: 'はあく',
    meaning: 'Memahami secara mendalam',
    sentence: '文章の論理構成を正確に把握する。',
    sentenceMeaning: 'Memahami struktur logika wacana secara akurat.',
    level: 'JLPT N2',
  },
];

const learningSteps = [
  {
    number: '01',
    title: 'Pilih Target Kelas',
    description: 'Mulai perjalanan belajarmu dengan memilih kelas sesuai kebutuhan.',
    icon: <AssignmentIcon sx={{ fontSize: 20 }} />,
  },
  {
    number: '02',
    title: 'Grammar 3-Stage',
    description: 'Pelajari tata bahasa Jepang melalui fitur pembelajaran yang tersedia di TokuUp.',
    icon: <ListAltIcon sx={{ fontSize: 20 }} />,
  },
  {
    number: '03',
    title: 'Dokkai Berbasis Eviden',
    description: 'Asah pemahaman bacaan bahasa Jepang melalui fitur latihan Dokkai di TokuUp.',
    icon: <BoltIcon sx={{ fontSize: 20 }} />,
  },
  {
    number: '04',
    title: 'Repetisi Cerdas (SRS)',
    description: 'Gunakan fitur pengulangan materi untuk mendukung proses belajarmu.',
    icon: <EmojiEventsIcon sx={{ fontSize: 20 }} />,
  },
];

const roadmapWeeks = [
  { week: 'W1', title: 'Fondasi Tata Bahasa & Kanji', detail: '35 Kanji penting, pembentukan pola kalimat dasar, dan kuis diagnostik.', state: 'Preview tersedia', tone: 'brand' },
  { week: 'W2', title: 'Grammar 3-Stage & Partikel', detail: 'Drill konjugasi kata kerja, partikel jebakan, dan latihan susun kalimat.', state: 'Materi lanjutan', tone: 'blue' },
  { week: 'W3', title: 'Wacana Dokkai & Kosakata', detail: 'Bedah wacana bertema sosial-budaya, pelacakan eviden, dan glosarium audio.', state: 'Materi lanjutan', tone: 'amber' },
  { week: 'W4', title: 'Simulasi Ujian CBT & Review', detail: 'Tryout berbatas waktu standar JLPT, analisis passing score, dan pemantapan.', state: 'Evaluasi', tone: 'ink' },
];

const benefits = [
  {
    icon: <VideogameAssetIcon sx={{ fontSize: 22 }} />,
    title: 'Latihan Terstruktur & Taktis',
    description: 'Gamifikasi XP, streak harian, dan kuis adaptif membantu menjaga konsistensi belajar setiap hari.',
    tone: 'bg-brand-50 text-brand-700',
  },
  {
    icon: <HeadsetIcon sx={{ fontSize: 22 }} />,
    title: 'Materi Saling Terintegrasi',
    description: 'Kosakata dari flashcard terhubung dengan latihan Dokkai dan kuis kalimat pada minggu yang sama.',
    tone: 'bg-learning-50 text-learning-700',
  },
  {
    icon: <SchoolIcon sx={{ fontSize: 22 }} />,
    title: 'Diawasi Kurikulum Sensei Native',
    description: 'Materi disusun mengacu pada kaidah JF Standard dan pengalaman nyata pengajar bersertifikasi.',
    tone: 'bg-achievement-50 text-achievement-700',
  },
];

const formatDuration = (days) => {
  if (!days) return 'Mengikuti ketentuan kelas';
  if (days >= 365) return `${Math.round(days / 365)} tahun`;
  if (days >= 30) return `${Math.round(days / 30)} bulan`;
  return `${days} hari`;
};

const weekTone = {
  brand: 'border-brand-300 bg-brand-50 text-brand-700',
  blue: 'border-learning-200 bg-learning-50 text-learning-700',
  amber: 'border-achievement-100 bg-achievement-50 text-achievement-700',
  ink: 'border-ink-700 bg-ink-900 text-white',
};

export default function LandingPage({ programs = [], seo = {}, activePopup = null, latestNews = [] }) {
  const hidePublicMarketing = Boolean(usePage().props.featureFlags?.hidePublicMarketing);
  const reduceMotion = useReducedMotion();
  const publicPlans = programs.flatMap((program) => (program.payment_plans || []).map((plan) => ({
    ...plan,
    programId: program.id,
    programSlug: program.slug,
    programTitle: program.title,
    review_summary: program.review_summary,
  })));
  const reveal = reduceMotion
    ? {}
    : {
      initial: { opacity: 0, y: 22 },
      whileInView: { opacity: 1, y: 0 },
      viewport: { once: true, amount: 0.16 },
      transition: { duration: 0.55, ease: 'easeOut' },
    };


  const [activeCardIdx, setActiveCardIdx] = React.useState(0);
  const [activeWeekIdx, setActiveWeekIdx] = React.useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(false);
  const heroRef = React.useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const fujiParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);

  const currentCard = sampleFlashcards[activeCardIdx];

  const handleSpeak = (text) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ja-JP';
      utterance.rate = 0.85;
      setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleNextCard = () => {
    setActiveCardIdx((prev) => (prev + 1) % sampleFlashcards.length);
  };

  const scrollToDemo = () => {
    document.getElementById('demo-belajar')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      <div className="hidden sm:block">
        <FallEffect />
      </div>
      <SeoHead seo={seo} />
      <GuestNavbar />

      <main className="overflow-x-clip bg-[#FAFBF9] text-slate-900">
        {/* ══ 1. HERO PANORAMIK GUNUNG FUJI + KARTU INTERAKTIF ══ */}
        <section ref={heroRef} className="relative isolate overflow-hidden bg-[#FAFBF9] px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:min-h-[660px] lg:px-8 lg:py-20">
          {/* Latar Gunung Fuji lebar penuh + scroll parallax & Ken Burns drift */}
          <motion.div
            aria-hidden="true"
            style={!reduceMotion ? { y: fujiParallaxY } : undefined}
            className="pointer-events-none absolute inset-0 -z-20 overflow-hidden"
          >
            <picture className="block h-full w-full">
              <source
                type="image/webp"
                srcSet={`${fujiSmall} 960w, ${fujiMedium} 1600w, ${fujiLarge} 2400w`}
                sizes="(max-width: 640px) 480px, 100vw"
              />
              <motion.img
                src={heroStaticImage}
                fetchPriority="high"
                width={2716}
                height={1810}
                alt="Pemandangan Gunung Fuji dan pagoda Jepang"
                initial={reduceMotion ? false : { scale: 1.04 }}
                animate={reduceMotion ? undefined : { scale: [1.04, 1.1, 1.04] }}
                transition={reduceMotion ? undefined : { duration: 24, repeat: Infinity, ease: 'easeInOut' }}
                className="h-full w-full object-cover object-[45%_center] sm:object-center"
              />
            </picture>
          </motion.div>

          {/* Scrim atmosferik: teks kiri sangat tajam, Gunung Fuji & Pagoda kanan terbuka lebar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 hidden bg-[linear-gradient(96deg,rgba(250,251,249,0.96)_0%,rgba(250,251,249,0.88)_36%,rgba(250,251,249,0.28)_62%,rgba(15,23,42,0.18)_100%)] lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(250,251,249,0.93)_0%,rgba(250,251,249,0.84)_48%,rgba(15,23,42,0.38)_100%)] lg:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-[#FAFBF9] via-[#FAFBF9]/60 to-transparent"
          />

          <div className="mx-auto grid min-w-0 max-w-6xl items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
            <motion.div
              initial={reduceMotion ? false : 'hidden'}
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.08 } },
              }}
              className="relative z-10 min-w-0 max-w-2xl"
            >
              <motion.h1
                variants={reduceMotion ? {} : { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } }}
                className="mb-5 break-words text-3xl font-extrabold leading-[1.1] tracking-[-0.025em] text-slate-900 sm:text-5xl lg:text-[3.25rem]"
              >
                Belajar Bahasa Jepang,
                <span className="mt-1.5 block text-[#15803D]">Selangkah Lebih Dekat ke Tujuanmu.</span>
              </motion.h1>

              <motion.p
                variants={reduceMotion ? {} : { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }}
                className="max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg"
              >
                Persiapkan JLPT N3 bersama TokuUp melalui materi terstruktur dan latihan interaktif. Pilih cara belajar yang sesuai dengan rutinitasmu di Jepang.
              </motion.p>

              <motion.div
                variants={reduceMotion ? {} : { hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }}
                className="mt-7 flex flex-col gap-3 sm:flex-row"
              >
                <Button size="md" href="/register" className="group relative overflow-hidden !h-12 !min-h-[48px] !w-full !shrink-0 !whitespace-nowrap !rounded-xl !bg-[#15803D] !px-6 !text-sm !font-bold !text-white shadow-[0_14px_30px_-10px_rgba(21,128,61,0.7)] hover:!bg-[#166534] hover:!translate-y-0 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 sm:!w-auto">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-all duration-700 group-hover:left-[150%]" />
                  <span className="relative inline-flex items-center gap-2">
                    Mulai Belajar <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 18 }} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </Button>
              </motion.div>

              <motion.div variants={reduceMotion ? {} : { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45 } } }}>
                <SocialLinks />
              </motion.div>

              <motion.div
                variants={reduceMotion ? {} : { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } }}
                className="mt-7 flex min-w-0 max-w-md items-start gap-4 border-t border-slate-900/10 pt-5 text-sm text-slate-700 sm:items-center"
              >
                <div className="flex -space-x-2" aria-hidden="true">
                  {['N5', 'N3', 'N2'].map((label, index) => (
                    <motion.span
                      key={label}
                      whileHover={reduceMotion ? undefined : { y: -3, scale: 1.08 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-black shadow-sm ${index === 0 ? 'bg-brand-100 text-brand-700' : index === 1 ? 'bg-learning-100 text-learning-700' : 'bg-achievement-100 text-achievement-700'}`}
                    >
                      {label}
                    </motion.span>
                  ))}
                </div>
                <span className="min-w-0 break-words text-xs leading-relaxed sm:text-sm">Kurikulum terstruktur mingguan yang dirancang khusus untuk <strong className="font-bold text-slate-900">persiapan JLPT dan kerja di Jepang</strong></span>
              </motion.div>

              <motion.div
                variants={reduceMotion ? {} : { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.5 } } }}
                className="mt-5 hidden flex-wrap items-center gap-3.5 text-xs font-semibold text-slate-600 sm:flex"
              >
                <span className="inline-flex items-center gap-1.5"><SakuraIcon className="h-3.5 w-3.5 text-pink-400" /> 学ぶ <span className="text-slate-500">Learn</span></span>
                <span aria-hidden="true" className="h-px w-5 bg-slate-400/50" />
                <span>合格 <span className="text-slate-500">Pass</span></span>
                <span aria-hidden="true" className="h-px w-5 bg-slate-400/50" />
                <span>向上 <span className="text-slate-500">Level up</span></span>
              </motion.div>
            </motion.div>

            {/* Kolom Kanan: Kartu Interaktif Melayang di Atas Panorama Fuji */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 mx-auto w-full max-w-full min-w-0 sm:max-w-lg lg:mx-0"
            >
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
                transition={reduceMotion ? undefined : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white/95 p-5 shadow-[0_28px_70px_-24px_rgba(15,23,42,0.35)] backdrop-blur-xl sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <DarumaIcon className="h-4 w-4 text-brand-600" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#15803D]">Preview Materi Interaktif</p>
                        <h2 className="truncate text-sm font-extrabold text-slate-900">Kartu Kosakata & Kanji</h2>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="flex items-center gap-1.5" role="group" aria-label="Pilih kartu contoh">
                        {sampleFlashcards.map((card, idx) => (
                          <button
                            key={card.kanji}
                            type="button"
                            onClick={() => setActiveCardIdx(idx)}
                            aria-label={`Tampilkan kartu ${card.kanji}`}
                            aria-pressed={idx === activeCardIdx}
                            className={`h-2 rounded-full transition-all duration-300 ${idx === activeCardIdx ? 'w-5 bg-[#15803D]' : 'w-2 bg-slate-200 hover:bg-slate-300'}`}
                          />
                        ))}
                      </div>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                        {currentCard.level}
                      </span>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeCardIdx}
                      initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -12, scale: 0.97 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="my-4 rounded-2xl border border-emerald-100/90 bg-[#F6FAF7] p-4 text-center sm:p-5"
                    >
                      <p className="text-xs font-bold text-[#15803D]">{currentCard.furigana}</p>
                      <p className="my-1.5 font-sans text-4xl font-black tracking-tight text-slate-900 sm:text-[2.75rem]">{currentCard.kanji}</p>
                      <p className="mt-1.5 text-sm font-bold text-slate-800">{currentCard.meaning}</p>

                      <div className="mt-4 border-t border-emerald-100 pt-3.5 text-left text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold leading-snug text-slate-900">{currentCard.sentence}</span>
                          <button
                            type="button"
                            onClick={() => handleSpeak(currentCard.sentence)}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 text-[11px] font-bold text-[#15803D] transition-colors hover:bg-emerald-50"
                            title="Dengarkan pengucapan audio"
                          >
                            {isPlayingAudio ? (
                              <span className="inline-flex h-3.5 items-end gap-0.5" aria-hidden="true">
                                {[0, 0.15, 0.3, 0.1].map((delay, barIdx) => (
                                  <motion.span
                                    key={barIdx}
                                    animate={{ height: ['4px', '14px', '5px'] }}
                                    transition={{ duration: 0.55, repeat: Infinity, delay }}
                                    className="w-0.5 rounded-full bg-[#15803D]"
                                  />
                                ))}
                              </span>
                            ) : (
                              <VolumeUpIcon sx={{ fontSize: 15 }} />
                            )}
                            Suara
                          </button>
                        </div>
                        <p className="mt-1 text-xs italic text-slate-600">{currentCard.sentenceMeaning}</p>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <motion.button
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                      onClick={() => handleSpeak(currentCard.kanji)}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-[#15803D]"
                    >
                      <VolumeUpIcon sx={{ fontSize: 16 }} />
                      Pelafalan
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                      onClick={handleNextCard}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] text-xs font-bold text-white transition-colors hover:bg-[#166534] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      <CheckIcon sx={{ fontSize: 16 }} />
                      Kartu Berikutnya
                    </motion.button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <LocalFireDepartmentIcon sx={{ fontSize: 15 }} className="text-emerald-600" />
                      Contoh materi interaktif
                    </span>
                    <span className="font-bold text-[#15803D]">Dilengkapi Audio Native</span>
                  </div>
                </div>

                {/* Badge standar kurikulum mengambang rapi tanpa memotong section bawah */}
                <motion.div
                  animate={reduceMotion ? undefined : { y: [0, 4, 0] }}
                  transition={reduceMotion ? undefined : { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                  className="mt-3.5 inline-flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-xs font-black text-brand-700">N2</div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Standar Kurikulum</p>
                    <p className="text-xs font-extrabold text-slate-900">JLPT N5 – N2 Terpadu</p>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* ══ 2. EKOSISTEM BELAJAR (DARK FOREST + ASANOHA TEXTURE + STAGGER REVEAL) ══ */}
        <motion.section {...reveal} id="demo-belajar" className="scroll-mt-24 bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[#0E1714] px-5 py-12 text-white shadow-[0_32px_80px_-40px_rgba(15,23,42,0.5)] sm:px-10 sm:py-16 lg:px-12">
            {/* Pola geometris Jepang halus (Asanoha) agar latar tidak terasa kosong */}
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="toku-asanoha" width="60" height="60" patternUnits="userSpaceOnUse">
                  <path d="M30 0 L60 30 L30 60 L0 30 Z M30 0 L30 60 M0 30 L60 30 M15 15 L45 45 M45 15 L15 45" fill="none" stroke="#34d399" strokeWidth="0.8" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#toku-asanoha)" />
            </svg>
            <motion.div
              aria-hidden="true"
              animate={reduceMotion ? undefined : { opacity: [0.55, 0.9, 0.55], scale: [1, 1.07, 1] }}
              transition={reduceMotion ? undefined : { duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(22,163,74,0.28)_0%,transparent_70%)] blur-2xl"
            />
            <div className="relative">
              <div className="mb-10 grid gap-4 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
                <div>
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <ToriiIcon className="h-4 w-4 text-emerald-400" /> Satu ekosistem belajar
                  </p>
                  <h2 className="mt-2.5 max-w-xl text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.25rem]">
                    Dari Memilih Kelas Sampai Melihat Progres.
                  </h2>
                </div>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-300 lg:justify-self-end sm:text-base">
                  Kenali alur belajarmu, pelajari materi, dan latih pemahamanmu melalui fitur yang tersedia di TokuUp.
                </p>
              </div>

              <div className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div aria-hidden="true" className="pointer-events-none absolute left-10 right-10 top-10 hidden h-px bg-gradient-to-r from-emerald-500/0 via-emerald-400/35 to-emerald-500/0 lg:block" />
                {learningSteps.map((step, idx) => (
                  <motion.article
                    key={step.number}
                    initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: reduceMotion ? 0 : idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={reduceMotion ? undefined : { y: -6 }}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm transition-colors duration-300 hover:border-emerald-400/45 hover:bg-white/[0.08]"
                  >
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-emerald-400 to-teal-300 transition-transform duration-300 group-hover:scale-x-100" />
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-black text-emerald-400">{step.number}</span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-emerald-400 transition-all duration-300 group-hover:scale-110 group-hover:border-emerald-400/40 group-hover:bg-emerald-500/20 group-hover:text-white">
                        {step.icon}
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-bold text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{step.description}</p>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* ══ 3. ROADMAP MINGGUAN (INTERACTIVE SPRING HIGHLIGHT + KANJI WATERMARK) ══ */}
        <motion.section {...reveal} className="relative overflow-hidden bg-[#FAFBF9] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_25%,rgba(21,128,61,0.06),transparent_42%),radial-gradient(circle_at_88%_75%,rgba(14,165,233,0.05),transparent_42%)]"
          />
          <span aria-hidden="true" className="pointer-events-none absolute -right-4 top-8 hidden select-none text-[13rem] font-black leading-none text-emerald-950/[0.03] lg:block">
            道
          </span>
          <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803D]"><ScrollIcon className="h-4 w-4" /> Roadmap mingguan</p>
              <h2 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-[2.25rem]">Mau Belajar Apa Selanjutnya? Lihat Roadmap-mu.</h2>
              <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">Ikuti urutan materi yang tersedia agar kamu punya gambaran tentang tahapan belajar dan bagian yang perlu kamu pelajari berikutnya.</p>
              <Button
                href="/roadmap"
                variant="secondary"
                className="group mt-6 !h-11 !min-h-[44px] !rounded-xl !bg-[#2D3742] !px-5 !text-sm !font-bold !text-white shadow-sm hover:!translate-y-0 hover:!bg-[#1F2933]"
              >
                Lihat Roadmap Lengkap
                <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 16 }} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </div>

            <div className="relative rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.12)] sm:p-7">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">JLPT N3 Mingguan</p><h3 className="mt-1 text-lg font-extrabold text-slate-900">Perjalanan belajar Anda</h3></div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D] tabular-nums">{activeWeekIdx + 1} dari 4</span>
              </div>
              <div className="relative space-y-3">
                <motion.div
                  aria-hidden="true"
                  initial={reduceMotion ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute bottom-7 left-[1.75rem] top-7 w-0.5 origin-top bg-gradient-to-b from-[#15803D]/50 via-slate-200 to-slate-200"
                />
                {roadmapWeeks.map((item, index) => {
                  const isActiveWeek = activeWeekIdx === index;
                  return (
                    <motion.div
                      key={item.week}
                      onMouseEnter={() => setActiveWeekIdx(index)}
                      onClick={() => setActiveWeekIdx(index)}
                      whileHover={reduceMotion ? undefined : { x: 3 }}
                      className={`relative cursor-pointer grid gap-3 rounded-2xl border p-4 transition-colors sm:grid-cols-[auto_1fr_auto] sm:items-center ${isActiveWeek ? 'border-emerald-300' : 'border-slate-200/70 bg-white hover:border-slate-300'}`}
                    >
                      {isActiveWeek && (
                        <motion.div
                          layoutId={reduceMotion ? undefined : 'landing-roadmap-active'}
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-50/65"
                        />
                      )}
                      <span className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border text-xs font-extrabold transition-transform ${isActiveWeek ? 'scale-105 shadow-xs' : ''} ${weekTone[item.tone]}`}>{item.week}</span>
                      <div className="relative z-10"><h4 className="text-sm font-bold text-slate-900">{item.title}</h4><p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{item.detail}</p></div>
                      <span className={`relative z-10 justify-self-start rounded-full px-2.5 py-1 text-[11px] font-semibold sm:justify-self-end ${isActiveWeek ? 'bg-white text-[#15803D] shadow-xs' : 'bg-slate-100 text-slate-600'}`}>{item.state}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.section>

        {/* ══ 4. SIMULASI DASHBOARD & MENGAPA TOKU-UP (ANIMATED BAR + DOT GRID) ══ */}
        <motion.section {...reveal} className="relative overflow-hidden bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14">
            <div className="relative rounded-[28px] border border-slate-200/80 bg-[#F6F9F7] p-5 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.14)] sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
                <div><p className="text-xs font-bold uppercase tracking-wider text-learning-700">Simulasi Tampilan Dashboard Siswa</p><h3 className="mt-1 text-xl font-extrabold text-slate-900">Tetap fokus pada langkah berikutnya.</h3></div>
                <motion.div
                  animate={reduceMotion ? undefined : { scale: [1, 1.08, 1] }}
                  transition={reduceMotion ? undefined : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#15803D]"
                >
                  <BoltIcon sx={{ fontSize: 20 }} />
                </motion.div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
                {[
                  ['Materi selesai', '8/12', 'text-[#15803D]'],
                  ['Kuis terbaik', '88%', 'text-learning-700'],
                  ['Streak aktif', '6 hari', 'text-achievement-700', true],
                ].map(([label, value, color, hasPulse], idx) => (
                  <motion.div
                    key={label}
                    initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: reduceMotion ? 0 : idx * 0.08 }}
                    whileHover={reduceMotion ? undefined : { y: -4 }}
                    className="rounded-2xl border border-slate-200/70 bg-white p-3 shadow-[0_6px_18px_-10px_rgba(15,23,42,0.1)] transition-colors hover:border-emerald-200 sm:p-4"
                  >
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 sm:text-xs">
                      {hasPulse && <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />}
                      {label}
                    </p>
                    <p className={`mt-1.5 text-lg font-extrabold tabular-nums sm:text-2xl ${color}`}>{value}</p>
                  </motion.div>
                ))}
              </div>
              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center justify-between text-xs sm:text-sm"><span className="font-bold text-slate-900">Minggu 1 - Fondasi N3 & N2</span><span className="font-extrabold text-[#15803D]">67%</span></div>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={reduceMotion ? false : { width: 0 }}
                    whileInView={{ width: '67%' }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full overflow-hidden rounded-full bg-[#15803D]"
                  >
                    {!reduceMotion && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ x: ['-100%', '220%'] }}
                        transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.5, ease: 'easeInOut' }}
                        className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                      />
                    )}
                  </motion.div>
                </div>
              </div>
            </div>

            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-achievement-700"><SakuraIcon className="h-4 w-4 text-pink-400" /> Mengapa TOKU-UP</p>
              <h2 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-[2.25rem]">Satu Tempat untuk Belajar, Mengulang, dan Berkembang.</h2>
              <div className="mt-6 space-y-3">
                {benefits.map((item, idx) => (
                  <motion.div
                    key={item.title}
                    initial={reduceMotion ? false : { opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.45, delay: reduceMotion ? 0 : idx * 0.1 }}
                    whileHover={reduceMotion ? undefined : { x: 4 }}
                    className="group flex gap-4 rounded-2xl border border-slate-200/80 bg-[#FAFBF9]/90 p-4 shadow-xs transition-all hover:border-emerald-300 hover:bg-white hover:shadow-md"
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${item.tone}`}>{item.icon}</span>
                    <div><h3 className="text-base font-bold text-slate-900">{item.title}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{item.description}</p></div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* ══ 5. BERITA TERBARU ══ */}
        {latestNews.length > 0 && <motion.section {...reveal} aria-labelledby="latest-news-heading" className="border-t border-slate-200/70 bg-[#FAFBF9] px-4 py-16 dark:bg-gray-950 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <h2 id="latest-news-heading" className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Berita Terbaru</h2>
              <Link href={route('public.news.index')} className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#15803D] hover:underline dark:text-emerald-300">
                Semua berita <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 18 }} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{latestNews.map(item => <NewsPreview key={item.id} item={item} />)}</div>
          </div>
        </motion.section>}

        {/* ══ 6. KELAS & HARGA (LIGHT EDITORIAL MESH + HOVER LIFT) ══ */}
        {!hidePublicMarketing && <motion.section {...reveal} className="relative overflow-hidden border-t border-slate-200/70 bg-gradient-to-b from-white via-[#F6FAF7] to-[#EFF5F1] px-4 py-16 text-slate-900 sm:px-6 lg:px-8 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(21,128,61,0.06),transparent_42%),radial-gradient(circle_at_85%_85%,rgba(245,158,11,0.06),transparent_42%)]"
          />
          <div className="relative mx-auto max-w-6xl">
            <div className="mb-10 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                  <ToriiIcon className="h-4 w-4" /> Kelas TOKU-UP
                </p>
                <h2 className="mt-2.5 max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-[2.25rem]">
                  Belajar Mandiri atau dengan Mentor? Pilih Cara Belajarmu.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-slate-600">
                Punya cara belajar yang berbeda? Pilih kelas yang sesuai dengan kebutuhanmu, lalu kenali fasilitasnya sebelum mulai belajar.
              </p>
            </div>
            <div className={`grid gap-6 ${publicPlans.length > 2 ? 'lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
              {publicPlans.length > 0 ? publicPlans.map((plan, index) => {
                const isFeatured = index === 0;
                return (
                  <motion.article
                    key={`${plan.programId}-${plan.id}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: reduceMotion ? 0 : index * 0.08 }}
                    whileHover={reduceMotion ? undefined : { y: -6 }}
                    className={`relative overflow-hidden rounded-[28px] border p-6 transition-colors duration-300 sm:p-7 ${
                      isFeatured
                        ? 'border-emerald-900/40 bg-[#0F2419] text-white shadow-[0_28px_70px_-30px_rgba(15,36,25,0.45)]'
                        : 'border-slate-200/90 bg-white text-slate-900 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.12)] hover:border-emerald-300'
                    }`}
                  >
                    {isFeatured && (
                      <>
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500" />
                        <span className="absolute right-6 top-6 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                          Pilihan Favorit
                        </span>
                      </>
                    )}
                    <p className={`pr-28 text-[11px] font-bold uppercase tracking-wider ${isFeatured ? 'text-emerald-300' : 'text-[#15803D]'}`}>{plan.programTitle}</p>
                    <h3 className={`mt-2 text-xl font-black ${isFeatured ? 'text-white' : 'text-slate-900'}`}>{plan.name}</h3>
                    <CourseRatingSummary summary={plan.review_summary} title={plan.programTitle} tone={isFeatured ? 'dark' : 'light'} />
                    <p className={`mt-3 text-3xl font-black tracking-tight ${isFeatured ? 'text-white' : 'text-slate-900'}`}>{plan.price_formatted}</p>
                    <div className={`mt-2.5 flex flex-wrap gap-2 text-xs font-semibold ${isFeatured ? 'text-slate-300' : 'text-slate-600'}`}>
                      <span className={`rounded-lg px-2.5 py-1 ${isFeatured ? 'bg-white/10' : 'bg-slate-100 text-slate-700'}`}>{plan.scope_label}</span>
                      <span className={`rounded-lg px-2.5 py-1 ${isFeatured ? 'bg-white/10' : 'bg-slate-100 text-slate-700'}`}>{formatDuration(plan.duration_days)}</span>
                    </div>
                    {plan.description && <p className={`mt-3.5 line-clamp-2 text-sm leading-relaxed ${isFeatured ? 'text-slate-300' : 'text-slate-600'}`}>{plan.description}</p>}
                    <ul className={`mt-5 space-y-2.5 border-t pt-5 p-0 ${isFeatured ? 'border-white/10' : 'border-slate-100'}`}>
                      {(plan.features || []).slice(0, 4).map((feature) => (
                        <li key={feature} className={`flex items-start gap-2.5 text-sm ${isFeatured ? 'text-slate-200' : 'text-slate-700'}`}>
                          <CheckIcon sx={{ fontSize: 17 }} className={`mt-0.5 shrink-0 ${isFeatured ? 'text-emerald-400' : 'text-[#15803D]'}`} />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6 pt-2">
                      <Button
                        href={plan.programSlug ? route('public.classes.show', plan.programSlug) : '/pricing'}
                        className={`w-full !h-11 !min-h-[44px] !rounded-xl !text-sm !font-bold ${
                          isFeatured
                            ? '!bg-emerald-500 !text-slate-950 hover:!bg-emerald-400'
                            : '!bg-[#15803D] !text-white hover:!bg-[#166534]'
                        }`}
                      >
                        Lihat Detail Kelas
                      </Button>
                    </div>
                  </motion.article>
                );
              }) : (
                <div className="rounded-[28px] border border-dashed border-slate-300 bg-white/80 px-5 py-12 text-center sm:col-span-2">
                  <p className="text-base font-bold text-slate-900">Paket kelas sedang disiapkan</p>
                  <p className="mt-1.5 text-sm text-slate-500">Daftar untuk membuka preview kelas yang tersedia.</p>
                </div>
              )}
            </div>
            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Siap Melanjutkan Perjalanan Belajar Bahasa Jepangmu?</h3>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
                  Kenali kelas TokuUp dan pilih langkah belajar yang paling sesuai dengan kebutuhanmu.
                </p>
              </div>
              <Button href="/pricing" className="group !h-11 !min-h-[44px] !shrink-0 !rounded-xl !bg-[#15803D] !px-5 !text-sm !font-bold !text-white hover:!bg-[#166534] shadow-sm">
                Lihat Kelas Sekarang <ArrowForwardIcon aria-hidden="true" sx={{ fontSize: 16 }} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </div>
          </div>
        </motion.section>}
      </main>

      <PromoPopup popup={activePopup} />
      <Footer />
    </>
  );
}
