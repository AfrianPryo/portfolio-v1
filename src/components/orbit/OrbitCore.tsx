"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import type { OrbitState } from "./OrbitScene";

const DEFAULT_CORE_SRC = "/models/symbols.glb";

/** Timing entrance scale-in & fade-in core, di-export supaya OrbitScene bisa nge-sequence entrance card setelahnya. */
export const CORE_ENTRANCE_DELAY = 0.2;
export const CORE_ENTRANCE_DURATION = 1.1;

/** Entrance spin: putaran ekstra di atas rotasi normal, mulai cepat lalu ease-out melambat ke 0. */
const CORE_ENTRANCE_SPIN_TURNS = 2.5;
const CORE_ENTRANCE_SPIN_DURATION = CORE_ENTRANCE_DURATION * 1.4;
const CORE_ENTRANCE_SPIN_EASE = "power4.out";

type MaterialMode = "original" | "enhance" | "chrome";

interface OrbitCoreProps {
  orbitState: React.MutableRefObject<OrbitState>;
  src?: string;
  targetSize?: number;
  materialMode?: MaterialMode;
  tint?: string;
  showGlow?: boolean;
  glowColor?: string;
  glowIntensity?: number;
  corePosition?: [number, number, number];
  /** Matikan entrance spin (putaran ekstra saat muncul), fade-in scale tetap jalan. Default true. */
  enableEntranceSpin?: boolean;
}

function useChromeEnvMap() {
  const { gl } = useThree();
  return useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 0, size);
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.45, "#9aa4b2");
      gradient.addColorStop(1, "#0c0c10");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }

    const equirect = new THREE.CanvasTexture(canvas);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.colorSpace = THREE.SRGBColorSpace;

    const envMap = pmrem.fromEquirectangular(equirect).texture;
    equirect.dispose();
    pmrem.dispose();
    return envMap;
  }, [gl]);
}

function useHighContrastChromeEnvMap() {
  const { gl } = useThree();
  return useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#020202";
      ctx.fillRect(0, 0, size, size);

      const bands: Array<[number, number, number]> = [
        [0.06, 0.05, 1],
        [0.18, 0.09, 0.55],
        [0.3, 0.04, 0.95],
        [0.4, 0.14, 0.35],
        [0.52, 0.03, 1],
        [0.6, 0.1, 0.6],
        [0.72, 0.05, 0.9],
        [0.85, 0.16, 0.3],
        [0.95, 0.04, 1],
      ];

      bands.forEach(([center, height, opacity]) => {
        const y = center * size;
        const h = height * size;
        const band = ctx.createLinearGradient(0, y - h, 0, y + h);
        band.addColorStop(0, "rgba(255,255,255,0)");
        band.addColorStop(0.5, `rgba(255,255,255,${opacity})`);
        band.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = band;
        ctx.fillRect(0, y - h, size, h * 2);
      });

      const hotspot = ctx.createRadialGradient(
        size * 0.5, size * 0.2, 0,
        size * 0.5, size * 0.2, size * 0.28
      );
      hotspot.addColorStop(0, "rgba(255,255,255,0.9)");
      hotspot.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = hotspot;
      ctx.fillRect(0, 0, size, size);
    }

    const equirect = new THREE.CanvasTexture(canvas);
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.colorSpace = THREE.SRGBColorSpace;

    const envMap = pmrem.fromEquirectangular(equirect).texture;
    equirect.dispose();
    pmrem.dispose();
    return envMap;
  }, [gl]);
}

function useGlowTexture(color: string) {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(
        size / 2, size / 2, 0,
        size / 2, size / 2, size / 2
      );
      gradient.addColorStop(0, color);
      gradient.addColorStop(0.4, color);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [color]);
}

