import { clamp01, hypergeometricPmf } from "./math";
import { nextShotDeathProbability } from "./roulette";

/**
 * Deck composition for a Liar's Deck variant, expressed only in the terms the
 * probability model needs: the total number of cards in the deck and how many
 * of them are "valid" for the declared table type (matching rank + wilds).
 */
export interface DeckPreset {
  id: string;
  label: string;
  totalCards: number;
  /** Cards that count as the table type for a round (rank copies + wilds). */
  validCards: number;
  handSize: number;
  note?: string;
}

export const DECK_PRESETS: DeckPreset[] = [
  {
    id: "standard",
    label: "Standard (20 cards)",
    totalCards: 20,
    validCards: 8, // 6 of the table rank + 2 Jokers
    handSize: 5,
    note: "6 Aces / 6 Kings / 6 Queens / 2 Jokers. 8 valid, 12 liars.",
  },
  {
    id: "chaos",
    label: "Chaos (12 cards)",
    totalCards: 12,
    validCards: 6, // 5 of the table rank + Master (wild); adjust if your lobby differs
    handSize: 3,
    note: "5 Kings / 5 Queens / 1 Chaos / 1 Master. Verify wild rules for your lobby.",
  },
  {
    id: "large",
    label: "Large (28 cards)",
    totalCards: 28,
    validCards: 12, // 8 of the table rank + 4 Jokers
    handSize: 7,
    note: "8 Aces / 8 Kings / 8 Queens / 4 Jokers. 12 valid, 16 liars.",
  },
];

export interface CardClaimInput {
  deck: Pick<DeckPreset, "totalCards" | "validCards" | "handSize">;
  /** Number of valid (table-type or wild) cards currently in your own hand. */
  myValidCards: number;
  /** Your current hand size (defaults to deck.handSize). */
  myHandSize?: number;
  /** Total cards already revealed publicly this round (played+shown, consequences). */
  revealedTotal: number;
  /** How many of those revealed cards were valid for the table type. */
  revealedValid: number;
  /** How many cards the opponent just played, claiming all are the table type. */
  claimCount: number;
  /** Opponent's estimated bluff rate in [0,1] (from history). Optional. */
  opponentBluffRate?: number;
  /** Confidence weight in [0,1] for the behavioural estimate. Optional. */
  behaviouralWeight?: number;
  /** Trigger pulls YOU have already survived this game. */
  myPulls?: number;
  /** Trigger pulls the OPPONENT has already survived this game. */
  opponentPulls?: number;
}

export type CardRecommendation = "call" | "trust" | "borderline";

export interface CardClaimResult {
  /** Unknown cards from your point of view (opponents' hands + undealt deck). */
  unknownCards: number;
  /** Valid cards among the unknown pool. */
  unknownValid: number;
  /** Expected number of valid cards in a random opponent card. */
  expectedValidPerCard: number;
  /**
   * Probability the just-played cards are all genuinely valid, treating the
   * opponent's specific cards as a random draw from the unknown pool
   * (pure card-counting, no behavioural assumptions).
   */
  pClaimTrueByCounting: number;
  /** Bluff probability after blending counting with the opponent's track record. */
  pBluff: number;
  /** Your death probability if you call and are wrong (they were truthful). */
  myShotRiskIfCall: number;
  /** Opponent death probability if you call and are right (they lied). */
  opponentShotRiskIfCall: number;
  /** Expected net shots landed on the opponent minus on you, if you call. */
  callExpectedValue: number;
  recommendation: CardRecommendation;
  /** How strongly the numbers favour the recommendation, in [0,1]. */
  confidence: number;
  reasons: string[];
}

/** Blend two probabilities in odds (logit) space with weight w on the second. */
function blendOdds(pBase: number, pOther: number, w: number): number {
  const eps = 1e-6;
  const a = clamp01(pBase);
  const b = clamp01(pOther);
  const oddsA = Math.max(eps, a) / Math.max(eps, 1 - a);
  const oddsB = Math.max(eps, b) / Math.max(eps, 1 - b);
  const blended = Math.pow(oddsA, 1 - w) * Math.pow(oddsB, w);
  return clamp01(blended / (1 + blended));
}

