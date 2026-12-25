import React from 'react';
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(MotionPathPlugin, ScrollTrigger);

export default function FujiJourney({ reduceMotion }) {
  const ref = React.useRef(null);

  React.useLayoutEffect(() => {
    if (reduceMotion) return;
    const context = gsap.context(() => {
      const svg = ref.current;
      const path = svg.querySelector('.fuji-flight');
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: svg, start: 'top bottom', end: 'bottom 12%',
          scrub: .55, invalidateOnRefresh: true,
        },
      });
      timeline
        .from('.fuji-dawn', { y: 115, duration: .58 }, 0)
        .fromTo('.fuji-clouds', { x: -80 }, { x: 120, duration: 1 }, 0)
        .fromTo('.fuji-far', { x: -36 }, { x: 32, duration: 1 }, 0)
        .fromTo('.fuji-near', { x: 70 }, { x: -65, duration: 1 }, 0)
        .fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, 0)
        .to('.fuji-crane', { motionPath: { path, autoRotate: true }, duration: 1 }, 0)
        .to('.fuji-wing', { scaleY: .22, transformOrigin: 'bottom center', duration: .1, yoyo: true, repeat: 9 }, 0);
    }, ref);
    return () => context.revert();
  }, [reduceMotion]);

  return (
    <svg className="fuji-journey" viewBox="0 0 1440 230" preserveAspectRatio="none" aria-hidden="true" ref={ref}>
      <defs>
        <linearGradient id="fuji-sun" x2="0" y2="1">
          <stop stopColor="#ed7866" /><stop offset="1" stopColor="#ffcf9b"/>
        </linearGradient>
        <g id="fuji-pine" fill="currentColor">
          <path d="M0 0V-80M-2-15H2V0H-2Z" stroke="currentColor" strokeWidth="3"/>
          <path d="M0-95Q-4-72-16-60L-6-62Q-10-49-23-40L-9-43Q-17-24-31-17Q0-21 31-17Q17-24 9-43L23-40Q10-49 6-62L16-60Q4-72 0-95Z"/>
        </g>
        <g id="fuji-gate" fill="#ac4538">
          <path d="M-40 0L-34-96H-25L-30 0ZM40 0L34-96H25L30 0Z"/>
          <path d="M-52-97Q0-89 52-97L48-86H-48ZM-48-76H48V-69H-48ZM-4-89H4V-71H-4Z"/>
          <path d="M-60-104Q0-94 60-104L55-96Q0-87-55-96Z" fill="#173f37"/>
        </g>
      </defs>
      <circle className="fuji-dawn" cx="1040" cy="116" r="81" fill="url(#fuji-sun)"/>
      <g className="fuji-clouds" fill="none" stroke="#fffdf4" strokeWidth="6" strokeLinecap="round">
        <path d="M104 62H352M274 74H450M820 103H984M918 93H1018M1095 55H1333M1137 65H1248"/>
      </g>
      <g className="fuji-far">
        <path fill="#c5ddcb" d="M-100 125L72 74 230 119 382 96 610 157 778 130 895 88 1065 161 1290 74 1540 127V230H-100Z"/>
        <path fill="#9ebfae" d="M238 201Q511 162 658 51L696 49Q840 163 1100 201Z"/>
        <path fill="#fffcf2" d="M566 109L658 51 696 49 780 105 721 82 727 97 685 71 664 97 659 82 613 109 625 87Z"/>
      </g>
      <path fill="#6e9f89" d="M0 104Q140 100 344 161T790 180Q904 136 979 148T1210 118Q1330 80 1440 93V230H0Z"/>
      <use href="#fuji-gate" transform="translate(1175 180)"/>
      <g className="fuji-near" color="#29584a">
        <path fill="currentColor" d="M-120 118Q124 102 378 187T973 199Q1284 133 1560 111V230H-120Z"/>
        {[[-20,150,1.25],[45,151,.9],[102,158,1.6],[163,170,1],[199,165,.65],[260,180,.53],[1255,174,.6],[1310,170,.95],[1370,167,1.42],[1435,153,.95],[1490,151,1.45]].map(([x,y,size]) =>
          <use key={x} href="#fuji-pine" transform={`translate(${x} ${y}) scale(${size})`} />
        )}
      </g>
      <path fill="#fff" d="M0 173Q460 254 799 199T1440 170V236H0Z"/>
      <path className="fuji-flight" d="M80 88C280 -80 352 237 554 112S786 27 934 99S1176 -42 1360 72"
        pathLength="1" strokeDasharray="1" stroke="#854031" strokeWidth="2" opacity=".43" fill="none"/>
      <g className="fuji-crane" transform="translate(80 88)">
        <path fill="#953025" d="M-12 1L-51-16 0 13 23 0 42-26 56-17 43-34 14-5Z"/>
        <path fill="#fb9076" d="M-9 0L-24 35 17 0Z"/>
        <path className="fuji-wing" fill="#d54c36" d="M-12 1L-32-49 15-4 0 12Z"/>
        <path fill="#ffb999" d="M-12 1L17-5 0 13Z"/>
      </g>
    </svg>
  );
}
