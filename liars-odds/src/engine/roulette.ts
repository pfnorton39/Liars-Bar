import { clamp01 } from "./math";

/**
 * Liar's Deck revolver model.
 *
 * Each player has a six-chamber revolver loaded with a single bullet in a random
 * chamber. The cylinder advances one chamber per trigger pull and is NOT
 * re-spun, so after surviving `pullsTaken` blanks the bullet is uniformly among
 * the remaining `6 - pullsTaken` chambers. Hence the next pull is lethal with
 * probability 1 / (6 - pullsTaken).
 */
export const REVOLVER_CHAMBERS = 6;

/** Probability the next trigger pull is lethal, given prior survived pulls. */
export function nextShotDeathProbability(
  pullsTaken: number,
  chambers: number = REVOLVER_CHAMBERS,
): number {
  const remaining = chambers - pullsTaken;
  if (remaining <= 0) return 1; // Should already be eliminated; treat as certain.
  return clamp01(1 / remaining);
}
