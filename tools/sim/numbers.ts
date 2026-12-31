/** 측정 도구들이 함께 쓰는 셈과 글. */

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  if (sorted.length === 0) return NaN;
  return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle) - 1]) / 2;
}

export const percent = (value: number) => `${(100 * value).toFixed(0)}%`;
