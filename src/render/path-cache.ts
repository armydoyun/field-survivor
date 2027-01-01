/** 흔들린 도형의 경로 보관함. 같은 모양 · 같은 장은 한 번만 만든다(매 프레임 다시 셈하지 않는다). */

/** 모양이 계속 바뀌는 것이 섞여도 늘기만 하지 않게 한다. */
const LIMIT = 600;
const paths = new Map<string, Path2D>();

export function cachedPath(key: string, draw: (path: Path2D) => void): Path2D {
  const kept = paths.get(key);
  if (kept) return kept;
  const path = new Path2D();
  draw(path);
  if (paths.size >= LIMIT) paths.clear();
  paths.set(key, path);
  return path;
}
