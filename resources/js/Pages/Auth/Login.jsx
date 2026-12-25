import AccountLayout, { GoogleMark } from '@/Components/Layout/AccountLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

export default function Login({ status, canResetPassword, betaPrelaunchLock = false }) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <AccountLayout>
            <Head title="Masuk" />

            <div>
                {betaPrelaunchLock ? (
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-900">
                        <span className="font-bold">Mode Prelaunch Beta — Login untuk Tim &amp; Tester</span>
                        <Link href={route('public.beta.register')} className="font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-800">
                            Peserta baru? Daftar Beta
                        </Link>
                    </div>
                ) : (
                    /* Tabs */
                    <div className="account-tabs">
                        <span aria-current="page">
                            Masuk ログイン
                        </span>
                        <Link href={route('register')}>
                            Daftar 登録
                        </Link>
                    </div>
                )}

                <h2>Selamat Datang Kembali!</h2>
                <p className="mb-6 text-sm text-[#55616D]">Siap melanjutkan belajarmu?</p>

                {status && <div className="mb-4 text-sm font-medium text-green-600 bg-green-50 px-4 py-2 rounded-lg">{status}</div>}

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">Alamat Email</label>
                        <div className="relative">
                            <EmailIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" sx={{ fontSize: 18 }} />
                            <input
                                type="email"
                                id="email"
                                name="email"
                                autoComplete="username"
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={errors.email ? 'email-error' : undefined}
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="name@example.com"
                                className="toku-input w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                            />
                        </div>
                        {errors.email && <p id="email-error" role="alert" className="mt-1 text-xs text-red-600">{errors.email}</p>}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="password" className="text-sm font-medium text-gray-700">Kata Sandi</label>
                            {canResetPassword && (
                                <Link href={route('password.request')} className="text-xs text-brand-600 font-semibold no-underline hover:underline">
                                    Lupa kata sandi?
                                </Link>
                            )}
                        </div>
                        <div className="relative">
                            <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" sx={{ fontSize: 18 }} />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                name="password"
                                autoComplete="current-password"
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={errors.password ? 'password-error' : undefined}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="••••••••"
                                className="toku-input w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-11 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((visible) => !visible)}
                                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-focus/20"
                            >
                                {showPassword ? <VisibilityOffIcon sx={{ fontSize: 19 }} /> : <VisibilityIcon sx={{ fontSize: 19 }} />}
                            </button>
                        </div>
                        {errors.password && <p id="password-error" role="alert" className="mt-1 text-xs text-red-600">{errors.password}</p>}
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={data.remember} onChange={(e) => setData('remember', e.target.checked)} className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-focus/20" />
                        <span className="text-sm text-gray-600">Ingat Saya</span>
                    </label>

                    <button type="submit" disabled={processing} className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                        Masuk
                    </button>

                    <div className="relative flex items-center justify-center my-4">
                        <div className="border-t border-gray-200 w-full" />
                        <span className="absolute bg-white px-3 text-xs text-gray-400">Atau lanjutkan dengan</span>
                    </div>

                    <div>
                        <a href={route('auth.google.redirect')} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 shadow-sm no-underline transition-all hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
                            <GoogleMark />
                            <span>Masuk dengan Google</span>
                        </a>
                    </div>
                    <p className="text-center text-xs text-gray-400">Akun Google menggunakan tombol Google dan tidak memakai OTP kata sandi.</p>
                </form>
            </div>

            {!betaPrelaunchLock && (
                <p className="text-center text-sm text-gray-500 mt-6">
                    Belum punya akun? <Link href={route('register')} className="text-brand-600 font-semibold no-underline hover:underline">Daftar gratis.</Link>
                </p>
            )}
        </AccountLayout>
    );
}
