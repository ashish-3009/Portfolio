import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sphere, Torus, Stars, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

import Lighting       from './Lighting';
import CameraRig      from './CameraRig';
import PostProcessing from './PostProcessing';
import { useAppContext, SECTIONS } from '../../store/AppContext';
import { projects } from '../../data/projects';

/* ─── Section thresholds (must match App.jsx progressToSection) ─────────────── */
function scrollToSection(t) {
  if (t < 0.22) return SECTIONS.HERO;
  if (t < 0.50) return SECTIONS.ABOUT;
  if (t < 0.78) return SECTIONS.PROJECTS;
  return SECTIONS.CONTACT;
}

/* ─── Dark starfield atmosphere (replaces loud nebula shader) ──────────────── */
function AtmosphereGlow() {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x07050f),
    side: THREE.BackSide,
    depthWrite: false,
  }), []);
  return (
    <mesh scale={110}>
      <sphereGeometry args={[1, 12, 12]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

/* ─── Subtle nebula glow puffs (point-light halos, not shader) ─────────────── */
function NebulaPuffs() {
  const ref = useRef();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = [];
    for (let i = 0; i < 60; i++) {
      pos.push(
        (Math.random() - 0.5) * 28,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 8 - 4,
      );
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.006;
  });

  return (
    <points ref={ref}>
      <primitive object={geo} attach="geometry" />
      <pointsMaterial
        size={1.8} color="#5244a0" transparent opacity={0.18}
        sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ─── Dual particle field ────────────────────────────────────────────────────── */
function ParticleField({ count = 260 }) {
  const ref1 = useRef(), ref2 = useRef();
  const [pos1, col1, pos2] = useMemo(() => {
    const a = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const b = new Float32Array(Math.floor(count * 0.5) * 3);
    for (let i = 0; i < count; i++) {
      a[i*3]   = (Math.random() - 0.5) * 32;
      a[i*3+1] = (Math.random() - 0.5) * 18;
      a[i*3+2] = (Math.random() - 0.5) * 14;
      // Vary colour between indigo (#6366f1) and soft white
      const mix = Math.random();
      c[i*3]   = 0.39 + mix * 0.61;
      c[i*3+1] = 0.40 + mix * 0.60;
      c[i*3+2] = 0.95;
    }
    for (let i = 0; i < Math.floor(count * 0.5); i++) {
      b[i*3]   = (Math.random() - 0.5) * 20;
      b[i*3+1] = (Math.random() - 0.5) * 12;
      b[i*3+2] = (Math.random() - 0.5) * 10;
    }
    return [a, c, b];
  }, [count]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref1.current) ref1.current.rotation.y = t * 0.008;
    if (ref2.current) { ref2.current.rotation.y = -t * 0.005; ref2.current.rotation.x = t * 0.003; }
  });

  return (
    <>
      <points ref={ref1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pos1, 3]} />
          <bufferAttribute attach="attributes-color"    args={[col1, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.045} vertexColors transparent opacity={0.65} sizeAttenuation depthWrite={false} />
      </points>
      <points ref={ref2}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[pos2, 3]} /></bufferGeometry>
        <pointsMaterial size={0.065} color="#f0abfc" transparent opacity={0.28} sizeAttenuation depthWrite={false} />
      </points>
    </>
  );
}

