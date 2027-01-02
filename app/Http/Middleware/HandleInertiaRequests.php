<?php

namespace App\Http\Middleware;

use App\Services\AksesPremiumService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'socialLinks' => fn () => app(\App\Services\SocialLinksSettings::class)->all(),
            'auth' => fn () => [
                'user' => $request->user() ? array_merge(
                    $request->user()->only([
                        'id', 'toku_id', 'username', 'email', 'role', 'admin_scope',
                        'xp', 'level', 'streak_count', 'subscription_status', 'avatar',
                        'show_romaji', 'show_indonesian_translation',
                    ]),
                    [
                        'name' => $request->user()->username,
                        'access_status' => $access = app(AksesPremiumService::class)->statusAkses($request->user()),
                        'subscription_status' => $access['subscription_status'],
                        'notifications' => $request->user()->unreadNotifications()->limit(10)->get()->map(function ($notification) {
                            return [
                                'id' => $notification->id,
                                'type' => class_basename($notification->type),
                                'data' => $notification->data,
                                'created_at' => $notification->created_at ? $notification->created_at->diffForHumans() : 'Baru saja',
                                'read_at' => $notification->read_at,
                            ];
                        }),
                    ]
                ) : null,
            ],
            'featureFlags' => fn () => [
                'contextualFeedback' => (bool) config('beta.contextual_feedback_enabled'),
                'hidePublicMarketing' => config('beta.prelaunch_enabled') && ! $request->user(),
                'hidePublicLogin' => (config('beta.prelaunch_enabled') || app(\App\Services\BetaAccessService::class)->isLockedSafely()) && ! $request->user(),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
                'generated_password' => fn () => $request->session()->get('generated_password'),
                'password_reset_data' => fn () => $request->session()->get('password_reset_data'),
                'newAchievements' => fn () => $request->session()->get('newAchievements'),
            ],
        ];
    }
}
