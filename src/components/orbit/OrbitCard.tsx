"use client";

import { useCallback, useMemo, useRef } from "react";
import { useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { useTexture } from "@react-three/drei";
import { ORBIT_CARD_HOVER_EVENT } from "../CursorFollower"; // sesuaikan path importnya


interface OrbitCardProps {
  index: number;
  count: number;
  radius: number;
  cardHeight: number;
  coverage?: number;
  src: string;
  alt?: string;
  onHoverChange?: (index: number, hovering: boolean) => void;
}


const POP_DISTANCE_RATIO = 0.07;
const POP_SCALE = 1.06;
const MAX_TILT = THREE.MathUtils.degToRad(9);
/** Radius sudut, relatif terhadap sisi terpendek card (world units). Kecil = subtle. */
const CORNER_ROUNDING_RATIO = 0.05;
/** Resolusi canvas alpha mask — cukup kecil karena cuma dipakai sebagai mask halus. */
const ALPHA_MASK_RESOLUTION = 256;

export function OrbitCard({
  index,
  count,
  radius,
  cardHeight,
  coverage = 0.72,
  src,
  onHoverChange,
}: OrbitCardProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const isHoveringRef = useRef(false);
  const tiltRef = useRef({ yaw: 0, pitch: 0 });

  const angleStep = (Math.PI * 2) / count;
  const midAngle = index * angleStep;
  const arcWidth = angleStep * coverage;

  const geometry = useMemo(() => {
    const thetaStart = midAngle - arcWidth / 2;
    return new THREE.CylinderGeometry(radius, radius, cardHeight, 24, 1, true, thetaStart, arcWidth);
  }, [arcWidth, midAngle, radius, cardHeight]);

  const outwardDir = useMemo(
    () => new THREE.Vector3(Math.sin(midAngle), 0, Math.cos(midAngle)),
    [midAngle]
  );
  const tangentDir = useMemo(
    () => new THREE.Vector3(Math.cos(midAngle), 0, -Math.sin(midAngle)),
    [midAngle]
  );
  const yawAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const popDistance = radius * POP_DISTANCE_RATIO;

  // Perkiraan lebar fisik card (panjang busur di sudut tengah) & tinggi fisik card,
  // dipakai untuk menghitung proporsi rounded-corner yang konsisten (tidak lonjong).
  const cardWidthWorld = radius * arcWidth;
  const cardHeightWorld = cardHeight;
  const cornerRadiusWorld = Math.min(cardWidthWorld, cardHeightWorld) * CORNER_ROUNDING_RATIO;

  const texture = useTexture(src);
  texture.colorSpace = THREE.SRGBColorSpace;

  // Alpha mask: canvas hitam-putih dengan rounded-rect putih, dipasang sebagai alphaMap.
  // Bagian hitam (sudut) jadi transparan, geometry mesh sendiri tetap kotak seperti semula.
  const alphaMap = useMemo(() => {
    if (typeof document === "undefined" || cardWidthWorld <= 0) return null;

    const aspect = cardHeightWorld / cardWidthWorld;
    const w = ALPHA_MASK_RESOLUTION;
    const h = Math.max(2, Math.round(w * aspect));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    const pxPerWorldUnit = w / cardWidthWorld;
    const r = Math.min(cornerRadiusWorld * pxPerWorldUnit, Math.min(w, h) / 2);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    if (typeof (ctx as CanvasRenderingContext2D & { roundRect?: unknown }).roundRect === "function") {
      ctx.roundRect(0, 0, w, h, r);
    } else {
      ctx.moveTo(r, 0);
      ctx.lineTo(w - r, 0);
      ctx.arcTo(w, 0, w, r, r);
      ctx.lineTo(w, h - r);
      ctx.arcTo(w, h, w - r, h, r);
      ctx.lineTo(r, h);
      ctx.arcTo(0, h, 0, h - r, r);
      ctx.lineTo(0, r);
      ctx.arcTo(0, 0, r, 0, r);
      ctx.closePath();
    }
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [cardWidthWorld, cardHeightWorld, cornerRadiusWorld]);

  // Cek apakah titik UV (0..1) jatuh di area sudut yang "dipotong" transparan oleh alpha mask.
  // Dipakai supaya hover tidak ke-trigger di area yang secara visual sudah tidak ada.
  const isInCutCorner = useCallback(
    (u: number, v: number) => {
      const px = (u - 0.5) * cardWidthWorld;
      const py = (v - 0.5) * cardHeightWorld;
      const halfW = cardWidthWorld / 2;
      const halfH = cardHeightWorld / 2;
      const qx = Math.abs(px) - (halfW - cornerRadiusWorld);
      const qy = Math.abs(py) - (halfH - cornerRadiusWorld);
      if (qx > 0 && qy > 0) {
        return Math.sqrt(qx * qx + qy * qy) > cornerRadiusWorld;
      }
      return false;
    },
    [cardWidthWorld, cardHeightWorld, cornerRadiusWorld]
  );

  const activateHover = useCallback(() => {
    isHoveringRef.current = true;
    onHoverChange?.(index, true);
    window.dispatchEvent(new CustomEvent(ORBIT_CARD_HOVER_EVENT, { detail: { hovering: true } }));
    if (typeof document !== "undefined") document.body.style.cursor = "pointer";

    const mesh = meshRef.current;
    if (!mesh) return;
    gsap.to(mesh.position, {
      x: outwardDir.x * popDistance,
      y: outwardDir.y * popDistance,
      z: outwardDir.z * popDistance,
      duration: 0.45,
      ease: "power3.out",
      overwrite: true,
    });
    gsap.to(mesh.scale, {
      x: POP_SCALE,
      y: POP_SCALE,
      z: POP_SCALE,
      duration: 0.45,
      ease: "power3.out",
      overwrite: true,
    });
  }, [index, onHoverChange, outwardDir, popDistance]);

  const deactivateHover = useCallback(() => {
    isHoveringRef.current = false;
    onHoverChange?.(index, false);
    window.dispatchEvent(new CustomEvent(ORBIT_CARD_HOVER_EVENT, { detail: { hovering: false } }));
    if (typeof document !== "undefined") document.body.style.cursor = "auto";

    const mesh = meshRef.current;
    if (mesh) {
      gsap.to(mesh.position, { x: 0, y: 0, z: 0, duration: 0.55, ease: "power3.out", overwrite: true });
      gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: "power3.out", overwrite: true });
    }
    gsap.to(tiltRef.current, { yaw: 0, pitch: 0, duration: 0.55, ease: "power3.out", overwrite: true });
  }, [index, onHoverChange]);

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      // Kalau titik masuk pertama kali persis di area sudut yang transparan, jangan anggap hover dulu.
      // pointerMove di bawah akan mengaktifkan hover begitu kursor geser ke area yang terlihat.
      if (e.uv && isInCutCorner(e.uv.x, e.uv.y)) return;
      activateHover();
    },
    [activateHover, isInCutCorner]
  );

  const handlePointerOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (!isHoveringRef.current) return; // sudah dianggap tidak hover (mis. terakhir di sudut transparan)
      deactivateHover();
    },
    [deactivateHover]
  );

  const handlePointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!e.uv) return;
      const inCutCorner = isInCutCorner(e.uv.x, e.uv.y);

      if (inCutCorner) {
        if (isHoveringRef.current) deactivateHover();
        return;
      }

      if (!isHoveringRef.current) {
        activateHover();
        return;
      }

      // Update tilt seperti biasa selama di area yang valid (non-corner).
      const nx = (e.uv.x - 0.5) * 2;
      const ny = (e.uv.y - 0.5) * 2;
      gsap.to(tiltRef.current, {
        yaw: nx * MAX_TILT,
        pitch: -ny * MAX_TILT,
        duration: 0.4,
        ease: "power3.out",
        overwrite: true,
      });
    },
    [activateHover, deactivateHover, isInCutCorner]
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const { yaw, pitch } = tiltRef.current;
    const qYaw = new THREE.Quaternion().setFromAxisAngle(yawAxis, yaw);
    const qPitch = new THREE.Quaternion().setFromAxisAngle(tangentDir, pitch);
    mesh.quaternion.copy(qYaw).multiply(qPitch);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      data-orbit-card
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerMove={handlePointerMove}
    >
      <meshStandardMaterial
        key={src}
        map={texture}
        alphaMap={alphaMap ?? undefined}
        side={THREE.DoubleSide}
        transparent
        opacity={1}
        depthWrite={false}
        roughness={0.4}
        metalness={0.1}
      />
    </mesh>
  );
}