/* ─── Canvas iris texture (painted once, reused across both eyes) ─────────── */
let _cachedIrisTex = null;
function buildIrisTexture() {
  if (_cachedIrisTex) return _cachedIrisTex;
  const S = 512, cx = 256, cy = 256, R = 256;
  const c   = document.createElement('canvas');
  c.width   = c.height = S;
  const ctx = c.getContext('2d');

  // ── Base: radial colour from centre to edge ──────────────────────────────
  const bg = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, R);
  bg.addColorStop(0.00, '#0369a1');  // bright centre
  bg.addColorStop(0.25, '#0284c7');
  bg.addColorStop(0.58, '#0891b2');  // teal mid
  bg.addColorStop(0.82, '#164e63');
  bg.addColorStop(1.00, '#0e1620');  // near-black limbus
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  // ── Iridescent sheen ring ────────────────────────────────────────────────
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const sheen = ctx.createConicalGradient?.(cx, cy, 0) ?? null;
  // Fallback: paint a semi-transparent ring to simulate iridescence
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2;
    const a2 = ((i + 0.5) / 6) * Math.PI * 2;
    const col = ['#67e8f9','#a78bfa','#93c5fd','#f9a8d4','#6ee7b7','#fde68a'][i];
    ctx.fillStyle = col.replace(')', ',0.06)').replace('rgb', 'rgba').replace('#', 'rgba(')
      + '06)'; // just use transparency
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R * 0.92, a1, a2);
    ctx.closePath();
    ctx.globalAlpha = 0.055;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();

  // ── 90 radial fibers ─────────────────────────────────────────────────────
  for (let i = 0; i < 90; i++) {
    const a   = (i / 90) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
    const r1  = R * 0.13;
    const r2  = R * (0.70 + Math.random() * 0.22);
    const alp = 0.06 + Math.random() * 0.22;
    ctx.strokeStyle = `rgba(125,211,252,${alp})`;
    ctx.lineWidth   = 0.5 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  // ── Collarette ring ───────────────────────────────────────────────────────
  ctx.strokeStyle = 'rgba(56,189,248,0.45)';
  ctx.lineWidth   = 5;
  ctx.setLineDash([7, 9]);
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.36, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  // ── Limbal ring (deep dark outer border) ─────────────────────────────────
  const lim = ctx.createRadialGradient(cx, cy, R * 0.76, cx, cy, R);
  lim.addColorStop(0, 'rgba(0,0,12,0)');
  lim.addColorStop(1, 'rgba(0,0,12,0.94)');
  ctx.fillStyle = lim;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  // ── Pupil (soft-edged gradient) ───────────────────────────────────────────
  const pu = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.29);
  pu.addColorStop(0.00, '#000000');
  pu.addColorStop(0.80, '#020308');
  pu.addColorStop(1.00, 'rgba(4,4,14,0)');
  ctx.fillStyle = pu;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.30, 0, Math.PI * 2); ctx.fill();

  // ── Specular highlights ───────────────────────────────────────────────────
  // Primary (top-left)
  const h1 = ctx.createRadialGradient(cx - R*0.19, cy - R*0.19, 0, cx - R*0.19, cy - R*0.19, R*0.14);
  h1.addColorStop(0, 'rgba(255,255,255,0.94)');
  h1.addColorStop(0.55, 'rgba(255,255,255,0.28)');
  h1.addColorStop(1,    'rgba(255,255,255,0)');
  ctx.fillStyle = h1;
  ctx.beginPath(); ctx.arc(cx - R*0.19, cy - R*0.19, R*0.14, 0, Math.PI * 2); ctx.fill();
  // Secondary (bottom-right, softer)
  const h2 = ctx.createRadialGradient(cx + R*0.11, cy + R*0.14, 0, cx + R*0.11, cy + R*0.14, R*0.09);
  h2.addColorStop(0, 'rgba(255,255,255,0.48)');
  h2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h2;
  ctx.beginPath(); ctx.arc(cx + R*0.11, cy + R*0.14, R*0.09, 0, Math.PI * 2); ctx.fill();

  _cachedIrisTex = new THREE.CanvasTexture(c);
  return _cachedIrisTex;
}

