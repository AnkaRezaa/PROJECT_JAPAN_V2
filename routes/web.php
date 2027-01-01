<?php

use App\Http\Controllers\Admin\AdminAnalitikController;
use App\Http\Controllers\Admin\AdminBerandaController;
use App\Http\Controllers\Admin\AdminExamPortalController;
use App\Http\Controllers\Admin\AdminExamQuestionBankController;
use App\Http\Controllers\Admin\AdminFlashcardController;
use App\Http\Controllers\Admin\AdminDokkaiController;
use App\Http\Controllers\Admin\AdminGrammarBankController;
use App\Http\Controllers\Admin\AdminGrammarQuizController;
use App\Http\Controllers\Admin\AdminHariModulController;
use App\Http\Controllers\Admin\AdminKosakataController;
use App\Http\Controllers\Admin\AdminKuisController;
use App\Http\Controllers\Admin\AdminLevelController;
use App\Http\Controllers\Admin\AdminMascotController;
use App\Http\Controllers\Admin\AdminModulController;
use App\Http\Controllers\Admin\AdminPenggunaController;
use App\Http\Controllers\Admin\AdminPresentasiController;
use App\Http\Controllers\Admin\AdminUnggahController;
use App\Http\Controllers\Admin\RuangKelasLiveController as AdminRuangKelasLiveController;
use App\Http\Controllers\HalamanController;
use App\Http\Controllers\NotifikasiController;
use App\Http\Controllers\PembayaranMidtransController;
use App\Http\Controllers\PengarahDashboardController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SupportChatController;
use App\Http\Controllers\SuperAdmin\SuperAdminAktivitasController;
use App\Http\Controllers\SuperAdmin\SuperAdminBerandaController;
use App\Http\Controllers\SuperAdmin\SuperAdminGamifikasiController;
use App\Http\Controllers\SuperAdmin\SuperAdminKloterController;
use App\Http\Controllers\SuperAdmin\SuperAdminKontenController;
use App\Http\Controllers\SuperAdmin\SuperAdminPembayaranController;
use App\Http\Controllers\SuperAdmin\SuperAdminPengelolaAdminController;
use App\Http\Controllers\SuperAdmin\SuperAdminPenggunaController;
use App\Http\Controllers\SuperAdmin\SuperAdminSistemController;
use App\Http\Controllers\SuperAdmin\SuperAdminSupportChatController;
use App\Http\Controllers\UmpanBalikProdukController;
use App\Http\Controllers\User\BerandaController as UserDashboardController;
use App\Http\Controllers\User\BeritaController;
use App\Http\Controllers\User\DokkaiController;
use App\Http\Controllers\User\ExamPortalController;
use App\Http\Controllers\User\FlashcardController;
use App\Http\Controllers\User\GrammarQuizController;
use App\Http\Controllers\User\KuisCampuranController;
use App\Http\Controllers\User\ModulController;
use App\Http\Controllers\User\PapanPeringkatController;
use App\Http\Controllers\User\PembelajaranController;
use App\Http\Controllers\User\ProgresController;
use App\Http\Controllers\User\QuickQuizController;
use App\Http\Controllers\User\ReviewController;
use App\Http\Controllers\User\RuangKelasLiveController as UserRuangKelasLiveController;
use App\Http\Controllers\User\TargetUjianPenggunaController;
use App\Http\Controllers\User\UmpanBalikPembelajaranController;
use App\Services\AksesPremiumService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/payments/midtrans/notification', [PembayaranMidtransController::class, 'notification'])->name('payments.midtrans.notification');

// Guest Routes
Route::get('/', [HalamanController::class, 'home'])->name('home');
Route::get('/release-soon', [HalamanController::class, 'releaseSoon'])->name('public.release-soon');
Route::get('/preview/landing', [HalamanController::class, 'landingPreview'])->name('public.landing-preview');
Route::get('/berita', [HalamanController::class, 'news'])->name('public.news.index');
Route::get('/berita/{news}', [HalamanController::class, 'newsShow'])->name('public.news.show');
Route::get('/about', [HalamanController::class, 'about'])->name('about');
Route::get('/pricing', [HalamanController::class, 'pricing'])->name('pricing');
Route::get('/katalog', [HalamanController::class, 'pricing'])->name('katalog');
Route::get('/roadmap', [HalamanController::class, 'roadmap'])->name('roadmap');
Route::get('/kelas/{programSlug}', [HalamanController::class, 'publicClass'])->name('public.classes.show');
Route::get('/kelas/{program:slug}/ulasan', [\App\Http\Controllers\User\UlasanKelasController::class, 'index'])->name('public.classes.reviews');
Route::get('/privacy-policy', [HalamanController::class, 'privacyPolicy'])->name('privacy-policy');
Route::get('/terms', [HalamanController::class, 'terms'])->name('terms');
Route::get('/cookie-policy', [HalamanController::class, 'cookiePolicy'])->name('cookie-policy');
Route::get('/dokkai/preview', [DokkaiController::class, 'show'])->name('dokkai.preview');
Route::redirect('/quick-quiz', '/user/dashboard-quiz/mixed');
Route::get('/support/chat', [SupportChatController::class, 'state'])->middleware('throttle:support-chat-read')->name('support.chat.state');
Route::post('/support/chat', [SupportChatController::class, 'start'])->middleware('throttle:support-chat-start')->name('support.chat.start');
Route::post('/support/chat/messages', [SupportChatController::class, 'send'])->middleware('throttle:support-chat-send')->name('support.chat.send');
Route::post('/support/chat/read', [SupportChatController::class, 'read'])->middleware('throttle:support-chat-read')->name('support.chat.read');
Route::post('/support/chat/broadcast-auth', [SupportChatController::class, 'authorizeChannel'])->middleware('throttle:support-chat-read')->name('support.chat.broadcast-auth');
Route::get('/robots.txt', [HalamanController::class, 'robots'])->name('robots');
Route::get('/sitemap.xml', [HalamanController::class, 'sitemap'])->name('sitemap');
Route::get('/exams', function (Request $request) {
    if (! $request->user()) {
        return redirect()->route('login');
    }

    return match ($request->user()->role) {
        'admin', 'superadmin' => redirect()->route('admin.exams.index'),
        default => redirect()->route('user.exams.index'),
    };
})->name('exams');


