import React from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../../css/toku-landing.css';
import FujiJourney from '@/Components/Marketing/FujiJourney';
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

gsap.registerPlugin(ScrollTrigger);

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
  { week: 'W1', title: 'Fondasi Tata Bahasa & Kanji', detail: '35 Kanji penting, pembentukan pola kalimat dasar, dan kuis diagnostik.', state: 'Preview tersedia' },
  { week: 'W2', title: 'Grammar 3-Stage & Partikel', detail: 'Drill konjugasi kata kerja, partikel jebakan, dan latihan susun kalimat.', state: 'Materi lanjutan' },
  { week: 'W3', title: 'Wacana Dokkai & Kosakata', detail: 'Bedah wacana bertema sosial-budaya, pelacakan eviden, dan glosarium audio.', state: 'Materi lanjutan' },
  { week: 'W4', title: 'Simulasi Ujian CBT & Review', detail: 'Tryout berbatas waktu standar JLPT, analisis passing score, dan pemantapan.', state: 'Evaluasi' },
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
    tone: 'bg-emerald-50 text-emerald-800',
  },
  {
    icon: <SchoolIcon sx={{ fontSize: 22 }} />,
    title: 'Diawasi Kurikulum Sensei Native',
    description: 'Materi disusun mengacu pada kaidah JF Standard dan pengalaman nyata pengajar bersertifikasi.',
    tone: 'bg-emerald-50 text-emerald-800',
  },
];

const formatDuration = (days) => {
  if (!days) return 'Mengikuti ketentuan kelas';
  if (days >= 365) return `${Math.round(days / 365)} tahun`;
  if (days >= 30) return `${Math.round(days / 30)} bulan`;
  return `${days} hari`;
};


function KanjiWord({ word, reduceMotion }) {
  const wordRef = React.useRef(null);

  React.useLayoutEffect(() => {
    if (reduceMotion) return;
    const context = gsap.context(() => {
      gsap.from(wordRef.current.children, {
        y: 12, opacity: 0, duration: 0.42, stagger: 0.08, ease: 'power2.out',
      });
    }, wordRef);
    return () => context.revert();
  }, [word, reduceMotion]);

  return (
    <p ref={wordRef} lang="ja" className="tu-kanji my-1.5">
      {Array.from(word, (character, i) => <span key={i}>{character}</span>)}
    </p>
  );
}

function useLandingIllustrations(reduceMotion) {
  const mainRef = React.useRef(null);

  React.useLayoutEffect(() => {
    if (reduceMotion) return;
    const scope = mainRef.current;
    const context = gsap.context(() => {
      gsap.to('.tu-shoji span', {
        scaleX: 0, transformOrigin: 'right center', duration: 1.05,
        stagger: { each: .08, from: 'center' }, ease: 'power3.inOut',
      });
      gsap.from('.tu-title > span', {
        clipPath: 'inset(0 100% 0 0)', duration: .95, delay: .18, ease: 'power3.inOut',
      });
      gsap.from('.tu-brush path', {
        strokeDashoffset: 1, duration: 0.8, delay: 0.85, ease: 'power2.out',
      });
      const steps = scope.querySelector('#demo-belajar');
      gsap.from('.tu-steps-line', {
        scaleX: 0, transformOrigin: 'left', ease: 'none',
        scrollTrigger: { trigger: steps, start: 'top 65%', end: 'center 40%', scrub: .4 },
      });
      gsap.from(steps.querySelectorAll('article svg'), {
        scale: .32, rotation: -28, stagger: .13, duration: .65, ease: 'back.out(1.7)',
        scrollTrigger: { trigger: steps.querySelector('article'), start: 'top 99%', once: true },
      });
      gsap.from('.tu-guide', {
        y: 20, rotation: -8, opacity: 0, duration: .7,
        transformOrigin: '50% 100%', ease: 'back.out(1.5)',
        scrollTrigger: { trigger: '.tu-guide', start: 'top 95%', once: true },
      });
      const ink = scope.querySelector('.tu-road-ink');
      gsap.fromTo(ink, { yPercent: 24, rotation: -9 }, {
        yPercent: -22, rotation: 4, ease: 'none',
        scrollTrigger: { trigger: ink.parentElement, start: 'top bottom', end: 'bottom top', scrub: .6 },
      });
      const line = scope.querySelector('.tu-path-line');
      gsap.from(line, {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: line.parentElement, start: 'top 82%', end: 'bottom 60%', scrub: 0.35,
        },
      });
    }, scope);
    return () => context.revert();
  }, [reduceMotion]);

  return mainRef;
}

