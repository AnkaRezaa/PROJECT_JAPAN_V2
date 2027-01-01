export function resolveUserPageKey(component = '', path = '') {
    const cleanPath = (path || '').split(/[?#]/)[0];

    if (component === 'User/Beranda/Beranda' || cleanPath === '/user/dashboard') return 'dashboard';
    if (component === 'User/Kelas/KelasPage' || cleanPath === '/user/kelas') return 'kelas';
    if (component === 'User/Kosakata/KosakataPage' || cleanPath.includes('/kosakata')) return 'kosakata';
    if (component === 'User/Presentasi/PresentasiPage' || cleanPath.includes('/presentasi')) return 'presentasi';
    if (component === 'User/Kuis/DaftarKuis' || cleanPath === '/user/quizzes') return 'quiz_lobby';
    if (component === 'User/Kuis/KerjakanKuis' || cleanPath.startsWith('/user/quizzes/') || component === 'User/Modul/SesiMojiGoi' || cleanPath.includes('/moji-goi/')) return 'quiz_runner';
    if (component === 'User/Modul/DaftarModul' || cleanPath.startsWith('/user/modul')) return 'roadmap';
    if (component === 'User/Kuis/KuisCampuranRunner' || cleanPath.startsWith('/user/kuis-campuran')) return 'mixed_quiz';
    if (component === 'User/Kuis/QuickKuis' || cleanPath.startsWith('/user/dashboard-quiz')) return 'quick_quiz';
    if (component === 'User/Dokkai/Index' || cleanPath === '/user/dokkai') return 'dokkai_index';
    if (component === 'User/Dokkai/PreviewDemo' || cleanPath.startsWith('/user/dokkai/')) return 'dokkai_runner';
    if (component === 'User/Review/Index' || cleanPath.startsWith('/user/review')) return 'review';
    if (component === 'User/RuangKelas/Index' || cleanPath === '/user/live-classes') return 'live_classes';
    if (component === 'User/Progress/Progress' || cleanPath.startsWith('/user/progress')) return 'progress';
    if (component === 'User/Peringkat/Leaderboard' || cleanPath.startsWith('/user/leaderboard')) return 'leaderboard';
    if (component?.startsWith('User/Berita/') || cleanPath.startsWith('/user/news')) return 'news';
    if (component === 'User/Profil/Profil' || cleanPath === '/profile') return 'profile';
    if (component === 'User/Referral/Index' || cleanPath.startsWith('/user/referrals')) return 'referral';
    if (cleanPath === '/katalog' || cleanPath === '/pricing') return 'catalog';
    if (component === 'User/Checkout/Checkout' || cleanPath.startsWith('/checkout')) return 'checkout';
    if (component === 'User/Ujian/Portal/Index' || cleanPath === '/user/exams') return 'exam_index';
    if (component === 'User/Ujian/Portal/Library' || cleanPath.startsWith('/user/exams/library')) return 'exam_library';
    if (component === 'User/Ujian/Portal/History' || cleanPath.startsWith('/user/exams/history')) return 'exam_history';
    if (component === 'User/Ujian/Portal/Ranking' || cleanPath.startsWith('/user/exams/ranking')) return 'exam_ranking';
    if (component === 'User/Ujian/Portal/Show' || /^\/user\/exams\/[^/]+$/.test(cleanPath)) return 'exam_show';

    return null;
}

// The current page determines which questions come first. All other topics remain searchable.
const topics = [
    {
        id: 'continue', pages: ['dashboard', 'kelas', 'roadmap'],
        title: 'Bagaimana cara melanjutkan belajar?',
        steps: [
            'Di Kelas Saya, pilih program yang kamu ikuti dan tekan Lanjutkan.',
            'Buka minggu yang aktif, lalu pilih hari yang belum selesai. Ikuti latihan yang tersedia untuk membuka hari berikutnya.',
        ],
        targets: { dashboard: 'beranda-continue', kelas: 'kelas-enrolled', roadmap: 'roadmap-day-active' },
        link: ['/user/kelas', 'Buka Kelas Saya'],
    },
    {
        id: 'payment', pages: ['checkout'],
        title: 'Sudah bayar, kenapa kelas belum aktif?',
        steps: [
            'Jika tersedia, tekan Cek Status Pembayaran di halaman pembayaran. Lihat juga status transaksi di Akses Kelas dan Tagihan.',
            'Untuk kelas mentor, cek apakah pendaftaran masih menunggu persetujuan mentor.',
            'Jika pembayaran berhasil tetapi status belum berubah, siapkan nomor transaksi dan hubungi admin.',
        ],
        targets: { checkout: 'checkout-status' },
        link: ['/profile?tab=billing', 'Lihat tagihan'],
    },
    {
        id: 'access', pages: ['kelas', 'roadmap', 'profile'],
        title: 'Kenapa kelas saya terkunci?',
        steps: [
            'Di Pengaturan profil, pilih Akses Kelas dan Tagihan. Periksa nama kelas dan masa aktifnya. Badge Premium bisa berasal dari kelas lain.',
            'Jika akses sudah berakhir, pilih kelas yang sama saat memperpanjang. Progres yang tersimpan tetap ada.',
            'Jika akses masih aktif, cek tugas hari sebelumnya dan jadwal kloter. Jika tetap terkunci, kirim nama kelas dan tangkapan layar ke admin.',
        ],
        targets: { profile: 'profile-billing' },
        link: ['/profile?tab=billing', 'Cek akses per kelas'],
    },
    {
        id: 'practice', pages: ['dashboard', 'mixed_quiz', 'quick_quiz', 'quiz_lobby', 'quiz_runner'],
        title: 'Bagaimana cara mengerjakan kuis?',
        steps: [
            'Cek batas waktu dan nilai lulus jika tersedia. Pada kuis berwaktu, waktu tetap berjalan selama panduan terbuka.',
            'Pilih atau ketik jawaban. Ikuti petunjuk tiap soal sampai muncul ringkasan hasil.',
            'Untuk berlatih lagi, buka Beranda dan pilih latihan Titik Lemah jika tersedia.',
        ],
        targets: { dashboard: 'beranda-mixed-quiz', quiz_runner: 'quiz-header' },
        link: ['/user/dashboard', 'Buka Beranda'],
    },
    {
        id: 'live', pages: ['live_classes', 'live_room', 'kelas'],
        title: 'Bagaimana cara ikut kelas live?',
        steps: [
            'Buka Kelas Live untuk melihat jadwal mentor. Pilih sesi yang sedang berlangsung atau gunakan kode dari mentor.',
            'Izinkan akses mikrofon jika diminta. Gunakan angkat tangan atau obrolan untuk bertanya selama sesi.',
        ],
        targets: { kelas: 'kelas-live-btn', live_classes: 'live-join-code' },
        link: ['/user/live-classes', 'Lihat jadwal kelas'],
    },
    {
        id: 'exam', pages: ['exam_index', 'exam_library', 'exam_show'],
        title: 'Bagaimana cara memulai ujian?',
        steps: [
            'Di Kumpulan Ujian, pilih kategori dan level yang ingin kamu latih.',
            'Buka detail ujian. Cek jadwal sesi, durasi dan aturan pengerjaan sebelum mulai. Siapkan koneksi yang stabil.',
        ],
        link: ['/user/exams/library', 'Buka Kumpulan Ujian'],
    },
    {
        id: 'score', pages: ['exam_history', 'exam_ranking', 'exam_show', 'exam_index'],
        title: 'Di mana saya bisa melihat nilai ujian?',
        steps: [
            'Buka Riwayat Ujian dan pilih sesi yang telah kamu selesaikan.',
            'Nilai baru tersedia setelah ujian selesai dan hasil dirilis. Waktu rilis mengikuti aturan sesi. Ujian yang dibatalkan tidak menampilkan hasil.',
            'Untuk membandingkan skor yang tersedia, pilih Ranking di portal ujian.',
        ],
        link: ['/user/exams/history', 'Buka Riwayat Ujian'],
    },
    {
        id: 'progress', pages: ['progress', 'leaderboard', 'review'],
        title: 'Bagaimana cara memantau progres?',
        steps: [
            'Di Progres, cek materi yang sudah selesai dan skor latihan. Gunakan ringkasan ini untuk memilih materi yang perlu diulang.',
            'XP menunjukkan aktivitas belajar. Cek tanda selesai pada peta kelas untuk mengetahui hari yang sudah kamu tuntaskan.',
        ],
        targets: { progress: 'progress-metrics', review: 'review-stats' },
        link: ['/user/progress', 'Lihat progres'],
    },
    {
        id: 'review', pages: ['review', 'kosakata', 'presentasi', 'dokkai_index', 'dokkai_runner', 'roadmap'],
        title: 'Bagaimana cara mengulang materi?',
        steps: [
            'Buka kembali hari yang sudah dipelajari untuk meninjau slide, kosakata, kanji, atau bacaan Dokkai yang tersedia.',
            'Di Review, saring riwayat latihan berdasarkan kelas atau jenis latihan. Pilih materi yang sering salah untuk dilatih lagi.',
        ],
        targets: { review: 'review-history', dashboard: 'beranda-weakspot', roadmap: 'roadmap-library' },
        link: ['/user/review', 'Buka Review'],
    },
    {
        id: 'code', pages: ['profile'],
        title: 'Bagaimana cara memakai kode akses?',
        steps: [
            'Di Pengaturan profil, pilih Access Key lalu masukkan kode akses kelas dari admin.',
            'Setelah kode diterima, buka Kelas Saya untuk memeriksa program yang aktif. Kode ruang kelas live digunakan di menu Kelas Live.',
        ],
        targets: { profile: 'profile-accessKey' },
        link: ['/profile?tab=accessKey', 'Buka Access Key'],
    },
    {
        id: 'invite', pages: ['referral'],
        title: 'Bagaimana cara mengundang teman?',
        steps: [
            'Jika menu Undang Teman tersedia di profil, buka menu tersebut. Pilih Buat kode jika kamu belum punya kode referral.',
            'Pilih Salin tautan atau Bagikan untuk mengirim undangan ke temanmu.',
        ],
        link: ['/profile', 'Buka profil'],
    },
    {
        id: 'news', pages: ['news'],
        title: 'Di mana saya bisa membaca kabar terbaru?',
        steps: [
            'Di Portal Berita Jepang, pilih judul yang ingin dibaca dari bagian Berita Terbaru.',
            'Pada artikel panjang, gunakan daftar isi jika tersedia untuk menuju bagian yang kamu cari.',
        ],
        link: ['/berita', 'Buka portal berita'],
    },
    {
        id: 'plan', pages: ['catalog', 'checkout'],
        title: 'Pilih kelas mandiri atau mentor?',
        steps: [
            'Pilih Mandiri jika kamu ingin mengatur waktu belajar sendiri. Untuk belajar bersama mentor, periksa jadwal kloter yang sesuai.',
            'Sebelum membayar, cek kelas, masa akses, dan total tagihan. Setelah pembayaran, lihat status kelas di profil.',
        ],
        link: ['/katalog', 'Lihat katalog'],
    },
];

export function guideTopics(pageKey, query = '') {
    const words = query.trim().toLowerCase().split(/\s+/);
    const matches = topics.filter(({ title, steps, link }) => {
        const text = [title, ...steps, link[1]].join(' ').toLowerCase();
        return words.every((word) => text.includes(word));
    });
    return matches.sort((a, b) => Number(b.pages.includes(pageKey)) - Number(a.pages.includes(pageKey)));
}
