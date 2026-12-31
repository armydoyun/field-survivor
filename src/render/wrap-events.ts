/** 감싸기가 통한 순간 → 연출: 펴기 · 닦기 · 종이 걸림. */
import type { GameEvent } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { COLOR } from './palette.ts';
import { burstCalm } from './particles.ts';

type WrapEvent = Extract<GameEvent, { type: 'wrap' }>;

const WORDS: Record<WrapEvent['wrap'], string> = {
  unfold: '펴기!',
  wipe: '닦기!',
  jam: '종이 걸림!',
};

/** 구겨진 뭉치가 펴지며 종이 조각이 사방으로 날린다. */
function unfold(fx: Effects, event: WrapEvent, calm: boolean): void {
  const { x, y, radius } = event;
  burstCalm(
    fx.particles,
    event,
    { count: 40, speed: 320, color: COLOR.paperBright, size: 6 },
    calm,
  );
  burstCalm(fx.particles, event, { count: 20, speed: 260, color: COLOR.inkSoft }, calm);
  fx.rings.push({ x, y, radius: radius * 3, color: COLOR.mine, age: 0, total: 0.6 });
}

/** 웅덩이가 문질러 지워진다. */
function wipe(fx: Effects, event: WrapEvent, calm: boolean): void {
  const { x, y, radius } = event;
  const crumbs = { count: 26, speed: radius * 3, color: COLOR.inkSoft, shape: 'crumb' } as const;
  burstCalm(fx.particles, event, crumbs, calm);
  burstCalm(fx.particles, event, { count: 24, speed: radius * 4, color: COLOR.paperBright }, calm);
  fx.rings.push({ x, y, radius: radius * 1.5, color: COLOR.mine, age: 0, total: 0.45 });
}

/** 파쇄기에 종이가 걸려 둥근 부스러기가 튄다. */
function jam(fx: Effects, event: WrapEvent, calm: boolean): void {
  const { x, y, radius } = event;
  const crumbs = { count: 30, speed: 420, color: COLOR.ink, shape: 'crumb' } as const;
  burstCalm(fx.particles, event, crumbs, calm);
  burstCalm(fx.particles, event, { count: 24, speed: 240, color: COLOR.steel, size: 5 }, calm);
  fx.rings.push({ x, y, radius: radius * 2.6, color: COLOR.mine, age: 0, total: 0.5 });
}

export function addWrap(fx: Effects, event: WrapEvent, calm: boolean): void {
  if (event.wrap === 'unfold') unfold(fx, event, calm);
  else if (event.wrap === 'wipe') wipe(fx, event, calm);
  else jam(fx, event, calm);
  fx.shake = Math.max(fx.shake, event.wrap === 'wipe' ? 4 : 9);
  fx.labels.push({
    x: event.x,
    y: event.y - event.radius - 24,
    text: WORDS[event.wrap],
    size: 34,
    color: COLOR.mine,
    age: 0,
    total: 1.3,
    marked: !calm,
  });
}
