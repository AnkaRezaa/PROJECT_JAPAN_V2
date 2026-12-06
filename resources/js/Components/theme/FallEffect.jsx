import React, { useEffect, useRef } from 'react';
import { ACTIVE_THEME } from '@/Components/theme/themes';

// ── Petal & Leaf SVG paths per tema ───────────────────────────
const petalSVGs = {
    spring: (color) => `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30" width="30" height="30">
      <g opacity="0.85">
        <ellipse cx="15" cy="10" rx="6" ry="10" fill="${color}" transform="rotate(0 15 15)"/>
        <ellipse cx="15" cy="10" rx="6" ry="10" fill="${color}" transform="rotate(72 15 15)"/>
        <ellipse cx="15" cy="10" rx="6" ry="10" fill="${color}" transform="rotate(144 15 15)"/>
        <ellipse cx="15" cy="10" rx="6" ry="10" fill="${color}" transform="rotate(216 15 15)"/>
        <ellipse cx="15" cy="10" rx="6" ry="10" fill="${color}" transform="rotate(288 15 15)"/>
        <circle cx="15" cy="15" r="3" fill="#fff8f9" opacity="0.6"/>
      </g>
    </svg>`,
    tokuup_petal: (color) => `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28">
      <path d="M14 2 C19 6 22 13 20 20 C18 24 15 26 14 23 C13 26 10 24 8 20 C6 13 9 6 14 2 Z"
        fill="${color}" opacity="0.92"/>
      <path d="M14 5 C14.5 11 14.5 17 14 22" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" opacity="0.45" fill="none"/>
    </svg>`,
    tokuup_leaf: (color) => `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28">
      <path d="M14 2 C20 8 22 17 14 26 C6 17 8 8 14 2 Z"
        fill="${color}" opacity="0.88"/>
      <path d="M14 4 L14 24" stroke="#ffffff" stroke-width="1" stroke-linecap="round" opacity="0.4" fill="none"/>
    </svg>`,
    autumn: (color) => `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
      <path d="M16 2 C10 8 4 10 4 18 C4 24 10 28 16 28 C22 28 28 24 28 18 C28 10 22 8 16 2Z"
        fill="${color}" opacity="0.9"/>
      <path d="M16 2 L16 28" stroke="#a0522d" stroke-width="1" opacity="0.4"/>
      <path d="M16 10 C12 14 10 16 8 20" stroke="#a0522d" stroke-width="0.8" opacity="0.3" fill="none"/>
      <path d="M16 10 C20 14 22 16 24 20" stroke="#a0522d" stroke-width="0.8" opacity="0.3" fill="none"/>
    </svg>`,
    winter: (color) => `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
      <line x1="16" y1="2" x2="16" y2="30" stroke="${color}" stroke-width="1.5"/>
      <line x1="2" y1="16" x2="30" y2="16" stroke="${color}" stroke-width="1.5"/>
      <line x1="6" y1="6" x2="26" y2="26" stroke="${color}" stroke-width="1.5"/>
      <line x1="26" y1="6" x2="6" y2="26" stroke="${color}" stroke-width="1.5"/>
      <line x1="16" y1="2" x2="12" y2="8" stroke="${color}" stroke-width="1"/>
      <line x1="16" y1="2" x2="20" y2="8" stroke="${color}" stroke-width="1"/>
      <line x1="16" y1="30" x2="12" y2="24" stroke="${color}" stroke-width="1"/>
      <line x1="16" y1="30" x2="20" y2="24" stroke="${color}" stroke-width="1"/>
      <line x1="2" y1="16" x2="8" y2="12" stroke="${color}" stroke-width="1"/>
      <line x1="2" y1="16" x2="8" y2="20" stroke="${color}" stroke-width="1"/>
      <line x1="30" y1="16" x2="24" y2="12" stroke="${color}" stroke-width="1"/>
      <line x1="30" y1="16" x2="24" y2="20" stroke="${color}" stroke-width="1"/>
    </svg>`,
    summer: () => null,
};

petalSVGs.tokuup = petalSVGs.tokuup_petal;

