/** 화면 위의 보스 체력 띠. */
import { bossData } from '../data/bosses.ts';
import type { BossId, GameState } from '../sim/types.ts';
import { h } from './dom.ts';
import { createGauge } from './gauge.ts';

/** 보스 체력 띠. 둘이 함께 있으면 아래로 쌓는다. */
export function createBossBars() {
  const root = h('div', { class: 'boss-bars' });
  const bars = new Map<number, { root: HTMLElement; gauge: ReturnType<typeof createGauge> }>();
  return {
    root,
    /** 새 띠가 생겼으면 true */
    update(state: Readonly<GameState>): boolean {
      let added = false;
      const bosses = state.enemies.filter((enemy) => enemy.rank === 'boss' && enemy.hp > 0);
      for (const [id, bar] of bars) {
        if (bosses.some((boss) => boss.id === id)) continue;
        bar.root.remove();
        bars.delete(id);
      }
      for (const boss of bosses) {
        let bar = bars.get(boss.id);
        if (!bar) {
          const gauge = createGauge();
          const name = h('span', {}, bossData(boss.type as BossId).name);
          bar = { gauge, root: h('div', { class: 'boss-bar' }, name, gauge.root) };
          bars.set(boss.id, bar);
          root.append(bar.root);
          added = true;
        }
        bar.gauge.set(boss.hp / boss.maxHp);
      }
      return added;
    },
  };
}