/* ─── Eye component (one eyeball) ───────────────────────────────────────── */
function Eye({ x, pointerRef, blinkRef }) {
  const trackRef   = useRef();  // iris+cornea: rotates to follow cursor
  const lidPivRef  = useRef();  // upper eyelid group pivoting at top of eye
  const lidVal     = useRef(0); // 0 = open, 1 = closed
  const irisTex    = useMemo(() => buildIrisTexture(), []);

  const EYE_R = 0.215;
  const TOP_Y = EYE_R * 1.02;    // y of top edge of sphere
  const LID_H = TOP_Y * 2 + 0.02; // height of lid when fully covering eye

  // 11 eyelashes evenly spread across the upper arc
  const lashes = useMemo(() => Array.from({ length: 11 }, (_, i) => {
    const t  = (i / 10) - 0.5;
    const a  = t * Math.PI * 0.82;
    const ex = Math.sin(a) * EYE_R * 0.96;
    const ey = Math.abs(Math.cos(a)) * EYE_R * 0.42 + TOP_Y * 0.62;
    return { ex, ey, rz: -a * 0.52, len: 0.095 + Math.abs(Math.cos(a * 0.8)) * 0.038 };
  }), [EYE_R, TOP_Y]);

  useFrame((_, delta) => {
    const ptr = pointerRef?.current ?? { x: 0, y: 0 };

    // Iris tracks cursor — smooth lerp, max ±14°
    if (trackRef.current) {
      trackRef.current.rotation.y = THREE.MathUtils.lerp(
        trackRef.current.rotation.y, ptr.x * 0.22, 0.09
      );
      trackRef.current.rotation.x = THREE.MathUtils.lerp(
        trackRef.current.rotation.x, -ptr.y * 0.17, 0.09
      );
    }

    // Lid: close fast (speed 22), open slower (speed 11) — natural feel
    const closing = blinkRef.current;
    lidVal.current = THREE.MathUtils.lerp(
      lidVal.current, closing ? 1 : 0,
      Math.min(1, delta * (closing ? 22 : 11))
    );
    // Scale pivot group from top: 0.008 = invisible sliver, 1 = full lid
    if (lidPivRef.current) {
      lidPivRef.current.scale.y = Math.max(0.008, lidVal.current);
    }
  });

  return (
    <group position={[x, 0.17, 1.08]}>

      {/* ── Sclera (eye white) ────────────────────────────────────────── */}
      <mesh>
        <sphereGeometry args={[EYE_R, 32, 32]} />
        <meshStandardMaterial color="#f0f0ff" roughness={0.14} metalness={0.01}
          emissive="#ffffff" emissiveIntensity={0.04} />
      </mesh>

      {/* ── Iris + cornea — rotates to look at cursor ─────────────────── */}
      <group ref={trackRef}>
        {/* Iris disc with canvas texture */}
        <mesh position={[0, 0, EYE_R * 0.88]}>
          <circleGeometry args={[0.130, 48]} />
          <meshStandardMaterial
            map={irisTex}
            roughness={0.04} metalness={0.0}
            emissive="#22d3ee" emissiveIntensity={0.22}
          />
        </mesh>
        {/* Cornea — slight transparent dome for wet-glass sheen */}
        <mesh position={[0, 0, EYE_R * 0.66]}>
          <sphereGeometry args={[0.148, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.38]} />
          <meshStandardMaterial
            color="#cce8ff" transparent opacity={0.07}
            roughness={0.0} metalness={0.0} depthWrite={false}
          />
        </mesh>
      </group>

      {/* ── Lower eyelid — thin static crescent below ─────────────────── */}
      <mesh position={[0, -TOP_Y * 0.90, EYE_R * 0.74]} rotation={[0.28, 0, 0]}>
        <boxGeometry args={[EYE_R * 2.05, 0.065, 0.08]} />
        <meshStandardMaterial color="#4c4fe0" roughness={0.55} />
      </mesh>

      {/* ── Upper eyelid (pivot at TOP_Y, scales downward to close eye) ─── */}
      {/*    Group origin = top of eye; lid mesh hangs below by -LID_H/2    */}
      <group ref={lidPivRef} position={[0, TOP_Y, 0.17]} scale={[1, 0.008, 1]}>
        {/* Outer lid surface */}
        <mesh position={[0, -(LID_H / 2), 0]}>
          <boxGeometry args={[EYE_R * 2.14, LID_H, 0.12]} />
          <meshStandardMaterial
            color="#4c50dd" roughness={0.42}
            emissive="#3730a3" emissiveIntensity={0.16}
          />
        </mesh>
        {/* Inner lid — slightly darker crease visible on close-up */}
        <mesh position={[0, -(LID_H / 2), -0.04]}>
          <boxGeometry args={[EYE_R * 2.05, LID_H, 0.06]} />
          <meshStandardMaterial color="#23228a" roughness={0.6} />
        </mesh>
      </group>

      {/* ── Eyelashes (11 tapered cylinders along upper arc) ──────────── */}
      {lashes.map((l, i) => (
        <mesh key={i} position={[l.ex, l.ey, 0.24]} rotation={[-0.52, 0, l.rz]}>
          <cylinderGeometry args={[0.0065, 0.0015, l.len, 4]} />
          <meshBasicMaterial color="#101025" />
        </mesh>
      ))}

    </group>
  );
}

