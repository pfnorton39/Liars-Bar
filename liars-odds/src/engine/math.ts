/**
 * Small, dependency-free probability helpers used by both game modes.
 *
 * All counts in this project are tiny (a 20-card deck, at most ~40 dice), so a
 * straightforward multiplicative binomial coefficient keeps intermediate values
 * well within IEEE-754 exact-integer range and avoids factorial overflow.
 */

/** Binomial coefficient C(n, k) as a floating point number. Returns 0 when out of range. */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n || n < 0) return 0;
  const kk = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= kk; i++) {
    result = (result * (n - kk + i)) / i;
  }
  return result;
}

/** Clamp a probability into [0, 1] to guard against tiny floating point drift. */
export function clamp01(p: number): number {
  if (Number.isNaN(p)) return 0;
  return Math.min(1, Math.max(0, p));
}

/**
 * Hypergeometric pmf: probability of drawing exactly `x` successes when taking
 * `draws` items without replacement from a population of size `N` that contains
 * `K` successes.
 */
export function hypergeometricPmf(
  N: number,
  K: number,
  draws: number,
  x: number,
): number {
  if (x < 0 || x > draws || x > K) return 0;
  if (draws - x > N - K) return 0;
  const denom = choose(N, draws);
  if (denom === 0) return 0;
  return (choose(K, x) * choose(N - K, draws - x)) / denom;
}

/** Probability of drawing at least `x` successes (hypergeometric). */
export function hypergeometricAtLeast(
  N: number,
  K: number,
  draws: number,
  x: number,
): number {
  const start = Math.max(0, x);
  const end = Math.min(draws, K);
  let total = 0;
  for (let i = start; i <= end; i++) {
    total += hypergeometricPmf(N, K, draws, i);
  }
  return clamp01(total);
}

/** Binomial pmf: probability of exactly `k` successes in `n` independent trials. */
export function binomialPmf(n: number, p: number, k: number): number {
  if (k < 0 || k > n) return 0;
  return choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

/** Probability of at least `k` successes in `n` trials with success probability `p`. */
export function binomialAtLeast(n: number, p: number, k: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let total = 0;
  for (let i = k; i <= n; i++) {
    total += binomialPmf(n, p, i);
  }
  return clamp01(total);
}