export function analyzeCardClaim(input: CardClaimInput): CardClaimResult {
  const handSize = input.myHandSize ?? input.deck.handSize;
  const unknownCards = Math.max(
    0,
    input.deck.totalCards - handSize - input.revealedTotal,
  );
  const unknownValid = Math.max(
    0,
    Math.min(
      unknownCards,
      input.deck.validCards - input.myValidCards - input.revealedValid,
    ),
  );
  const k = Math.max(1, Math.floor(input.claimCount));

  const expectedValidPerCard =
    unknownCards > 0 ? unknownValid / unknownCards : 0;

  // Probability all k played cards are valid = C(unknownValid, k)/C(unknownCards, k).
  const pClaimTrueByCounting =
    unknownCards >= k
      ? hypergeometricPmf(unknownCards, unknownValid, k, k)
      : 0;

  const pBluffByCounting = clamp01(1 - pClaimTrueByCounting);

  const w = clamp01(input.behaviouralWeight ?? 0);
  const pBluff =
    input.opponentBluffRate === undefined || w === 0
      ? pBluffByCounting
      : blendOdds(pBluffByCounting, clamp01(input.opponentBluffRate), w);

  const pClaimTrue = clamp01(1 - pBluff);

  const myDeath = nextShotDeathProbability(input.myPulls ?? 0);
  const theirDeath = nextShotDeathProbability(input.opponentPulls ?? 0);

  const myShotRiskIfCall = pClaimTrue * myDeath;
  const opponentShotRiskIfCall = pBluff * theirDeath;
  const callExpectedValue = opponentShotRiskIfCall - myShotRiskIfCall;

  const reasons: string[] = [];
  reasons.push(
    `${unknownValid} valid cards among ${unknownCards} unknown (${(expectedValidPerCard * 100).toFixed(0)}% per card).`,
  );
  if (unknownValid < k) {
    reasons.push(
      `Only ${unknownValid} valid cards can exist outside your hand, so a claim of ${k} is impossible unless you miscounted — near-certain bluff.`,
    );
  }
  reasons.push(
    `Card-counting truth chance ${(pClaimTrueByCounting * 100).toFixed(1)}%.`,
  );
  if (w > 0 && input.opponentBluffRate !== undefined) {
    reasons.push(
      `Adjusted for opponent bluff rate ${(input.opponentBluffRate * 100).toFixed(0)}% (weight ${(w * 100).toFixed(0)}%).`,
    );
  }

  const epsilon = 0.02;
  let recommendation: CardRecommendation;
  if (callExpectedValue > epsilon) recommendation = "call";
  else if (callExpectedValue < -epsilon) recommendation = "trust";
  else recommendation = "borderline";

  if (recommendation === "call") {
    reasons.push(
      `Calling favours you: ${(opponentShotRiskIfCall * 100).toFixed(1)}% shot on them vs ${(myShotRiskIfCall * 100).toFixed(1)}% on you.`,
    );
  } else if (recommendation === "trust") {
    reasons.push(
      `Trusting is safer: calling risks ${(myShotRiskIfCall * 100).toFixed(1)}% shot on you vs only ${(opponentShotRiskIfCall * 100).toFixed(1)}% on them.`,
    );
  } else {
    reasons.push("Roughly a coin flip — decide on reads and table position.");
  }

  const confidence = clamp01(
    Math.abs(callExpectedValue) / Math.max(myDeath, theirDeath, 1e-6),
  );

  return {
    unknownCards,
    unknownValid,
    expectedValidPerCard,
    pClaimTrueByCounting,
    pBluff,
    myShotRiskIfCall,
    opponentShotRiskIfCall,
    callExpectedValue,
    recommendation,
    confidence,
    reasons,
  };
}

/** Largest claim you can make truthfully right now, plus a bluff suggestion. */
export function suggestClaimSize(
  myValidCards: number,
  maxPerTurn = 3,
): { maxTruthful: number; note: string } {
  const maxTruthful = Math.min(myValidCards, maxPerTurn);
  if (maxTruthful >= maxPerTurn) {
    return {
      maxTruthful,
      note: `You can honestly play up to ${maxPerTurn} — a confident full play is hard to read.`,
    };
  }
  if (maxTruthful === 0) {
    return {
      maxTruthful: 0,
      note: "You have no valid cards: any claim is a bluff. Prefer a small 1-card claim or pass pressure on.",
    };
  }
  return {
    maxTruthful,
    note: `You can honestly claim up to ${maxTruthful}. Claiming more is a bluff.`,
  };
}
