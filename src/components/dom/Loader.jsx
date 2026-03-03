import { useEffect, useRef } from 'react';
import { useAppContext } from '../../store/AppContext';

const RADIUS   = 54;
const CIRC     = 2 * Math.PI * RADIUS;
const RAMP_MS  = 1200; // how long the fake progress takes to fill
const MIN_MS   = 1400; // minimum visible time before fade starts
const FADE_MS  = 700;  // CSS fade duration
const MAX_MS   = 4000; // hard timeout — loader always exits

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export default function Loader() {
  const { isLoaded, setIsLoaded } = useAppContext();
  const containerRef = useRef(null);
  const ringRef      = useRef(null);
  const pctRef       = useRef(null);
  const rafRef       = useRef(null);
  const startRef     = useRef(Date.now());
  const doneRef      = useRef(false);

  useEffect(() => {
    // Hard-timeout fallback — loader always exits within MAX_MS
    const hardTimeout = setTimeout(dismiss, MAX_MS);

    // --- RAF loop: animate the ring from 0 → 100 over RAMP_MS ---------------
    function tick() {
      const elapsed = Date.now() - startRef.current;
      const t       = Math.min(1, elapsed / RAMP_MS);
      const pct     = easeOutCubic(t) * 100;

      if (ringRef.current)
        ringRef.current.style.strokeDashoffset = String(CIRC - (pct / 100) * CIRC);
      if (pctRef.current)
        pctRef.current.textContent = `${Math.floor(pct)}%`;

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        // Animation complete — wait remaining MIN_MS then fade out
        const extraWait = Math.max(0, MIN_MS - elapsed);
        setTimeout(dismiss, extraWait);
      }
    }

    function dismiss() {
      if (doneRef.current) return;
      doneRef.current = true;
      clearTimeout(hardTimeout);
      cancelAnimationFrame(rafRef.current);

      // Snap to 100%
      if (ringRef.current) ringRef.current.style.strokeDashoffset = '0';
      if (pctRef.current)  pctRef.current.textContent = '100%';

      // Fade out
      const el = containerRef.current;
      if (el) {
        el.style.transition = `opacity ${FADE_MS}ms ease, visibility ${FADE_MS}ms ease`;
        el.style.opacity    = '0';
        el.style.visibility = 'hidden';
      }

      setTimeout(() => setIsLoaded(true), FADE_MS + 60);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      clearTimeout(hardTimeout);
      cancelAnimationFrame(rafRef.current);
    };
  // runs once on mount only
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoaded) return null;

  return (
    <div
      ref={containerRef}
      className="loader-container absolute-fill"
      role="status"
      aria-label="Loading portfolio"
      aria-live="polite"
    >
      <div className="loader-inner">
        {/* Brand mark */}
        <div className="loader-brand" aria-hidden="true">
          <span className="loader-brand-letter">A</span>
          <span className="loader-brand-dot">.</span>
        </div>

        {/* Progress ring */}
        <svg className="loader-ring" width="130" height="130" viewBox="0 0 130 130" aria-hidden="true">
          <circle cx="65" cy="65" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
          <circle
            ref={ringRef}
            cx="65" cy="65" r={RADIUS}
            fill="none"
            stroke="url(#loaderGrad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC}
            style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
          />
          <defs>
            <linearGradient id="loaderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%"   stopColor="var(--indigo)" />
              <stop offset="100%" stopColor="var(--pink)" />
            </linearGradient>
          </defs>
          <text
            ref={pctRef}
            x="65" y="65"
            dominantBaseline="middle" textAnchor="middle"
            fill="white" fontSize="18"
            fontFamily="var(--ff-head)" fontWeight="700"
          >0%</text>
        </svg>

        <p className="loader-label">Initializing Experience</p>
        <div className="loader-dots" aria-hidden="true">
          <span /><span /><span />
        </div>
      </div>
    </div>
  );
}