/* ─── Eyebrow — curved brow above each eye, reacts to cursor + blink ─────── */
function Eyebrow({ x, pointerRef, blinkRef }) {
  const browRef  = useRef();
  const restY    = 0.52;          // resting height above eye centre
  const restRotZ = x < 0 ? 0.22 : -0.22; // slight inward angle at rest

  useFrame((_, delta) => {
    if (!browRef.current) return;
    const ptr     = pointerRef?.current ?? { x: 0, y: 0 };
    const blinking = blinkRef.current;

    // Rise on blink (surprised look), settle back
    const targetY   = restY + (blinking ? 0.18 : 0) + ptr.y * 0.05;
    // Tilt: brow furrows toward the side the cursor is on
    const targetRotZ = restRotZ + ptr.x * (x < 0 ? 0.14 : -0.14);

    browRef.current.position.y = THREE.MathUtils.lerp(
      browRef.current.position.y, targetY, delta * 9
    );
    browRef.current.rotation.z = THREE.MathUtils.lerp(
      browRef.current.rotation.z, targetRotZ, delta * 8
    );
  });

  return (
    <mesh
      ref={browRef}
      position={[x, restY, 1.12]}
      rotation={[0, 0, restRotZ]}
    >
      {/* Tapered bar: thicker in middle, thinner at ends */}
      <capsuleGeometry args={[0.028, 0.28, 4, 8]} />
      <meshStandardMaterial
        color="#23228f"
        roughness={0.38}
        emissive="#3730a3"
        emissiveIntensity={0.26}
      />
    </mesh>
  );
}

/* ─── Section colour palette for reactive orb ───────────────────────────── */
const ORB_SECTION_COLS = [
  { col: new THREE.Color('#5457e8'), em: new THREE.Color('#3730a3') }, // Hero   — indigo
  { col: new THREE.Color('#c026d3'), em: new THREE.Color('#831843') }, // About  — fuchsia/rose
  { col: new THREE.Color('#0891b2'), em: new THREE.Color('#164e63') }, // Projects — cyan
  { col: new THREE.Color('#16a34a'), em: new THREE.Color('#14532d') }, // Contact — emerald
];
const _tmpCol = new THREE.Color();
const _tmpEm  = new THREE.Color();

function sectionPalette(scroll) {
  const t = scroll * 3;           // 0-3 range covering 4 stops
  const lo = Math.floor(t);       // lower palette index
  const hi = Math.min(lo + 1, 3);
  const f  = t - lo;
  _tmpCol.copy(ORB_SECTION_COLS[lo].col).lerp(ORB_SECTION_COLS[hi].col, f);
  _tmpEm .copy(ORB_SECTION_COLS[lo].em ).lerp(ORB_SECTION_COLS[hi].em,  f);
  return { col: _tmpCol, em: _tmpEm };
}

