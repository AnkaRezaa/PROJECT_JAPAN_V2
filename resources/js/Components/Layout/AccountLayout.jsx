import { useLayoutEffect, useRef } from 'react';
import { Link } from '@inertiajs/react';
import { gsap } from 'gsap';
import '../../../css/account.css';

export function GoogleMark() {
    return (
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" strokeWidth="4.5">
            <path stroke="#4285F4" d="M12 12h9.5a9.5 9.5 0 0 1-3.6 7.5" />
            <path stroke="#34A853" d="M18 19.4a9.5 9.5 0 0 1-14.5-3.1" />
            <path stroke="#FBBC05" d="M3.5 16.4a9.5 9.5 0 0 1 0-8.8" />
            <path stroke="#EA4335" d="M3.5 7.7A9.5 9.5 0 0 1 18.6 5" />
        </svg>
    );
}

function Landscape({ register }) {
    return (
        <div className="account-land" aria-hidden="true">
            <svg viewBox="0 0 720 420" preserveAspectRatio="none">
                <circle className="account-sun" cx="210" cy="156" r="96" fill={register ? '#ff9769' : '#ffba65'} />
                <g className="account-clouds" stroke="#fff9e7" strokeWidth="11" strokeLinecap="round">
                    <path d="M-18 142H143M47 123H93M85 161H212M353 99H457M398 80H507M617 195H744M642 176H690" />
                </g>
                <path fill="#78a89a" d="M0 289Q191 242 281 133L342 133Q433 242 720 280V420H0Z" />
                <path fill="#52877e" d="M307 133H342Q433 242 720 280V420H166Z" />
                <path fill="#fffaf0" d="M212 197Q252 169 281 133H342Q373 170 415 193L361 178L376 199L331 171L319 193L300 166L260 202L273 181Z" />
                <path fill="#3c7863" d="M0 211Q139 229 310 319Q591 216 720 238V420H0Z" />
                <path fill="#235948" d="M0 262Q185 340 388 311T720 250V420H0Z" />
                <g fill="#143d31">
                    {[8,44,78,121,155,188,610,651,689,721].map((x, i) =>
                        <path key={x} transform={`translate(${x} 353) scale(${1.5 - Math.sin(i * .34) * .9})`} d="M0-95L-16-56H-10L-25-29H-17L-31 0H31L17-29H25L10-56H16Z" />)}
                </g>
                <path fill="#102f25" d="M0 318Q180 373 360 338T720 322V420H0Z" />
                <ellipse fill="#091f18" cx="470" cy="345" rx="88" ry="9" />
                <g fill="#fffbe1" className="account-stars">
                    {[[375,215],[594,108],[600,257]].map(([x,y]) =>
                        <path key={x} transform={`translate(${x} ${y})`} d="M0-18Q1 0 14 0Q1 1 0 18Q-1 1-14 0Q-1-1 0-18" />)}
                </g>
            </svg>
            <div className="account-pose">
                <img width="1280" height="1280" src={register ? '/images/study/toku-guide.webp' : '/images/study/toku-front.webp'} alt="" />
            </div>
        </div>
    );
}

export default function AccountLayout({ children, register = false }) {
    const root = useRef(null);
    useLayoutEffect(() => {
        const media = gsap.matchMedia();
        media.add('(prefers-reduced-motion: no-preference)', () => {
            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .from('.account-sun', { y: 85, duration: .95 })
                .from('.account-pose', { rotation: -8, scale: .65, duration: .8, ease: 'back.out(2)' }, 0)
                .from('.account-title > *', { y: 16, opacity: 0, duration: .55, stagger: .07 }, .05)
                .from('.account-stars path', { scale: 0, transformOrigin: 'center', stagger: .13 }, .32)
                .from('.account-tabs [aria-current]', { xPercent: register ? -100 : 100, duration: .45 }, 0);
            gsap.to('.account-clouds', { x: 26, duration: 7, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        }, root);
        return () => media.revert();
    }, [register]);

    return (
        <main ref={root} className={register ? 'account account-register' : 'account'}>
            <aside className="account-story">
                <Link href="/" aria-label="TOKU-UP - Beranda" className="account-home">
                    <img src="/images/logos/tokuup-wordmark.png" alt="TokuUp" />
                </Link>
                <Landscape register={register} />
                <div className="account-title">
                    <div>PEMBELAJARAN BAHASA JEPANG TERSTRUKTUR</div>
                    <h1>Belajar Bahasa Jepang,<br />Selangkah demi Selangkah.</h1>
                    <p>Bergabunglah dengan TOKU-UP dan lanjutkan perjalanan belajarmu. Pelajari bahasa Jepang melalui materi dan latihan yang tersedia.</p>
                    <footer><span aria-hidden="true">★★★★★</span> <strong>4.9/5</strong> Rating dari komunitas kami</footer>
                </div>
            </aside>
            <section className="account-panel">
                <div className="account-content">{children}</div>
                <footer>
                    <Link href="/privacy-policy">Kebijakan Privasi</Link>
                    <Link href="/terms">Syarat &amp; Ketentuan</Link>
                </footer>
            </section>
        </main>
    );
}
