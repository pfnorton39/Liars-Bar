import { binomialAtLeast, binomialPmf, clamp01 } from "./math";

export const DICE_FACES = 6;
export const DEFAULT_DICE_PER_PLAYER = 5;

export interface Bid {
  quantity: number;
  face: number; // 1..6
}

export interface DiceInput {
  alivePlayers: number;
  dicePerPlayer?: number;
  /** Your own dice values (1..6). Length should equal dicePerPlayer. */
  myDice: number[];
  /** Traditional rules: 1s are wild and count toward any other face. */
  onesWild: boolean;
  /** The current bid on the table that you are facing. */
  currentBid: Bid;
  /** Poison vials YOU have already drunk (2 = eliminated). Optional. */
  myPoison?: number;
}

export type DiceRecommendation = "call" | "raise" | "borderline";

export interface DiceResult {
  totalDice: number;
  unknownDice: number;
  /** Matches guaranteed by your own dice for the bid face. */
  myMatches: number;
  /** Per-unknown-die probability of matching the bid face. */
  perDieProbability: number;
  /** Expected total count of the bid face across all dice. */
  expectedTotal: number;
  /** Probability the current bid is true (>= quantity of the face exist). */
  pBidTrue: number;
  /** Probability the count is exactly the bid quantity ("Spot On"). */
  pSpotOn: number;
  recommendation: DiceRecommendation;
  confidence: number;
  /** A believable legal raise you could make instead of calling, if any. */
  suggestedRaise: (Bid & { pTrue: number }) | null;
  reasons: string[];
}

function faceMatchProbability(face: number, onesWild: boolean): number {
  // Each die shows the target face with prob 1/6; wild 1s add another 1/6
  // unless the bid itself is on face 1.
  if (onesWild && face !== 1) return 2 / DICE_FACES;
  return 1 / DICE_FACES;
}

function countMyMatches(
  myDice: number[],
  face: number,
  onesWild: boolean,
): number {
  return myDice.filter((d) => d === face || (onesWild && face !== 1 && d === 1))
    .length;
}

/** Is `next` a legal raise over `prev` (raise quantity for any face, or same quantity with higher face)? */
export function isLegalRaise(prev: Bid, next: Bid): boolean {
  if (next.face < 1 || next.face > DICE_FACES) return false;
  if (next.quantity > prev.quantity) return true;
  if (next.quantity === prev.quantity && next.face > prev.face) return true;
  return false;
}

export function analyzeDiceBid(input: DiceInput): DiceResult {
  const dicePerPlayer = input.dicePerPlayer ?? DEFAULT_DICE_PER_PLAYER;
  const totalDice = input.alivePlayers * dicePerPlayer;
  const unknownDice = Math.max(0, totalDice - input.myDice.length);
  const { face, quantity } = input.currentBid;

  const myMatches = countMyMatches(input.myDice, face, input.onesWild);
  const perDieProbability = faceMatchProbability(face, input.onesWild);
  const need = quantity - myMatches;

  const expectedTotal = myMatches + unknownDice * perDieProbability;
  const pBidTrue =
    need <= 0 ? 1 : binomialAtLeast(unknownDice, perDieProbability, need);
  const pSpotOn =
    need < 0 || need > unknownDice
      ? 0
      : binomialPmf(unknownDice, perDieProbability, need);

  const reasons: string[] = [];
  reasons.push(
    `You hold ${myMatches} of face ${face}; ${unknownDice} unknown dice at ${(perDieProbability * 100).toFixed(0)}% each (expected total ${expectedTotal.toFixed(1)}).`,
  );
  reasons.push(`Bid of ${quantity}×${face} is true ${(pBidTrue * 100).toFixed(1)}% of the time.`);

  // Cautious when you already carry a poison (losing a challenge eliminates you).
  const poison = input.myPoison ?? 0;
  const callMargin = poison >= 1 ? 0.15 : 0.05;

  let recommendation: DiceRecommendation;
  if (pBidTrue < 0.5 - callMargin) recommendation = "call";
  else if (pBidTrue > 0.5 + callMargin) recommendation = "raise";
  else recommendation = "borderline";

  if (poison >= 1 && recommendation === "call") {
    reasons.push(
      "You already have 1 poison, so only call when clearly ahead — losing eliminates you.",
    );
  }

  const suggestedRaise = suggestRaise(input, totalDice);
  if (recommendation !== "call" && suggestedRaise) {
    reasons.push(
      `Believable raise: ${suggestedRaise.quantity}×${suggestedRaise.face} (${(suggestedRaise.pTrue * 100).toFixed(0)}% true).`,
    );
  }
  if (recommendation === "call") {
    reasons.push("The bid is unlikely — calling liar is favoured.");
  }

  const confidence = clamp01(Math.abs(pBidTrue - 0.5) * 2);

  return {
    totalDice,
    unknownDice,
    myMatches,
    perDieProbability,
    expectedTotal,
    pBidTrue,
    pSpotOn,
    recommendation,
    confidence,
    suggestedRaise,
    reasons,
  };
}

/**
 * Find a legal raise with the highest truth probability, preferring the most
 * believable (>=50%) option and otherwise the least risky forced bluff.
 */
export function suggestRaise(
  input: DiceInput,
  totalDice: number,
): (Bid & { pTrue: number }) | null {
  const unknownDice = Math.max(0, totalDice - input.myDice.length);
  const maxQuantity = totalDice;
  let best: (Bid & { pTrue: number }) | null = null;

  for (let q = input.currentBid.quantity; q <= maxQuantity; q++) {
    for (let f = 1; f <= DICE_FACES; f++) {
      const candidate: Bid = { quantity: q, face: f };
      if (!isLegalRaise(input.currentBid, candidate)) continue;
      const p = faceMatchProbability(f, input.onesWild);
      const myMatches = countMyMatches(input.myDice, f, input.onesWild);
      const need = q - myMatches;
      const pTrue =
        need <= 0 ? 1 : binomialAtLeast(unknownDice, p, need);
      if (best === null) {
        best = { ...candidate, pTrue };
        continue;
      }
      const bestBelievable = best.pTrue >= 0.5;
      const candBelievable = pTrue >= 0.5;
      // Prefer the smallest believable raise; otherwise the highest pTrue.
      if (candBelievable && !bestBelievable) {
        best = { ...candidate, pTrue };
      } else if (candBelievable && bestBelievable) {
        // both believable: keep the earliest (smallest) legal raise already stored
      } else if (!candBelievable && !bestBelievable && pTrue > best.pTrue) {
        best = { ...candidate, pTrue };
      }
    }
  }
  return best;
}
