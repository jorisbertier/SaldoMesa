/** Smallest 1, 2 or 5 × 10ⁿ step that covers `span` in at most `count` steps. */
export function niceStep(span: number, count: number) {
  if (span <= 0) return 1
  const rough = span / count
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const factor = [1, 2, 5, 10].find((candidate) => candidate * magnitude >= rough) ?? 10
  return factor * magnitude
}
