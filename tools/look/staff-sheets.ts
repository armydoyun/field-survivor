/** 오선지의 장면: 새 적과 메트로놈. */
import { METRONOME } from '../../src/data/bosses.ts';
import { NOTE } from '../../src/data/enemies.ts';
import type { GameEvent } from '../../src/sim/types.ts';
import { wrapEvent } from './effect-sheets.ts';
import { annotate, render } from './sheets.ts';
import { elite, emptyState, foe, hazard, join } from './state.ts';

/** 오선지의 바탕과 새 적 */
export function staffSheet(): HTMLCanvasElement {
  const state = emptyState('staff');
  for (let index = 0; index < 5; index += 1) {
    state.enemies.push(foe('note', -520 + index * NOTE.gap, -190, { angle: 0 }));
  }
  state.enemies.push(
    ...join(foe('pair', -250, -190), foe('pair', 0, 0)),
    ...join(foe('pair', -90, -190, { marked: 1 }), foe('pair', 0, 0, { stun: 1 })),
    foe('pair', 90, -190),
    foe('rest', 260, -190),
    foe('staccato', 430, -190),
    foe('staccato', 480, -90, { landing: { x: 580, y: -130 } }),
    elite('note', -520, 60),
    ...join(elite('pair', -330, 60), foe('pair', 0, 0)),
    elite('rest', -100, 60),
    elite('staccato', 80, 60),
  );
  ['dust', 'bug', 'blot'].forEach((id, index) => {
    state.enemies.push(foe(id, 200 + index * 80, 60));
  });
  const points = Array.from({ length: 40 }, (_, index) => ({ x: 200 + index * 6, y: 220 }));
  const cut: GameEvent = { type: 'cut', x: 440, y: 220, points };
  return annotate(render(state, [cut], 0.12), [
    ['음표 한 줄', -460, -140],
    ['쌍음표 · 가두면 지워짐 · 멈칫 · 남은 하나', -100, -140],
    ['쉼표', 260, -110],
    ['스타카토 · 착지 자리', 480, -40],
    ['정예', -230, 140],
    ['끊긴 선', 320, 265],
  ]);
}

/** 메트로놈: 부채의 예고와 침, 행진, 늘임표, 멈춤 */
export function metronomeSheet(): HTMLCanvasElement {
  const state = emptyState('staff');
  const fan = (angle: number) => ({
    type: 'fan' as const,
    angle,
    half: METRONOME.fanHalf,
    radius: METRONOME.fanRadius,
  });
  const wrap = { open: true, cooldown: 0, held: 0, heldTotal: 0 };
  const boss = (x: number, y: number, tilt: number, extra = {}) =>
    foe('metronome', x, y, { memory: { tilt }, ...extra });
  state.enemies.push(
    boss(-440, -140, -0.8),
    boss(-60, -140, 0.8),
    ...[
      { x: 290, timer: METRONOME.holdWarn * 0.75, tilt: 0.3 },
      { x: 490, timer: METRONOME.holdWarn * 0.05, tilt: 0.95 },
    ].map(({ x, timer, tilt }) =>
      boss(x, -140, tilt, { phase: 'windup', timer, wrap: { ...wrap, open: false } }),
    ),
    boss(-440, 210, 0.1),
    boss(-60, 210, 1, { wrap }),
    boss(300, 210, 1, { wrap: { ...wrap, open: false, held: 2.5, heldTotal: 4 } }),
  );
  for (const y of [120, 300]) {
    for (let index = 0; index < 5; index += 1) {
      state.enemies.push(foe('note', -500 + index * NOTE.gap, y, { angle: 0 }));
    }
  }
  state.hazards.push(
    hazard('metronome', -440, -140, fan(0.4), { warn: 0.5, attack: 'beat' }),
    hazard('metronome', -60, -140, fan(-0.3), { attack: 'beat' }),
  );
  return annotate(render(state, [wrapEvent('halt', 300, 210, 56)], 0.15), [
    ['박자 부채의 예고', -440, -50],
    ['침', -60, -50],
    ['늘임표의 예고: 처음', 290, -40],
    ['거의 다 왔을 때', 490, -40],
    ['행진', -440, 330],
    ['늘임표', -60, 310],
    ['멈춤', 300, 310],
  ]);
}
