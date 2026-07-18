// src/lib/card-shapes.ts

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// bikin polygon bergelombang: tiap sisi dibagi beberapa titik,
// titik tengah digeser sedikit secara acak (tapi konsisten via seed)
function generateWavyClipPath(seed: number, amplitude = 5, pointsPerEdge = 4) {
  const rand = seededRandom(seed);
  const points: string[] = [];

  const edges: { from: [number, number]; to: [number, number] }[] = [
    { from: [0, 0], to: [100, 0] },
    { from: [100, 0], to: [100, 100] },
    { from: [100, 100], to: [0, 100] },
    { from: [0, 100], to: [0, 0] },
  ];

  edges.forEach(({ from, to }) => {
    for (let i = 0; i <= pointsPerEdge; i++) {
      if (i === pointsPerEdge) continue; // hindari titik sudut dobel antar sisi
      const t = i / pointsPerEdge;
      let x = from[0] + (to[0] - from[0]) * t;
      let y = from[1] + (to[1] - from[1]) * t;

      if (i !== 0) {
        const offset = (rand() - 0.5) * 2 * amplitude;
        const isHorizontalEdge = from[1] === to[1];
        if (isHorizontalEdge) y += offset;
        else x += offset;
      }
      points.push(`${x}% ${y}%`);
    }
  });

  return `polygon(${points.join(", ")})`;
}

const CARD_SEEDS = [1, 7, 15, 22, 33, 41];
export const CARD_SHAPE_COUNT = CARD_SEEDS.length;

export function getCardClipPath(index: number) {
  return generateWavyClipPath(CARD_SEEDS[index % CARD_SHAPE_COUNT]);
}