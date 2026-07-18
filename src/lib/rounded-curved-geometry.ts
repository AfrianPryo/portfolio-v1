import * as THREE from "three";

/**
 * Rounded-rect flat shape, lalu tiap vertex dibengkokkan sepanjang sumbu X
 * mengikuti lingkaran radius `bendRadius`. Card jadi melengkung DAN
 * bersudut membulat sekaligus.
 */
export function createRoundedCurvedGeometry(
  width: number,
  height: number,
  cornerRadius: number,
  bendRadius: number,
  segments = 8
) {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(cornerRadius, w, h);

  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(w, h - r);
  shape.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-w + r, h);
  shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w, -h + r);
  shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);

  const geometry = new THREE.ShapeGeometry(shape, segments);
  const pos = geometry.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const angle = x / bendRadius;
    const newX = bendRadius * Math.sin(angle);
    const newZ = bendRadius * (Math.cos(angle) - 1);
    pos.setXYZ(i, newX, y, newZ);
  }

  geometry.computeVertexNormals();
  return geometry;
}