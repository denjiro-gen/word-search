import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import ErrorBoundary from './ErrorBoundary.jsx';

function PuzzleCluster() {
  const groupRef = useRef();
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.45;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.6) * 0.25 + 0.3;
  });

  const cubes = [
    { pos: [-0.58, 0.58, 0], color: '#7C5CFC' },
    { pos: [0.58, 0.58, 0], color: '#39D5C8' },
    { pos: [-0.58, -0.58, 0], color: '#FFD166' },
    { pos: [0.58, -0.58, 0], color: '#34D399' },
  ];

  return (
    <group ref={groupRef}>
      {cubes.map((c, idx) => (
        <mesh key={idx} position={c.pos}>
          <boxGeometry args={[0.88, 0.88, 0.88]} />
          <meshStandardMaterial
            color={c.color}
            roughness={0.28}
            metalness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function DashboardThreeAccent({ reducedMotion = false }) {
  const [canRender, setCanRender] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) return;
    try {
      const c = document.createElement('canvas');
      if (window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))) {
        setCanRender(true);
      }
    } catch {
      setCanRender(false);
    }
  }, [reducedMotion]);

  if (!canRender) {
    return (
      <div
        aria-hidden="true"
        className="grid h-24 w-24 shrink-0 grid-cols-2 gap-1.5 rounded-2xl bg-[#0B1020]/50 p-2.5"
      >
        <span className="rounded-lg bg-[#7C5CFC]" />
        <span className="rounded-lg bg-[#39D5C8]" />
        <span className="rounded-lg bg-[#FFD166]" />
        <span className="rounded-lg bg-[#34D399]" />
      </div>
    );
  }

  return (
    <ErrorBoundary fallback={null}>
      <div aria-hidden="true" className="h-24 w-24 shrink-0 sm:h-28 sm:w-28">
        <Canvas
          camera={{ position: [0, 0, 3.8], fov: 42 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 4, 4]} intensity={1.1} />
          <PuzzleCluster />
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
