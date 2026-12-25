import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../../../css/study-pages.css';

gsap.registerPlugin(ScrollTrigger);

const poses = { pricing: 'detective', about: 'front', roadmap: 'guide' };

export default function StudyScene({ page }) {
    const scene = useRef(null);

    useLayoutEffect(() => {
        const root = scene.current.closest('main');
        const media = gsap.matchMedia();
        media.add('(prefers-reduced-motion: no-preference)', () => {
            const select = gsap.utils.selector(root);
            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .from(select('.study-copy > h1, .study-copy > p, .study-stats > div'), {
                    opacity: 0, y: 22, stagger: .075, duration: .7,
                })
                .from(select('.study-sun'), { scale: .35, opacity: 0, duration: .85 }, 0)
                .from(select('.study-trail'), { strokeDashoffset: 1, duration: 1.5 }, .15)
                .from(select('.study-pose'), {
                    scale: .76, rotation: page === 'pricing' ? -12 : 7, opacity: 0,
                    transformOrigin: '50% 95%', duration: .85, ease: 'back.out(1.8)',
                }, .2)
                .from(select('.study-spark'), { scale: 0, transformOrigin: 'center', stagger: .1 }, .65);

            gsap.to(select('.study-sky'), {
                yPercent: 21, rotation: page === 'roadmap' ? 8 : -5, ease: 'none',
                scrollTrigger: { trigger: scene.current, start: 'top top', end: 'bottom top', scrub: true },
            });
            for (const section of select('section:not(:first-child):not(.bg-brand-600)')) {
                const items = section.querySelectorAll('h2, figure, article, .study-table > div, .study-faq > div');
                if (!items.length) continue;
                gsap.from(items, {
                    y: 28, opacity: 0, duration: .65, stagger: { amount: .36 },
                    ease: 'power2.out', clearProps: 'transform,opacity',
                    scrollTrigger: { trigger: section, start: 'top 97%', once: true },
                });
            }
        });
        return () => media.revert();
    }, [page]);

    return (
        <div ref={scene} className="study-scene" aria-hidden="true">
            <div className="study-sky">
                <div className="study-sun" />
                <svg viewBox="0 0 500 420" fill="none">
                    <path className="study-trail" pathLength="1" strokeDasharray="1" stroke="currentColor" strokeWidth="2"
                        d={page === 'roadmap'
                            ? 'M42 316C-5 198 208 310 131 177S316 149 383 74Q437 13 460 65'
                            : 'M88 308C-104 257 285 55 431 121S243 368 88 308Z'} />
                    {page === 'roadmap' && [[42,316],[131,177],[383,74],[460,65]].map(([x,y]) =>
                        <circle key={x} cx={x} cy={y} r="10" fill="#fdcf89" stroke="#265747" strokeWidth="4" />)}
                    <path d="M23 173h91m-67-15h98m235 115h96m-128 15h95" stroke="#fff9e8" strokeWidth="10" strokeLinecap="round" />
                    {[[96,102],[424,213],[116,327]].map(([x,y]) =>
                        <g key={x} transform={`translate(${x} ${y})`}>
                            <path className="study-spark" fill="currentColor" d="M0-22Q2-2 17 0Q2 2 0 22Q-2 2-17 0Q-2-2 0-22Z" />
                        </g>)}
                    <ellipse cx="250" cy="378" rx="114" ry="10" fill="#09281c" opacity=".25" />
                </svg>
            </div>
            <div className="study-pose"><img src={`/images/study/toku-${poses[page]}.webp`} width="1280" height="1280" fetchpriority="high" alt="" /></div>
        </div>
    );
}