/* ─── Neon orbit rings around the orb ───────────────────────────────────── */
function NeonOrbRings({ scrollRef }) {
  const r1 = useRef(), r2 = useRef(), r3 = useRef();
  const m1 = useRef(), m2 = useRef(), m3 = useRef();

  useFrame(({ clock }, delta) => {
    const t   = clock.getElapsedTime();
    const pal = sectionPalette(scrollRef?.current ?? 0);

    if (r1.current) {
      r1.current.rotation.x = t * 0.38;
      r1.current.rotation.y = t * 0.22;
    }
    if (r2.current) {
      r2.current.rotation.y = -t * 0.28;
      r2.current.rotation.z = t * 0.18;
    }
    if (r3.current) {
      r3.current.rotation.z = t * 0.20;
      r3.current.rotation.x = -t * 0.14;
    }
    // Tint all rings toward the section colour
    const alpha = delta * 2.5;
    if (m1.current) { m1.current.emissive.lerp(pal.col, alpha); m1.current.color.lerp(pal.col, alpha); }
    if (m3.current) { m3.current.emissive.lerp(pal.em,  alpha); m3.current.color.lerp(pal.em,  alpha); }
  });

  return (
    <group>
      {/* Main spinning ring — indigo primary */}
      <Torus ref={r1} args={[2.05, 0.022, 12, 80]}>
        <meshStandardMaterial ref={m1}
          color="#6366f1" emissive="#6366f1" emissiveIntensity={1.4}
          transparent opacity={0.40} depthWrite={false} />
      </Torus>
      {/* Counter-spinning ring — pink accent */}
      <Torus ref={r2} args={[2.55, 0.014, 10, 80]}>
        <meshStandardMaterial ref={m2}
          color="#ec4899" emissive="#ec4899" emissiveIntensity={1.1}
          transparent opacity={0.25} depthWrite={false} />
      </Torus>
      {/* Inner fast ring — cyan */}
      <Torus ref={r3} args={[1.70, 0.012, 8, 64]}>
        <meshStandardMaterial ref={m3}
          color="#06b6d4" emissive="#06b6d4" emissiveIntensity={1.0}
          transparent opacity={0.22} depthWrite={false} />
      </Torus>
    </group>
  );
}

/* ─── Hero Orb (section-reactive colour + orbit rings) ─────────────────── */
function HeroOrb({ pointerRef, scrollRef }) {
  const groupRef   = useRef();
  const meshRef    = useRef();
  const matRef     = useRef();   // ref to MeshDistortMaterial for colour lerp
  const blinkRef   = useRef(false);
  const blinkTimer = useRef(3.2 + Math.random() * 2.2);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.x = t * 0.09;
      meshRef.current.rotation.y = t * 0.14;
    }
    if (groupRef.current && pointerRef?.current) {
      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x, pointerRef.current.x * 0.35, 0.06
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y, pointerRef.current.y * 0.25, 0.06
      );
    }
    // ── Reactive orb colour: lerp toward section palette ────────────────
    if (matRef.current) {
      const pal = sectionPalette(scrollRef?.current ?? 0);
      matRef.current.color  .lerp(pal.col, delta * 1.8);
      matRef.current.emissive.lerp(pal.em,  delta * 1.8);
    }
    // Blink scheduler
    blinkTimer.current -= delta;
    if (blinkTimer.current <= 0 && !blinkRef.current) {
      blinkRef.current = true;
      setTimeout(() => { blinkRef.current = false; }, 255);
      blinkTimer.current = 3.5 + Math.random() * 3.8;
    }
  });

  return (
    <group ref={groupRef}>
      {/* ── Orb body — inside the Float so it bobs; eyes share same Float ── */}
      <Float speed={1.4} rotationIntensity={0.0} floatIntensity={0.72}>
        {/* Distorted sphere — has its own inner rotation above */}
        <Sphere ref={meshRef} args={[1.35, 64, 64]}>
          <MeshDistortMaterial ref={matRef}
            color="#5457e8" distort={0.42} speed={2.5}
            roughness={0.06} metalness={0.72}
            emissive="#3730a3" emissiveIntensity={0.32}
          />
        </Sphere>
        {/* Eyes live inside the same Float → they bob up/down in sync */}
        <Eye x={-0.44} pointerRef={pointerRef} blinkRef={blinkRef} />
        <Eye x={ 0.44} pointerRef={pointerRef} blinkRef={blinkRef} />
        {/* Eyebrows — same Float, rise on blink, track cursor tilt */}
        <Eyebrow x={-0.44} pointerRef={pointerRef} blinkRef={blinkRef} />
        <Eyebrow x={ 0.44} pointerRef={pointerRef} blinkRef={blinkRef} />
      </Float>

      {/* Glow halos — outside Float, stationary */}
      <Sphere args={[1.0, 32, 32]}>
        <meshStandardMaterial color="#818cf8" emissive="#6366f1" emissiveIntensity={0.65}
          transparent opacity={0.09} depthWrite={false} />
      </Sphere>
      <Sphere args={[1.72, 24, 24]}>
        <meshStandardMaterial color="#312e81" emissive="#4338ca" emissiveIntensity={0.22}
          transparent opacity={0.055} depthWrite={false} wireframe />
      </Sphere>
      {/* Neon orbit rings — react to section colour */}
      <NeonOrbRings scrollRef={scrollRef} />
    </group>
  );
}


