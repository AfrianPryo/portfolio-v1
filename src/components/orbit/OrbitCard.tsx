"use client";

import { useMemo } from "react";
import * as THREE from "three";

interface OrbitCardProps {
  index: number;
  count: number;
  radius: number;
  cardHeight: number;
  coverage?: number;
  color: string;
}

export function OrbitCard({
  index,
  count,
  radius,
  cardHeight,
  coverage = 0.72,
  color,
}: OrbitCardProps) {
  const geometry = useMemo(() => {
    const angleStep = (Math.PI * 2) / count;
    const arcWidth = angleStep * coverage;
    const thetaStart = index * angleStep - arcWidth / 2;

    return new THREE.CylinderGeometry(
      radius,
      radius,
      cardHeight,
      24, // dinaikkan dari 16 -> lengkung lebih halus
      1,
      true,
      thetaStart,
      arcWidth
    );
  }, [index, count, radius, cardHeight, coverage]);

  return (
    <mesh geometry={geometry} data-orbit-card>
      <meshStandardMaterial
        color={color}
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