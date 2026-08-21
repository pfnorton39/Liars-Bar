import { describe, it, expect } from "vitest";
import { analyzeCardClaim, suggestClaimSize, DECK_PRESETS } from "./cardMode";

const standard = DECK_PRESETS[0];

describe("analyzeCardClaim", () => {
  it("computes the unknown pool from your point of view", () => {
    const r = analyzeCardClaim({
      deck: standard,
      myValidCards: 2,
      myHandSize: 5,
      revealedTotal: 0,
      revealedValid: 0,
      claimCount: 1,
    });
    // 20 total - 5 in hand - 0 revealed = 15 unknown; 8 valid - 2 mine = 6 valid.
    expect(r.unknownCards).toBe(15);
    expect(r.unknownValid).toBe(6);
    // P(1 random unknown card valid) = 6/15 = 0.4
    expect(r.pClaimTrueByCounting).toBeCloseTo(6 / 15, 10);
  });

  it("flags an impossible claim as a near-certain bluff", () => {
    const r = analyzeCardClaim({
      deck: standard,
      myValidCards: 7, // you hold 7 of the 8 valid cards
      myHandSize: 5,
      revealedTotal: 0,
      revealedValid: 0,
      claimCount: 3,
    });
    expect(r.unknownValid).toBe(1);
    expect(r.pClaimTrueByCounting).toBe(0); // can't produce 3 valid
    expect(r.pBluff).toBe(1);
    expect(r.recommendation).toBe("call");
  });

  it("treats a near coin-flip claim as borderline", () => {
    const r = analyzeCardClaim({
      deck: standard,
      myValidCards: 0,
      myHandSize: 5,
      revealedTotal: 0,
      revealedValid: 0,
      claimCount: 1,
      myPulls: 0,
      opponentPulls: 0,
    });
    // 8 valid among 15 unknown -> truth chance 8/15 ~ 0.53: essentially even.
    expect(r.pClaimTrueByCounting).toBeCloseTo(8 / 15, 10);
    expect(r.recommendation).toBe("borderline");
  });

  it("recommends trusting a very believable claim", () => {
    const r = analyzeCardClaim({
      deck: standard,
      myValidCards: 0,
      myHandSize: 5,
      revealedTotal: 6, // six liar cards already burned
      revealedValid: 0,
      claimCount: 1,
      myPulls: 0,
      opponentPulls: 0,
    });
    // 8 valid among 9 unknown -> truth chance ~0.89, so calling is clearly bad.
    expect(r.pClaimTrueByCounting).toBeCloseTo(8 / 9, 10);
    expect(r.recommendation).toBe("trust");
  });

  it("blends opponent bluff history in odds space", () => {
    const base = analyzeCardClaim({
      deck: standard,
      myValidCards: 0,
      myHandSize: 5,
      revealedTotal: 0,
      revealedValid: 0,
      claimCount: 2,
    });
    const withHistory = analyzeCardClaim({
      deck: standard,
      myValidCards: 0,
      myHandSize: 5,
      revealedTotal: 0,
      revealedValid: 0,
      claimCount: 2,
      opponentBluffRate: 0.9,
      behaviouralWeight: 0.5,
    });
    // A known heavy bluffer should raise the bluff probability.
    expect(withHistory.pBluff).toBeGreaterThan(base.pBluff);
  });

  it("weight 0 leaves counting untouched", () => {
    const r = analyzeCardClaim({
      deck: standard,
      myValidCards: 1,
      revealedTotal: 0,
      revealedValid: 0,
      claimCount: 2,
      opponentBluffRate: 0.99,
      behaviouralWeight: 0,
    });
    expect(r.pBluff).toBeCloseTo(1 - r.pClaimTrueByCounting, 10);
  });
});

describe("suggestClaimSize", () => {
  it("caps at the per-turn maximum", () => {
    expect(suggestClaimSize(5).maxTruthful).toBe(3);
  });
  it("reports zero valid cards", () => {
    expect(suggestClaimSize(0).maxTruthful).toBe(0);
  });
  it("returns the exact holding when below the cap", () => {
    expect(suggestClaimSize(2).maxTruthful).toBe(2);
  });
});
