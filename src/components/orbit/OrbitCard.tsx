"use client";

import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";

interface OrbitCardProps {
  index: number;
  count: number;
  radius: number;
  cardHeight: number;
  coverage?: number;
  src: string;
  alt?: string;
}

export function OrbitCard({
  index,
  count,
  radius,
  cardHeight,
  coverage = 0.72,
  src,
}: OrbitCardProps) {
  const geometry = useMemo(() => {
    const angleStep = (Math.PI * 2) / count;
    const arcWidth = angleStep * coverage;
    const thetaStart = index * angleStep - arcWidth / 2;

    return new THREE.CylinderGeometry(
      radius,
      radius,
      cardHeight,
      24,
      1,
      true,
      thetaStart,
      arcWidth
    );
  }, [index, count, radius, cardHeight, coverage]);

  const texture = useLoader(THREE.TextureLoader, src);
  texture.colorSpace = THREE.SRGBColorSpace;

  return (
    <mesh geometry={geometry} data-orbit-card>
      <meshStandardMaterial
        map={texture}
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