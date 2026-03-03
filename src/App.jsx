import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';

import { AppProvider, useAppContext, SECTIONS } from './store/AppContext';
import Loader     from './components/dom/Loader';
import Overlay    from './components/dom/Overlay';
import Experience from './components/canvas/Experience';

// ─── Section order & scroll targets ─────────────────────────────────────────
const SECTION_ORDER = [SECTIONS.HERO, SECTIONS.ABOUT, SECTIONS.PROJECTS, SECTIONS.CONTACT];

const SECTION_SCROLL = {
  [SECTIONS.HERO]:     0,
  [SECTIONS.ABOUT]:    0.33,
  [SECTIONS.PROJECTS]: 0.66,
  [SECTIONS.CONTACT]:  1,
};

// ─── Section thresholds: scrollProgress→section ───────────────────────────────
function progressToSection(t) {
  if (t < 0.22) return SECTIONS.HERO;
  if (t < 0.50) return SECTIONS.ABOUT;
  if (t < 0.78) return SECTIONS.PROJECTS;
  return SECTIONS.CONTACT;
}

// CSS selectors for scrollable content panels (inner scroll on mobile)
const SCROLLABLE_SELECTORS = '.panel-inner, .about-inner, .projects-inner, .contact-inner';

// ─── Inner App Shell ──────────────────────────────────────────────────────────
function AppShell() {
  const { isLoaded, setActiveSection, setScrollProgress } = useAppContext();

  // Keep a ref to the current section so keyboard handler can read it synchronously
  const activeSectionRef = useRef(SECTIONS.HERO);
  // Keep a ref to snapToSection so the scroll useEffect (set up once) can call it fresh
  const snapRef = useRef(null);

  const scrollRef  = useRef(0);           // 0 → 1, shared with Experience
  const pointerRef = useRef({ x: 0, y: 0 });
  const gyroRef    = useRef({ beta: 0, gamma: 0 });
  const isMobile   = useRef(false);
  const [gyroEnabled, setGyroEnabled] = useState(false);

  // ── detect mobile once ────────────────────────────────────────────────────
  useEffect(() => {
    isMobile.current =
      /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
      window.innerWidth <= 768;
  }, []);

  // ── Scroll via wheel + touch (drives scrollRef 0→1) ──────────────────────
  useEffect(() => {
    let velocity    = 0;
    let animating   = false;
    // Track whether the touch started inside a scrollable panel
    let touchStartY = 0;
    let touchInPanel = false;

    const DAMPING      = 0.88;
    const WHEEL_FACTOR = 0.00045;
    const TOUCH_FACTOR = 0.0025;
    const MIN_VEL      = 0.0001;

    function rafStep() {
      if (Math.abs(velocity) < MIN_VEL) {
        velocity  = 0;
        animating = false;
        return;
      }
      velocity *= DAMPING;
      scrollRef.current = Math.min(1, Math.max(0, scrollRef.current + velocity));
      const section = progressToSection(scrollRef.current);
      activeSectionRef.current = section;
      setScrollProgress(scrollRef.current);
      setActiveSection(section);
      requestAnimationFrame(rafStep);
    }

    const addVelocity = (delta) => {
      velocity += delta;
      if (!animating) { animating = true; requestAnimationFrame(rafStep); }
    };

    // ── Mouse wheel ──────────────────────────────────────────────────────────
    const onWheel = (e) => {
      e.preventDefault();
      addVelocity(e.deltaY * WHEEL_FACTOR);
    };

    // ── Touch: only drive section-scroll when NOT inside a panel ────────────
    const onTouchStart = (e) => {
      touchStartY  = e.touches[0].clientY;
      // Check if the finger landed inside a scrollable content area
      touchInPanel = !!e.target.closest(SCROLLABLE_SELECTORS);
    };
    const onTouchMove = (e) => {
      if (touchInPanel) return; // let the panel scroll natively
      e.preventDefault();
      const dy    = touchStartY - e.touches[0].clientY;
      touchStartY = e.touches[0].clientY;
      addVelocity(dy * TOUCH_FACTOR);
    };

    // ── Keyboard: snap to adjacent section / jump by number ─────────────────
    const KEY_MAP = {
      '1': SECTIONS.HERO, '2': SECTIONS.ABOUT,
      '3': SECTIONS.PROJECTS, '4': SECTIONS.CONTACT,
    };
    const onKey = (e) => {
      const curr = activeSectionRef.current;
      const idx  = SECTION_ORDER.indexOf(curr);
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        const next = SECTION_ORDER[Math.min(idx + 1, SECTION_ORDER.length - 1)];
        if (next !== curr) snapRef.current?.(next);
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        const prev = SECTION_ORDER[Math.max(idx - 1, 0)];
        if (prev !== curr) snapRef.current?.(prev);
      }
      // Number keys 1-4 jump directly to a section
      if (KEY_MAP[e.key] && KEY_MAP[e.key] !== curr) {
        e.preventDefault();
        snapRef.current?.(KEY_MAP[e.key]);
      }
    };


    window.addEventListener('wheel',      onWheel,      { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true  });
    window.addEventListener('touchmove',  onTouchMove,  { passive: false });
    window.addEventListener('keydown',    onKey);

    return () => {
      window.removeEventListener('wheel',      onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove',  onTouchMove);
      window.removeEventListener('keydown',    onKey);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setScrollProgress, setActiveSection]);

  // ── Desktop: mouse pointer ─────────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e) => {
      if (isMobile.current) return;
      pointerRef.current = {
        x:  (e.clientX / window.innerWidth  - 0.5) * 2,
        y: -(e.clientY / window.innerHeight - 0.5) * 2,
      };
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // ── Gyroscope (mobile) ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!isMobile.current) return;
    const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
    const handler = (e) => {
      gyroRef.current = {
        beta:  clamp(e.beta  ?? 0, -45, 45),
        gamma: clamp(e.gamma ?? 0, -45, 45),
      };
    };
    if (typeof DeviceOrientationEvent?.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', handler, { passive: true });
      setGyroEnabled(true);
    }
    window.__requestGyro = async () => {
      if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
        const p = await DeviceOrientationEvent.requestPermission();
        if (p === 'granted') {
          window.addEventListener('deviceorientation', handler, { passive: true });
          setGyroEnabled(true);
        }
      }
    };
    return () => window.removeEventListener('deviceorientation', handler);
  }, []);

  // ── Snap to section: animates scrollRef smoothly to the section's target ──
  // Defined here so both keyboard handler and nav clicks can call it
  const snapToSection = useCallback((section) => {
    const target = SECTION_SCROLL[section] ?? 0;
    activeSectionRef.current = section;
    setActiveSection(section);

    let frameId;
    const animate = () => {
      const diff = target - scrollRef.current;
      if (Math.abs(diff) < 0.002) {
        scrollRef.current = target;
        setScrollProgress(target);
        return;
      }
      scrollRef.current += diff * 0.09;
      setScrollProgress(scrollRef.current);
      frameId = requestAnimationFrame(animate);
    };
    cancelAnimationFrame(frameId);
    animate();
  }, [setActiveSection, setScrollProgress]);

  // Keep ref up to date every render so the keyboard handler always has the latest
  snapRef.current = snapToSection;

  // alias used by Overlay nav
  const handleScrollTo = snapToSection;

  return (
    <div id="app-root" style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* ── 3D Canvas ─────────────────────────────────────────────────────── */}
      <Canvas
        id="three-canvas"
        dpr={[1, Math.min(window.devicePixelRatio, 2)]}
        camera={{ position: [0, 0, 6], fov: 55, near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
        style={{ position: 'absolute', inset: 0, zIndex: 0 }}
        shadows={false}
      >
        <color attach="background" args={['#060608']} />
        <Suspense fallback={null}>
          <Experience scrollRef={scrollRef} pointerRef={pointerRef} gyroRef={gyroRef} />
        </Suspense>
      </Canvas>

      {/* ── DOM overlay ───────────────────────────────────────────────────── */}
      <Loader />
      {isLoaded && (
        <Overlay
          onScrollTo={handleScrollTo}
          isMobile={isMobile.current}
          gyroEnabled={gyroEnabled}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