// ── Theme particle configs ────────────────────────────────────
const themeConfigs = {
    spring: {
        count: 18,
        colors: ['#ffb7c5', '#ff8fab', '#ffd1dc', '#ffacc7', '#ff6b9d', '#fce4ec'],
        minSize: 10, maxSize: 20,
        minSpeed: 1.5, maxSpeed: 3,
        minRotSpeed: 20, maxRotSpeed: 60,
        swayRange: 50,
        opacity: [0.3, 0.6],
    },
    autumn: {
        count: 40,
        colors: ['#d2691e', '#ff6b35', '#b8430a', '#e07b39', '#8b2500', '#cc5500'],
        minSize: 12, maxSize: 22,
        minSpeed: 1.5, maxSpeed: 3,
        minRotSpeed: 15, maxRotSpeed: 60,
        swayRange: 70,
        opacity: [0.3, 0.6],
    },
    winter: {
        count: 60,
        colors: ['#bae6fd', '#e0f2fe', '#93c5fd', '#dbeafe', '#cffafe'],
        minSize: 8, maxSize: 18,
        minSpeed: 1, maxSpeed: 2.5,
        minRotSpeed: 8, maxRotSpeed: 35,
        swayRange: 25,
        opacity: [0.3, 0.6],
    },
    summer: {
        count: 0,
        colors: [],
        minSize: 0, maxSize: 0,
        minSpeed: 0, maxSpeed: 0,
        minRotSpeed: 0, maxRotSpeed: 0,
        swayRange: 0,
        opacity: [0, 0],
    },
};

themeConfigs.tokuup = {
    count: 22,
    petalColors: ['#F8BBD0', '#FCD5E3', '#FFF0F5', '#F4A9C1'],
    leafColors: ['#86EFAC', '#4ADE80', '#34D399'],
    glintColors: ['#FDE68A'],
    colors: ['#F8BBD0', '#FCD5E3', '#86EFAC', '#4ADE80'],
    minSize: 11, maxSize: 21,
    minSpeed: 0.9, maxSpeed: 2.1,
    minRotSpeed: 16, maxRotSpeed: 48,
    swayRange: 48,
    opacity: [0.3, 0.7],
};

// ── Seeded PRNG ───────────────────────────────────────────────
function prng(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

// ── SVG → data URL (memoized outside component) ───────────────
const svgCache = {};
function getSvgUrl(shapeKey, color) {
    const key = `${shapeKey}:${color}`;
    if (svgCache[key]) return svgCache[key];
    const fn = petalSVGs[shapeKey];
    if (!fn) return null;
    const svg = fn(color);
    if (!svg) return null;
    const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg.trim())));
    svgCache[key] = url;
    return url;
}

