/** Format a probability in [0,1] as a percentage string. */
export function pct(p: number): string {
  return `${(p * 100).toFixed(1)}%`;
}
