import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const WAYPOINTS = [
  { offset: 0.00, x:  0.0,  y:  0.0,  z: 6.0 },  // Hero
  { offset: 0.33, x: -1.2,  y:  0.5,  z: 5.0 },  // About
  { offset: 0.66, x:  1.5,  y: -0.4,  z: 4.5 },  // Projects
  { offset: 1.00, x:  0.0,  y: -1.0,  z: 5.5 },  // Contact
];

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function CameraRig({ scrollRef, pointerRef, gyroRef }) {
  const target    = useRef(new THREE.Vector3(0, 0, 6));
  const current   = useRef(new THREE.Vector3(0, 0, 6));
  const lookAt    = useRef(new THREE.Vector3(0, 0, 0));
  const lookAtCur = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(({ camera }, delta) => {
    // Read from plain JS ref — always fresh, no React re-render needed
    const t = scrollRef?.current ?? 0;

    // Find surrounding waypoints
    let from = WAYPOINTS[0];
    let to   = WAYPOINTS[WAYPOINTS.length - 1];
    for (let i = 0; i < WAYPOINTS.length - 1; i++) {
      if (t >= WAYPOINTS[i].offset && t <= WAYPOINTS[i + 1].offset) {
        from = WAYPOINTS[i];
        to   = WAYPOINTS[i + 1];
        break;
      }
    }

    const range = to.offset - from.offset;
    const local = range === 0 ? 0 : (t - from.offset) / range;
    const eased = easeInOutCubic(THREE.MathUtils.clamp(local, 0, 1));

    // Parallax source
    let px = 0, py = 0;
    if (gyroRef?.current && (gyroRef.current.beta !== 0 || gyroRef.current.gamma !== 0)) {
      px =  gyroRef.current.gamma / 45;
      py = -gyroRef.current.beta  / 45;
    } else if (pointerRef?.current) {
      px = pointerRef.current.x;
      py = pointerRef.current.y;
    }

    const PARALLAX = 0.35;
    target.current.set(
      THREE.MathUtils.lerp(from.x, to.x, eased) + px * PARALLAX,
      THREE.MathUtils.lerp(from.y, to.y, eased) + py * PARALLAX,
      THREE.MathUtils.lerp(from.z, to.z, eased),
    );

    const lf = 1 - Math.pow(0.04, delta);
    current.current.lerp(target.current, lf);
    camera.position.copy(current.current);

    lookAt.current.set(px * 0.22, py * 0.22, 0);
    lookAtCur.current.lerp(lookAt.current, lf * 0.5);
    camera.lookAt(lookAtCur.current);
  });

  return null;
}
