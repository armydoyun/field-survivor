/** 저장에서 읽은 것은 무엇이든 들어 있을 수 있다. 하나씩 확인하며 꺼낸다. */

export type Loose = Record<string, unknown>;

export function object(value: unknown): Loose {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Loose)
    : {};
}

/** 0 이상의 유한한 수가 아니면 0 */
export function amount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}
