import AccountLayout, { GoogleMark } from '@/Components/Layout/AccountLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';

export default function Register({ referralsEnabled = false, referralCode = '', beta = {} }) {
    const betaClosed = beta.enabled && (!beta.registration_open || beta.participants >= beta.limit);
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        terms_accepted: false,
        referral_code: referralCode,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <AccountLayout register>
            <Head title="Daftar" />

            <div>
                {/* Tabs */}
                <div className="account-tabs">
                    <Link href={route('login')}>
                        Masuk ログイン
                    </Link>
                    <span aria-current="page">
                        Daftar 登録
                    </span>
                </div>

                <h2>Buat Akun Baru</h2>
                <p className="mb-6 text-sm text-[#55616D]">Mulai perjalanan belajar bahasa Jepang Anda hari ini.</p>

                <form onSubmit={submit} className="space-y-4">
                    {(errors.beta || betaClosed) && <p role="alert" className="text-sm font-semibold text-red-700">{errors.beta || (beta.participants >= beta.limit ? 'Kuota beta penuh.' : 'Pendaftaran beta belum dibuka.')}</p>}
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">Nama Lengkap</label>
                        <div className="relative">
                            <PersonIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" sx={{ fontSize: 18 }} />
                            <input
                                type="text"
                                id="name"
                                name="name"
                                autoComplete="name"
                                aria-invalid={Boolean(errors.name)}
                                aria-describedby={errors.name ? 'name-error' : undefined}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Nama Anda"
                                className="toku-input w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                            />
                        </div>
                        {errors.name && <p id="name-error" role="alert" className="mt-1 text-xs text-red-600">{errors.name}</p>}
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">Alamat Email</label>
                        <div className="relative">
                            <EmailIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" sx={{ fontSize: 18 }} />
                            <input
                                type="email"
                                id="email"
                                name="email"
                                autoComplete="email"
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

                    {referralsEnabled && <div>
                        <label htmlFor="referral-code" className="mb-1.5 block text-sm font-medium text-gray-700">Kode referral</label>
                        <input id="referral-code" value={data.referral_code} maxLength={32} placeholder="Opsional" autoCapitalize="characters" spellCheck={false} onChange={(event) => setData('referral_code', event.target.value.toUpperCase())} aria-invalid={Boolean(errors.referral_code)} aria-describedby={errors.referral_code ? 'referral-error' : undefined} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-gray-900" />
                        {errors.referral_code && <p id="referral-error" className="mt-1 text-xs text-red-600">{errors.referral_code}</p>}
                    </div>}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">Kata Sandi</label>
                        <div className="relative">
                            <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" sx={{ fontSize: 18 }} />
                            <input
                                type="password"
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={errors.password ? 'password-error' : undefined}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="••••••••"
                                className="toku-input w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                            />
                        </div>
                        {errors.password && <p id="password-error" role="alert" className="mt-1 text-xs text-red-600">{errors.password}</p>}
                    </div>

                    <div>
                        <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700 mb-1.5">Konfirmasi Kata Sandi</label>
                        <div className="relative">
                            <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" sx={{ fontSize: 18 }} />
                            <input
                                type="password"
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                aria-invalid={Boolean(errors.password_confirmation)}
                                aria-describedby={errors.password_confirmation ? 'password_confirmation-error' : undefined}
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder="••••••••"
                                className="toku-input w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition-all"
                            />
                        </div>
                        {errors.password_confirmation && <p id="password_confirmation-error" role="alert" className="mt-1 text-xs text-red-600">{errors.password_confirmation}</p>}
                    </div>
                    </div>

                    <div>
                        <label className="flex items-start gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.terms_accepted}
                                onChange={(e) => setData('terms_accepted', e.target.checked)}
                                className="mt-1 w-4 h-4 text-brand-600 bg-gray-100 border-gray-300 rounded focus:ring-focus focus:ring-2"
                                required
                            />
                            <span className="text-sm text-gray-500">
                                Saya telah membaca dan menyetujui <Link href="/terms" className="font-medium text-brand-600 hover:underline">Syarat dan Ketentuan</Link> serta <Link href="/privacy-policy" className="font-medium text-brand-600 hover:underline">Kebijakan Privasi</Link>.
                            </span>
                        </label>
                        {errors.terms_accepted && <p className="mt-1 text-xs text-red-600">{errors.terms_accepted}</p>}
                    </div>

                    <button type="submit" disabled={processing || !data.terms_accepted || betaClosed} className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                        Daftar Sekarang
                    </button>

                    <div className="relative flex items-center justify-center my-4">
                        <div className="border-t border-gray-200 w-full" />
                        <span className="absolute bg-white px-3 text-xs text-gray-400">Atau lanjutkan dengan</span>
                    </div>

                   <div>
                        <a href={route('auth.google.redirect', referralsEnabled && data.referral_code ? { referral_code: data.referral_code } : {})} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 shadow-sm no-underline transition-all hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
                            <GoogleMark />
                            <span>Daftar dengan Google</span>
                        </a>
                    </div>
                </form>
            </div>

            <p className="text-center text-sm text-gray-500 mt-6">
                Sudah punya akun? <Link href={route('login')} className="text-brand-600 font-semibold no-underline hover:underline">Masuk.</Link>
            </p>
        </AccountLayout>
    );
}
