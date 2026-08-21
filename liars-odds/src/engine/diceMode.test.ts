import { describe, it, expect } from "vitest";
import { analyzeDiceBid, isLegalRaise } from "./diceMode";

describe("isLegalRaise", () => {
  it("allows higher quantity with any face", () => {
    expect(isLegalRaise({ quantity: 3, face: 4 }, { quantity: 4, face: 2 })).toBe(true);
  });
  it("allows same quantity only with a higher face", () => {
    expect(isLegalRaise({ quantity: 3, face: 4 }, { quantity: 3, face: 5 })).toBe(true);
    expect(isLegalRaise({ quantity: 3, face: 4 }, { quantity: 3, face: 3 })).toBe(false);
  });
  it("rejects lower quantity", () => {
    expect(isLegalRaise({ quantity: 3, face: 4 }, { quantity: 2, face: 6 })).toBe(false);
  });
});

describe("analyzeDiceBid", () => {
  it("counts your own dice as guaranteed matches", () => {
    const r = analyzeDiceBid({
      alivePlayers: 4,
      myDice: [4, 4, 2, 6, 1],
      onesWild: false,
      currentBid: { quantity: 2, face: 4 },
    });
    expect(r.totalDice).toBe(20);
    expect(r.unknownDice).toBe(15);
    expect(r.myMatches).toBe(2); // two 4s
    // need = 0 -> bid already guaranteed by your own dice.
    expect(r.pBidTrue).toBe(1);
    expect(r.recommendation).toBe("raise");
  });

  it("treats ones as wild under traditional rules", () => {
    const r = analyzeDiceBid({
      alivePlayers: 2,
      myDice: [1, 1, 3, 3, 3],
      onesWild: true,
      currentBid: { quantity: 2, face: 3 },
    });
    // three 3s + two wild 1s = 5 matches already.
    expect(r.myMatches).toBe(5);
    expect(r.perDieProbability).toBeCloseTo(2 / 6, 10);
    expect(r.pBidTrue).toBe(1);
  });

  it("calls an outrageous bid", () => {
    const r = analyzeDiceBid({
      alivePlayers: 2, // 10 dice total, 5 unknown
      myDice: [2, 3, 4, 5, 6],
      onesWild: false,
      currentBid: { quantity: 6, face: 1 }, // need 6 ones among 5 unknown dice
    });
    expect(r.myMatches).toBe(0);
    expect(r.pBidTrue).toBe(0); // impossible: only 5 unknown dice
    expect(r.recommendation).toBe("call");
  });

  it("expected total uses the wild-adjusted per-die probability", () => {
    const r = analyzeDiceBid({
      alivePlayers: 4, // 20 dice, 15 unknown
      myDice: [4, 4, 2, 6, 5],
      onesWild: true,
      currentBid: { quantity: 8, face: 4 },
    });
    // myMatches = 2; unknown expected = 15 * (2/6) = 5 -> expectedTotal 7.
    expect(r.expectedTotal).toBeCloseTo(7, 10);
  });

  it("suggests a legal, believable raise when not calling", () => {
    const r = analyzeDiceBid({
      alivePlayers: 4,
      myDice: [4, 4, 4, 2, 6],
      onesWild: false,
      currentBid: { quantity: 3, face: 4 },
    });
    expect(r.suggestedRaise).not.toBeNull();
    if (r.suggestedRaise) {
      expect(
        isLegalRaise({ quantity: 3, face: 4 }, r.suggestedRaise),
      ).toBe(true);
    }
  });
});
