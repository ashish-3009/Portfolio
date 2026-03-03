import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import gsap from 'gsap';
import { profile }  from '../../data/profile';
import { projects } from '../../data/projects';
import { useAppContext, SECTIONS } from '../../store/AppContext';

/* ─────────────────────────────────────────────────────────────────────────────
   CUSTOM CURSOR + PARTICLE TRAIL  (desktop only)
───────────────────────────────────────────────────────────────────────────── */
const TRAIL_COLORS = ['#6366f1', '#a855f7', '#ec4899', '#06b6d4', '#818cf8'];
let   _trailIdx    = 0;

function CustomCursor() {
  const dotRef  = useRef(null);
  const ringRef = useRef(null);
  const ring    = useRef({ x: 0, y: 0 });
  const pos     = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (window.innerWidth <= 768) return;

    const onMove = (e) => {
      pos.current = { x: e.clientX, y: e.clientY };
      if (dotRef.current) {
        dotRef.current.style.left = `${e.clientX}px`;
        dotRef.current.style.top  = `${e.clientY}px`;
      }

      // ── Emit one trail particle per mousemove ──────────────────────────
      const p   = document.createElement('div');
      const col = TRAIL_COLORS[_trailIdx % TRAIL_COLORS.length];
      _trailIdx++;
      const size = 5 + Math.random() * 4;
      Object.assign(p.style, {
        position: 'fixed',
        left:   `${e.clientX}px`,
        top:    `${e.clientY}px`,
        width:  `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: col,
        boxShadow:  `0 0 ${size * 2}px ${col}`,
        pointerEvents: 'none',
        zIndex: '9997',
        transform: 'translate(-50%,-50%) scale(1)',
        opacity: '0.8',
        transition: 'transform 0.55s ease, opacity 0.55s ease',
      });
      document.body.appendChild(p);
      // Kick CSS transition on next frame
      requestAnimationFrame(() => {
        p.style.opacity   = '0';
        p.style.transform = 'translate(-50%,-50%) scale(0)';
      });
      setTimeout(() => p.remove(), 580);
    };

    let raf;
    const smooth = () => {
      ring.current.x += (pos.current.x - ring.current.x) * 0.10;
      ring.current.y += (pos.current.y - ring.current.y) * 0.10;
      if (ringRef.current) {
        ringRef.current.style.left = `${ring.current.x}px`;
        ringRef.current.style.top  = `${ring.current.y}px`;
      }
      raf = requestAnimationFrame(smooth);
    };
    raf = requestAnimationFrame(smooth);

    const expand = (e) => { if (e.target.closest('a,button,[data-hover]')) ringRef.current?.classList.add('hovered'); };
    const shrink = (e) => { if (e.target.closest('a,button,[data-hover]')) ringRef.current?.classList.remove('hovered'); };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', expand);
    document.addEventListener('mouseout',  shrink);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', expand);
      document.removeEventListener('mouseout',  shrink);
    };
  }, []);

  if (typeof window !== 'undefined' && window.innerWidth <= 768) return null;
  return (
    <>
      <div ref={dotRef}  className="cursor-dot"  aria-hidden />
      <div ref={ringRef} className="cursor-ring" aria-hidden />
    </>
  );
}


/* ─────────────────────────────────────────────────────────────────────────────
   SIDE DOTS
───────────────────────────────────────────────────────────────────────────── */
function SectionDots({ activeSection, onNav }) {
  const items = [
    { id: SECTIONS.HERO,     label: 'Home'     },
    { id: SECTIONS.ABOUT,    label: 'About'    },
    { id: SECTIONS.PROJECTS, label: 'Projects' },
    { id: SECTIONS.CONTACT,  label: 'Contact'  },
  ];
  return (
    <nav className="side-dots" aria-label="Section navigation">
      {items.map(({ id, label }) => (
        <button
          key={id}
          className={`side-dot ${activeSection === id ? 'active' : ''}`}
          onClick={() => onNav(id)}
          aria-label={`Go to ${label}`}
          title={label}
        >
          <span className="side-dot-ring" />
          <span className="side-dot-fill" />
          <span className="side-dot-label">{label}</span>
        </button>
      ))}
    </nav>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   MOBILE NAV
───────────────────────────────────────────────────────────────────────────── */
function MobileNav({ activeSection, onNav }) {
  const [open, setOpen] = useState(false);
  const links = [
    { id: SECTIONS.HERO,     label: 'Home',     num: '01' },
    { id: SECTIONS.ABOUT,    label: 'About',    num: '02' },
    { id: SECTIONS.PROJECTS, label: 'Projects', num: '03' },
    { id: SECTIONS.CONTACT,  label: 'Contact',  num: '04' },
  ];
  const go = (id) => { setOpen(false); onNav(id); };

  return (
    <>
      <button
        className={`hamburger ${open ? 'open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
      >
        <span /><span /><span />
      </button>

      {open && <div className="mobile-backdrop" onClick={() => setOpen(false)} aria-hidden />}

      <nav className={`mobile-drawer ${open ? 'open' : ''}`} aria-label="Mobile navigation">
        <ul>
          {links.map(({ id, label, num }) => (
            <li key={id}>
              <button
                className={`mobile-nav-link ${activeSection === id ? 'active' : ''}`}
                onClick={() => go(id)}
              >
                <span className="mobile-nav-num">{num}</span>
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mobile-drawer-footer">
          <a href={`mailto:${profile.contact.email}`} className="mobile-email">{profile.contact.email}</a>
          <div className="mobile-social">
            <a href={profile.contact.github}   target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </div>
        </div>
      </nav>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   TYPEWRITER
───────────────────────────────────────────────────────────────────────────── */
function useTypewriter(words, { speed = 75, pause = 2200 } = {}) {
  const [idx,  setIdx]  = useState(0);
  const [char, setChar] = useState(0);
  const [del,  setDel]  = useState(false);
  useEffect(() => {
    const word = words[idx % words.length];
    const t =
      !del && char < word.length      ? setTimeout(() => setChar(c => c + 1), speed)
    : !del && char === word.length     ? setTimeout(() => setDel(true), pause)
    :  del && char > 0                 ? setTimeout(() => setChar(c => c - 1), speed / 2)
    : (() => { setDel(false); setIdx(i => i + 1); return null; })();
    return () => clearTimeout(t);
  }, [char, del, idx, words, speed, pause]);
  return words[idx % words.length].slice(0, char);
}

/* ─────────────────────────────────────────────────────────────────────────────
   COUNTER
───────────────────────────────────────────────────────────────────────────── */
function Counter({ end, suffix = '', active }) {
  const [val, setVal] = useState(0);
  const done = useRef(false);
  useEffect(() => {
    if (!active || done.current) return;
    done.current = true;
    const dur = 1600, t0 = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      setVal(Math.floor(e * end));
      if (p < 1) requestAnimationFrame(tick); else setVal(end);
    };
    requestAnimationFrame(tick);
  }, [active, end]);
  return <>{val}{suffix}</>;
}

/* ─────────────────────────────────────────────────────────────────────────────
   MAGNETIC BUTTON
───────────────────────────────────────────────────────────────────────────── */
function MagBtn({ as: El = 'button', children, className = '', onClick, ...rest }) {
  const ref = useRef(null);
  const onMove  = (e) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    gsap.to(ref.current, {
      x: (e.clientX - r.left - r.width  / 2) * 0.28,
      y: (e.clientY - r.top  - r.height / 2) * 0.28,
      duration: 0.3, ease: 'power2.out',
    });
  };
  const onLeave = () => gsap.to(ref.current, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1,0.45)' });
  return (
    <El ref={ref} className={`magbtn ${className}`}
      onMouseMove={onMove} onMouseLeave={onLeave} onClick={onClick} {...rest}>
      {children}
    </El>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SECTION PANEL — visibility driven by CSS class, no GSAP for show/hide
   (Prevents any transition overlap between sections)
───────────────────────────────────────────────────────────────────────────── */
function SectionPanel({ id, isActive, children, className = '' }) {
  return (
    <section
      id={id}
      className={`section-panel ${className} ${isActive ? 'active' : ''}`}
      aria-hidden={!isActive}
    >
      {children}
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   DESKTOP NAV
───────────────────────────────────────────────────────────────────────────── */
function Nav({ activeSection, onNav }) {
  const links = [
    { id: SECTIONS.HERO,     label: 'Home'     },
    { id: SECTIONS.ABOUT,    label: 'About'    },
    { id: SECTIONS.PROJECTS, label: 'Projects' },
    { id: SECTIONS.CONTACT,  label: 'Contact'  },
  ];
  return (
    <nav className="overlay-nav" aria-label="Main navigation">
      <button className="nav-logo" onClick={() => onNav(SECTIONS.HERO)} aria-label="Home">
        <span className="nav-logo-initials">AC</span><span className="nav-logo-dot">.</span>
        <span className="nav-logo-full">Ashish Choudhary</span>
      </button>
      <ul className="nav-links-desktop">
        {links.map(({ id, label }) => (
          <li key={id}>
            <button
              id={`nav-${id}`}
              className={`nav-link ${activeSection === id ? 'active' : ''}`}
              onClick={() => onNav(id)}
              aria-current={activeSection === id ? 'page' : undefined}
            >{label}</button>
          </li>
        ))}
        <li>
          <MagBtn as="a" href={`mailto:${profile.contact.email}`} className="nav-badge">
            Hire Me ✦
          </MagBtn>
        </li>
      </ul>
    </nav>
  );
}


/* ─────────────────────────────────────────────────────────────────────────────
   AMBIENT MUSIC ENGINE  (Web Audio API — soft generative lo-fi ambient)
   Plays arpeggiated melodies over evolving pad chords with delay/reverb.
   No external audio files required.
───────────────────────────────────────────────────────────────────────────── */
let _audioCtx   = null;
let _musicState = null;   // { master, arpInterval, padOscs, lfo, delay, ... }

/* ── Note helpers ── */
const NOTE = (name, octave) => {
  const SEMI = { C:0,Cs:1,D:2,Ds:3,E:4,F:5,Fs:6,G:7,Gs:8,A:9,As:10,B:11 };
  return 440 * Math.pow(2, (SEMI[name] - 9) / 12 + (octave - 4));
};

/* Four-chord loop: Cmaj7 → Am9 → Fmaj7 → Gsus4  (dreamy & soft) */
const PROGRESSION = [
  [NOTE('C',4), NOTE('E',4), NOTE('G',4), NOTE('B',4), NOTE('D',5)],   // Cmaj9
  [NOTE('A',3), NOTE('C',4), NOTE('E',4), NOTE('G',4), NOTE('B',4)],   // Am9
  [NOTE('F',3), NOTE('A',3), NOTE('C',4), NOTE('E',4), NOTE('G',4)],   // Fmaj9
  [NOTE('G',3), NOTE('B',3), NOTE('D',4), NOTE('G',4), NOTE('A',4)],   // G add9
];

/* Arpeggio note pattern — indices into the current chord */
const ARP_PATTERN = [0, 2, 1, 4, 3, 2, 4, 1];

function startMusic() {
  if (_musicState) return;
  _audioCtx = _audioCtx ?? new (window.AudioContext || window.webkitAudioContext)();
  const ctx = _audioCtx;
  if (ctx.state === 'suspended') ctx.resume();

  /* ── Master output with fade-in ── */
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 2.5);
  master.connect(ctx.destination);

  /* ── Stereo delay (ping-pong-ish) for spaciousness ── */
  const delay = ctx.createDelay(1.0);
  delay.delayTime.value = 0.42;
  const delayGain = ctx.createGain();
  delayGain.gain.value = 0.35;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 2200;
  delay.connect(delayFilter);
  delayFilter.connect(delayGain);
  delayGain.connect(master);
  delayGain.connect(delay); // feedback loop

  /* ── Pad layer: soft sustained chord tones ── */
  const padGain = ctx.createGain();
  padGain.gain.value = 0.06;
  padGain.connect(master);
  padGain.connect(delay);

  let padOscs = [];
  let chordIdx = 0;

  function setPadChord(chord) {
    // Fade out old pad
    padOscs.forEach(({ o, g }) => {
      g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
      setTimeout(() => { try { o.stop(); } catch(_e) {} }, 1400);
    });
    padOscs = [];
    // Start new pad voices — one octave lower, sine for softness
    chord.forEach(freq => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const f = ctx.createBiquadFilter();
      o.type = 'sine';
      o.frequency.value = freq / 2 + (Math.random() - 0.5) * 0.8;
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.08 + Math.random() * 0.04, ctx.currentTime + 1.5);
      f.type = 'lowpass';
      f.frequency.value = 1400;
      o.connect(f);
      f.connect(g);
      g.connect(padGain);
      o.start();
      padOscs.push({ o, g });
    });
  }

  /* ── Arpeggiator: plays notes one at a time with soft attack/release ── */
  const arpGain = ctx.createGain();
  arpGain.gain.value = 0.22;
  arpGain.connect(master);
  arpGain.connect(delay);  // feed into delay for echoes

  let arpStep = 0;
  let chord   = PROGRESSION[0];
  setPadChord(chord);

  const BPM        = 72;
  const stepMs     = (60 / BPM) * 1000 / 2;   // eighth notes

  function playArpNote() {
    const noteIdx = ARP_PATTERN[arpStep % ARP_PATTERN.length];
    const freq    = chord[noteIdx % chord.length];

    // Randomly octave-shift some notes up for sparkle
    const octaveShift = Math.random() > 0.7 ? 2 : 1;
    const finalFreq   = freq * octaveShift;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const flt = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.value = finalFreq;
    flt.type = 'lowpass';
    flt.frequency.value = 2600 + Math.random() * 600;

    // Soft envelope: gentle attack, longer release
    const now = ctx.currentTime;
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.07, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    osc.connect(flt);
    flt.connect(env);
    env.connect(arpGain);
    osc.start(now);
    osc.stop(now + 1.0);

    arpStep++;

    // Advance chord every 2 bars (16 eighth notes)
    if (arpStep % 16 === 0) {
      chordIdx = (chordIdx + 1) % PROGRESSION.length;
      chord    = PROGRESSION[chordIdx];
      setPadChord(chord);
    }
  }

  const arpInterval = setInterval(playArpNote, stepMs);
  // Play first note immediately
  playArpNote();

  /* ── LFO for subtle master volume sway ── */
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.12;
  lfoGain.gain.value  = 0.03;
  lfo.connect(lfoGain);
  lfoGain.connect(master.gain);
  lfo.start();

  _musicState = { master, arpInterval, padOscs, padGain, arpGain, lfo, delay, delayGain };
}

function stopMusic() {
  if (!_musicState || !_audioCtx) return;
  const ctx = _audioCtx;

  // Stop arpeggiator
  clearInterval(_musicState.arpInterval);

  // Fade out master
  _musicState.master.gain.setValueAtTime(_musicState.master.gain.value, ctx.currentTime);
  _musicState.master.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.0);

  setTimeout(() => {
    _musicState?.padOscs?.forEach(({ o }) => { try { o.stop(); } catch(_e) {} });
    try { _musicState?.lfo?.stop(); } catch(_e) {}
    // Disconnect delay feedback to prevent lingering sound
    try { _musicState?.delayGain?.disconnect(); } catch(_e) {}
    _musicState = null;
  }, 2200);
}

function AmbientAudio({ on, onToggle }) {
  return (
    <button
      className={`ambient-fab ${on ? 'ambient-on' : ''}`}
      onClick={onToggle}
      title={on ? 'Mute ambient music' : 'Play ambient music'}
      aria-pressed={on}
      aria-label={on ? 'Mute ambient music' : 'Play ambient music'}
    >
      <span className="ambient-fab-icon">{on ? '🎵' : '🎵'}</span>
      <span className="ambient-fab-ring" />
      {on && <span className="ambient-fab-pulse" />}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   SCROLL PROGRESS BAR
───────────────────────────────────────────────────────────────────────────── */
function ProgressBar({ scrollProgress }) {
  return (
    <div className="progress-bar-track" aria-hidden>
      <div className="progress-bar-fill" style={{ height: `${scrollProgress * 100}%` }} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   HERO
───────────────────────────────────────────────────────────────────────────── */
function HeroSection({ isActive, onExplore }) {
  const roles   = ['3D Web Engineer', 'React Developer', 'Creative Coder', 'WebGL Specialist'];
  const role    = useTypewriter(roles, { speed: 70, pause: 2200 });
  const ref     = useRef(null);
  const animated = useRef(false);

  useEffect(() => {
    if (!isActive || !ref.current || animated.current) return;
    animated.current = true;
    const els = ref.current.querySelectorAll('.ha');
    gsap.fromTo(els,
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, stagger: 0.1, delay: 0.2, ease: 'power3.out' }
    );
  }, [isActive]);

  return (
    <SectionPanel id="hero" isActive={isActive} className="hero-panel">
      <div className="hero-grid" aria-hidden />
      <div ref={ref} className="hero-content">
        <div className="hero-tag ha">
          {role}<span className="hero-cursor" aria-hidden />
        </div>
        {/* ── Full name plate ── */}
        <div className="hero-name ha">
          <span className="hero-name-first">Ashish</span>
          <span className="hero-name-last"> Choudhary</span>
        </div>
        <h1 className="hero-title ha" id="hero-title">
          Building <span className="gradient-text">immersive</span><br />
          digital worlds.
        </h1>
        <div className="hero-stats ha">
          {[
            [3,   '+',   'Years Exp.'],
            [15,  '+',   'Projects'],
            [60,  'fps', 'Target'],
            [100, '%',   'Passion'],
          ].map(([n, s, label], i) => (
            <div key={i} className="hero-stat">
              <span className="hero-stat-num"><Counter end={n} suffix={s} active={isActive} /></span>
              <span className="hero-stat-label">{label}</span>
            </div>
          ))}
        </div>
        <p className="hero-sub ha">{profile.title}</p>
        <div className="hero-actions ha">
          <MagBtn className="hero-btn" onClick={onExplore}>
            Explore Work <span className="btn-arrow" aria-hidden>↓</span>
          </MagBtn>
          <MagBtn as="a" href={profile.contact.github} target="_blank" rel="noopener noreferrer" className="hero-btn-ghost">
            ⌥ GitHub
          </MagBtn>
          <MagBtn as="a" href="/resume.pdf" download className="hero-btn-ghost">
            ↓ Résumé
          </MagBtn>
        </div>
      </div>
      <div className="scroll-hint" aria-hidden>
        <span className="scroll-mouse"><span className="scroll-mouse-wheel" /></span>
        <small>Scroll</small>
      </div>
    </SectionPanel>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ABOUT
───────────────────────────────────────────────────────────────────────────── */
function AboutSection({ isActive }) {
  const ref      = useRef(null);
  const animated = useRef(false);

  useEffect(() => {
    if (!isActive || !ref.current || animated.current) return;
    animated.current = true;
    // Stagger headings
    gsap.fromTo(ref.current.querySelectorAll('.aa'),
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.09, delay: 0.15, ease: 'power2.out' }
    );
    // Skill bars
    gsap.fromTo(ref.current.querySelectorAll('.skill-bar-fill'),
      { scaleX: 0 },
      { scaleX: 1, duration: 1.2, stagger: 0.06, delay: 0.3, ease: 'power2.out' }
    );
    // Achievements
    gsap.fromTo(ref.current.querySelectorAll('.ach'),
      { x: -24, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.5, stagger: 0.08, delay: 0.4, ease: 'power2.out' }
    );
  }, [isActive]);

  return (
    <SectionPanel id="about" isActive={isActive} className="about-panel">
      <div ref={ref} className="panel-inner about-inner">
        <span className="section-tag aa">About me</span>
        <h2 className="section-title aa" id="about-title">
          Bridging <span className="gradient-text">Engineering</span> &amp; Design
        </h2>
        <p className="about-bio aa">{profile.about}</p>

        <div className="skills-grid aa">
          {profile.skills.map(({ name, level }) => (
            <div key={name} className="skill-item">
              <div className="skill-header">
                <span className="skill-name">{name}</span>
                <span className="skill-pct">{level}%</span>
              </div>
              <div className="skill-bar-bg" role="progressbar" aria-valuenow={level} aria-valuemin={0} aria-valuemax={100}>
                <div className="skill-bar-fill" style={{ width: `${level}%` }} />
              </div>
            </div>
          ))}
        </div>

        <ul className="achievements-list">
          {profile.achievements.map((a, i) => (
            <li key={i} className="ach">
              <span className="ach-icon" aria-hidden>✦</span>{a}
            </li>
          ))}
        </ul>
      </div>
    </SectionPanel>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   PROJECTS
───────────────────────────────────────────────────────────────────────────── */
function ProjectsSection({ isActive, focusedProject, onFocus }) {
  const gridRef  = useRef(null);
  const animated = useRef(false);
  const [filter, setFilter] = useState('All');

  const tags = useMemo(() => {
    const s = new Set(['All']);
    projects.forEach(p => p.tech.slice(0, 2).forEach(t => s.add(t)));
    return [...s].slice(0, 7);
  }, []);

  const shown = filter === 'All' ? projects : projects.filter(p => p.tech.includes(filter));

  useEffect(() => {
    if (!isActive || !gridRef.current || animated.current) return;
    animated.current = true;
    gsap.fromTo(gridRef.current.querySelectorAll('.project-card'),
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, stagger: 0.13, delay: 0.2, ease: 'power2.out' }
    );
  }, [isActive]);

  // Reset animation when filter changes
  useEffect(() => { animated.current = false; }, [filter]);

  const tilt = (e, card) => {
    const r = card.getBoundingClientRect();
    gsap.to(card, {
      rotateY: ((e.clientX - r.left) / r.width  - 0.5) * 16,
      rotateX: -((e.clientY - r.top)  / r.height - 0.5) * 10,
      duration: 0.4, ease: 'power2.out', transformPerspective: 800,
    });
  };
  const resetTilt = (card) => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'elastic.out(1,0.5)' });

  return (
    <SectionPanel id="projects" isActive={isActive} className="projects-panel">
      <div className="panel-inner projects-inner">
        <span className="section-tag">Selected work</span>
        <h2 className="section-title" id="projects-title">
          Projects &amp; <span className="gradient-text">Experiments</span>
        </h2>

        <div className="filter-row" role="group" aria-label="Filter by technology">
          {tags.map(t => (
            <button key={t} className={`filter-tag ${filter === t ? 'active' : ''}`} onClick={() => setFilter(t)}>
              {t}
            </button>
          ))}
        </div>

        <div ref={gridRef} className="projects-grid">
          {shown.map((p, idx) => (
            <article
              key={p.id}
              id={`proj-${p.id}`}
              className={`project-card ${focusedProject === p.id ? 'focused' : ''}`}
              onMouseMove={e => tilt(e, e.currentTarget)}
              onMouseLeave={e => resetTilt(e.currentTarget)}
              onClick={() => onFocus(p.id)}
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && onFocus(p.id)}
            >
              <div className="card-accent-bar" style={{ background: `linear-gradient(90deg,${p.accent},transparent)` }} />
              <div className="card-glow" style={{ background: p.accent }} />
              <div className="card-body">
                <div className="card-top">
                  <span className="proj-num mono">0{idx + 1}</span>
                  <span className="proj-dot" style={{ background: p.accent, boxShadow: `0 0 8px ${p.accent}` }} />
                </div>
                <h3 className="proj-title">{p.title}</h3>
                <p  className="proj-desc">{p.description}</p>
                <div className="tech-row">
                  {p.tech.map(t => (
                    <span key={t} className="tech-chip"
                      style={{ color: p.accent, borderColor: `${p.accent}55`, background: `${p.accent}14` }}>
                      {t}
                    </span>
                  ))}
                </div>
                <a href={p.link} target="_blank" rel="noopener noreferrer"
                  className="card-link" onClick={e => e.stopPropagation()}>
                  View project →
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </SectionPanel>
  );
}

/* ───────────────────────────────────────────────────────────────────────────────
   CONFETTI BURST (canvas overlay, physics-based, no libs)
─────────────────────────────────────────────────────────────────────────────── */
const CONFETTI_COLS = ['#6366f1','#a855f7','#ec4899','#06b6d4','#4ade80','#fbbf24','#f472b6','#818cf8'];

function confettiBurst(originX, originY) {
  const canvas = document.createElement('canvas');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '9999',
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const particles = Array.from({ length: 65 }, () => ({
    x:     originX,
    y:     originY,
    vx:    (Math.random() - 0.5) * 11,
    vy:    (Math.random() - 0.6) * 11,
    color: CONFETTI_COLS[Math.floor(Math.random() * CONFETTI_COLS.length)],
    w:     4  + Math.random() * 7,
    h:     5  + Math.random() * 5,
    rot:   Math.random() * Math.PI * 2,
    rotV:  (Math.random() - 0.5) * 0.25,
    life:  1,
    decay: 0.013 + Math.random() * 0.012,
  }));

  let rafId;
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let anyAlive = false;
    for (const p of particles) {
      if (p.life <= 0) continue;
      anyAlive = true;
      p.x   += p.vx;  p.y   += p.vy;
      p.vy  += 0.28;  // gravity
      p.rot += p.rotV;
      p.life -= p.decay;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (anyAlive) rafId = requestAnimationFrame(draw);
    else { cancelAnimationFrame(rafId); canvas.remove(); }
  };
  rafId = requestAnimationFrame(draw);
}

/* ─────────────────────────────────────────────────────────────────────────────
   CONTACT
───────────────────────────────────────────────────────────────────────────── */
function ContactSection({ isActive }) {
  const ref      = useRef(null);
  const animated = useRef(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isActive || !ref.current || animated.current) return;
    animated.current = true;
    gsap.fromTo(ref.current.querySelectorAll('.ca'),
      { y: 22, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, stagger: 0.11, delay: 0.15, ease: 'power2.out' }
    );
  }, [isActive]);

  const copy = (e) => {
    // Confetti from button position
    const r = e.currentTarget.getBoundingClientRect();
    confettiBurst(r.left + r.width / 2, r.top + r.height / 2);
    navigator.clipboard?.writeText(profile.contact.email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  };

  return (
    <SectionPanel id="contact" isActive={isActive} className="contact-panel">
      <div ref={ref} className="contact-inner">
        <span className="section-tag ca">Get in touch</span>
        <h2 className="section-title ca" id="contact-title">
          Let's Build <span className="gradient-text">Together</span>
        </h2>

        <span className="avail-badge ca">
          <span className="avail-dot" /> Open to opportunities
        </span>

        <p className="contact-sub ca">
          Open to exciting roles, collaborations, and creative projects.
          Whether it's a full-stack position or a creative side-project — let's talk.
        </p>

        <div className="email-row ca">
          <a href={`mailto:${profile.contact.email}`} className="email-link">{profile.contact.email}</a>
          <button className="copy-btn" onClick={copy} title="Copy email address">
            {copied ? '🎉 Copied!' : '⎘ Copy'}
          </button>
        </div>

        <div className="contact-socials ca">
          <MagBtn as="a" href={profile.contact.github}   target="_blank" rel="noopener noreferrer" className="social-btn" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); confettiBurst(r.left + r.width / 2, r.top + r.height / 2); }}>⌥ GitHub</MagBtn>
          <MagBtn as="a" href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer" className="social-btn" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); confettiBurst(r.left + r.width / 2, r.top + r.height / 2); }}>in LinkedIn</MagBtn>
          <MagBtn as="a" href="/resume.pdf" download className="social-btn social-resume" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); confettiBurst(r.left + r.width / 2, r.top + r.height / 2); }}>↓ Résumé</MagBtn>
        </div>

        <div className="tech-used ca">
          {['React', 'Three.js', 'GSAP', 'Vite', 'Vanilla CSS'].map(t => (
            <span key={t} className="tech-used-chip">{t}</span>
          ))}
        </div>

        <footer className="site-footer ca">
          <small>© {new Date().getFullYear()} {profile.name} — Crafted with React Three Fiber, GSAP &amp; Vanilla CSS</small>
        </footer>
      </div>
    </SectionPanel>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   GYRO PROMPT  (iOS only)
───────────────────────────────────────────────────────────────────────────── */
function GyroPrompt() {
  return (
    <button className="gyro-prompt" onClick={() => window.__requestGyro?.()}>
      📡 Enable 3D Tilt
    </button>
  );
}

/* ───────────────────────────────────────────────────────────────────────────────
   KEYBOARD SHORTCUTS HINT (desktop, auto-hides after 6s)
─────────────────────────────────────────────────────────────────────────────── */
const KEY_LABELS = [['1','Home'],['2','About'],['3','Work'],['4','Contact']];

function KeyHint() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(t);
  }, []);
  if (!visible || window.innerWidth <= 768) return null;
  return (
    <div className="key-hint" aria-label="Keyboard shortcuts">
      <span className="key-hint-label">Shortcuts</span>
      {KEY_LABELS.map(([k, label]) => (
        <span key={k} className="key-hint-item">
          <kbd className="key-hint-key">{k}</kbd>
          <span className="key-hint-name">{label}</span>
        </span>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   ROOT OVERLAY
───────────────────────────────────────────────────────────────────────────── */
export default function Overlay({ onScrollTo, isMobile, gyroEnabled }) {
  const { activeSection, setActiveSection, scrollProgress, focusedProject, focusProject } = useAppContext();

  /* ── Shared ambient-music state ── */
  const [audioOn, setAudioOn] = useState(false);
  const handleAudioToggle = useCallback(() => {
    if (audioOn) { stopMusic(); setAudioOn(false); }
    else         { startMusic(); setAudioOn(true); }
  }, [audioOn]);

  const showGyroPrompt = isMobile &&
    typeof DeviceOrientationEvent?.requestPermission === 'function' &&
    !gyroEnabled;

  const handleNav = useCallback((section) => {
    setActiveSection(section);
    onScrollTo?.(section);
  }, [setActiveSection, onScrollTo]);

  return (
    <div className="overlay-root" role="main">
      <CustomCursor />

      {/* Persistent chrome */}
      <Nav         activeSection={activeSection} onNav={handleNav} />
      <MobileNav   activeSection={activeSection} onNav={handleNav} />
      <SectionDots activeSection={activeSection} onNav={handleNav} />
      <ProgressBar scrollProgress={scrollProgress} />
      {showGyroPrompt && <GyroPrompt />}
      <KeyHint />
      <AmbientAudio on={audioOn} onToggle={handleAudioToggle} />

      {/* Section panels */}
      <HeroSection
        isActive={activeSection === SECTIONS.HERO}
        onExplore={() => handleNav(SECTIONS.ABOUT)}
      />
      <AboutSection
        isActive={activeSection === SECTIONS.ABOUT}
      />
      <ProjectsSection
        isActive={activeSection === SECTIONS.PROJECTS}
        focusedProject={focusedProject}
        onFocus={focusProject}
      />
      <ContactSection
        isActive={activeSection === SECTIONS.CONTACT}
      />
    </div>
  );
}