/* ─── About Icosahedron ──────────────────────────────────────────────────────── */
function AboutMesh({ visRef }) {
  const ref = useRef(), matRef = useRef(), wireRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref.current)     { ref.current.rotation.x = t * 0.17; ref.current.rotation.y = t * 0.24; }
    if (wireRef.current) { wireRef.current.rotation.x = -t * 0.11; wireRef.current.rotation.y = t * 0.19; }
    const a = visRef.current.about;
    if (matRef.current)  matRef.current.opacity = THREE.MathUtils.lerp(matRef.current.opacity, a, 0.055);
    if (wireRef.current) wireRef.current.material.opacity = THREE.MathUtils.lerp(wireRef.current.material.opacity, a * 0.40, 0.055);
  });

  return (
    <Float speed={1.0} floatIntensity={0.55}>
      <group position={[-2.6, 0.5, -0.5]}>
        <mesh ref={ref}>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshStandardMaterial ref={matRef} color="#ec4899" emissive="#9d174d" emissiveIntensity={0.45} roughness={0.10} metalness={0.88} transparent opacity={0} />
        </mesh>
        <mesh ref={wireRef} scale={1.14}>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshBasicMaterial color="#f472b6" wireframe transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </Float>
  );
}

/* ─── Accent Rings ───────────────────────────────────────────────────────────── */
function AccentRing({ position, color, scale = 1, speed = 1 }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() * speed;
    ref.current.rotation.x = t * 0.20;
    ref.current.rotation.z = t * 0.13;
  });
  return (
    <Float speed={0.85} floatIntensity={0.45}>
      <Torus ref={ref} args={[1, 0.030, 12, 72]} position={position} scale={scale}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.80} roughness={0.04} metalness={0.98} transparent opacity={0.72} depthWrite={false} />
      </Torus>
    </Float>
  );
}

