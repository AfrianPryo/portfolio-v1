"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import type { OrbitState } from "./OrbitScene";

const DEFAULT_CORE_SRC = "/models/symbols.glb";

type MaterialMode = "original" | "enhance" | "chrome";

interface OrbitCoreProps {
  orbitState: React.MutableRefObject<OrbitState>;
  src?: string;
  targetSize?: number;
  /**
   * "original" → pakai material bawaan file GLB apa adanya
   * "enhance"  → pertahankan warna/tekstur asli, tapi metalness/roughness diperhalus + env map
   * "chrome"   → override total jadi liquid chrome: metal murni, kontras tinggi, sangat reflektif
   */
  materialMode?: MaterialMode;
  /** Hanya dipakai kalau materialMode = "chrome" */
  tint?: string;
  showGlow?: boolean;
  glowColor?: string;
  glowIntensity?: number;
  /**
   * Offset posisi model core saja (x, y, z), tidak mempengaruhi rotasi orbit.
   * Diterapkan di grup pembungkus terpisah dari grup yang berputar.
   */
  corePosition?: [number, number, number];
}

// Env map lama — dipakai untuk mode "enhance" (tidak diubah, supaya tampilan mode ini tetap sama)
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

// Env map khusus mode "chrome" — dibuat meniru referensi "liquid chrome": banyak pita
// terang-gelap silih berganti (bukan cuma satu gradient halus), supaya waktu dipantulkan
// di permukaan lengkung model, hasilnya jadi garis-garis kontras tajam khas foto krom cair —
// putih tajam, hitam pekat, tanpa warna (monokrom/grayscale).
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
      // Base: hitam pekat, supaya band terang di atasnya jadi kontras maksimal
      ctx.fillStyle = "#020202";
      ctx.fillRect(0, 0, size, size);

      // Beberapa "band" softbox studio — pita horizontal terang selebar berbeda-beda,
      // disusun tidak beraturan supaya waktu mapping ke bentuk lengkung menghasilkan
      // pola swirl hitam-putih seperti krom cair, bukan gradient rata.
      const bands: Array<[number, number, number]> = [
        // [posisi tengah band (0..1), tinggi band (0..1), opacity]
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

      // Hot spot utama, di area atas-tengah, sebagai titik pantulan paling terang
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
}: OrbitCoreProps) {
  const spinGroupRef = useRef<THREE.Group>(null);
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

  // Material — tiga mode, tidak lagi maksa "chrome" untuk semua kasus
  useEffect(() => {
    model.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;

      if (materialMode === "original") {
        // Tidak diubah sama sekali — apa adanya dari file GLB
        return;
      }

      const original = mesh.material as THREE.MeshStandardMaterial | undefined;

      if (materialMode === "enhance") {
        // Pertahankan warna/tekstur asli model, cuma perhalus respons cahaya
        // (env map lama, tidak disentuh, supaya mode ini tetap seperti semula)
        const enhanced = original
          ? original.clone()
          : new THREE.MeshStandardMaterial();
        enhanced.envMap = envMap;
        enhanced.envMapIntensity = 1.1;
        enhanced.metalness = Math.min(1, (original?.metalness ?? 0) + 0.35);
        enhanced.roughness = Math.max(0.15, (original?.roughness ?? 0.8) - 0.25);
        mesh.material = enhanced;
        return;
      }

      // materialMode === "chrome" — override total, "liquid chrome": metal murni
      // (metalness 1, roughness sangat rendah) + env map ber-band kontras tinggi,
      // supaya hasilnya mirip krom cair di foto referensi: hitam pekat, putih tajam,
      // sangat reflektif. Clearcoat tipis ditambahkan sebagai lapisan kilap ekstra
      // di atas metal (bukan pengganti metalness-nya).
      mesh.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(tint),
        metalness: 1,
        roughness: 0.05,
        envMap: chromeEnvMap,
        envMapIntensity: 2.2,
        clearcoat: 0.4,
        clearcoatRoughness: 0.02,
      });
    });
  }, [model, envMap, chromeEnvMap, materialMode, tint]);

  useEffect(() => {
    const group = spinGroupRef.current;
    if (!group) return;
    gsap.set(group.scale, { x: 0, y: 0, z: 0 });
    gsap.to(group.scale, {
      x: fittedScale,
      y: fittedScale,
      z: fittedScale,
      duration: 1.1,
      ease: "power3.out",
      delay: 0.2,
    });
  }, [fittedScale]);

  useFrame(() => {
    const group = spinGroupRef.current;
    if (!group) return;
    group.rotation.y = orbitState.current.y;
  });

  return (
    // Grup posisi — hanya mengatur letak core, sama sekali tidak disentuh oleh
    // logika rotasi/orbit maupun animasi scale di bawahnya.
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