export type ComparisonObject = { singular: string; plural: string; weightLb: number };
export type Comparison = { object: ComparisonObject; count: number };

/** Rough, rounded weights. Check each against a source before texting real clients. */
export const OBJECTS: ComparisonObject[] = [
  { singular: "grand piano", plural: "grand pianos", weightLb: 1_000 },
  { singular: "Ford F-150", plural: "Ford F-150s", weightLb: 4_500 },
  { singular: "African elephant", plural: "African elephants", weightLb: 12_000 },
  { singular: "school bus", plural: "school buses", weightLb: 25_000 },
];

/**
 *
 * Rules (each has a test in comparison.test.ts):
 *  1. Use the heaviest object that weighs no more than the total.
 *  2. count is how many whole objects fit. Round down: never overstate progress.
 *  3. Return null if nothing fits, or if the total isn't a finite number.
 *  4. Don't assume `objects` is sorted, and don't modify it.
 *
 */
export function pickComparison(
  totalLb: number,
  objects: readonly ComparisonObject[] = OBJECTS,
): Comparison | null {
  if (!Number.isFinite(totalLb)) return null;

  let best: ComparisonObject | null = null;
  for (const object of objects) {
    const fits = object.weightLb <= totalLb;
    const heavier = best === null || object.weightLb >= best.weightLb;
    if (fits && heavier) best = object;
  }

  if (best === null) return null;
  return { object: best, count: Math.floor(totalLb / best.weightLb) };
}
