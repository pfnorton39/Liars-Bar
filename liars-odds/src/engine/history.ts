/**
 * Per-player behavioural model.
 *
 * Everything here is derived ONLY from publicly observable outcomes: when a
 * challenge resolves, every player sees whether the accused had actually lied.
 * We keep a running tally per player and model their bluff tendency as a Beta
 * distribution, which is the standard conjugate prior for a Bernoulli "did they
 * bluff this turn?" process. The posterior mean is a smoothed bluff rate that
 * starts at the neutral prior and moves toward the observed frequency as
 * evidence accumulates.
 */

export interface PlayerRecord {
  id: string;
  name: string;
  /** Times this player made a claim that was revealed to be a lie. */
  bluffsRevealed: number;
  /** Times this player made a claim that was revealed to be truthful. */
  truthsRevealed: number;
  /** Times this player called "liar" and was correct. */
  callsCorrect: number;
  /** Times this player called "liar" and was wrong. */
  callsWrong: number;
}

/** Strength of the Beta(priorAlpha, priorBeta) prior on the bluff rate. */
export interface BluffPrior {
  alpha: number;
  beta: number;
}

/** Neutral prior: expects a 50% bluff rate with the weight of ~2 observations. */
export const DEFAULT_BLUFF_PRIOR: BluffPrior = { alpha: 1, beta: 1 };

export function emptyPlayer(id: string, name: string): PlayerRecord {
  return {
    id,
    name,
    bluffsRevealed: 0,
    truthsRevealed: 0,
    callsCorrect: 0,
    callsWrong: 0,
  };
}

/**
 * Posterior mean of the player's bluff rate given observed reveals.
 * Returns the prior mean when no reveals have been observed yet.
 */
export function bluffRate(
  player: PlayerRecord,
  prior: BluffPrior = DEFAULT_BLUFF_PRIOR,
): number {
  const alpha = prior.alpha + player.bluffsRevealed;
  const beta = prior.beta + player.truthsRevealed;
  return alpha / (alpha + beta);
}

/**
 * A rough confidence measure in [0, 1): how much observed evidence backs the
 * bluff-rate estimate. Zero reveals → 0; grows toward 1 as reveals accumulate.
 */
export function evidenceStrength(player: PlayerRecord): number {
  const reveals = player.bluffsRevealed + player.truthsRevealed;
  return reveals / (reveals + 4);
}

/** Accuracy of this player's own "liar" calls, or null if they have never called. */
export function callAccuracy(player: PlayerRecord): number | null {
  const total = player.callsCorrect + player.callsWrong;
  if (total === 0) return null;
  return player.callsCorrect / total;
}
