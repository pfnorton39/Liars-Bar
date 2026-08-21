import { describe, it, expect } from "vitest";
import {
  choose,
  hypergeometricPmf,
  hypergeometricAtLeast,
  binomialPmf,
  binomialAtLeast,
} from "./math";

describe("choose", () => {
  it("computes known binomial coefficients", () => {
    expect(choose(5, 2)).toBe(10);
    expect(choose(6, 3)).toBe(20);
    expect(choose(20, 0)).toBe(1);
    expect(choose(20, 20)).toBe(1);
    expect(choose(52, 5)).toBeCloseTo(2598960, 5);
  });

  it("returns 0 for out-of-range inputs", () => {
    expect(choose(3, 5)).toBe(0);
    expect(choose(3, -1)).toBe(0);
  });
});

describe("hypergeometricPmf", () => {
  it("matches a hand-computed value", () => {
    // Deck of 20, 8 valid, draw 3, want all 3 valid: C(8,3)/C(20,3) = 56/1140.
    expect(hypergeometricPmf(20, 8, 3, 3)).toBeCloseTo(56 / 1140, 10);
  });

  it("is zero when impossible", () => {
    expect(hypergeometricPmf(20, 2, 3, 3)).toBe(0); // only 2 valid, can't get 3
  });

  it("sums to 1 over its support", () => {
    let total = 0;
    for (let x = 0; x <= 3; x++) total += hypergeometricPmf(20, 8, 3, x);
    expect(total).toBeCloseTo(1, 10);
  });
});

describe("hypergeometricAtLeast", () => {
  it("equals the pmf tail", () => {
    const atLeast2 =
      hypergeometricPmf(20, 8, 3, 2) + hypergeometricPmf(20, 8, 3, 3);
    expect(hypergeometricAtLeast(20, 8, 3, 2)).toBeCloseTo(atLeast2, 10);
  });
});

describe("binomial", () => {
  it("pmf matches a hand-computed value", () => {
    // 15 unknown dice, p=1/6, exactly 3: C(15,3)(1/6)^3(5/6)^12
    const expected =
      choose(15, 3) * Math.pow(1 / 6, 3) * Math.pow(5 / 6, 12);
    expect(binomialPmf(15, 1 / 6, 3)).toBeCloseTo(expected, 12);
  });

  it("atLeast 0 is certain and full tail sums to 1", () => {
    expect(binomialAtLeast(15, 1 / 6, 0)).toBeCloseTo(1, 12);
    let total = 0;
    for (let k = 0; k <= 15; k++) total += binomialPmf(15, 1 / 6, k);
    expect(total).toBeCloseTo(1, 10);
  });

  it("atLeast is monotonically non-increasing in k", () => {
    let prev = 1;
    for (let k = 1; k <= 15; k++) {
      const cur = binomialAtLeast(15, 1 / 6, k);
      expect(cur).toBeLessThanOrEqual(prev + 1e-12);
      prev = cur;
    }
  });
});
