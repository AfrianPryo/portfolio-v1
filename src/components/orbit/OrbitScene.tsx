"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { OrbitCard } from "./OrbitCard";
import { orbitItems, type OrbitItem } from "@/data/orbit-items";
import { OrbitCore, CORE_ENTRANCE_DELAY, CORE_ENTRANCE_DURATION } from "./OrbitCore";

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

const DIM_OPACITY_FACTOR = 0.4;
const OPACITY_SMOOTHING = 0.15;
const ROTATION_CATCHUP_LAMBDA = 5;
const CATCHUP_EPSILON = 0.001;
const TWO_PI = Math.PI * 2;

const CARD_ENTRANCE_DURATION = 1;
const CARD_ENTRANCE_STAGGER = 0.08;

/**
 * Selisih sudut terpendek dari `from` ke `to`, di-wrap ke rentang [-π, π].
 * Mencegah interpolasi mengambil rute memutar penuh saat `to` sudah melesat
 * jauh (mis. akibat scroll cepat berkali-kali selama rotasi dibekukan).
 */
function shortestAngleDelta(from: number, to: number) {
  let delta = (to - from) % TWO_PI;
  if (delta > Math.PI) delta -= TWO_PI;
  if (delta < -Math.PI) delta += TWO_PI;
  return delta;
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
  const coreGroupRef = useRef<THREE.Group>(null);
  const angleStep = (Math.PI * 2) / count;

  const hoveredIndexRef = useRef<number | null>(null);
  const displayedYRef = useRef<number | null>(null);
  const catchingUpRef = useRef(false);

  // Progress entrance opacity per card (0 = belum muncul, 1 = entrance selesai).
  // Diinisialisasi 0 untuk semua index supaya card tidak sempat kelihatan sekilas
  // di opacity penuh sebelum efek entrance jalan.
  const entranceProgressRef = useRef<Record<number, number>>(
    Object.fromEntries(Array.from({ length: count }, (_, i) => [i, 0]))
  );

  const handleCardHoverChange = useCallback((cardIndex: number, hovering: boolean) => {
    hoveredIndexRef.current = hovering ? cardIndex : null;
  }, []);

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

    if (coreGroup) {
      coreGroup.rotation.x = baseTiltX;
      coreGroup.rotation.z = baseTiltZ;
      coreGroup.position.set(...centerOffset);
    }
  }, [baseTiltX, baseTiltZ, centerOffset]);

  useFrame((_, delta) => {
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

    const isHovering = hoveredIndexRef.current !== null;
    const liveY = orbitState.current.y;

    if (displayedYRef.current === null) {
      displayedYRef.current = liveY;
    }

    if (isHovering) {
      catchingUpRef.current = true;
    } else if (catchingUpRef.current) {
      const angleDelta = shortestAngleDelta(displayedYRef.current, liveY);
      const dampedStep = THREE.MathUtils.damp(0, angleDelta, ROTATION_CATCHUP_LAMBDA, delta);
      displayedYRef.current += dampedStep;

      if (Math.abs(angleDelta) < CATCHUP_EPSILON) {
        catchingUpRef.current = false;
      }
    } else {
      displayedYRef.current = liveY;
    }

    const rotationY = displayedYRef.current;
    spinGroup.rotation.y = rotationY;

    spinGroup.children.forEach((mesh, i) => {
      const worldAngle = i * angleStep + rotationY;
      const facing = (Math.cos(worldAngle) + 1) / 2;
      const mat = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const baseOpacity = THREE.MathUtils.lerp(MIN_OPACITY, 1, facing);
      const targetOpacity =
        isHovering && hoveredIndexRef.current !== i
          ? baseOpacity * DIM_OPACITY_FACTOR
          : baseOpacity;

      const entranceProgress = entranceProgressRef.current[i] ?? 1;
      if (entranceProgress < 1) {
        // Selama entrance: opacity langsung mengikuti kurva gsap (tanpa smoothing
        // tambahan) supaya fade-in-nya sinkron persis dengan scale-in.
        mat.opacity = targetOpacity * entranceProgress;
      } else {
        // Setelah entrance selesai: kembali ke behavior smoothing dim/hover seperti semula.
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, OPACITY_SMOOTHING);
      }
    });
  });

  useEffect(() => {
    const spinGroup = spinGroupRef.current;
    if (!spinGroup) return;

    const cardEntranceBaseDelay = showCore
      ? CORE_ENTRANCE_DELAY + CORE_ENTRANCE_DURATION
      : 0;

    gsap.set(
      spinGroup.children.map((m) => m.scale),
      { x: 0.6, y: 0.6, z: 0.6 }
    );

    spinGroup.children.forEach((mesh, i) => {
      entranceProgressRef.current[i] = 0;
      const delay = cardEntranceBaseDelay + i * CARD_ENTRANCE_STAGGER;

      gsap.to(mesh.scale, {
        x: 1, y: 1, z: 1,
        duration: CARD_ENTRANCE_DURATION,
        delay,
        ease: "power3.out",
      });

      gsap.to(entranceProgressRef.current, {
        [i]: 1,
        duration: CARD_ENTRANCE_DURATION,
        delay,
        ease: "power3.out",
      });
    });
  }, [showCore]);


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
                onHoverChange={handleCardHoverChange}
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
  
  const groupKey = useMemo(() => items.map((i) => i.id).join(","), [items]);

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
          key={groupKey}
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