/* ─── DNA / helix ────────────────────────────────────────────────────────────── */
function HelixOrbit() {
  const gRef = useRef();
  const pts  = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      arr.push({
        x1: Math.cos(a) * 2.4, y1: (i / 22) * 4.4 - 2.2, z1: Math.sin(a) * 2.4,
        x2:-Math.cos(a) * 2.4, y2: (i / 22) * 4.4 - 2.2, z2:-Math.sin(a) * 2.4,
      });
    }
    return arr;
  }, []);
  useFrame(({ clock }) => { if (gRef.current) gRef.current.rotation.y = clock.getElapsedTime() * 0.16; });
  return (
    <group ref={gRef} position={[4.5, 0, -3.5]}>
      {pts.map((p, i) => (
        <group key={i}>
          <mesh position={[p.x1, p.y1, p.z1]}><sphereGeometry args={[0.072, 6, 6]} /><meshBasicMaterial color="#6366f1" transparent opacity={0.6} /></mesh>
          <mesh position={[p.x2, p.y2, p.z2]}><sphereGeometry args={[0.072, 6, 6]} /><meshBasicMaterial color="#ec4899" transparent opacity={0.6} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ─── Project Spheres ────────────────────────────────────────────────────────── */
function ProjectMeshes({ focusedProject, visRef }) {
  const matRefs  = useRef([]);
  const meshRefs = useRef([]);
  const positions = [[-2.1, 0.6, -1.0], [0.1, -0.3, -0.4], [2.2, 0.6, -1.0]];

  useFrame(() => {
    const vis = visRef.current.projects;
    projects.forEach((p, i) => {
      const isFocused = focusedProject === p.id;
      const mesh = meshRefs.current[i]; const mat = matRefs.current[i];
      if (!mesh || !mat) return;
      mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, isFocused ? 1.42 : 1.0, 0.08));
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, isFocused ? 0.85 : 0.20, 0.08);
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, vis, 0.055);
    });
  });

  return (
    <>
      {projects.map((p, i) => (
        <Float key={p.id} speed={0.75 + i * 0.18} floatIntensity={0.4}>
          <Sphere ref={el => { meshRefs.current[i] = el; }} args={[0.55, 48, 48]} position={positions[i]}>
            <meshStandardMaterial
              ref={el => { matRefs.current[i] = el; }}
              color={p.accent} emissive={p.accent}
              emissiveIntensity={0.20} roughness={0.10} metalness={0.88}
              transparent opacity={0} depthWrite={false}
            />
          </Sphere>
        </Float>
      ))}
    </>
  );
}

/* ─── Scene Content (uses plain scrollRef, NOT useScroll) ─────────────────── */
function SceneContent({ scrollRef, pointerRef }) {
  const { focusedProject } = useAppContext();
  const visRef = useRef({ hero: 1, about: 0, projects: 0, contact: 0 });

  useFrame(() => {
    const t = scrollRef?.current ?? 0;
    visRef.current.hero     = Math.max(0, 1 - t / 0.25);
    visRef.current.about    = t < 0.25 ? 0 : t < 0.50 ? (t - 0.25) / 0.25 : t < 0.75 ? 1 - (t - 0.50) / 0.25 : 0;
    visRef.current.projects = t < 0.50 ? 0 : t < 0.74 ? (t - 0.50) / 0.24 : t < 0.90 ? 1 - (t - 0.74) / 0.16 : 0;
    visRef.current.contact  = t < 0.78 ? 0 : Math.min(1, (t - 0.78) / 0.22);
  });

  return (
    <>
      <AtmosphereGlow />
      <NebulaPuffs />
      <Stars radius={80} depth={50} count={4500} factor={3.5} fade speed={0.4} />
      <ParticleField />
      <HeroOrb pointerRef={pointerRef} scrollRef={scrollRef} />
      <AccentRing position={[ 2.6,  1.2, -0.5]} color="#6366f1" scale={1.2} speed={1.0} />
      <AccentRing position={[-2.9, -0.8, -1.0]} color="#ec4899" scale={0.78} speed={0.7} />
      <AccentRing position={[ 0.5, -2.0, -2.0]} color="#06b6d4" scale={0.55} speed={1.3} />
      <HelixOrbit />
      <AboutMesh visRef={visRef} />
      <ProjectMeshes focusedProject={focusedProject} visRef={visRef} />
    </>
  );
}

/* ─── Experience Root ────────────────────────────────────────────────────────── */
export default function Experience({ scrollRef, pointerRef, gyroRef }) {
  return (
    <>
      <Lighting />
      <CameraRig scrollRef={scrollRef} pointerRef={pointerRef} gyroRef={gyroRef} />
      <SceneContent scrollRef={scrollRef} pointerRef={pointerRef} />
      <PostProcessing />
    </>
  );
}
