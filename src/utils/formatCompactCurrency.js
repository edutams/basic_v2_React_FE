/**
 * K/M/B-abbreviated Naira figure for chart centers, axis labels and trend
 * deltas — never for stat cards or tables, which must always show the full
 * figure. Single source of truth: every Finance page's local `constants.js`
 * re-exports this instead of redefining its own (often-broken, just-an-alias)
 * copy.
 */
export function formatCompact(amount) {
  const value = Number(amount) || 0;
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `₦${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (abs >= 1_000_000) return `₦${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1_000) return `₦${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return `₦${value.toLocaleString('en-NG')}`;
}
