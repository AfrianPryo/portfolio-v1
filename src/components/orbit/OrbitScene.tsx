"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { OrbitCard } from "./OrbitCard";

export interface OrbitState {
  y: number;
}

const DUMMY_COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#ec4899"];

const FOV = 32;
const MIN_OPACITY = 0.28;
const CAMERA_MARGIN = 1.25;

interface OrbitGroupProps {
  orbitState: React.MutableRefObject<OrbitState>;
  count: number;
  radius: number;
  cardHeight: number;
  coverage: number;
  orbitTiltX: number;
  orbitTiltZ: number;
  centerOffset: [number, number, number]; // ← baru: [x, y, z]
}

function OrbitGroup({
  orbitState,
  count,
  radius,
  cardHeight,
  coverage,
  orbitTiltX,
  orbitTiltZ,
  centerOffset,
}: OrbitGroupProps) {
  const tiltGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const angleStep = (Math.PI * 2) / count;

  useEffect(() => {
    const tiltGroup = tiltGroupRef.current;
    if (!tiltGroup) return;
    tiltGroup.rotation.x = THREE.MathUtils.degToRad(orbitTiltX);
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(orbitTiltZ);
    tiltGroup.position.set(...centerOffset); // ← posisi pusat orbit
  }, [orbitTiltX, orbitTiltZ, centerOffset]);

  useFrame(() => {
    const spinGroup = spinGroupRef.current;
    if (!spinGroup) return;

    // hanya rotation.y yang berubah tiap frame, di group TERPISAH dari tilt
    spinGroup.rotation.y = orbitState.current.y;

    spinGroup.children.forEach((mesh, i) => {
      const worldAngle = i * angleStep + orbitState.current.y;
      const facing = (Math.cos(worldAngle) + 1) / 2;
      const mat = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = THREE.MathUtils.lerp(MIN_OPACITY, 1, facing);
    });
  });

  useEffect(() => {
    const spinGroup = spinGroupRef.current;
    if (!spinGroup) return;

    gsap.set(
      spinGroup.children.map((m) => m.scale),
      { x: 0.6, y: 0.6, z: 0.6 }
    );
    spinGroup.children.forEach((mesh, i) => {
      gsap.to(mesh.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 1,
        delay: i * 0.08,
        ease: "power3.out",
      });
    });
  }, []);

  return (
    <group ref={tiltGroupRef}>
      <group ref={spinGroupRef}>
        {Array.from({ length: count }).map((_, i) => (
          <OrbitCard
            key={i}
            index={i}
            count={count}
            radius={radius}
            cardHeight={cardHeight}
            coverage={coverage}
            color={DUMMY_COLORS[i % DUMMY_COLORS.length]}
          />
        ))}
      </group>
    </group>
  );
}

interface OrbitSceneProps {
  orbitState: React.MutableRefObject<OrbitState>;
  count: number;
  radius?: number;
  cardHeight?: number;
  coverage?: number;
  orbitTiltX?: number;
  orbitTiltZ?: number;
  zoom?: number;
  centerOffset?: [number, number, number]; // ← baru
}

export function OrbitScene({
  orbitState,
  count,
  radius = 5.5,
  cardHeight = 2.6,
  coverage = 0.72,
  orbitTiltX = 28,
  orbitTiltZ = -18,
  zoom = 1.6,
  centerOffset = [0, 0, 0], // ← default: pusat kanvas
}: OrbitSceneProps) {
  const cameraDistance = useMemo(() => {
    const arcWidth = ((Math.PI * 2) / count) * coverage;
    const chordHalfWidth = radius * Math.sin(arcWidth / 2);
    const maxHorizontalExtent = radius + chordHalfWidth;
    const halfFovRad = THREE.MathUtils.degToRad(FOV) / 2;
    return (maxHorizontalExtent / Math.tan(halfFovRad)) * (CAMERA_MARGIN / zoom);
  }, [count, radius, coverage, zoom]);

  return (
    <Canvas camera={{ position: [0, 0, cameraDistance], fov: FOV }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 6]} intensity={1.2} />
      <directionalLight position={[-4, -2, -4]} intensity={0.4} />
      <OrbitGroup
        orbitState={orbitState}
        count={count}
        radius={radius}
        cardHeight={cardHeight}
        coverage={coverage}
        orbitTiltX={orbitTiltX}
        orbitTiltZ={orbitTiltZ}
        centerOffset={centerOffset} // ← teruskan
      />
    </Canvas>
  );
}