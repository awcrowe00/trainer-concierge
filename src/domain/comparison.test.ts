import { describe, expect, it } from "vitest";
import { type ComparisonObject, pickComparison } from "./comparison";

const piano = { singular: "piano", plural: "pianos", weightLb: 1_000 };
const truck = { singular: "truck", plural: "trucks", weightLb: 4_500 };
const bus = { singular: "bus", plural: "buses", weightLb: 25_000 };
const objects: readonly ComparisonObject[] = Object.freeze([truck, bus, piano]); // unsorted on purpose

// Delete ".skip" when you start.
describe.skip("pickComparison", () => {
  it("uses the heaviest object that fits", () => {
    expect(pickComparison(5_000, objects)).toEqual({ object: truck, count: 1 });
  });
  it("rounds down", () => {
    expect(pickComparison(74_999, objects)).toEqual({ object: bus, count: 2 });
  });
  it("includes an exact match", () => {
    expect(pickComparison(4_500, objects)).toEqual({ object: truck, count: 1 });
  });
  it.each([999, 0, -5, NaN, Infinity])("returns null for %s", (total) => {
    expect(pickComparison(total, objects)).toBeNull();
  });
  it("returns null when there are no objects", () => {
    expect(pickComparison(5_000, [])).toBeNull();
  });
});
