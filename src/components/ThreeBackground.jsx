import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import ErrorBoundary from './ErrorBoundary.jsx';

function detectWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function useReducedMotionOrHidden(preferenceReduced) {
  const [systemReduced, setSystemReduced] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setSystemReduced(mq.matches);
      const handler = (e) => setSystemReduced(e.matches);
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const onVis = () => setIsVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return {
    reduced: Boolean(preferenceReduced || systemReduced),
    isVisible,
  };
}

function createLetterTexture(letter, bgColor, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle inner frame
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 224, 224);

  // Letter
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 148px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 136);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function LetterTile({ letter, position, rotation, color, accent, speed = 1 }) {
  const meshRef = useRef();
  const texture = useMemo(
    () => createLetterTexture(letter, color, accent),
    [letter, color, accent]
  );

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.22 * speed;
    meshRef.current.rotation.x = rotation[0] + Math.sin(state.clock.elapsedTime * 0.5 * speed) * 0.14;
  });

  if (!texture) return null;

  return (
    <Float speed={1.2 * speed} rotationIntensity={0.25} floatIntensity={0.65}>
      <mesh ref={meshRef} position={position} rotation={rotation}>
        <boxGeometry args={[1.05, 1.05, 0.26]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.32}
          metalness={0.2}
          emissive={accent}
          emissiveIntensity={0.08}
        />
      </mesh>
    </Float>
  );
}

function GeometricRings() {
  const groupRef = useRef();
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.08;
    groupRef.current.rotation.z += delta * 0.04;
  });

  return (
    <group ref={groupRef} position={[0, 0, -2.5]}>
      <mesh rotation={[0.5, 0.2, 0]}>
        <torusGeometry args={[3.4, 0.025, 12, 80]} />
        <meshStandardMaterial color="#7C5CFC" emissive="#7C5CFC" emissiveIntensity={0.45} transparent opacity={0.45} />
      </mesh>
      <mesh rotation={[-0.6, 0.8, 0.4]}>
        <torusGeometry args={[4.4, 0.02, 12, 80]} />
        <meshStandardMaterial color="#39D5C8" emissive="#39D5C8" emissiveIntensity={0.35} transparent opacity={0.32} />
      </mesh>
    </group>
  );
}

function AmbientParticles({ count = 60 }) {
  const pointsRef = useRef();
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 16;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.025;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        color="#39D5C8"
        transparent
        opacity={0.55}
        sizeAttenuation
      />
    </points>
  );
}

function ParallaxScene({ isMobile }) {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const targetX = state.pointer.x * 0.35;
    const targetY = state.pointer.y * 0.25;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetX, 0.05);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, -targetY, 0.05);
  });

  const tiles = isMobile
    ? [
        { letter: 'W', position: [-2.1, 1.8, -1.2], rotation: [0.2, 0.4, -0.15], color: '#1E2A48', accent: '#7C5CFC', speed: 0.9 },
        { letter: 'H', position: [2.2, -1.4, -1.4], rotation: [-0.2, -0.4, 0.12], color: '#18283D', accent: '#39D5C8', speed: 0.85 },
        { letter: '3', position: [1.9, 2.0, -2.0], rotation: [0.1, -0.3, 0.2], color: '#242342', accent: '#FFD166', speed: 0.8 },
      ]
    : [
        { letter: 'W', position: [-4.4, 1.9, -1.2], rotation: [0.2, 0.4, -0.18], color: '#1E2A48', accent: '#7C5CFC', speed: 0.9 },
        { letter: 'O', position: [4.3, 1.5, -1.4], rotation: [-0.15, -0.35, 0.1], color: '#16283E', accent: '#39D5C8', speed: 1.05 },
        { letter: 'R', position: [-3.8, -1.9, -1.5], rotation: [0.25, 0.3, 0.16], color: '#202640', accent: '#FFD166', speed: 0.85 },
        { letter: 'D', position: [3.9, -1.8, -1.2], rotation: [-0.2, -0.25, -0.14], color: '#1C2C46', accent: '#34D399', speed: 0.95 },
        { letter: '3', position: [-1.8, 2.7, -2.8], rotation: [0.1, 0.2, 0.2], color: '#242342', accent: '#7C5CFC', speed: 0.75 },
        { letter: 'D', position: [2.1, -2.5, -2.6], rotation: [-0.1, -0.4, -0.18], color: '#192B3E', accent: '#39D5C8', speed: 0.8 },
      ];

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 6, 5]} intensity={1.1} color="#F8FAFC" />
      <pointLight position={[-4, -2, 3]} intensity={0.9} color="#7C5CFC" />
      <pointLight position={[4, 2, 2]} intensity={0.75} color="#39D5C8" />
      {tiles.map((t, idx) => (
        <LetterTile key={idx} {...t} />
      ))}
      <GeometricRings />
      <AmbientParticles count={isMobile ? 35 : 80} />
    </group>
  );
}

export default function ThreeBackground({ reducedMotion = false }) {
  const [webglOk, setWebglOk] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { reduced, isVisible } = useReducedMotionOrHidden(reducedMotion);

  useEffect(() => {
    setWebglOk(detectWebGLSupport());
    const update = () => setIsMobile(window.innerWidth < 768);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!webglOk || reduced || !isVisible) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#7C5CFC]/15 blur-3xl" />
        <div className="absolute -right-24 top-32 h-80 w-80 rounded-full bg-[#39D5C8]/12 blur-3xl" />
        <div className="absolute bottom-8 left-1/3 h-64 w-64 rounded-full bg-[#FFD166]/8 blur-3xl" />
      </div>
    );
  }

  return (
    <ErrorBoundary
      fallback={
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#7C5CFC]/10 to-transparent" />
      }
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-85"
      >
        <Canvas
          camera={{ position: [0, 0, 7.5], fov: 46 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        >
          <ParallaxScene isMobile={isMobile} />
        </Canvas>
      </div>
    </ErrorBoundary>
  );
}
