"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitCore } from "./OrbitCore";
import type { OrbitState } from "./OrbitScene";

interface OrbitCoreSceneProps {
  orbitState: React.MutableRefObject<OrbitState>;
  targetSize?: number;
  coreOffset?: [number, number, number];
  cameraDistance?: number;
  fov?: number;
}

/**
 * Canvas WebGL terpisah & ringan — HANYA render OrbitCore, tanpa OrbitGroup/cards.
 * Dipakai khusus saat viewMode === "list". Sengaja jadi Canvas sendiri (bukan
 * bagian dari OrbitScene utama) supaya:
 * (1) tidak perlu me-refactor OrbitScene/OrbitGroup yang sudah stabil,
 * (2) jauh lebih murah — tanpa logic hover/opacity/entrance per-card,
 * (3) tetap konsisten dgn pola unmount/remount yang sudah ada (menghindari
 *     WebGL context menumpuk, lihat catatan cleanup di OrbitCore.tsx).
 */
export function OrbitCoreScene({
  orbitState,
  targetSize = 4.4,
  coreOffset = [0, 0, 0],
  cameraDistance = 8.5,
  fov = 32,
}: OrbitCoreSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, cameraDistance], fov }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 6]} intensity={1.2} />
      <directionalLight position={[-4, -2, -4]} intensity={0.4} />
      <Suspense fallback={null}>
        <OrbitCore
          orbitState={orbitState}
          targetSize={targetSize}
          corePosition={coreOffset}
          showGlow={false}
          enableEntranceSpin={false}
        />
      </Suspense>
    </Canvas>
  );
}