export default function LandingPage({ programs = [], seo = {}, activePopup = null, latestNews = [] }) {
  const hidePublicMarketing = Boolean(usePage().props.featureFlags?.hidePublicMarketing);
  const reduceMotion = useReducedMotion();
  const mainRef = useLandingIllustrations(reduceMotion);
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

      <main ref={mainRef} className="toku-landing overflow-x-clip bg-[#FAF9F6] text-slate-900">
        {/* ══ 1. HERO PANORAMIK GUNUNG FUJI + KARTU INTERAKTIF ══ */}
        <section ref={heroRef} className="tu-panorama relative isolate overflow-hidden bg-[#FAF9F6] px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16 lg:min-h-[660px] lg:px-8 lg:py-20">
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
                fetchpriority="high"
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

          {!reduceMotion && (
            <div className="tu-shoji" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => <span key={i} />)}
            </div>
          )}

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
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-[#FAF9F6] via-[#FAF9F6]/60 to-transparent"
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
                className="tu-title mb-5 break-words"
              >
                Belajar Bahasa Jepang,
                <span className="mt-1.5 block text-[#15803D]">Selangkah Lebih Dekat ke Tujuanmu.</span>
                <svg aria-hidden="true" className="tu-brush" viewBox="0 0 120 10">
                  <path d="M3 7 Q45 1 117 5" pathLength="1" fill="none" stroke="currentColor"
                    strokeWidth="4" strokeLinecap="round" strokeDasharray="1" />
                </svg>
              </motion.h1>

              <motion.p
                variants={reduceMotion ? {} : { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }}
                className="tu-lead max-w-xl text-base sm:text-lg"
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
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-black shadow-sm ${index === 0 ? 'bg-brand-100 text-brand-700' : 'bg-emerald-100 text-emerald-800'}`}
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
                <div className="tu-deck tu-panel bg-white/95 p-5 backdrop-blur-xl sm:p-6">
                  <div className="tu-card-header mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <DarumaIcon className="h-4 w-4 text-brand-600" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#15803D]">Preview Materi Interaktif</p>
                        <h2 className="tu-ink text-base font-bold leading-snug">Kartu Kosakata & Kanji</h2>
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
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                        {currentCard.level}
                      </span>
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeCardIdx}
                      initial={reduceMotion ? false : { opacity: 0, x: 24, rotateY: 48, rotateZ: 2 }}
                      animate={{ opacity: 1, x: 0, rotateY: 0, rotateZ: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, x: -36, rotateY: -52, rotateZ: -3 }}
                      transition={{ duration: reduceMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
                      style={{ transformPerspective: 950 }}
                      className="tu-study my-4 rounded-2xl p-4 text-center sm:p-5"
                    >
                      <div className="tu-word-pair">
                        <div>
                          <p lang="ja" className="tu-reading text-[#15803D]">{currentCard.furigana}</p>
                          <KanjiWord word={currentCard.kanji} reduceMotion={reduceMotion} />
                          <p className="mt-1.5 text-sm font-bold text-slate-800">{currentCard.meaning}</p>
                        </div>
                        <motion.span
                          className="tu-mascot tu-detective"
                          aria-hidden="true"
                          initial={reduceMotion ? false : { rotate: 7, x: 6 }}
                          animate={{ rotate: 0, x: 0 }}
                          transition={{ duration: .55, delay: .16, ease: 'backOut' }}
                        >
                          <img src="/images/study/toku-detective.webp" loading="lazy" alt="" width="1280" height="1280" draggable="false" />
                        </motion.span>
                      </div>

                      <div className="mt-4 border-t border-emerald-100 pt-3.5 text-left text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span lang="ja" className="tu-sentence tu-ink">{currentCard.sentence}</span>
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
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">{currentCard.sentenceMeaning}</p>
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
                    <p className="tu-label uppercase text-slate-600">Standar Kurikulum</p>
                    <p className="text-xs font-extrabold text-slate-900">JLPT N5 – N2 Terpadu</p>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
          <FujiJourney reduceMotion={reduceMotion} />
        </section>

        {/* ══ 2. EKOSISTEM BELAJAR (DARK FOREST + ASANOHA TEXTURE + STAGGER REVEAL) ══ */}
        <motion.section {...reveal} id="demo-belajar" className="scroll-mt-24 bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[#102c22] px-5 py-12 text-white shadow-[0_32px_80px_-40px_rgba(15,23,42,0.5)] sm:px-10 sm:py-16 lg:px-12">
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
                  <p className="flex items-center gap-2 tu-label uppercase text-emerald-400">
                    <ToriiIcon className="h-4 w-4 text-emerald-400" /> Satu ekosistem belajar
                  </p>
                  <h2 className="tu-heading mt-2.5 max-w-xl text-white">
                    Dari Memilih Kelas Sampai Melihat Progres.
                  </h2>
                </div>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-300 lg:justify-self-end sm:text-base">
                  Kenali alur belajarmu, pelajari materi, dan latih pemahamanmu melalui fitur yang tersedia di TokuUp.
                </p>
              </div>

              <div className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div aria-hidden="true" className="tu-steps-line pointer-events-none absolute left-10 right-10 top-10 hidden h-px bg-gradient-to-r from-emerald-500/0 via-emerald-400/35 to-emerald-500/0 lg:block" />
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
                      <span className="text-sm font-bold tabular-nums text-emerald-300">{step.number}</span>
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
        <motion.section {...reveal} className="relative overflow-hidden bg-[#FAF9F6] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_25%,rgba(21,128,61,0.06),transparent_42%),radial-gradient(circle_at_88%_75%,rgba(22,101,52,0.05),transparent_42%)]"
          />
          <span aria-hidden="true" className="tu-road-ink pointer-events-none absolute -right-4 top-8 hidden select-none text-[13rem] font-black leading-none text-emerald-950/[0.03] lg:block">
            道
          </span>
          <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14">
            <div>
              <p className="flex items-center gap-2 tu-label uppercase text-[#15803D]"><ScrollIcon className="h-4 w-4" /> Roadmap mingguan</p>
              <h2 className="tu-heading mt-2.5 tu-ink">Mau Belajar Apa Selanjutnya? Lihat Roadmap-mu.</h2>
              <div className="tu-road-pair">
                <div>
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
                <span className="tu-mascot tu-guide" aria-hidden="true">
                  <img src="/images/study/toku-guide.webp" alt="" width="1280" height="1280" loading="lazy" draggable="false" />
                </span>
              </div>
            </div>

            <div className="tu-panel relative bg-white p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <div><p className="tu-label uppercase text-slate-500">JLPT N3 Mingguan</p><h3 className="mt-1 text-lg font-extrabold text-slate-900">Perjalanan belajar Anda</h3></div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D] tabular-nums">{activeWeekIdx + 1} dari 4</span>
              </div>
              <div className="tu-path">
                <div aria-hidden="true" className="tu-path-line" />
                {roadmapWeeks.map((item, index) => {
                  const isActiveWeek = activeWeekIdx === index;
                  return (
                    <motion.div
                      key={item.week}
                      data-active={isActiveWeek}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isActiveWeek}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setActiveWeekIdx(index);
                        }
                      }}
                      onMouseEnter={() => setActiveWeekIdx(index)}
                      onClick={() => setActiveWeekIdx(index)}
                      whileHover={reduceMotion ? undefined : { x: 3 }}
                      className={`tu-week relative cursor-pointer grid gap-3 rounded-2xl border p-4 transition-colors sm:grid-cols-[auto_1fr] sm:items-center xl:grid-cols-[auto_1fr_auto] ${isActiveWeek ? 'border-emerald-300' : 'border-slate-200/70 bg-white hover:border-slate-300'}`}
                    >
                      {isActiveWeek && (
                        <motion.div
                          layoutId={reduceMotion ? undefined : 'landing-roadmap-active'}
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-50/65"
                        />
                      )}
                      <span className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border text-xs font-extrabold transition-transform ${isActiveWeek ? 'scale-105 shadow-xs' : ''} ${isActiveWeek ? 'border-brand-700 bg-brand-700 text-white' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{item.week}</span>
                      <div className="relative z-10"><h4 className="text-sm font-bold text-slate-900">{item.title}</h4><p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{item.detail}</p></div>
                      <span className={`relative z-10 justify-self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:col-start-2 xl:col-start-auto xl:justify-self-end ${isActiveWeek ? 'bg-white text-[#15803D] shadow-xs' : 'bg-slate-100 text-slate-600'}`}>{item.state}</span>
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
            className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(#adcbb6_1px,transparent_1px)] [background-size:24px_24px]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14">
            <div className="tu-panel relative bg-[#f4f8f3] p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
                <div><p className="tu-label uppercase text-emerald-800">Simulasi Tampilan Dashboard Siswa</p><h3 className="mt-1 text-xl font-extrabold text-slate-900">Tetap fokus pada langkah berikutnya.</h3></div>
                <motion.div
                  animate={reduceMotion ? undefined : { scale: [1, 1.08, 1] }}
                  transition={reduceMotion ? undefined : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#15803D]"
                >
                  <BoltIcon sx={{ fontSize: 20 }} />
                </motion.div>
              </div>
              <div className="tu-metrics mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
                {[
                  ['Materi selesai', '8/12', 'text-[#15803D]'],
                  ['Kuis terbaik', '88%', 'text-emerald-800'],
                  ['Streak aktif', '6 hari', 'text-emerald-800', true],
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
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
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
              <p className="flex items-center gap-2 tu-label uppercase text-emerald-800"><SakuraIcon className="h-4 w-4 text-pink-400" /> Mengapa TOKU-UP</p>
              <h2 className="tu-heading mt-2.5 tu-ink">Satu Tempat untuk Belajar, Mengulang, dan Berkembang.</h2>
              <div className="mt-6 space-y-3">
                {benefits.map((item, idx) => (
                  <motion.div
                    key={item.title}
                    initial={reduceMotion ? false : { opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.45, delay: reduceMotion ? 0 : idx * 0.1 }}
                    whileHover={reduceMotion ? undefined : { x: 4 }}
                    className="group flex gap-4 rounded-2xl border border-slate-200/80 bg-[#FAF9F6]/90 p-4 shadow-xs transition-all hover:border-emerald-300 hover:bg-white hover:shadow-md"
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
        {latestNews.length > 0 && <motion.section {...reveal} aria-labelledby="latest-news-heading" className="border-t border-slate-200/70 bg-[#FAF9F6] px-4 py-16 dark:bg-gray-950 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <h2 id="latest-news-heading" className="tu-heading text-slate-900 dark:text-white">Berita Terbaru</h2>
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
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(21,128,61,0.06),transparent_42%),radial-gradient(circle_at_85%_85%,rgba(22,101,52,0.05),transparent_42%)]"
          />
          <div className="relative mx-auto max-w-6xl">
            <div className="mb-10 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="flex items-center gap-2 tu-label uppercase text-[#15803D]">
                  <ToriiIcon className="h-4 w-4" /> Kelas TOKU-UP
                </p>
                <h2 className="tu-heading mt-2.5 max-w-2xl tu-ink">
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
                        ? 'border-emerald-900/40 bg-[#102c22] text-white shadow-[0_28px_70px_-30px_rgba(15,36,25,0.45)]'
                        : 'border-slate-200/90 bg-white text-slate-900 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.12)] hover:border-emerald-300'
                    }`}
                  >
                    {isFeatured && (
                      <>
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500" />
                        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
                          Pilihan Favorit
                        </span>
                      </>
                    )}
                    <p className={`tu-label uppercase ${isFeatured ? 'text-emerald-300' : 'text-[#15803D]'}`}>{plan.programTitle}</p>
                    <h3 className={`mt-2 text-xl font-extrabold ${isFeatured ? 'text-white' : 'text-slate-900'}`}>{plan.name}</h3>
                    <CourseRatingSummary summary={plan.review_summary} title={plan.programTitle} tone={isFeatured ? 'dark' : 'light'} />
                    <p className={`mt-3 text-3xl font-extrabold tracking-tight ${isFeatured ? 'text-white' : 'text-slate-900'}`}>{plan.price_formatted}</p>
                    <div className={`mt-2.5 flex flex-wrap gap-2 text-xs font-semibold ${isFeatured ? 'text-slate-300' : 'text-slate-600'}`}>
                      <span className={`rounded-lg px-2.5 py-1 ${isFeatured ? 'bg-white/10' : 'bg-slate-100 text-slate-700'}`}>{plan.scope_label}</span>
                      <span className={`rounded-lg px-2.5 py-1 ${isFeatured ? 'bg-white/10' : 'bg-slate-100 text-slate-700'}`}>{plan.is_lifetime ? (plan.scope_type === 'kloter' ? 'Materi permanen · Bimbingan sesuai jadwal' : 'Akses materi permanen') : plan.scope_type === 'kloter' ? <>Bimbingan sesuai jadwal · Materi +{plan.duration_days} hari jika kloter memiliki tanggal selesai</> : formatDuration(plan.duration_days)}</span>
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