export function OrbitCore({
  orbitState,
  src = DEFAULT_CORE_SRC,
  targetSize = 2.2,
  materialMode = "chrome",
  tint = "#e4e7eb",
  showGlow = true,
  glowColor = "rgba(150, 190, 255, 0.55)",
  glowIntensity = 1.4,
  corePosition = [0, 0, 0],
  enableEntranceSpin = true,
}: OrbitCoreProps) {
  const spinGroupRef = useRef<THREE.Group>(null);
  // Offset rotasi entrance (radian), meluruh dari beberapa putaran penuh ke 0.
  // Ditambahkan ke rotasi live di useFrame, tidak menggantikannya.
  const entranceSpinRef = useRef({ extra: 0 });

  const gltf = useLoader(GLTFLoader, src);
  const envMap = useChromeEnvMap();
  const chromeEnvMap = useHighContrastChromeEnvMap();
  const glowTexture = useGlowTexture(glowColor);

  const { model, fittedScale, glowSpriteScale } = useMemo(() => {
    const scene = gltf.scene.clone(true);

    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);
    scene.position.sub(center);

    const largestDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = targetSize / largestDim;

    return { model: scene, fittedScale: scale, glowSpriteScale: targetSize * 1.8 };
  }, [gltf, targetSize]);

  // Material — tiga mode. Semua mode sekarang menghasilkan material per-mesh yang
  // independen (di-clone kalau perlu) supaya opacity fade-in entrance di bawah
  // tidak mempengaruhi material/instance lain yang mungkin berbagi referensi.
  useEffect(() => {
    const meshMaterials: THREE.Material[] = [];

    model.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;

      if (materialMode === "original") {
        const original = mesh.material;
        const cloned = Array.isArray(original)
          ? original.map((m) => m.clone())
          : original?.clone();
        if (!cloned) return;
        mesh.material = cloned;
        meshMaterials.push(...(Array.isArray(cloned) ? cloned : [cloned]));
        return;
      }

      const original = mesh.material as THREE.MeshStandardMaterial | undefined;

      if (materialMode === "enhance") {
        const enhanced = original
          ? original.clone()
          : new THREE.MeshStandardMaterial();
        enhanced.envMap = envMap;
        enhanced.envMapIntensity = 1.1;
        enhanced.metalness = Math.min(1, (original?.metalness ?? 0) + 0.35);
        enhanced.roughness = Math.max(0.15, (original?.roughness ?? 0.8) - 0.25);
        mesh.material = enhanced;
        meshMaterials.push(enhanced);
        return;
      }

      const chromeMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(tint),
        metalness: 1,
        roughness: 0.05,
        envMap: chromeEnvMap,
        envMapIntensity: 2.2,
        clearcoat: 0.4,
        clearcoatRoughness: 0.02,
      });
      mesh.material = chromeMaterial;
      meshMaterials.push(chromeMaterial);
    });

    // Entrance fade: mulai transparan penuh, fade ke opacity aslinya (biasanya 1),
    // bersamaan timing-nya dengan scale-in & spin-down di bawah.
    meshMaterials.forEach((mat) => {
      const targetOpacity = mat.opacity;
      mat.transparent = true;
      mat.opacity = 0;
      gsap.to(mat, {
        opacity: targetOpacity,
        duration: CORE_ENTRANCE_DURATION,
        delay: CORE_ENTRANCE_DELAY,
        ease: "power2.out",
      });
    });

    return () => {
      gsap.killTweensOf(meshMaterials);
      meshMaterials.forEach((mat) => {
        const maybeTextured = mat as THREE.MeshStandardMaterial;
        maybeTextured.map?.dispose();
        mat.dispose();
      });
    };
  }, [model, envMap, chromeEnvMap, materialMode, tint]);

  useLayoutEffect(() => {
    const group = spinGroupRef.current;
    if (!group) return;
    gsap.set(group.scale, { x: 0, y: 0, z: 0 });
    gsap.to(group.scale, {
      x: fittedScale,
      y: fittedScale,
      z: fittedScale,
      duration: CORE_ENTRANCE_DURATION,
      ease: "power3.out",
      delay: CORE_ENTRANCE_DELAY,
    });
  }, [fittedScale]);

  // Entrance spin: beberapa putaran ekstra yang di-ease-out (cepat → melambat),
  // meluruh ke 0 lalu otomatis menyatu dengan rotasi live di useFrame.
  useEffect(() => {
    if (!enableEntranceSpin) {
      entranceSpinRef.current.extra = 0;
      return;
    }
    entranceSpinRef.current.extra = CORE_ENTRANCE_SPIN_TURNS * Math.PI * 2;
    gsap.to(entranceSpinRef.current, {
      extra: 0,
      duration: CORE_ENTRANCE_SPIN_DURATION,
      delay: CORE_ENTRANCE_DELAY,
      ease: CORE_ENTRANCE_SPIN_EASE,
    });
  }, [enableEntranceSpin]);

  useFrame(() => {
    const group = spinGroupRef.current;
    if (!group) return;
    group.rotation.y = orbitState.current.y + entranceSpinRef.current.extra;
  });

  return (
    <group position={corePosition}>
      <group ref={spinGroupRef}>
        <primitive object={model} />
        {showGlow && (
          <sprite scale={[glowSpriteScale, glowSpriteScale, 1]} renderOrder={-1}>
            <spriteMaterial
              map={glowTexture}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              opacity={0.5 * glowIntensity}
            />
          </sprite>
        )}
      </group>
    </group>
  );
}