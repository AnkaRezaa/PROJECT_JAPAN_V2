<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        @php
            $seo = data_get($page, 'props.seo', []);
            $seoTitle = data_get($seo, 'full_title', config('seo.site_name'));
            $seoDescription = data_get($seo, 'description', config('seo.default_description'));
            $seoCanonical = data_get($seo, 'canonical', url()->current());
            $seoRobots = data_get($seo, 'robots', 'noindex, nofollow');
            $seoType = data_get($seo, 'type', 'website');
            $seoImage = data_get($seo, 'image');
            $seoStructuredData = data_get($seo, 'structured_data', []);
            $seoVerification = data_get($seo, 'google_site_verification');
        @endphp

        <title inertia>{{ $seoTitle }}</title>
        <meta inertia="description" name="description" content="{{ $seoDescription }}">
        <meta inertia="robots" name="robots" content="{{ $seoRobots }}">
        <link inertia="canonical" rel="canonical" href="{{ $seoCanonical }}">

        <meta inertia="og:type" property="og:type" content="{{ $seoType }}">
        <meta inertia="og:title" property="og:title" content="{{ $seoTitle }}">
        <meta inertia="og:description" property="og:description" content="{{ $seoDescription }}">
        <meta inertia="og:url" property="og:url" content="{{ $seoCanonical }}">
        <meta inertia="og:site_name" property="og:site_name" content="{{ config('seo.site_name') }}">
        @if ($seoImage)
            <meta inertia="og:image" property="og:image" content="{{ $seoImage }}">
        @endif

        <meta inertia="twitter:card" name="twitter:card" content="{{ $seoImage ? 'summary_large_image' : 'summary' }}">
        <meta inertia="twitter:title" name="twitter:title" content="{{ $seoTitle }}">
        <meta inertia="twitter:description" name="twitter:description" content="{{ $seoDescription }}">
        @if ($seoImage)
            <meta inertia="twitter:image" name="twitter:image" content="{{ $seoImage }}">
        @endif
        @if ($seoVerification)
            <meta inertia="google-site-verification" name="google-site-verification" content="{{ $seoVerification }}">
        @endif
        @foreach ($seoStructuredData as $index => $schema)
            <script inertia="structured-data-{{ $index }}" type="application/ld+json">{!! json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
        @endforeach
        <link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&family=Noto+Sans+JP:wght@400;500;700;900&family=Yuji+Syuku&family=Zen+Maru+Gothic:wght@400;500;700&display=swap" rel="stylesheet">
        <script>
            (function() {
                try {
                    var path = window.location.pathname;
                    var isStudentWorkspace = path.startsWith('/user') || path.startsWith('/ujian');
                    var preset = isStudentWorkspace ? (localStorage.getItem('tokuup_font_preset') || 'modern') : 'modern';
                    document.documentElement.setAttribute('data-font-preset', preset);
                } catch (e) {}
            })();
        </script>

        <!-- Favicon TOKU-UP -->
        <link rel="icon" type="image/png" href="{{ asset('images/logos/tokuup-mark.png') }}" />
        <link rel="shortcut icon" href="{{ asset('images/logos/tokuup-mark.png') }}" />
        <link rel="apple-touch-icon" href="{{ asset('images/logos/tokuup-mark.png') }}" />

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Lexend:wght@400;500;600;700&family=Nunito:wght@400;600;700;800&family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">

        @if (config('beta.google_tag_manager.enabled'))
            <link rel="preconnect" href="https://www.googletagmanager.com">
            <link rel="dns-prefetch" href="https://www.googletagmanager.com">
        @endif

        <!-- Scripts -->
        @routes
        @php
            $tokuUpTheme = ['activeTheme' => 'tokuup', 'customTheme' => []];

            try {
                if (\Illuminate\Support\Facades\Schema::hasTable('app_settings')) {
                    $themeSetting = \Illuminate\Support\Facades\DB::table('app_settings')
                        ->where('key', 'frontend_theme')
                        ->value('value');

                    if ($themeSetting) {
                        $decodedTheme = json_decode($themeSetting, true);

                        if (is_array($decodedTheme)) {
                            $tokuUpTheme = array_merge($tokuUpTheme, $decodedTheme);
                        }
                    }
                }
            } catch (\Throwable $e) {
                $tokuUpTheme = ['activeTheme' => 'tokuup', 'customTheme' => []];
            }
        @endphp
        <script>
            window.__TOKU_UP_THEME__ = @json($tokuUpTheme);
            window.__TOKU_UP_ANALYTICS__ = @json([
                'enabled' => (bool) config('beta.google_tag_manager.enabled'),
                'id' => config('beta.google_tag_manager.id'),
            ]);
            (() => {
                const path = window.location.pathname;
                const isStudentWorkspace = path.startsWith('/user') || path.startsWith('/ujian');

                if (!isStudentWorkspace) {
                    document.documentElement.classList.remove('dark');
                    return;
                }

                const mode = localStorage.getItem('theme') || 'system';
                const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

                if (mode === 'dark' || (mode === 'system' && prefersDark)) {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
            })();
        </script>
        @php
            $studyPose = ['Pricing' => 'detective', 'About' => 'front', 'Roadmap' => 'guide'][$page['component'] ?? ''] ?? null;
        @endphp
        @if ($studyPose)
            <link rel="preload" as="image" href="/images/study/toku-{{ $studyPose }}.webp" fetchpriority="high">
        @endif
        @if ($studyPose || ($page['component'] ?? '') === 'LandingPage')
            <link rel="preload" as="image" href="/images/study/Mount-Fuji-New.webp">
        @endif
        @if (in_array($page['component'] ?? '', ['Auth/Login', 'Auth/Register'], true))
            <link rel="preload" as="image" href="/images/study/toku-{{ $page['component'] === 'Auth/Login' ? 'front' : 'guide' }}.webp" fetchpriority="high">
        @endif
        @viteReactRefresh
        @vite('resources/js/app.jsx')
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
