<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Auth\LoginSosialController;
use App\Models\AnggotaKloter;
use App\Models\BroadcastPopup;
use App\Models\Berita;
use App\Models\DeckPresentasi;
use App\Models\HariModul;
use App\Models\Kosakata;
use App\Models\Kuis;
use App\Models\Modul;
use App\Models\PaketPembayaran;
use App\Models\PengerjaanKuis;
use App\Models\ProgresHariModul;
use App\Models\ProgramPembelajaran;
use App\Models\SesiKelasLive;
use App\Models\Transaksi;
use App\Services\AksesLanggananService;
use App\Services\AksesPremiumService;
use App\Services\GamifikasiConfigService;
use App\Services\KelasPenggunaPayloadService;
use App\Services\PublicNewsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class HalamanController extends Controller
{
    public function home(KelasPenggunaPayloadService $kelasPayload, PublicNewsService $newsService)
    {
        return config('beta.prelaunch_enabled')
            ? $this->releaseSoon()
            : $this->renderLandingPage($kelasPayload, $newsService);
    }

    public function landingPreview(KelasPenggunaPayloadService $kelasPayload, PublicNewsService $newsService)
    {
        if (! config('beta.prelaunch_enabled')) {
            return redirect()->route('home', [], 302);
        }

        return $this->renderLandingPage($kelasPayload, $newsService, preview: true);
    }

    private function hideMarketingFromGuest(): bool
    {
        return config('beta.prelaunch_enabled') && Auth::guest();
    }

    private function renderLandingPage(KelasPenggunaPayloadService $kelasPayload, PublicNewsService $newsService, bool $preview = false)
    {
        $activePopup = BroadcastPopup::query()
            ->active()
            ->forPage('landing_page')
            ->whereIn('target_audience', ['all', 'guest'])
            ->latest()
            ->first();

        $seo = $this->seo(
            'Belajar Bahasa Jepang Online dengan Kelas dan Latihan Interaktif',
            config('seo.default_description'),
            route($preview ? 'public.landing-preview' : 'home'),
            structuredData: $preview ? [] : [$this->websiteSchema()]
        );
        if ($preview) {
            $seo['robots'] = 'noindex, nofollow';
        }

        return Inertia::render('LandingPage', [
            'programs' => $this->hideMarketingFromGuest() ? [] : $this->publicPricingPrograms($kelasPayload),
            'latestNews' => $newsService->summariesQuery()->limit(3)->get()->map($newsService->summary(...)),
            'activePopup' => $activePopup ? [
                'id' => $activePopup->id,
                'title' => $activePopup->title,
                'description' => $activePopup->description,
                'type' => $activePopup->type,
                'badge' => $activePopup->badge,
                'image' => $activePopup->imageUrl(),
                'cta_label' => $activePopup->cta_label,
                'cta_url' => $activePopup->cta_url,
            ] : null,
            'seo' => $seo,
        ]);
    }

    public function releaseSoon()
    {
        $seo = $this->seo(
            'TOKU-UP - Release Soon',
            'TOKU-UP segera hadir. Pendaftaran beta untuk 50 peserta akan segera dibuka.',
            route(request()->routeIs('home') ? 'home' : 'public.release-soon'),
        );

        $seo['robots'] = 'noindex, nofollow';

        return Inertia::render('Public/ReleaseSoon', [
            'seo' => $seo,
            'beta' => fn () => app(\App\Services\BetaAccessService::class)->payload(),
            'instagramFeed' => fn () => app(\App\Services\SocialLinksSettings::class)->feed(),
        ]);
    }

    public function news(Request $request, PublicNewsService $newsService)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:50'],
        ]);
        $search = trim($filters['search'] ?? '');
        $category = $filters['category'] ?? '';
        $news = $newsService->summariesQuery()
            ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q
                ->where('title', 'like', '%'.$search.'%')->orWhere('excerpt', 'like', '%'.$search.'%')))
            ->when($category !== '', fn ($q) => $q->where('category', $category))
            ->paginate(9)->withQueryString()->through($newsService->summary(...));

        return Inertia::render('Public/Berita/Index', [
            'news' => $news,
            'filters' => ['search' => $search, 'category' => $category],
            'categories' => Berita::query()->publiclyVisible()->whereNotNull('category')
                ->distinct()->orderBy('category')->pluck('category'),
            'seo' => $this->seo('Berita', 'Berita dan artikel pembelajaran bahasa Jepang dari TOKU-UP.', route('public.news.index')),
        ]);
    }

    public function newsShow(Berita $news, PublicNewsService $newsService)
    {
        abort_unless(Berita::query()->publiclyVisible()->whereKey($news->id)->exists(), 404);
        $item = $newsService->detail($news);

        return Inertia::render('User/Berita/DetailBerita', [
            'publicView' => true,
            'newsItem' => $item,
            'relatedNews' => $newsService->summariesQuery()->whereKeyNot($news->id)
                ->when($news->category, fn ($q, $category) => $q->where('category', $category))
                ->limit(3)->get()->map($newsService->summary(...)),
            'seo' => $this->seo($news->seo_title ?: $news->title,
                $news->seo_description ?: ($news->excerpt ?: $news->title),
                $item['url'], 'article', $item['thumbnail_url']),
        ]);
    }

    public function about()
    {
        if ($this->hideMarketingFromGuest()) {
            return redirect()->route('home');
        }

        return Inertia::render('About', [
            'seo' => $this->seo(
                'Tentang Platform Belajar Bahasa Jepang',
                'Kenali pendekatan belajar bahasa Jepang yang menghubungkan kelas, roadmap, latihan, evaluasi, dan pendampingan mentor.',
                route('about')
            ),
        ]);
    }

    public function pricing(KelasPenggunaPayloadService $kelasPayload)
    {
        if ($this->hideMarketingFromGuest()) {
            return redirect()->route('home');
        }

        return Inertia::render('Pricing', [
            'programs' => $this->publicPricingPrograms($kelasPayload),
            'seo' => $this->seo(
                'Kelas Bahasa Jepang Online - Mandiri dan Bersama Mentor',
                'Pilih kelas bahasa Jepang online dengan materi terstruktur, latihan interaktif, evaluasi, dan pilihan belajar mandiri atau bersama mentor.',
                route('pricing')
            ),
        ]);
    }

    public function roadmap(Request $request)
    {
        $programs = ProgramPembelajaran::query()
            ->with('level:id,level_name')
            ->withCount([
                'modules as weeks_count' => fn ($query) => $query->where('status', 'published'),
            ])
            ->where('status', 'published')
            ->whereHas('modules', fn ($query) => $query->where('status', 'published'))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $dayCounts = HariModul::query()
            ->selectRaw('modules.program_pembelajaran_id, COUNT(module_days.id) as total')
            ->join('modules', 'modules.id', '=', 'module_days.module_id')
            ->where('modules.status', 'published')
            ->where('module_days.status', 'published')
            ->whereIn('modules.program_pembelajaran_id', $programs->pluck('id'))
            ->groupBy('modules.program_pembelajaran_id')
            ->pluck('total', 'modules.program_pembelajaran_id');

        $roadmapOptions = $programs->map(fn (ProgramPembelajaran $program) => [
            'id' => $program->id,
            'title' => $program->title,
            'slug' => $program->slug,
            'level' => $program->level?->level_name,
            'weeks_count' => (int) $program->weeks_count,
            'days_count' => (int) ($dayCounts[$program->id] ?? 0),
        ])->values();

        $requestedSlug = trim($request->string('kelas')->toString());
        $selectedOption = filled($requestedSlug)
            ? $roadmapOptions->firstWhere('slug', $requestedSlug)
            : $roadmapOptions->first();

        abort_if(filled($requestedSlug) && ! $selectedOption, 404);

        $selectedProgram = $selectedOption
            ? ProgramPembelajaran::query()
                ->with('level:id,level_name')
                ->with(['modules' => fn ($query) => $query
                    ->where('status', 'published')
                    ->with(['days' => fn ($dayQuery) => $dayQuery
                        ->where('status', 'published')
                        ->orderBy('day_number')])
                    ->orderBy('week_number')
                    ->orderBy('id')])
                ->whereKey($selectedOption['id'])
                ->first()
            : null;

        $selectedRoadmap = $selectedProgram ? [
            'id' => $selectedProgram->id,
            'title' => $selectedProgram->title,
            'slug' => $selectedProgram->slug,
            'description' => $selectedProgram->description,
            'level' => $selectedProgram->level?->level_name,
            'weeks_count' => $selectedProgram->modules->count(),
            'days_count' => $selectedProgram->modules->sum(fn ($module) => $module->days->count()),
            'weeks' => $selectedProgram->modules->map(fn ($module) => [
                'id' => $module->id,
                'week_number' => (int) $module->week_number,
                'title' => $module->title,
                'description' => $module->description,
                'days' => $module->days->map(fn ($day) => [
                    'id' => $day->id,
                    'day_number' => (int) $day->day_number,
                    'title' => $day->title,
                    'description' => $day->description,
                ])->values(),
            ])->values(),
        ] : null;

        return Inertia::render('Roadmap', [
            'roadmapOptions' => $roadmapOptions,
            'selectedRoadmap' => $selectedRoadmap,
            'seo' => $this->seo(
                'Roadmap Belajar Bahasa Jepang Terstruktur',
                'Ikuti perjalanan belajar bahasa Jepang secara bertahap melalui materi mingguan, kanji, kosakata, latihan, kuis, dan evaluasi.',
                route('roadmap')
            ),
        ]);
    }

    public function publicClass(string $programSlug, KelasPenggunaPayloadService $kelasPayload)
    {
        $program = $this->publicPricingProgramQuery()
            ->where('slug', $programSlug)
            ->firstOrFail();
        $payload = $this->publicPricingProgramPayload($program, $kelasPayload);
        $description = Str::limit(
            trim((string) $program->description) ?: "Pelajari bahasa Jepang melalui {$program->title} dengan roadmap, latihan, dan evaluasi terstruktur.",
            160,
            ''
        );
        $canonical = route('public.classes.show', $program->slug);
        $image = $this->absoluteSeoImage($kelasPayload->thumbnailUrl($program->thumbnail_url));
        $schemas = [
            [
                '@context' => 'https://schema.org',
                '@type' => 'Course',
                'name' => $program->title,
                'description' => $description,
                'url' => $canonical,
                'inLanguage' => 'id',
                ...($program->level?->level_name ? ['educationalLevel' => $program->level->level_name] : []),
                ...($image ? ['image' => $image] : []),
            ],
            [
                '@context' => 'https://schema.org',
                '@type' => 'BreadcrumbList',
                'itemListElement' => [
                    ['@type' => 'ListItem', 'position' => 1, 'name' => 'Beranda', 'item' => route('home')],
                    ['@type' => 'ListItem', 'position' => 2, 'name' => 'Kelas', 'item' => route('pricing')],
                    ['@type' => 'ListItem', 'position' => 3, 'name' => $program->title, 'item' => $canonical],
                ],
            ],
        ];

        return Inertia::render('Public/Kelas/Show', [
            'program' => $payload,
            'seo' => $this->seo(
                "{$program->title} - Kelas Bahasa Jepang Online",
                $description,
                $canonical,
                'website',
                $image,
                $schemas
            ),
        ]);
    }

    public function robots()
    {
        $content = config('seo.indexing_enabled')
            ? implode("\n", [
                'User-agent: *',
                'Allow: /',
                'Disallow: /admin/',
                'Disallow: /superadmin/',
                'Disallow: /user/',
                'Disallow: /payments/',
                'Disallow: /profile',
                'Disallow: /dashboard',
                'Sitemap: '.route('sitemap'),
            ])
            : "User-agent: *\nDisallow: /";

        return response($content."\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    public function sitemap()
    {
        abort_unless(config('seo.indexing_enabled'), 404);

        $staticUrls = collect([
            ['loc' => route('home'), 'lastmod' => null],
            ['loc' => route('roadmap'), 'lastmod' => null],
            ['loc' => route('privacy-policy'), 'lastmod' => null],
            ['loc' => route('terms'), 'lastmod' => null],
            ['loc' => route('cookie-policy'), 'lastmod' => null],
        ]);
        $classUrls = $this->publicPricingProgramQuery()
            ->get()
            ->map(fn (ProgramPembelajaran $program) => [
                'loc' => route('public.classes.show', $program->slug),
                'lastmod' => optional($program->updated_at)->toAtomString(),
            ]);

        if (! config('beta.prelaunch_enabled')) {
            $staticUrls->push(
                ['loc' => route('about'), 'lastmod' => null],
                ['loc' => route('pricing'), 'lastmod' => null],
            );
        }

        $newsUrls = Berita::query()->publiclyVisible()->select(['id', 'slug', 'updated_at'])
            ->get()->map(fn (Berita $news) => [
                'loc' => route('public.news.show', $news->getRouteKey()),
                'lastmod' => $news->updated_at?->toAtomString(),
            ]);
        $staticUrls->push(['loc' => route('public.news.index'), 'lastmod' => null]);

        return response()
            ->view('seo.sitemap', ['urls' => $staticUrls->concat($classUrls)->concat($newsUrls)])
            ->header('Content-Type', 'application/xml; charset=UTF-8');
    }

    public function privacyPolicy()
    {
        return Inertia::render('Legal/LegalPage', [
            'title' => 'Kebijakan Privasi',
            'updatedAt' => '27 September 2026',
            'intro' => 'Dokumen operasional awal ini menjelaskan bagaimana TOKU-UP mengelola data akun dan aktivitas belajar pengguna.',
            'sections' => [
                [
                    'heading' => 'Data yang Kami Kelola',
                    'body' => 'Kami menyimpan data akun seperti nama, email, role pengguna, status langganan, progress belajar, aktivitas kuis, flashcard, transaksi, dan notifikasi yang diperlukan untuk menjalankan layanan.',
                ],
                [
                    'heading' => 'Penggunaan Data',
                    'body' => 'Data digunakan untuk autentikasi, membuka akses kelas, mencatat progress, mengirim notifikasi penting, memproses pembayaran, dan meningkatkan pengalaman belajar.',
                ],
                [
                    'heading' => 'Percakapan Bantuan',
                    'body' => 'Saat menggunakan chat bantuan di website, nama, email, topik, dan isi pesan disimpan agar tim dapat menanggapi pertanyaan. Percakapan yang selesai dihapus setelah 90 hari, sedangkan percakapan terbuka yang tidak aktif dihapus setelah 180 hari. Jika memilih WhatsApp, percakapan dibuka langsung ke nomor admin dan tidak tersimpan di Inbox Bantuan website.',
                ],
                [
                    'heading' => 'Keamanan',
                    'body' => 'Akses data dibatasi berdasarkan role. File pembelajaran yang dilindungi tidak dipublikasikan sebagai direct public link dan aksesnya diperiksa melalui otorisasi aplikasi.',
                ],
                [
                    'heading' => 'Kontak',
                    'body' => 'Pertanyaan terkait privasi dapat dikirim melalui kontak resmi TOKU-UP yang tersedia di footer website.',
                ],
            ],
            'seo' => $this->seo(
                'Kebijakan Privasi',
                'Kebijakan privasi penggunaan akun, data pembelajaran, pembayaran, dan layanan kelas bahasa Jepang.',
                route('privacy-policy')
            ),
        ]);
    }

    public function terms()
    {
        return Inertia::render('Legal/LegalPage', [
            'title' => 'Syarat & Ketentuan',
            'updatedAt' => '18 Juli 2026',
            'intro' => 'Dokumen operasional awal ini mengatur penggunaan akun, kelas, konten belajar, dan fitur pembayaran TOKU-UP.',
            'sections' => [
                [
                    'heading' => 'Penggunaan Akun',
                    'body' => 'Pengguna wajib memakai data akun yang benar dan menjaga keamanan aksesnya. Akun tidak boleh digunakan untuk aktivitas yang merusak layanan atau mengganggu pengguna lain.',
                ],
                [
                    'heading' => 'Akses Kelas',
                    'body' => 'Akses kelas diberikan berdasarkan paket aktif, pembayaran yang berhasil, atau access key yang sah. Beberapa materi dapat dibatasi per minggu atau per kloter belajar.',
                ],
                [
                    'heading' => 'Konten Pembelajaran',
                    'body' => 'Materi, PPT, kosakata, flashcard, dan kuis disediakan untuk kebutuhan belajar pengguna. Penyebaran ulang konten tanpa izin tidak diperbolehkan.',
                ],
                [
                    'heading' => 'Pembayaran',
                    'body' => 'Pembayaran diproses melalui Midtrans. Akses akan aktif setelah status pembayaran berhasil diterima dan diproses oleh sistem.',
                ],
            ],
            'seo' => $this->seo(
                'Syarat dan Ketentuan',
                'Syarat penggunaan akun, akses kelas, konten pembelajaran, dan pembayaran layanan belajar bahasa Jepang.',
                route('terms')
            ),
        ]);
    }

    public function cookiePolicy()
    {
        return Inertia::render('Legal/LegalPage', [
            'title' => 'Kebijakan Cookies',
            'updatedAt' => '27 September 2026',
            'intro' => 'Dokumen operasional awal ini menjelaskan penggunaan cookie dan penyimpanan lokal untuk menjaga sesi dan preferensi pengguna.',
            'sections' => [
                [
                    'heading' => 'Cookie Sesi',
                    'body' => 'TOKU-UP menggunakan cookie sesi untuk login, keamanan CSRF, dan menjaga pengguna tetap berada pada sesi yang valid.',
                ],
                [
                    'heading' => 'Cookie Chat Bantuan',
                    'body' => 'Setelah mengirim pesan bantuan, browser menyimpan token percakapan selama 7 hari agar pengunjung dapat membaca balasan pada perangkat yang sama. Token tidak berisi nama, email, atau isi pesan.',
                ],
                [
                    'heading' => 'Preferensi Tampilan',
                    'body' => 'Preferensi seperti mode gelap dapat disimpan di browser agar tampilan tetap konsisten saat pengguna kembali membuka website.',
                ],
                [
                    'heading' => 'Pembayaran dan Integrasi',
                    'body' => 'Integrasi pihak ketiga seperti Midtrans atau Google dapat memakai mekanisme sesi atau token sesuai kebutuhan autentikasi dan pembayaran.',
                ],
                [
                    'heading' => 'Kontrol Pengguna',
                    'body' => 'Pengguna dapat menghapus cookie melalui pengaturan browser, tetapi beberapa fitur seperti login dan checkout mungkin tidak berjalan normal tanpa cookie.',
                ],
            ],
            'seo' => $this->seo(
                'Kebijakan Cookies',
                'Penjelasan penggunaan cookie untuk sesi, keamanan akun, preferensi tampilan, autentikasi, dan pembayaran.',
                route('cookie-policy')
            ),
        ]);
    }

    public function userProfile(Request $request, GamifikasiConfigService $gamifikasiConfig)
    {
        $user = Auth::user();
        $googleConfirmationAt = (int) $request->session()->get(
            LoginSosialController::ACCOUNT_DELETION_CONFIRMED_AT,
            0
        );
        $googleConfirmationUserId = (int) $request->session()->get(
            LoginSosialController::ACCOUNT_DELETION_CONFIRMED_USER_ID,
            0
        );

        return Inertia::render('User/Profil/Profil', [
            'referralsEnabled' => config('referrals.enabled') && app(\App\Services\ReferralService::class)->eligible($user),
            'deletionAuth' => [
                'password_login_enabled' => $user?->password_login_enabled !== false,
                'google_reauthenticated' => filled($user?->google_id)
                    && $googleConfirmationUserId === (int) $user?->id
                    && $googleConfirmationAt >= now()->subMinutes(5)->timestamp,
                'open_dialog' => (bool) $request->session()->get('reopen_delete_dialog', false),
            ],
            'recentTransactions' => Transaksi::query()
                ->with(['paymentPlan:id,name', 'programPembelajaran:id,title'])
                ->where('user_id', $user?->id)
                ->latest()
                ->take(8)
                ->get()
                ->map(fn (Transaksi $transaction) => [
                    'id' => $transaction->id,
                    'code' => $transaction->transaction_code,
                    'plan' => $transaction->paymentPlan?->name ?? 'Akses belajar',
                    'scope_label' => app(AksesLanggananService::class)->labelScope(
                        $transaction->scope_type,
                        $transaction->programPembelajaran?->title
                    ),
                    'amount' => $transaction->amount,
                    'amount_formatted' => 'Rp '.number_format($transaction->amount),
                    'status' => $transaction->status,
                    'status_label' => match ($transaction->status) {
                        'success' => 'Berhasil',
                        'pending' => 'Menunggu',
                        'failed' => 'Gagal',
                        'expired' => 'Kedaluwarsa',
                        'canceled' => 'Dibatalkan',
                        default => ucfirst((string) $transaction->status),
                    },
                    'created_at_label' => optional($transaction->created_at)->format('d M Y H:i'),
                ]),
            'achievements' => $user?->achievements()
                ->latest('user_achievements.unlocked_at')
                ->take(8)
                ->get()
                ->map(fn ($achievement) => [
                    'id' => $achievement->id,
                    'name' => $achievement->name,
                    'description' => $achievement->description,
                    'icon' => $achievement->icon,
                    'xp_reward' => $achievement->xp_reward,
                    'unlocked_at_label' => optional($achievement->pivot?->unlocked_at)->format('d M Y'),
                ]) ?? [],
            'gamificationSettings' => [
                'leagues' => $gamifikasiConfig->leagues(),
            ],
        ]);
    }

    public function userKelas(Request $request, AksesPremiumService $aksesPremium, KelasPenggunaPayloadService $kelasPayload)
    {
        $user = Auth::user();

        $userKloterIds = AnggotaKloter::query()
            ->whereHas('kloterBelajar', fn ($query) => $query->berlangsung())
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->pluck('kloter_belajar_id');

        $activeLiveSessionsByProgram = collect();
        if ($userKloterIds->isNotEmpty()) {
            $activeLiveSessionsByProgram = SesiKelasLive::query()
                ->whereIn('kloter_belajar_id', $userKloterIds)
                ->whereIn('status', ['live', 'scheduled'])
                ->with(['mentor:id,username'])
                ->orderByRaw("CASE WHEN status = 'live' THEN 0 ELSE 1 END")
                ->orderBy('scheduled_at', 'asc')
                ->get()
                ->groupBy('program_pembelajaran_id')
                ->map(function ($sessions) {
                    $first = $sessions->first();
                    $scheduled = $first->scheduled_at;
                    return [
                        'id' => $first->id,
                        'join_code' => $first->join_code,
                        'status' => $first->status,
                        'is_live' => $first->status === 'live',
                        'is_today' => $scheduled ? $scheduled->isToday() : false,
                        'time_formatted' => $scheduled ? $scheduled->format('H:i').' WIB' : null,
                        'date_formatted' => $scheduled ? $scheduled->locale('id')->translatedFormat('l, d M') : null,
                        'mentor_name' => $first->mentor?->username,
                        'join_url' => route('user.live-classes.show', $first->join_code, absolute: false),
                        'portal_url' => route('user.live-classes.index'),
                    ];
                });
        }

        $classHistory = $aksesPremium->riwayatAksesKelas($user);
        $programs = ProgramPembelajaran::with(['level', 'modules' => fn ($query) => $query
            ->where('status', 'published')
            ->withCount([
                'flashcardSets' => fn ($setQuery) => $setQuery->where('status', 'published'),
                'quizzes' => fn ($quizQuery) => $quizQuery->where('status', 'published'),
            ])
            ->with(['days' => fn ($dQuery) => $dQuery->where('status', 'published')->select(['id', 'module_id'])])
            ->orderBy('week_number')
            ->orderBy('id')])
            ->with(['paymentPlans' => fn ($query) => $query
                ->where('is_active', true)
                ->where('price', '>', 0)
                ->whereIn('scope_type', [
                    AksesLanggananService::SCOPE_PROGRAM,
                    AksesLanggananService::SCOPE_KLOTER,
                ])
                ->orderBy('price')])
            ->where('status', 'published')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(function (ProgramPembelajaran $program) use ($user, $aksesPremium, $kelasPayload, $activeLiveSessionsByProgram, $classHistory) {
                $modules = $program->modules;
                $moduleIds = $modules->pluck('id');
                $accessibleCount = $modules->filter(fn (Modul $modul) => $aksesPremium->bolehAksesModul($user, $modul))->count();
                $completedCount = $moduleIds->isEmpty()
                    ? 0
                    : $user->progress()
                        ->whereIn('module_id', $moduleIds)
                        ->whereNotNull('completed_at')
                        ->count();
                $dayIds = $modules->flatMap->days->pluck('id');
                $hasDayProgress = $dayIds->isNotEmpty() && ProgresHariModul::where('user_id', $user->id)
                    ->whereIn('module_day_id', $dayIds)
                    ->whereNotNull('completed_at')
                    ->exists();
                $hasQuizAttempt = $moduleIds->isNotEmpty() && PengerjaanKuis::where('user_id', $user->id)
                    ->whereIn('quiz_id', Kuis::whereIn('module_id', $moduleIds)->pluck('id'))
                    ->where('status', 'completed')
                    ->exists();
                $isTrialActive = $completedCount > 0 || $hasDayProgress || $hasQuizAttempt;
                $classAccess = $kelasPayload->forProgram($user, $program, $classHistory);

                return [
                    'id' => $program->id,
                    'title' => $program->title,
                    'slug' => $program->slug,
                    'description' => $program->description,
                    'lessons' => $modules->count(),
                    'completed_lessons' => $completedCount,
                    'accessible_lessons' => $accessibleCount,
                    'progress' => $modules->count() > 0 ? (int) round(($completedCount / $modules->count()) * 100) : 0,
                    'href' => route('user.modul.program', $program->slug),
                    'is_trial_active' => $classAccess['access_state'] === 'trial' && ($isTrialActive || ($classAccess['trial']['claimed'] ?? false)),
                    'live_session' => $activeLiveSessionsByProgram->get($program->id),
                    ...$classAccess,
                    'resource_summary' => [
                        'presentations' => DeckPresentasi::whereIn('module_id', $moduleIds)->shared()->where('status', 'published')->count(),
                        'vocabulary' => Kosakata::query()
                            ->where('status', 'published')
                            ->whereHas('flashcards.set', fn ($query) => $query
                                ->whereIn('module_id', $moduleIds)
                                ->where('status', 'published'))
                            ->distinct()
                            ->count('vocabulary_bank.id'),
                        'flashcards' => $modules->sum('flashcard_sets_count'),
                        'quizzes' => $modules->sum('quizzes_count'),
                        'dokkai' => Kuis::whereIn('module_id', $moduleIds)->where('type', 'dokkai')->where('status', 'published')->count(),
                    ],
                ];
            })
            ->sortByDesc(function ($item) {
                if (!empty($item['has_class_access'])) return 5;
                if (!empty($item['waiting_for_approval'])) return 4;
                if (!empty($item['refund_required'])) return 3;
                if (!empty($item['is_trial_active']) || (!empty($item['progress']) && $item['progress'] > 0)) return 2;
                return 1;
            })
            ->values();

        $activeLiveToday = $activeLiveSessionsByProgram->first(fn ($s) => $s['is_today'] || $s['is_live']);

        return Inertia::render('User/Kelas/KelasPage', [
            'programs' => $programs,
            'activeLiveToday' => $activeLiveToday,
        ]);
    }

    public function userCheckout(string $transactionCode)
    {
        $user = Auth::user();
        $transaction = Transaksi::query()
            ->with([
                'paymentPlan:id,name,slug,scope_type,program_pembelajaran_id,description,price,duration_days,is_lifetime,features',
                'programPembelajaran:id,title',
                'kloterBelajar:id,nama,kode,tanggal_mulai,admin_id',
                'kloterBelajar.admin:id,username',
                'anggotaKloter:id,transaction_id,status',
            ])
            ->where('user_id', $user?->id)
            ->where('transaction_code', $transactionCode)
            ->firstOrFail();

        return Inertia::render('User/Checkout/Checkout', [
            'transaction' => [
                'transaction_code' => $transaction->transaction_code,
                'amount' => $transaction->amount,
                'amount_formatted' => 'Rp '.number_format($transaction->amount),
                'status' => $transaction->status,
                'access_state' => $this->transactionAccessState($transaction),
                'scope_type' => $transaction->scope_type ?? AksesLanggananService::SCOPE_GLOBAL,
                'scope_label' => app(AksesLanggananService::class)->labelScope($transaction->scope_type, $transaction->programPembelajaran?->title),
                'program' => $transaction->programPembelajaran ? [
                    'id' => $transaction->programPembelajaran->id,
                    'title' => $transaction->programPembelajaran->title,
                ] : null,
                'kloter' => $transaction->kloterBelajar ? [
                    'id' => $transaction->kloterBelajar->id,
                    'nama' => $transaction->kloterBelajar->nama,
                    'kode' => $transaction->kloterBelajar->kode,
                    'admin_name' => $transaction->kloterBelajar->admin?->username,
                    'tanggal_mulai_label' => optional($transaction->kloterBelajar->tanggal_mulai)->format('d M Y'),
                ] : null,
                'created_at' => $transaction->created_at,
                'processed_at' => $transaction->processed_at,
                'payment_channel' => $transaction->payment_channel,
                'payment_payload' => $transaction->payment_payload,
                'payment_plan' => $transaction->paymentPlan ? [
                    'id' => $transaction->paymentPlan->id,
                    'name' => $transaction->access_terms['name'] ?? $transaction->paymentPlan->name,
                    'slug' => $transaction->paymentPlan->slug,
                    'scope_type' => $transaction->paymentPlan->scope_type ?? AksesLanggananService::SCOPE_GLOBAL,
                    'program_pembelajaran_id' => $transaction->paymentPlan->program_pembelajaran_id,
                    'description' => $transaction->paymentPlan->description,
                    'is_lifetime' => $transaction->access_terms['is_lifetime'] ?? $transaction->paymentPlan->is_lifetime,
                    'duration_days' => $transaction->access_terms['duration_days'] ?? $transaction->paymentPlan->duration_days,
                    'features' => $transaction->paymentPlan->features ?? [],
                ] : null,
            ],
            'midtrans' => [
                'clientKey' => config('services.midtrans.client_key'),
                'isProduction' => (bool) config('services.midtrans.is_production'),
            ],
        ]);
    }

    private function transactionAccessState(Transaksi $transaction): string
    {
        if ($transaction->scope_type !== AksesLanggananService::SCOPE_KLOTER) {
            return $transaction->status === 'success' ? 'active' : 'payment_pending';
        }

        return match ($transaction->anggotaKloter?->status) {
            'active' => 'active',
            'paid_pending_approval' => 'pending_approval',
            'rejected' => 'refund_required',
            default => $transaction->status === 'success' ? 'pending_approval' : 'payment_pending',
        };
    }

    public function adminProfile()
    {
        return Inertia::render('Admin/Profil/Profil');
    }

    public function superAdminProfile()
    {
        return Inertia::render('SuperAdmin/Profil/Profil');
    }

    private function publicPricingPrograms(KelasPenggunaPayloadService $kelasPayload)
    {
        return $this->publicPricingProgramQuery()
            ->get()
            ->map(fn (ProgramPembelajaran $program) => $this->publicPricingProgramPayload($program, $kelasPayload));
    }

    private function publicPricingProgramQuery()
    {
        return ProgramPembelajaran::query()
            ->withCount(['courseReviews as published_reviews_count' => fn ($query) => $query->published()])
            ->withAvg(['courseReviews as published_reviews_average' => fn ($query) => $query->published()], 'rating')
            ->with(['level:id,level_name', 'curriculumTrack:id,code,name'])
            ->with(['modules' => fn ($query) => $query
                ->where('status', 'published')
                ->withCount([
                    'presentationDecks' => fn ($relation) => $relation->shared()->where('status', 'published'),
                    'flashcardSets' => fn ($relation) => $relation->where('status', 'published'),
                    'quizzes' => fn ($relation) => $relation->where('status', 'published'),
                ])
                ->orderBy('week_number')
                ->orderBy('id')])
            ->with(['paymentPlans' => fn ($query) => $query
                ->where('is_active', true)
                ->where('price', '>', 0)
                ->whereIn('scope_type', [
                    AksesLanggananService::SCOPE_PROGRAM,
                    AksesLanggananService::SCOPE_KLOTER,
                ])
                ->orderBy('price')])
            ->where('status', 'published')
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    private function publicPricingProgramPayload(ProgramPembelajaran $program, KelasPenggunaPayloadService $kelasPayload): array
    {
        return [
            'id' => $program->id,
            'title' => $program->title,
            'slug' => $program->slug,
            'review_summary' => [
                'count' => (int) $program->published_reviews_count,
                'average' => $program->published_reviews_average !== null ? round((float) $program->published_reviews_average, 1) : null,
                'url' => route('public.classes.reviews', $program->slug),
            ],
            'description' => $program->description,
            'instructor_name' => $program->instructor_name,
            'thumbnail_url' => $kelasPayload->thumbnailUrl($program->thumbnail_url),
            'level' => $program->level?->level_name,
            'curriculum_track' => $program->curriculumTrack?->name,
            'trial_day_limit' => $program->trial_day_limit,
            'weeks_count' => $program->modules->count(),
            'preview_modules' => $program->modules->map(fn (Modul $module) => [
                'id' => $module->id,
                'week_number' => $module->week_number,
                'title' => $module->title,
                'description' => $module->description,
                'presentations_count' => $module->presentation_decks_count,
                'flashcards_count' => $module->flashcard_sets_count,
                'quizzes_count' => $module->quizzes_count,
            ])->values(),
            'payment_plans' => $program->paymentPlans->map(fn (PaketPembayaran $plan) => [
                'id' => $plan->id,
                'name' => $plan->name,
                'scope_type' => $plan->scope_type,
                'scope_label' => $plan->scope_type === AksesLanggananService::SCOPE_KLOTER
                    ? 'Kelas Mentor'
                    : 'Kelas Mandiri',
                'description' => $plan->description,
                'price' => $plan->price,
                'price_formatted' => 'Rp '.number_format($plan->price),
                'is_lifetime' => $plan->is_lifetime,
                'duration_days' => $plan->duration_days,
                'features' => $plan->features ?? [],
            ])->values(),
        ];
    }

    private function seo(
        string $title,
        string $description,
        string $canonical,
        string $type = 'website',
        ?string $image = null,
        array $structuredData = []
    ): array {
        $siteName = config('seo.site_name');

        return [
            'title' => $title,
            'full_title' => Str::contains(Str::lower($title), Str::lower($siteName))
                ? $title
                : "{$title} | {$siteName}",
            'description' => $description,
            'canonical' => $canonical,
            'image' => $image ?: $this->absoluteSeoImage(config('seo.default_image')),
            'robots' => config('seo.indexing_enabled') ? 'index, follow' : 'noindex, nofollow',
            'type' => $type,
            'site_name' => $siteName,
            'google_site_verification' => config('seo.google_site_verification'),
            'structured_data' => $structuredData,
        ];
    }

    private function websiteSchema(): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => config('seo.site_name'),
            'url' => route('home'),
            'description' => config('seo.default_description'),
            'inLanguage' => 'id',
        ];
    }

    private function absoluteSeoImage(?string $image): ?string
    {
        if (blank($image)) {
            return null;
        }

        return Str::startsWith($image, ['http://', 'https://']) ? $image : url($image);
    }
}
