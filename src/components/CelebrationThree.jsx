import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import ErrorBoundary from './ErrorBoundary.jsx';

const COLORS = ['#7C5CFC', '#39D5C8', '#FFD166', '#34D399', '#FB7185'];

function ConfettiBurst({ count = 42 }) {
  const groupRef = useRef();
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 6,
        y: (Math.random() - 0.2) * 4,
        z: (Math.random() - 0.5) * 2.5,
        speed: 0.4 + Math.random() * 0.9,
        rotSpeed: (Math.random() - 0.5) * 2.2,
        scale: 0.08 + Math.random() * 0.09,
        color: COLORS[i % COLORS.length],
      })),
    [count]
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      const p = particles[i];
      child.rotation.x += delta * p.rotSpeed;
      child.rotation.y += delta * p.rotSpeed * 0.8;
      child.position.y = p.y - ((t * p.speed) % 4.5) + 1.8;
    });
  });

  return (
    <group ref={groupRef}>
      {particles.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} scale={p.scale}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={p.color} roughness={0.25} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export default function CelebrationThree({ reducedMotion = false }) {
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

  if (!canRender) return null;

  return (
    <ErrorBoundary fallback={null}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl opacity-80">
        <Canvas
          camera={{ position: [0, 0, 5], fov: 50 }}
          dpr={[1, 1.4]}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={0.9} />
          <directionalLight position={[2, 4, 4]} intensity={1.1} />
          <ConfettiBurst />
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