// ── Main component ────────────────────────────────────────────
export default function FallEffect() {
    const containerRef = useRef(null);
    const cfg = themeConfigs[ACTIVE_THEME] ?? themeConfigs.spring;

    useEffect(() => {
        if (!cfg.count || ACTIVE_THEME === 'summer') return;
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        const container = containerRef.current;
        if (!container) return;

        const particles = [];
        const rand = prng(42);
        const lerp = (a, b, t) => a + (b - a) * t;

        for (let i = 0; i < cfg.count; i++) {
            const r = () => rand();
            const isDistant = i < Math.floor(cfg.count * 0.35);

            let shapeKey = ACTIVE_THEME;
            let color = cfg.colors[Math.floor(r() * cfg.colors.length)];

            if (ACTIVE_THEME === 'tokuup') {
                const roll = r();
                if (roll < 0.62) {
                    shapeKey = 'tokuup_petal';
                    color = cfg.petalColors[Math.floor(r() * cfg.petalColors.length)];
                } else if (roll < 0.9) {
                    shapeKey = 'tokuup_leaf';
                    color = cfg.leafColors[Math.floor(r() * cfg.leafColors.length)];
                } else {
                    shapeKey = 'tokuup_petal';
                    color = cfg.glintColors[Math.floor(r() * cfg.glintColors.length)];
                }
            }

            const baseSize = lerp(cfg.minSize, cfg.maxSize, r());
            const size = isDistant ? baseSize * 0.72 : baseSize;
            const opacity = isDistant ? lerp(0.24, 0.4, r()) : lerp(0.45, 0.72, r());
            const url = getSvgUrl(shapeKey, color);
            if (!url) continue;

            const el = document.createElement('img');
            el.src = url;
            el.alt = '';
            el.style.cssText = `
                position: fixed;
                pointer-events: none;
                width: ${size}px;
                height: ${size}px;
                opacity: ${opacity};
                left: ${r() * 108 - 4}%;
                top: 0px;
                z-index: ${isDistant ? 5 : 20};
                filter: ${isDistant ? 'blur(0.9px)' : 'drop-shadow(0 2px 4px rgba(15,23,42,0.08))'};
                will-change: transform;
            `;

            const speed = (isDistant ? 0.65 : 1) * lerp(cfg.minSpeed, cfg.maxSpeed, r());
            const rotSpeed = lerp(cfg.minRotSpeed, cfg.maxRotSpeed, r()) * (r() > 0.5 ? 1 : -1);
            const swayAmp = (isDistant ? 0.65 : 1) * cfg.swayRange * (0.35 + r() * 0.65);
            const swaySpeed = 1.1 + r() * 1.4;
            const driftSpeed = (r() - 0.35) * 14;
            const phaseX = r() * Math.PI * 2;
            const phaseY = r() * Math.PI * 2;
            const tiltX = (r() - 0.5) * 48;
            const tiltY = (r() - 0.5) * 40;

            const particle = {
                el,
                size,
                speed,
                rotSpeed,
                swayAmp,
                swaySpeed,
                driftSpeed,
                phaseX,
                phaseY,
                tiltX,
                tiltY,
                y: -(size + r() * window.innerHeight),
                drift: 0,
                rot: r() * 360,
            };

            particles.push(particle);
            container.appendChild(el);
        }

        let lastTime = null;
        let rafId = null;

        const frame = (t) => {
            if (lastTime === null) lastTime = t;
            const dt = Math.min((t - lastTime) / 1000, 0.05);
            lastTime = t;
            const sec = t / 1000;
            const maxH = window.innerHeight;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.y += p.speed * dt * 60;
                p.drift += p.driftSpeed * dt;
                p.rot += p.rotSpeed * dt;

                const sway = Math.sin(sec * p.swaySpeed + p.phaseX) * p.swayAmp + p.drift;
                const rx = Math.sin(sec * p.swaySpeed * 0.7 + p.phaseY) * p.tiltX;
                const ry = Math.cos(sec * p.swaySpeed * 0.55 + p.phaseX) * p.tiltY;

                p.el.style.transform = `translate3d(${sway}px, ${p.y}px, 0) rotate(${p.rot}deg) rotateX(${rx}deg) rotateY(${ry}deg)`;

                if (p.y > maxH + p.size + 48) {
                    p.y = -(p.size + 24 + Math.random() * 40);
                    p.drift = 0;
                    p.el.style.left = `${Math.random() * 108 - 4}%`;
                }
            }

            rafId = requestAnimationFrame(frame);
        };

        rafId = requestAnimationFrame(frame);

        return () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            particles.forEach((p) => p.el.remove());
        };
    }, []);

    // Summer: Firefly / kunang-kunang
    if (ACTIVE_THEME === 'summer') {
        const r = prng(77);
        const flies = Array.from({ length: 10 }, (_, i) => ({
            left: `${r() * 95}%`,
            top: `${r() * 90}%`,
            size: r() * 5 + 4,
            color: `rgba(${Math.floor(r() * 40 + 180)}, ${Math.floor(r() * 30 + 220)}, ${Math.floor(r() * 20 + 50)}, 0.9)`,
            glowR: Math.floor(r() * 40 + 160),
            glowG: Math.floor(r() * 30 + 220),
            blinkDur: `${r() * 2 + 1.5}s`,
            moveDur: `${r() * 8 + 6}s`,
            blinkDel: `${r() * 3}s`,
            moveDel: `${r() * 5}s`,
            dx: `${(r() - 0.5) * 120}px`,
            dy: `${(r() - 0.5) * 120}px`,
        }));

        return (
            <>
                <style>{`
          @keyframes firefly-blink {
            0%, 100% { opacity: 0.1; transform: scale(0.7); }
            50%       { opacity: 1;   transform: scale(1.2); }
          }
          @keyframes firefly-move {
            0%   { translate: 0px 0px; }
            25%  { translate: var(--dx) calc(var(--dy) * 0.5); }
            50%  { translate: calc(var(--dx) * -0.5) var(--dy); }
            75%  { translate: var(--dx) calc(var(--dy) * -0.3); }
            100% { translate: 0px 0px; }
          }
        `}</style>
                <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 5 }} aria-hidden="true">
                    {flies.map((f, i) => (
                        <div key={i} style={{
                            position: 'fixed',
                            left: f.left,
                            top: f.top,
                            width: `${f.size}px`,
                            height: `${f.size}px`,
                            borderRadius: '50%',
                            backgroundColor: f.color,
                            boxShadow: `0 0 ${f.size * 2}px ${f.size}px rgba(${f.glowR},${f.glowG},80,0.5)`,
                            animation: `firefly-blink ${f.blinkDur} ease-in-out ${f.blinkDel} infinite, firefly-move ${f.moveDur} ease-in-out ${f.moveDel} infinite`,
                            '--dx': f.dx,
                            '--dy': f.dy,
                            pointerEvents: 'none',
                        }} />
                    ))}
                </div>
            </>
        );
    }

    return (
        <div
            ref={containerRef}
            className="pointer-events-none fixed inset-0 overflow-hidden"
            style={{ zIndex: 5 }}
            aria-hidden="true"
        />
    );
}
