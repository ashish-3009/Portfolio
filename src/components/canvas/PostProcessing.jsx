import { useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

/**
 * PostProcessing — Bloom + Vignette with adaptive quality scaling.
 *
 * Disabled automatically when:
 *  - Viewport width ≤ 768px (mobile)
 *  - Device pixel-ratio < 1.5 (lower-end screen / old device)
 *  - FPS drops below 45 for more than 3 consecutive seconds
 *
 * The FPS detector runs a rolling 60-frame average to avoid flicker.
 */

const FPS_SAMPLE_SIZE   = 60;   // frames to average over
const FPS_DISABLE_BELOW = 45;   // fps threshold
const FPS_DISABLE_SECS  = 3;    // must be below threshold for this long

export default function PostProcessing() {
  const { size } = useThree();
  const [enabled, setEnabled] = useState(true);

  // FPS monitor
  const fpsBuffer    = useRef([]);
  const lowFpsTimer  = useRef(0);
  const lastFrameTs  = useRef(performance.now());
  const frameCounter = useRef(0);

  useEffect(() => {
    // Initial capability check
    const isMobile  = size.width  <= 768;
    const isLowDPR  = window.devicePixelRatio < 1.5;
    if (isMobile || isLowDPR) { setEnabled(false); return; }

    // RAF-based FPS sampling (independent of R3F's useFrame to avoid overhead)
    let rafId;
    const measure = () => {
      const now    = performance.now();
      const delta  = now - lastFrameTs.current;
      lastFrameTs.current = now;

      if (delta > 0) {
        fpsBuffer.current.push(1000 / delta);
        if (fpsBuffer.current.length > FPS_SAMPLE_SIZE) {
          fpsBuffer.current.shift();
        }
      }

      frameCounter.current++;

      // Check every FPS_SAMPLE_SIZE frames
      if (frameCounter.current % FPS_SAMPLE_SIZE === 0 && fpsBuffer.current.length >= FPS_SAMPLE_SIZE) {
        const avg = fpsBuffer.current.reduce((a, b) => a + b, 0) / fpsBuffer.current.length;
        if (avg < FPS_DISABLE_BELOW) {
          lowFpsTimer.current += (FPS_SAMPLE_SIZE / avg); // approx seconds
          if (lowFpsTimer.current >= FPS_DISABLE_SECS) {
            setEnabled(false);
            return; // stop RAF
          }
        } else {
          lowFpsTimer.current = 0; // reset on recovery
        }
      }

      rafId = requestAnimationFrame(measure);
    };

    rafId = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(rafId);
  }, [size.width]);

  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0} disableNormalPass>
      <Bloom
        intensity={1.1}
        luminanceThreshold={0.55}
        luminanceSmoothing={0.85}
        blendFunction={BlendFunction.ADD}
        mipmapBlur
        radius={0.6}
      />
      <Vignette
        offset={0.33}
        darkness={0.60}
        blendFunction={BlendFunction.NORMAL}
      />
    </EffectComposer>
  );
}