// Authenticated Routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/user/beta/waiting', \App\Http\Controllers\User\BetaWaitingController::class)->middleware('role:user')->name('user.beta.waiting');
    Route::get('/user/referrals', [\App\Http\Controllers\User\ReferralController::class, 'index'])
        ->middleware('role:user')->name('user.referrals.index');
    Route::post('/user/referrals/code', [\App\Http\Controllers\User\ReferralController::class, 'store'])
        ->middleware(['role:user', 'throttle:10,1'])->name('user.referrals.code');
    // Profile
    Route::get('/profile', [HalamanController::class, 'userProfile'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::patch('/profile/learning-preferences', [ProfileController::class, 'updateLearningPreferences'])
        ->middleware('role:user')
        ->name('profile.learning-preferences.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])
        ->middleware(['role:user', 'throttle:5,1'])
        ->name('profile.destroy');
    Route::post('/feedback', [UmpanBalikProdukController::class, 'store'])
        ->middleware('throttle:10,1')
        ->name('product-feedback.store');
    Route::post('/feedback/contextual', [UmpanBalikProdukController::class, 'storeContextual'])
        ->middleware(['role:user', 'throttle:contextual-feedback'])
        ->name('contextual-feedback.store');
    Route::get('/feedback/contextual/status', [UmpanBalikProdukController::class, 'contextualStatus'])
        ->middleware(['role:user', 'throttle:contextual-feedback'])
        ->name('contextual-feedback.status');
    Route::post('/profile/access-keys/redeem', [UserDashboardController::class, 'redeemAccessKey'])->middleware(['role:user', 'throttle:access-keys'])->name('profile.access-keys.redeem');
    Route::get('/user/access-status', function (Request $request, AksesPremiumService $aksesPremium) {
        return response()->json($aksesPremium->statusAkses($request->user()));
    })->middleware('role:user')->name('user.access-status');

    Route::middleware('role:user')->group(function () {
        Route::post('/payments/midtrans/checkout', [PembayaranMidtransController::class, 'checkout'])->middleware('throttle:payments-checkout')->name('payments.midtrans.checkout');
        Route::post('/payments/midtrans/{transactionCode}/snap', [PembayaranMidtransController::class, 'snap'])->middleware('throttle:payments-sync')->name('payments.midtrans.snap');
        Route::post('/payments/midtrans/{transactionCode}/charge', [PembayaranMidtransController::class, 'charge'])->middleware('throttle:payments-checkout')->name('payments.midtrans.charge');
        Route::post('/payments/midtrans/{transactionCode}/sync', [PembayaranMidtransController::class, 'sync'])->middleware('throttle:payments-sync')->name('payments.midtrans.sync');
        Route::post('/payments/midtrans/{transactionCode}/cancel', [PembayaranMidtransController::class, 'cancel'])->middleware('throttle:payments-cancel')->name('payments.midtrans.cancel');
    });
    Route::get('/presentations/{presentationDeck}/content-stream', [AdminPresentasiController::class, 'pdfContent'])
        ->middleware('throttle:30,1')
        ->name('presentations.pdf.content');

    // Notifications
    Route::get('/notifications', [NotifikasiController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/page', [NotifikasiController::class, 'page'])->name('notifications.page');
    Route::redirect('/user/notifications', '/notifications/page')->name('user.notifications.index');
    Route::post('/notifications/{id}/read', [NotifikasiController::class, 'markAsRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [NotifikasiController::class, 'markAllAsRead'])->name('notifications.readAll');

    Route::get('/dashboard', PengarahDashboardController::class)->name('dashboard');
    // Superadmin Routes
    Route::middleware('role:superadmin')->prefix('superadmin')->name('superadmin.')->group(function () {
        Route::get('/dashboard', SuperAdminBerandaController::class)->name('dashboard');
        Route::get('/users', SuperAdminPenggunaController::class)->name('users');
        Route::put('/system/beta', [SuperAdminSistemController::class, 'updateBeta'])->name('system.beta.update');
        Route::get('/system/beta/export-xlsx', [SuperAdminSistemController::class, 'exportBetaXlsx'])->name('system.beta.export-xlsx');
        Route::get('/users/{user}', [SuperAdminPenggunaController::class, 'show'])->name('users.show');
        Route::patch('/users/{user}/subscriptions/{subscription}', [SuperAdminPenggunaController::class, 'restoreAccess'])->name('users.restore-access');
        Route::patch('/users/{user}/status', [SuperAdminPenggunaController::class, 'updateStatus'])->name('users.status');
        Route::post('/users/{user}/reset-password', [SuperAdminPenggunaController::class, 'resetPassword'])->name('users.reset-password');
        Route::delete('/users/{user}', [SuperAdminPenggunaController::class, 'destroy'])->name('users.destroy');
        Route::post('/users/{user}/anonymize', [SuperAdminPenggunaController::class, 'anonymize'])->name('users.anonymize');
        Route::get('/admins', SuperAdminPengelolaAdminController::class)->name('admins');
        Route::post('/admins', [SuperAdminPengelolaAdminController::class, 'store'])->name('admins.store');
        Route::patch('/admins/{user}/scope', [SuperAdminPengelolaAdminController::class, 'updateScope'])->name('admins.scope');
        Route::patch('/admins/{user}', [SuperAdminPengelolaAdminController::class, 'update'])->name('admins.update');
        Route::patch('/admins/{user}/status', [SuperAdminPengelolaAdminController::class, 'updateStatus'])->name('admins.status');
        Route::post('/admins/{user}/reset-password', [SuperAdminPengelolaAdminController::class, 'resetPassword'])->name('admins.reset-password');
        Route::delete('/admins/{user}', [SuperAdminPengelolaAdminController::class, 'destroy'])->name('admins.destroy');
        Route::post('/admins/{user}/anonymize', [SuperAdminPengelolaAdminController::class, 'anonymize'])->name('admins.anonymize');
        Route::get('/content', SuperAdminKontenController::class)->name('content');
        Route::get('/course-reviews', [\App\Http\Controllers\SuperAdmin\SuperAdminUlasanKelasController::class, 'index'])->name('course-reviews.index');
        Route::patch('/course-reviews/{review}', [\App\Http\Controllers\SuperAdmin\SuperAdminUlasanKelasController::class, 'update'])->name('course-reviews.update');
        // Pustaka Maskot Toku-Sensei & Toku-san
        Route::get('/mascots', [AdminMascotController::class, 'index'])->name('mascots.index');
        Route::post('/mascots', [AdminMascotController::class, 'store'])->middleware('throttle:admin-uploads')->name('mascots.store');
        Route::post('/mascots/{mascot}', [AdminMascotController::class, 'update'])->middleware('throttle:admin-uploads')->name('mascots.update');
        Route::delete('/mascots/{mascot}', [AdminMascotController::class, 'destroy'])->name('mascots.destroy');
        Route::post('/content/news', [SuperAdminKontenController::class, 'store'])->name('content.news.store');
        Route::put('/content/news/{news}', [SuperAdminKontenController::class, 'update'])->name('content.news.update');
        Route::delete('/content/news/{news}', [SuperAdminKontenController::class, 'destroy'])->name('content.news.destroy');
        Route::post('/content/news/editor-images', [SuperAdminKontenController::class, 'storeEditorImage'])->name('content.news.editor-images.store');
        Route::post('/content/news/{news}/attachments', [SuperAdminKontenController::class, 'storeAttachment'])->name('content.news.attachments.store');
        Route::delete('/content/news/{news}/attachments/{attachment}', [SuperAdminKontenController::class, 'destroyAttachment'])->name('content.news.attachments.destroy');
        Route::post('/content/popups', [SuperAdminKontenController::class, 'storePopup'])->name('content.popups.store');
        Route::post('/content/popups/{popup}', [SuperAdminKontenController::class, 'updatePopup'])->name('content.popups.update');
        Route::patch('/content/popups/{popup}/toggle', [SuperAdminKontenController::class, 'togglePopup'])->name('content.popups.toggle');
        Route::delete('/content/popups/{popup}', [SuperAdminKontenController::class, 'destroyPopup'])->name('content.popups.destroy');
        Route::get('/gamification', SuperAdminGamifikasiController::class)->name('gamification');
        Route::put('/gamification/settings', [SuperAdminGamifikasiController::class, 'updateSettings'])->name('gamification.settings.update');
        Route::post('/gamification/recalculate-achievements', [SuperAdminGamifikasiController::class, 'recalculateAchievements'])->name('gamification.achievements.recalculate');
        Route::post('/gamification/achievements', [SuperAdminGamifikasiController::class, 'storeAchievement'])->name('gamification.achievements.store');
        Route::put('/gamification/achievements/{achievement}', [SuperAdminGamifikasiController::class, 'updateAchievement'])->name('gamification.achievements.update');
        Route::delete('/gamification/achievements/{achievement}', [SuperAdminGamifikasiController::class, 'destroyAchievement'])->name('gamification.achievements.destroy');
        Route::get('/kloters', SuperAdminKloterController::class)->name('kloters');
        Route::post('/kloters', [SuperAdminKloterController::class, 'store'])->name('kloters.store');
        Route::put('/kloters/{kloter}', [SuperAdminKloterController::class, 'update'])->name('kloters.update');
        Route::delete('/kloters/{kloter}', [SuperAdminKloterController::class, 'destroy'])->name('kloters.destroy');
        Route::patch('/kloters/{kloter}/archive', [SuperAdminKloterController::class, 'archive'])->name('kloters.archive');
        Route::patch('/kloters/{kloter}/unarchive', [SuperAdminKloterController::class, 'unarchive'])->name('kloters.unarchive');
        Route::post('/kloters/{kloter}/users', [SuperAdminKloterController::class, 'assignUser'])->name('kloters.users.store');
        Route::delete('/kloters/{kloter}/users/{user}', [SuperAdminKloterController::class, 'removeUser'])->name('kloters.users.destroy');
        Route::post('/kloters/{kloter}/access-keys', [SuperAdminKloterController::class, 'generateAccessKey'])->name('kloters.access-keys.store');
        Route::get('/activity', SuperAdminAktivitasController::class)->name('activity');
        Route::get('/support', [SuperAdminSupportChatController::class, 'index'])->name('support');
        Route::get('/support/{chat}', [SuperAdminSupportChatController::class, 'show'])->name('support.show');
        Route::post('/support/presence', [SuperAdminSupportChatController::class, 'presence'])->name('support.presence');
        Route::post('/support/{chat}/reply', [SuperAdminSupportChatController::class, 'reply'])->middleware('throttle:support-chat-send')->name('support.reply');
        Route::patch('/support/{chat}/status', [SuperAdminSupportChatController::class, 'status'])->name('support.status');
        Route::put('/support/whatsapp/settings', [SuperAdminSupportChatController::class, 'saveWhatsApp'])->name('support.whatsapp.settings');
        Route::put('/support/quick-answers', [SuperAdminSupportChatController::class, 'saveQuickAnswers'])->name('support.quick-answers');
        Route::post('/activity/clean-history', [SuperAdminAktivitasController::class, 'cleanHistory'])->name('activity.clean-history');
        Route::patch('/activity/feedback/{feedback}', [SuperAdminAktivitasController::class, 'updateFeedback'])->name('activity.feedback.update');
        Route::get('/activity/feedback-export', [SuperAdminAktivitasController::class, 'exportFeedback'])->name('activity.feedback.export');
        Route::get('/activity/feedback-export-xlsx', [SuperAdminAktivitasController::class, 'exportFeedbackXlsx'])->name('activity.feedback.export-xlsx');
        Route::get('/payments', SuperAdminPembayaranController::class)->name('payments');
        Route::put('/payments/programs/{program}/trial', [\App\Http\Controllers\UjiCobaKelasController::class, 'update'])->name('payments.trial.update');
        Route::get('/pemasukan', static fn (Request $request) => redirect()->route(
            'superadmin.payments',
            $request->only(['period', 'status', 'payment_method', 'search', 'page']),
        ));
        Route::post('/payments/plans', [SuperAdminPembayaranController::class, 'storePlan'])->name('payments.plans.store');
        Route::put('/payments/plans/{plan}', [SuperAdminPembayaranController::class, 'updatePlan'])->name('payments.plans.update');
        Route::post('/payments/transactions', [SuperAdminPembayaranController::class, 'storeTransaction'])->name('payments.transactions.store');
        Route::patch('/payments/transactions/{transaction}/approve', [SuperAdminPembayaranController::class, 'approve'])->name('payments.transactions.approve');
        Route::patch('/payments/transactions/{transaction}/reject', [SuperAdminPembayaranController::class, 'reject'])->name('payments.transactions.reject');
        Route::post('/payments/access-keys', [SuperAdminPembayaranController::class, 'storeAccessKey'])->name('payments.access-keys.store');
        Route::delete('/payments/access-keys/{accessKey}', [SuperAdminPembayaranController::class, 'revokeAccessKey'])->name('payments.access-keys.revoke');
        Route::redirect('/pricing', '/superadmin/payments')->name('pricing');
        Route::get('/system', SuperAdminSistemController::class)->name('system');
        Route::put('/system/social-links', [SuperAdminSistemController::class, 'updateSocialLinks'])->name('system.social-links.update');
        Route::put('/system/referral-discount', [SuperAdminSistemController::class, 'updateReferralDiscount'])->name('system.referral-discount.update');
        Route::post('/system/theme', [SuperAdminSistemController::class, 'updateTheme'])->name('system.theme.update');
        Route::delete('/system/theme', [SuperAdminSistemController::class, 'resetTheme'])->name('system.theme.reset');
        Route::post('/system/maintenance', [SuperAdminSistemController::class, 'runMaintenance'])->name('system.maintenance');
        Route::get('/profile', [HalamanController::class, 'superAdminProfile'])->name('profile');
    });

    // Admin Routes
    Route::middleware('role:admin,superadmin')->prefix('admin')->name('admin.')->group(function () {
        Route::redirect('/', '/admin/dashboard');
        Route::get('/panduan', function () {
            return response()->file(resource_path('admin-manual/panduan_tokuup.pdf'), [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="panduan_tokuup.pdf"',
                'Cache-Control' => 'private, no-store',
            ])->setPrivate();
        })->name('manual');

        Route::post('/quiz-generator/{type}', \App\Http\Controllers\Admin\AdminQuizGeneratorController::class)
            ->whereIn('type', ['vocab', 'grammar', 'dokkai'])->middleware('throttle:admin-generator')->name('quiz-generator');
        Route::get('/dashboard', [AdminBerandaController::class, 'index'])->name('dashboard');
        Route::middleware(\App\Http\Middleware\RequireGlobalAdmin::class)->group(function () {
        Route::get('/exams', [AdminExamPortalController::class, 'index'])->name('exams.index');
        Route::get('/exams/create', [AdminExamPortalController::class, 'create'])->name('exams.create');
        Route::get('/exams/sessions', [AdminExamPortalController::class, 'sessions'])->name('exams.sessions');
        Route::get('/exams/results', [AdminExamPortalController::class, 'results'])->name('exams.results');
        Route::post('/exams', [AdminExamPortalController::class, 'store'])->name('exams.store');
        Route::patch('/exams/{exam}', [AdminExamPortalController::class, 'update'])->name('exams.update');
        Route::post('/exams/{exam}/versions', [AdminExamPortalController::class, 'createVersion'])->name('exams.versions.store');
        Route::patch('/exam-versions/{version}', [AdminExamPortalController::class, 'updateVersion'])->name('exam-versions.update');
        Route::put('/exam-versions/{version}/sections', [AdminExamPortalController::class, 'syncSections'])->middleware('throttle:admin-builder')->name('exam-versions.sections.sync');
        Route::put('/exam-sections/{section}/questions', [AdminExamPortalController::class, 'syncQuestions'])->middleware('throttle:admin-builder')->name('exam-sections.questions.sync');
        Route::post('/exam-versions/{version}/validate', [AdminExamPortalController::class, 'validateVersion'])->name('exam-versions.validate');
        Route::post('/exam-versions/{version}/publish', [AdminExamPortalController::class, 'publish'])->middleware('throttle:exam-admin')->name('exam-versions.publish');
        Route::get('/exam-versions/template/xlsx', [AdminExamPortalController::class, 'template'])->name('exam-versions.template');
        Route::post('/exam-versions/{version}/import/preview', [AdminExamPortalController::class, 'importPreview'])->middleware('throttle:admin-imports')->name('exam-versions.import.preview');
        Route::post('/exam-versions/{version}/import', [AdminExamPortalController::class, 'import'])->middleware('throttle:admin-imports')->name('exam-versions.import');
        Route::post('/exam-versions/{version}/sessions', [AdminExamPortalController::class, 'storeSession'])->name('exam-versions.sessions.store');
        Route::patch('/exam-sessions/{session}', [AdminExamPortalController::class, 'updateSession'])->name('exam-sessions.update');
        Route::get('/exam-sessions/{session}/results', [AdminExamPortalController::class, 'sessionResults'])->name('exam-sessions.results');
        Route::post('/exam-sessions/{session}/close', [AdminExamPortalController::class, 'closeSession'])->middleware('throttle:exam-admin')->name('exam-sessions.close');
        Route::post('/exam-sessions/{session}/release-results', [AdminExamPortalController::class, 'releaseResults'])->middleware('throttle:exam-admin')->name('exam-sessions.release-results');
        Route::post('/exam-attempts/{attempt}/invalidate', [AdminExamPortalController::class, 'invalidate'])->middleware('throttle:exam-admin')->name('exam-attempts.invalidate');
        Route::get('/exams/{exam}/edit', [AdminExamPortalController::class, 'edit'])->name('exams.edit');
        Route::get('/exams/{exam}/preview', [AdminExamPortalController::class, 'preview'])->name('exams.preview');
        });
        Route::get('/bank-soal-konten', [AdminGrammarBankController::class, 'index'])->name('bank-soal-konten.index');
        Route::get('/grammar-banks/picker', [AdminGrammarBankController::class, 'picker'])->name('grammar-banks.picker');
        Route::post('/grammar-banks', [AdminGrammarBankController::class, 'store'])->name('grammar-banks.store');
        Route::get('/grammar-banks/{grammarBank}', [AdminGrammarBankController::class, 'show'])->name('grammar-banks.show');
        Route::put('/grammar-banks/{grammarBank}', [AdminGrammarBankController::class, 'update'])->name('grammar-banks.update');
        Route::delete('/grammar-banks/{grammarBank}', [AdminGrammarBankController::class, 'destroy'])->name('grammar-banks.destroy');
        Route::post('/grammar-banks/{grammarBank}/assign-day', [AdminGrammarBankController::class, 'assignToDay'])->name('grammar-banks.assign-day');
        Route::middleware(\App\Http\Middleware\RequireGlobalAdmin::class)->group(function () {
        Route::get('/exams/question-banks', [AdminExamQuestionBankController::class, 'index'])->name('exams.question-banks.index');
        Route::post('/exams/question-banks', [AdminExamQuestionBankController::class, 'store'])->name('exams.question-banks.store');
        Route::get('/exams/question-banks/template/{format}', [AdminExamQuestionBankController::class, 'template'])->name('exams.question-banks.template');
        Route::get('/exams/question-banks/picker', [AdminExamQuestionBankController::class, 'picker'])->name('exams.question-banks.picker');
        Route::get('/exams/question-banks/{bank}', [AdminExamQuestionBankController::class, 'show'])->name('exams.question-banks.show');
        Route::patch('/exams/question-banks/{bank}', [AdminExamQuestionBankController::class, 'update'])->name('exams.question-banks.update');
        Route::delete('/exams/question-banks/{bank}', [AdminExamQuestionBankController::class, 'destroy'])->name('exams.question-banks.destroy');
        Route::post('/exams/question-banks/{bank}/wrappers', [AdminExamQuestionBankController::class, 'storeWrapper'])->name('exams.question-banks.wrappers.store');
        Route::patch('/exams/question-banks/wrappers/{wrapper}', [AdminExamQuestionBankController::class, 'updateWrapper'])->name('exams.question-banks.wrappers.update');
        Route::delete('/exams/question-banks/wrappers/{wrapper}', [AdminExamQuestionBankController::class, 'destroyWrapper'])->name('exams.question-banks.wrappers.destroy');
        Route::post('/exams/question-banks/{bank}/questions', [AdminExamQuestionBankController::class, 'storeQuestion'])->name('exams.question-banks.questions.store');
        Route::patch('/exams/question-banks/questions/{question}', [AdminExamQuestionBankController::class, 'updateQuestion'])->name('exams.question-banks.questions.update');
        Route::delete('/exams/question-banks/questions/{question}', [AdminExamQuestionBankController::class, 'destroyQuestion'])->name('exams.question-banks.questions.destroy');
        Route::post('/exams/question-banks/{bank}/import/preview', [AdminExamQuestionBankController::class, 'importPreview'])->middleware('throttle:admin-imports')->name('exams.question-banks.import.preview');
        Route::post('/exams/question-banks/{bank}/import', [AdminExamQuestionBankController::class, 'import'])->middleware('throttle:admin-imports')->name('exams.question-banks.import');
        Route::post('/exam-sections/{section}/pull-questions', [AdminExamQuestionBankController::class, 'pullQuestions'])->name('exam-sections.questions.pull');
        });
        Route::get('/users', [AdminPenggunaController::class, 'index'])->name('users');
        Route::get('/users/{user}', [AdminPenggunaController::class, 'show'])->name('users.show');
        Route::patch('/kloters/{kloter}/schedule', [AdminPenggunaController::class, 'updateKloterSchedule'])->name('kloters.schedule.update');
        Route::post('/kloters/{kloter}/users', [AdminPenggunaController::class, 'assignUser'])->name('kloters.users.store');
        Route::delete('/kloters/{kloter}/users/{user}', [AdminPenggunaController::class, 'removeUser'])->name('kloters.users.destroy');
        Route::patch('/kloters/{kloter}/enrollments/{membership}/approve', [AdminPenggunaController::class, 'approveEnrollment'])->name('kloters.enrollments.approve');
        Route::patch('/kloters/{kloter}/enrollments/{membership}/reject', [AdminPenggunaController::class, 'rejectEnrollment'])->name('kloters.enrollments.reject');
        Route::get('/analytics', AdminAnalitikController::class)->name('analytics');
        Route::get('/vocabulary', [AdminKosakataController::class, 'index'])->name('vocabulary.index');
        Route::get('/vocabulary/picker', [AdminKosakataController::class, 'picker'])->name('vocabulary.picker');
        Route::post('/vocabulary', [AdminKosakataController::class, 'store'])->name('vocabulary.store');
        Route::put('/vocabulary/{vocabulary}', [AdminKosakataController::class, 'update'])->name('vocabulary.update');
        Route::delete('/vocabulary/{vocabulary}', [AdminKosakataController::class, 'destroy'])->name('vocabulary.destroy');
        Route::post('/vocabulary/import', [AdminKosakataController::class, 'import'])->middleware('throttle:admin-imports')->name('vocabulary.import');
        Route::get('/vocabulary/template/{format?}', [AdminKosakataController::class, 'template'])->name('vocabulary.template');
        Route::get('/flashcards', static fn () => redirect()->route('admin.programs.index'))->name('flashcards.index');
        Route::post('/flashcards', [AdminFlashcardController::class, 'store'])->name('flashcards.store');
        Route::put('/flashcards/{flashcardSet}', [AdminFlashcardController::class, 'update'])->name('flashcards.update');
        Route::delete('/flashcards/{flashcardSet}', [AdminFlashcardController::class, 'destroy'])->name('flashcards.destroy');
        Route::get('/flashcards/{flashcardSet}/builder', [AdminFlashcardController::class, 'builder'])->name('flashcards.builder');
        Route::post('/flashcards/{flashcardSet}/builder', [AdminFlashcardController::class, 'updateCards'])->middleware('throttle:admin-builder')->name('flashcards.builder.update');
        Route::get('/flashcards/{flashcardSet}/template/{format?}', [AdminFlashcardController::class, 'downloadImportTemplate'])->name('flashcards.template');
        Route::post('/flashcards/{flashcardSet}/import', [AdminFlashcardController::class, 'importCards'])->middleware('throttle:admin-flashcard-imports')->name('flashcards.import');
        Route::post('/flashcards/{flashcardSet}/generate-quiz', [AdminFlashcardController::class, 'generateQuiz'])->middleware('throttle:admin-generator')->name('flashcards.generate-quiz');
        Route::get('/presentations', static fn () => redirect()->route('admin.programs.index'))->name('presentations.index');
        Route::post('/presentations', [AdminPresentasiController::class, 'store'])->name('presentations.store');
        Route::put('/presentations/{presentationDeck}', [AdminPresentasiController::class, 'update'])->name('presentations.update');
        Route::delete('/presentations/{presentationDeck}', [AdminPresentasiController::class, 'destroy'])->name('presentations.destroy');
        Route::get('/modules/{module}/presentations/builder', [AdminPresentasiController::class, 'workspace'])->name('modules.presentations.builder');
        Route::patch('/modules/{module}/presentations/reorder', [AdminPresentasiController::class, 'reorder'])->name('modules.presentations.reorder');
        Route::get('/presentations/{presentationDeck}/builder', [AdminPresentasiController::class, 'builder'])->name('presentations.builder');
        Route::post('/presentations/{presentationDeck}/builder', [AdminPresentasiController::class, 'updateSlides'])->middleware('throttle:admin-builder')->name('presentations.builder.update');
        Route::post('/presentations/{presentationDeck}/import/pptx', [AdminPresentasiController::class, 'importPptx'])->middleware('throttle:admin-imports')->name('presentations.import.pptx');
        Route::post('/presentations/{presentationDeck}/import/canva', [AdminPresentasiController::class, 'importCanva'])->middleware('throttle:admin-imports')->name('presentations.import.canva');
        Route::post('/presentations/resolve-canva', [AdminPresentasiController::class, 'resolveCanva'])->middleware('throttle:admin-imports')->name('presentations.resolve.canva');
        Route::post('/presentations/{presentationDeck}/import/pdf', [AdminPresentasiController::class, 'importPdf'])->middleware('throttle:admin-imports')->name('presentations.import.pdf');
        Route::post('/presentations/{presentationDeck}/import/images', [AdminPresentasiController::class, 'importImages'])->middleware('throttle:admin-imports')->name('presentations.import.images');
        Route::post('/presentations/{presentationDeck}/background-image', [AdminPresentasiController::class, 'uploadBackgroundImage'])->middleware('throttle:admin-uploads')->name('presentations.background.upload');
        Route::post('/presentations/{presentationDeck}/media', [AdminPresentasiController::class, 'uploadMedia'])->middleware('throttle:admin-uploads')->name('presentations.media.upload');
        Route::post('/presentations/{presentationDeck}/slides/{presentationSlide}/jamboard', [AdminPresentasiController::class, 'saveSlideBoard'])->name('presentations.slides.jamboard.save');
        Route::get('/presentations/{presentationDeck}/presenter', [AdminPresentasiController::class, 'presenter'])->name('presentations.presenter');
        Route::get('/live-classes', static fn () => redirect()->route('admin.live-classes.create'))->name('live-classes.index');
        Route::get('/live-classes/create', [AdminRuangKelasLiveController::class, 'create'])->name('live-classes.create');
        Route::post('/live-classes', [AdminRuangKelasLiveController::class, 'store'])->middleware('throttle:live-room-create')->name('live-classes.store');
        Route::get('/live-classes/{liveClassSession}', [AdminRuangKelasLiveController::class, 'show'])->name('live-classes.show');
        Route::post('/live-classes/{liveClassSession}/start', [AdminRuangKelasLiveController::class, 'start'])->middleware('throttle:live-room-control')->name('live-classes.start');
        Route::delete('/live-classes/{liveClassSession}', [AdminRuangKelasLiveController::class, 'cancel'])->middleware('throttle:live-room-control')->name('live-classes.cancel');
        Route::post('/live-classes/{liveClassSession}/token', [AdminRuangKelasLiveController::class, 'token'])->middleware('throttle:live-room-token')->name('live-classes.token');
        Route::patch('/live-classes/{liveClassSession}/state', [AdminRuangKelasLiveController::class, 'state'])->middleware('throttle:live-room-state')->name('live-classes.state');
        Route::patch('/live-classes/{liveClassSession}/participants/{user}', [AdminRuangKelasLiveController::class, 'updateParticipant'])->middleware('throttle:live-room-control')->name('live-classes.participants.update');
        Route::delete('/live-classes/{liveClassSession}/participants/{user}', [AdminRuangKelasLiveController::class, 'kick'])->middleware('throttle:live-room-control')->name('live-classes.participants.kick');
        Route::post('/live-classes/{liveClassSession}/mute-all', [AdminRuangKelasLiveController::class, 'muteAll'])->middleware('throttle:live-room-control')->name('live-classes.mute-all');
        Route::post('/live-classes/{liveClassSession}/ping', [AdminRuangKelasLiveController::class, 'ping'])->name('live-classes.ping');
        Route::post('/live-classes/{liveClassSession}/end', [AdminRuangKelasLiveController::class, 'end'])->middleware('throttle:live-room-control')->name('live-classes.end');
        Route::get('/live-classes/{session}/attendance', [\App\Http\Controllers\LiveClassPlanningController::class, 'overview'])->name('live-classes.attendance');
        Route::patch('/live-classes/{session}/materials', [\App\Http\Controllers\LiveClassPlanningController::class, 'materials'])->middleware('throttle:live-room-control')->name('live-classes.materials');
        Route::get('/boards', static fn () => redirect()->route('admin.programs.index'))->name('boards.index');
        Route::any('/gamification/{path?}', static fn () => abort(403))->where('path', '.*')->name('gamification.legacy');
        Route::any('/achievements/{path?}', static fn () => abort(403))->where('path', '.*')->name('achievements.legacy');
        Route::redirect('/subscriptions', '/admin/dashboard')->name('subscriptions.index');
        Route::redirect('/vouchers', '/admin/dashboard')->name('vouchers.index');
        Route::get('/quizzes/{quiz}/builder', [AdminKuisController::class, 'builder'])->name('quizzes.builder');
        Route::post('/quizzes/{quiz}/builder', [AdminKuisController::class, 'updateQuestions'])->middleware('throttle:admin-builder')->name('quizzes.builder.update');
        Route::get('/quizzes/{quiz}/questions/template/{format}', [AdminKuisController::class, 'downloadImportTemplate'])->name('quizzes.questions.template');
        Route::post('/quizzes/{quiz}/questions/import/preview', [AdminKuisController::class, 'previewImportQuestions'])->middleware('throttle:admin-imports')->name('quizzes.questions.import.preview');
        Route::post('/quizzes/{quiz}/questions/import', [AdminKuisController::class, 'importQuestions'])->middleware('throttle:admin-imports')->name('quizzes.questions.import');
        Route::post('/quizzes/{quiz}/questions/generate-vocabulary', [AdminKuisController::class, 'generateVocabularyQuestions'])->middleware('throttle:admin-generator')->name('quizzes.questions.generate-vocabulary');
        Route::post('/quizzes/{quiz}/questions/generate-type-one', [AdminKuisController::class, 'generateTypeOneQuestions'])->middleware('throttle:admin-generator')->name('quizzes.questions.generate-type-one');
        Route::post('/quizzes/{quiz}/questions/generate-vocabulary/preview', [AdminKuisController::class, 'previewVocabularyQuestions'])->middleware('throttle:admin-generator')->name('quizzes.questions.generate-vocabulary.preview');
        Route::get('/module-days/{moduleDay}/grammar-quizzes', [AdminGrammarQuizController::class, 'index'])->name('grammar-quizzes.index');
        Route::post('/module-days/{moduleDay}/grammar-quizzes', [AdminGrammarQuizController::class, 'store'])->middleware('throttle:admin-builder')->name('grammar-quizzes.store');
        Route::get('/grammar-quizzes/{quiz}', [AdminGrammarQuizController::class, 'show'])->name('grammar-quizzes.show');
        Route::put('/grammar-quizzes/{quiz}', [AdminGrammarQuizController::class, 'update'])->middleware('throttle:admin-builder')->name('grammar-quizzes.update');
        Route::patch('/grammar-quizzes/{quiz}/status', [AdminGrammarQuizController::class, 'updateStatus'])->name('grammar-quizzes.status');
        Route::delete('/grammar-quizzes/{quiz}', [AdminGrammarQuizController::class, 'destroy'])->name('grammar-quizzes.destroy');
        Route::get('/programs/{program}/grammar-quizzes/template', [AdminGrammarQuizController::class, 'template'])->name('grammar-quizzes.template');
        Route::post('/grammar-quizzes/generate-draft', [AdminGrammarQuizController::class, 'generateDraft'])->middleware('throttle:admin-generator')->name('grammar-quizzes.generate-draft');
        Route::post('/grammar-quizzes/regenerate-question', [AdminGrammarQuizController::class, 'regenerateQuestion'])->middleware('throttle:admin-generator')->name('grammar-quizzes.regenerate-question');
        Route::post('/programs/{program}/grammar-quizzes/import/preview', [AdminGrammarQuizController::class, 'previewImport'])->middleware('throttle:admin-imports')->name('grammar-quizzes.import.preview');
        Route::post('/programs/{program}/grammar-quizzes/import', [AdminGrammarQuizController::class, 'import'])->middleware('throttle:admin-imports')->name('grammar-quizzes.import');

        Route::get('/dokkai-quizzes/picker', [AdminDokkaiController::class, 'picker'])->name('dokkai-quizzes.picker');
        Route::get('/module-days/{moduleDay}/dokkai-quizzes', [AdminDokkaiController::class, 'index'])->name('dokkai-quizzes.index');
        Route::post('/module-days/{moduleDay}/dokkai-quizzes', [AdminDokkaiController::class, 'store'])->middleware('throttle:admin-builder')->name('dokkai-quizzes.store');
        Route::get('/dokkai-quizzes/{quiz}', [AdminDokkaiController::class, 'show'])->name('dokkai-quizzes.show');
        Route::put('/dokkai-quizzes/{quiz}', [AdminDokkaiController::class, 'update'])->middleware('throttle:admin-builder')->name('dokkai-quizzes.update');
        Route::patch('/dokkai-quizzes/{quiz}/status', [AdminDokkaiController::class, 'updateStatus'])->name('dokkai-quizzes.status');
        Route::delete('/dokkai-quizzes/{quiz}', [AdminDokkaiController::class, 'destroy'])->name('dokkai-quizzes.destroy');
        Route::get('/module-days/{moduleDay}/dokkai-quizzes/template', [AdminDokkaiController::class, 'template'])->name('dokkai-quizzes.template');
        Route::post('/module-days/{moduleDay}/dokkai-quizzes/import/preview', [AdminDokkaiController::class, 'previewImport'])->middleware('throttle:admin-imports')->name('dokkai-quizzes.import.preview');
        Route::post('/module-days/{moduleDay}/dokkai-quizzes/import', [AdminDokkaiController::class, 'import'])->middleware('throttle:admin-imports')->name('dokkai-quizzes.import');

        // LevelPembelajaran CRUD
        Route::apiResource('/levels', AdminLevelController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::post('/curriculum-tracks', [AdminLevelController::class, 'storeTrack'])->name('curriculum-tracks.store');
        Route::put('/curriculum-tracks/{curriculumTrack}', [AdminLevelController::class, 'updateTrack'])->name('curriculum-tracks.update');
        Route::delete('/curriculum-tracks/{curriculumTrack}', [AdminLevelController::class, 'destroyTrack'])->name('curriculum-tracks.destroy');

        // Upload Endpoint
        Route::post('/upload', [AdminUnggahController::class, 'store'])->middleware('throttle:admin-uploads')->name('upload');

        // Quizzes CRUD (home/index untuk daftar kuis)
        Route::get('/quizzes', static fn () => redirect()->route('admin.programs.index'))->name('quizzes.index');
        Route::post('/quizzes', [AdminKuisController::class, 'store'])->name('quizzes.store');
        Route::put('/quizzes/{quiz}', [AdminKuisController::class, 'update'])->name('quizzes.update');
        Route::patch('/quizzes/{quiz}/status', [AdminKuisController::class, 'updateStatus'])->name('quizzes.status');
        Route::delete('/quizzes/{quiz}', [AdminKuisController::class, 'destroy'])->name('quizzes.destroy');

        // Kelas/Program CRUD
        Route::get('/programs', [AdminModulController::class, 'programsIndex'])->name('programs.index');
        Route::post('/programs', [AdminModulController::class, 'storeProgram'])->name('programs.store');
        Route::put('/programs/{program}', [AdminModulController::class, 'updateProgram'])->name('programs.update');
        Route::put('/programs/{program}/opening-dialog', [AdminModulController::class, 'updateProgramOpeningDialog'])->name('programs.opening-dialog.update');
        Route::delete('/programs/{program}', [AdminModulController::class, 'destroyProgram'])->name('programs.destroy');

        // Modul CRUD
        Route::get('/modules', [AdminModulController::class, 'index'])->name('modules.index');
        Route::post('/modules', [AdminModulController::class, 'store'])->name('modules.store');
        Route::put('/modules/{module}', [AdminModulController::class, 'update'])->name('modules.update');
        Route::put('/modules/{module}/opening-dialog', [AdminModulController::class, 'updateOpeningDialog'])->name('modules.opening-dialog.update');
        Route::delete('/modules/{module}', [AdminModulController::class, 'destroy'])->name('modules.destroy');

        // Pustaka Maskot Toku-Sensei & Toku-san (read-only library untuk TokuDialogEditor)
        Route::get('/mascots/library', [AdminMascotController::class, 'library'])->name('mascots.library');
        Route::post('/modules/{module}/days', [AdminHariModulController::class, 'store'])->name('module-days.store');
        Route::put('/module-days/{moduleDay}', [AdminHariModulController::class, 'update'])->name('module-days.update');
        Route::delete('/module-days/{moduleDay}', [AdminHariModulController::class, 'destroy'])->name('module-days.destroy');
        Route::put('/module-days/{moduleDay}/vocabulary', [AdminHariModulController::class, 'syncVocabulary'])->name('module-days.vocabulary.sync');
        Route::post('/module-days/{moduleDay}/generate-content', [AdminHariModulController::class, 'applyGeneratedContent'])->middleware('throttle:admin-generator')->name('module-days.generate-content');

        // Soal lama diarahkan ke Builder Kuis agar tidak ada dua jalur edit soal.
        Route::get('/questions', [AdminKuisController::class, 'legacyQuestionsIndex'])->name('questions.index');
        Route::get('/questions/create', [AdminKuisController::class, 'legacyQuestionsIndex'])->name('questions.create');
        Route::get('/questions/{question}/edit', [AdminKuisController::class, 'legacyQuestionEdit'])->name('questions.edit');
        Route::post('/questions', [AdminKuisController::class, 'legacyQuestionsGone'])->name('questions.store');
        Route::put('/questions/{question}', [AdminKuisController::class, 'legacyQuestionsGone'])->name('questions.update');
        Route::delete('/questions/{question}', [AdminKuisController::class, 'legacyQuestionsGone'])->name('questions.destroy');
        Route::post('/questions/reorder', [AdminKuisController::class, 'legacyQuestionsGone'])->name('questions.reorder');

        Route::get('/profile', [HalamanController::class, 'adminProfile'])->name('profile');
    });

    // Pengguna Routes
    Route::middleware('role:user')->prefix('user')->name('user.')->group(function () {
        Route::post('/trials/dismiss', [\App\Http\Controllers\UjiCobaKelasController::class, 'dismiss'])->name('trials.dismiss');
        Route::post('/trials/{program}/claim', [\App\Http\Controllers\UjiCobaKelasController::class, 'claim'])->name('trials.claim');
        Route::get('/dashboard', [UserDashboardController::class, 'index'])->name('dashboard');
        Route::get('/kelas', [HalamanController::class, 'userKelas'])->name('kelas.index');
        Route::get('/kelas/{program:slug}/ulasan', [\App\Http\Controllers\User\UlasanKelasController::class, 'index'])->name('kelas.reviews.index');
        Route::put('/kelas/{program:slug}/ulasan', [\App\Http\Controllers\User\UlasanKelasController::class, 'update'])->middleware('throttle:course-reviews')->name('kelas.reviews.update');
        Route::delete('/kelas/{program:slug}/ulasan', [\App\Http\Controllers\User\UlasanKelasController::class, 'destroy'])->middleware('throttle:course-reviews')->name('kelas.reviews.destroy');
        Route::get('/checkout/{transactionCode}', [HalamanController::class, 'userCheckout'])->name('checkout');

        // Modul Mingguan
        Route::redirect('/modul', '/user/kelas')->name('modul.index');
        Route::get('/modul/program/{program:slug}', [ModulController::class, 'program'])->name('modul.program');
        Route::post('/programs/{program}/opening-dialog-seen', [ModulController::class, 'markProgramOpeningDialogSeen'])->name('programs.opening-dialog-seen');
        Route::post('/modules/{module}/opening-dialog-seen', [ModulController::class, 'markOpeningDialogSeen'])->name('modules.opening-dialog-seen');
        Route::put('/modul/program/{program:slug}/exam-target', [TargetUjianPenggunaController::class, 'update'])->name('modul.program.exam-target.update');
        Route::delete('/modul/program/{program:slug}/exam-target', [TargetUjianPenggunaController::class, 'destroy'])->name('modul.program.exam-target.destroy');
        Route::get('/modul/program/{program:slug}/kosakata', [ModulController::class, 'kosakata'])->name('modul.program.kosakata');
        Route::get('/modul/program/{program:slug}/presentasi', [ModulController::class, 'presentasi'])->name('modul.program.presentasi');
        Route::get('/modul/{week}', [ModulController::class, 'lesson'])->name('modul.lesson');
        Route::redirect('/modul/{week}/quiz', '/user/kelas')->name('modul.quiz');
        Route::post('/questions/{question}/check', [ModulController::class, 'checkQuestion'])->middleware('throttle:learning-actions')->name('questions.check');
        Route::get('/news', [BeritaController::class, 'index'])->name('news.index');
        Route::get('/news/{news}', [BeritaController::class, 'show'])->name('news.show');
        Route::get('/live-classes', [UserRuangKelasLiveController::class, 'index'])->name('live-classes.index');
        Route::post('/live-classes/join-by-code', [UserRuangKelasLiveController::class, 'joinByCode'])->middleware('throttle:15,1')->name('live-classes.join-by-code');
        Route::get('/live-classes/{session:join_code}', [UserRuangKelasLiveController::class, 'show'])->name('live-classes.show');
        Route::post('/live-classes/{session:join_code}/token', [UserRuangKelasLiveController::class, 'token'])->middleware('throttle:live-room-user-token')->name('live-classes.token');
        Route::post('/live-classes/{session:join_code}/ping', [UserRuangKelasLiveController::class, 'ping'])->name('live-classes.ping');
        Route::post('/live-classes/{session:join_code}/leave', [UserRuangKelasLiveController::class, 'leave'])->middleware('throttle:live-room-control')->name('live-classes.leave');
        Route::post('/live-classes/{session:join_code}/rsvp', [\App\Http\Controllers\LiveClassPlanningController::class, 'respond'])->middleware('throttle:live-room-control')->name('live-classes.rsvp');

        Route::get('/quizzes', [PembelajaranController::class, 'quizLobby'])->name('quizzes.index');
        Route::get('/quizzes/{quiz}', [PembelajaranController::class, 'showQuiz'])->name('quizzes.show');
        Route::get('/module-days/{moduleDay}/grammar-quizzes', [GrammarQuizController::class, 'index'])->name('grammar-quizzes.index');
        Route::get('/grammar-quizzes/{quiz}', [GrammarQuizController::class, 'show'])->name('grammar-quizzes.show');
        Route::get('/dokkai', [DokkaiController::class, 'index'])->name('dokkai.index');
        Route::get('/dokkai-quizzes/{quiz}', [DokkaiController::class, 'payload'])->name('dokkai-quizzes.payload');
        Route::get('/dokkai/{quiz}', [DokkaiController::class, 'show'])->name('dokkai.show');
        Route::post('/dokkai-quizzes/{quiz}/submit', [DokkaiController::class, 'submit'])->middleware('throttle:learning-actions')->name('dokkai-quizzes.submit');
        Route::get('/module-days/{moduleDay}/moji-goi/{focus}', [\App\Http\Controllers\User\MojiGoiController::class, 'show'])
            ->whereIn('focus', ['kanji', 'kotoba'])
            ->name('moji-goi.show');
        Route::get('/module-days/{moduleDay}/kuis-campuran', [KuisCampuranController::class, 'show'])->name('kuis-campuran.show');
        Route::post('/module-days/{moduleDay}/kuis-campuran/restart', [KuisCampuranController::class, 'restart'])->middleware('throttle:learning-actions')->name('kuis-campuran.restart');
        Route::post('/module-days/{moduleDay}/kuis-campuran/submit', [KuisCampuranController::class, 'submit'])->middleware('throttle:learning-actions')->name('kuis-campuran.submit');
        Route::get('/dashboard-quiz/mixed', [KuisCampuranController::class, 'showDashboard'])->name('kuis-campuran.dashboard');
        Route::post('/dashboard-quiz/mixed/restart', [KuisCampuranController::class, 'restartDashboard'])->middleware('throttle:learning-actions')->name('kuis-campuran.dashboard.restart');
        Route::post('/dashboard-quiz/mixed/submit', [KuisCampuranController::class, 'submitDashboard'])->middleware('throttle:learning-actions')->name('kuis-campuran.dashboard.submit');
        Route::get('/weakspot-quiz', [KuisCampuranController::class, 'showWeakspot'])->name('weakspot.show');
        Route::post('/weakspot-quiz/submit', [KuisCampuranController::class, 'submitWeakspot'])->middleware('throttle:learning-actions')->name('weakspot.submit');
        Route::get('/exams', [ExamPortalController::class, 'index'])->name('exams.index');
        Route::get('/exams/library', [ExamPortalController::class, 'library'])->name('exams.library');
        Route::get('/exams/ranking', [ExamPortalController::class, 'ranking'])->middleware('throttle:exam-ranking')->name('exams.ranking');
        Route::get('/exams/history', [ExamPortalController::class, 'history'])->name('exams.history');
        Route::post('/exams/{exam}/attempts', [ExamPortalController::class, 'start'])->middleware('throttle:exam-start')->name('exams.attempts.start');
        Route::get('/exam-attempts/{attempt}', [ExamPortalController::class, 'attempt'])->name('exam-attempts.show');
        Route::put('/exam-attempts/{attempt}/answers', [ExamPortalController::class, 'autosave'])->middleware('throttle:exam-autosave')->name('exam-attempts.answers');
        Route::post('/exam-attempts/{attempt}/advance', [ExamPortalController::class, 'advance'])->middleware('throttle:exam-autosave')->name('exam-attempts.advance');
        Route::post('/exam-attempts/{attempt}/submit', [ExamPortalController::class, 'submit'])->middleware('throttle:exam-submit')->name('exam-attempts.submit');
        Route::get('/exam-attempts/{attempt}/result', [ExamPortalController::class, 'result'])->name('exam-attempts.result');
        Route::get('/exams/{exam}', [ExamPortalController::class, 'show'])->name('exams.show');
        Route::redirect('/quick-quiz', '/user/dashboard-quiz/mixed')->name('quick-quiz.legacy');
        Route::get('/quick-quiz/start', static fn () => redirect()->route('user.kuis-campuran.dashboard'));
        Route::post('/quick-quiz/start', [QuickQuizController::class, 'start'])->middleware('throttle:quick-quiz')->name('quick-quiz.start');
        Route::get('/quick-quiz/{session}', [QuickQuizController::class, 'show'])->name('quick-quiz.show');
        Route::post('/quick-quiz/{session}/answer', [QuickQuizController::class, 'answer'])->middleware('throttle:quick-quiz')->name('quick-quiz.answer');
        Route::post('/quick-quiz/reset', [QuickQuizController::class, 'reset'])->middleware('throttle:quick-quiz')->name('quick-quiz.reset');
        Route::get('/review', [ReviewController::class, 'index'])->name('review.index');
        Route::delete('/review/history', [ReviewController::class, 'purge'])->middleware('throttle:learning-actions')->name('review.history.purge');
        Route::delete('/review/state', [ReviewController::class, 'reset'])->middleware('throttle:learning-actions')->name('review.state.reset');
        Route::post('/quizzes/{quiz}/feedback', [UmpanBalikPembelajaranController::class, 'store'])->middleware('throttle:learning-actions')->name('quizzes.feedback.store');
        Route::get('/flashcards/{flashcardSet}', [FlashcardController::class, 'show'])->name('flashcards.show');
        Route::post('/flashcards/review/{flashcard}', [FlashcardController::class, 'review'])->middleware('throttle:learning-actions')->name('flashcards.review');

        Route::get('/leaderboard', PapanPeringkatController::class)->name('leaderboard');
        Route::get('/progress', [ProgresController::class, 'index'])->name('progress');

        Route::post('/attempts', [ProgresController::class, 'storeAttempt'])->middleware('throttle:learning-actions')->name('attempts.store');
        Route::post('/quizzes/{quiz}/attempts/start', [ProgresController::class, 'startAttempt'])->middleware('throttle:learning-actions')->name('attempts.start');
        Route::post('/attempts/{attempt}/answers/first', [ProgresController::class, 'storeFirstAnswer'])->middleware('throttle:learning-actions')->name('attempts.answers.first');
    });
});

require __DIR__.'/auth.php';
