import { describe, it, expect } from "vitest";
import {
  emptyPlayer,
  bluffRate,
  evidenceStrength,
  callAccuracy,
} from "./history";

describe("bluffRate", () => {
  it("returns the neutral prior mean with no evidence", () => {
    expect(bluffRate(emptyPlayer("p1", "Alice"))).toBeCloseTo(0.5, 10);
  });

  it("moves toward observed frequency as reveals accumulate", () => {
    const p = { ...emptyPlayer("p1", "Alice"), bluffsRevealed: 8, truthsRevealed: 2 };
    // Beta(1+8, 1+2) mean = 9/12 = 0.75
    expect(bluffRate(p)).toBeCloseTo(0.75, 10);
  });

  it("respects a custom prior", () => {
    const p = { ...emptyPlayer("p1", "Alice"), bluffsRevealed: 1, truthsRevealed: 1 };
    expect(bluffRate(p, { alpha: 10, beta: 10 })).toBeCloseTo(11 / 22, 10);
  });
});

describe("evidenceStrength", () => {
  it("is zero with no reveals and grows with data", () => {
    expect(evidenceStrength(emptyPlayer("p", "x"))).toBe(0);
    const p = { ...emptyPlayer("p", "x"), bluffsRevealed: 4, truthsRevealed: 4 };
    expect(evidenceStrength(p)).toBeCloseTo(8 / 12, 10);
  });
});

describe("callAccuracy", () => {
  it("is null before any calls", () => {
    expect(callAccuracy(emptyPlayer("p", "x"))).toBeNull();
  });
  it("computes correct/total", () => {
    const p = { ...emptyPlayer("p", "x"), callsCorrect: 3, callsWrong: 1 };
    expect(callAccuracy(p)).toBeCloseTo(0.75, 10);
  });
});
