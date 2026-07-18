"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { OrbitCard } from "./OrbitCard";
import { orbitItems, type OrbitItem } from "@/data/orbit-items";
import { OrbitCore } from "./OrbitCore";

export interface OrbitState {
  y: number;
}

export interface ParallaxState {
  tiltXOffset: number;
  tiltZOffset: number;
  translateX: number;
  translateY: number;
}

const FOV = 32;
const MIN_OPACITY = 0.28;
const CAMERA_MARGIN = 1.25;

interface OrbitGroupProps {
  orbitState: React.MutableRefObject<OrbitState>;
  parallax: React.MutableRefObject<ParallaxState>;
  items: OrbitItem[];
  count: number;
  radius: number;
  cardHeight: number;
  coverage: number;
  orbitTiltX: number;
  orbitTiltZ: number;
  centerOffset: [number, number, number];
  showCore?: boolean;
  coreSrc?: string;
  coreTargetSize?: number;
  coreTint?: string;
  coreGlowColor?: string;
  /**
   * Offset tambahan HANYA untuk core (di atas centerOffset), tidak mempengaruhi
   * posisi cards maupun rotasi orbit. Diteruskan ke prop `corePosition` di OrbitCore.
   */
  coreOffset?: [number, number, number];
}

function OrbitGroup({
  orbitState,
  parallax,
  items,
  count,
  radius,
  cardHeight,
  coverage,
  orbitTiltX,
  orbitTiltZ,
  centerOffset,
  showCore = true,
  coreSrc,
  coreTargetSize = 3,
  coreTint,
  coreGlowColor,
  coreOffset = [0, 0, 0],
}: OrbitGroupProps) {
  const tiltGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  // Group terpisah untuk core — sengaja TIDAK diupdate oleh parallax di useFrame
  const coreGroupRef = useRef<THREE.Group>(null);
  const angleStep = (Math.PI * 2) / count;

  const baseTiltX = THREE.MathUtils.degToRad(orbitTiltX);
  const baseTiltZ = THREE.MathUtils.degToRad(orbitTiltZ);

  useEffect(() => {
    const tiltGroup = tiltGroupRef.current;
    const coreGroup = coreGroupRef.current;

    if (tiltGroup) {
      tiltGroup.rotation.x = baseTiltX;
      tiltGroup.rotation.z = baseTiltZ;
      tiltGroup.position.set(...centerOffset);
    }

    // Core: posisi & tilt dasar orbit tetap sama, tapi statis —
    // tidak akan disentuh lagi oleh parallax di useFrame di bawah.
    if (coreGroup) {
      coreGroup.rotation.x = baseTiltX;
      coreGroup.rotation.z = baseTiltZ;
      coreGroup.position.set(...centerOffset);
    }
  }, [baseTiltX, baseTiltZ, centerOffset]);

  useFrame(() => {
    const tiltGroup = tiltGroupRef.current;
    const spinGroup = spinGroupRef.current;
    if (!tiltGroup || !spinGroup) return;

    const p = parallax.current;

    tiltGroup.rotation.x = baseTiltX + THREE.MathUtils.degToRad(p.tiltXOffset);
    tiltGroup.rotation.z = baseTiltZ + THREE.MathUtils.degToRad(p.tiltZOffset);

    tiltGroup.position.set(
      centerOffset[0] + p.translateX,
      centerOffset[1] + p.translateY,
      centerOffset[2]
    );

    spinGroup.rotation.y = orbitState.current.y;
    spinGroup.children.forEach((mesh, i) => {
      const worldAngle = i * angleStep + orbitState.current.y;
      const facing = (Math.cos(worldAngle) + 1) / 2;
      const mat = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = THREE.MathUtils.lerp(MIN_OPACITY, 1, facing);
    });

    // ⚠️ coreGroup sengaja TIDAK disentuh di sini → tidak ikut parallax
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
        x: 1, y: 1, z: 1,
        duration: 1,
        delay: i * 0.08,
        ease: "power3.out",
      });
    });
  }, []);

  return (
    <>
      <group ref={tiltGroupRef}>
        <group ref={spinGroupRef}>
          {Array.from({ length: count }).map((_, i) => {
            const item = items[i % items.length];
            return (
              <OrbitCard
                key={item?.id ?? i}
                index={i}
                count={count}
                radius={radius}
                cardHeight={cardHeight}
                coverage={coverage}
                src={item?.src ?? ""}
                alt={item?.alt ?? ""}
              />
            );
          })}
        </group>
      </group>

      {showCore && (
        <group ref={coreGroupRef}>
          <OrbitCore
            orbitState={orbitState}
            src={coreSrc}
            targetSize={coreTargetSize}
            tint={coreTint}
            glowColor={coreGlowColor}
            showGlow={false}
            corePosition={coreOffset}
          />
        </group>
      )}
    </>
  );
}

interface OrbitSceneProps {
  orbitState: React.MutableRefObject<OrbitState>;
  parallax: React.MutableRefObject<ParallaxState>;
  items?: OrbitItem[];
  count: number;
  radius?: number;
  cardHeight?: number;
  coverage?: number;
  orbitTiltX?: number;
  orbitTiltZ?: number;
  zoom?: number;
  centerOffset?: [number, number, number];
  showCore?: boolean;
  coreSrc?: string;
  coreTargetSize?: number;
  coreTint?: string;
  coreGlowColor?: string;
  /**
   * Offset tambahan HANYA untuk posisi core (x, y, z), independen dari centerOffset
   * (yang menggeser cards + core sekaligus) dan tidak menyentuh rotasi orbit.
   */
  coreOffset?: [number, number, number];
}

export function OrbitScene({
  orbitState,
  parallax,
  items = orbitItems,
  count,
  radius = 5.5,
  cardHeight = 2.6,
  coverage = 0.72,
  orbitTiltX = 28,
  orbitTiltZ = -18,
  zoom = 1.6,
  centerOffset = [0, 0, 0],
  showCore = true,
  coreSrc,
  coreTargetSize = 3,
  coreTint,
  coreGlowColor,
  coreOffset = [0, 0, 0],
}: OrbitSceneProps) {
  const cameraDistance = useMemo(() => {
    const arcWidth = ((Math.PI * 2) / count) * coverage;
    const chordHalfWidth = radius * Math.sin(arcWidth / 2);
    const maxHorizontalExtent = radius + chordHalfWidth;
    const halfFovRad = THREE.MathUtils.degToRad(FOV) / 2;
    return (maxHorizontalExtent / Math.tan(halfFovRad)) * (CAMERA_MARGIN / zoom);
  }, [count, radius, coverage, zoom]);

  return (
    <Canvas
      camera={{ position: [0, 0, cameraDistance], fov: FOV }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 6]} intensity={1.2} />
      <directionalLight position={[-4, -2, -4]} intensity={0.4} />
      <Suspense fallback={null}>
        <OrbitGroup
          orbitState={orbitState}
          parallax={parallax}
          items={items}
          count={count}
          radius={radius}
          cardHeight={cardHeight}
          coverage={coverage}
          orbitTiltX={orbitTiltX}
          orbitTiltZ={orbitTiltZ}
          centerOffset={centerOffset}
          showCore={showCore}
          coreSrc={coreSrc}
          coreTargetSize={coreTargetSize}
          coreTint={coreTint}
          coreGlowColor={coreGlowColor}
          coreOffset={coreOffset}
        />
      </Suspense>
    </Canvas>
  );
}