/**
 * Lighting.jsx — Isolated, performance-considerate light rig.
 *
 * Key design decisions:
 * - Shadow map size capped at 512 (adequate for soft shadows, avoids VRAM spike).
 * - No HDR Environment map (expensive IBL) — hand-tuned PBR fill instead.
 * - Hemisphere light provides a soft sky/ground tone to break full-black shadows.
 * - Colored rim (indigo) and bounce (magenta) lights create the cinematic depth.
 */
export default function Lighting() {
  return (
    <>
      {/* Soft ambient fill — keeps unlit geometry readable, not black */}
      <ambientLight intensity={0.12} />

      {/* Primary key light — warm white, upper-right */}
      <directionalLight
        position={[6, 9, 6]}
        intensity={1.9}
        color="#fff8f0"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />

      {/* Cool indigo rim — creates depth separation from background */}
      <directionalLight
        position={[-4, 3, -7]}
        intensity={1.0}
        color="#6366f1"
      />

      {/* Magenta ground bounce */}
      <pointLight
        position={[0, -5, 3]}
        intensity={0.7}
        color="#ec4899"
        distance={16}
        decay={2}
      />

      {/* Subtle front fill — prevents silhouette on the orb head-on */}
      <pointLight
        position={[0, 2, 8]}
        intensity={0.3}
        color="#c7d2fe"
        distance={14}
        decay={2}
      />

      {/* Sky/ground tone */}
      <hemisphereLight
        skyColor="#1e1b4b"
        groundColor="#0a0a0c"
        intensity={0.45}
      />
    </>
  );
}
