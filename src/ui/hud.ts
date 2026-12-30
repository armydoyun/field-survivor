import { bossData } from '../data/bosses.ts';
import { LEVELING } from '../data/rules.ts';
import { passiveData } from '../data/passives.ts';
import type { Settings } from '../data/settings.ts';
import { weaponData } from '../data/weapons.ts';
import type { BossId, Choice, GameEvent, GameState } from '../sim/types.ts';
import { cardText } from './cards.ts';
import { clock, h, setText } from './dom.ts';

/** 처음 올가미에 성공할 때까지만 보이는 도움말 */
const COACH = '지나온 파란 선에 다시 닿아 고리를 만드세요. 안에 갇힌 것이 지워집니다.';

/** 처음 움직일 때까지 시간이 멈춰 있는 동안 */
const READY = 'WASD · 방향키로 움직이면 시작합니다';

/** 도장 상자 알림이 남아 있는 시간. 판의 시계를 쓰므로 일시정지하면 함께 멈춘다. */
const TOAST_SECONDS = 4;

function gainText(choice: Choice): string {
  if (choice.kind === 'heal') return `체력 +${choice.amount}`;
  if (choice.kind === 'gold') return `골드 +${choice.amount}`;
  const { title } = cardText(choice);
  return choice.kind === 'evolve' ? `${title} 완성` : `${title} Lv${choice.level}`;
}

/** 게임을 멈추지 않는 알림 */
function createToast() {
  const root = h('div', { class: 'toast' });
  let until = 0;
  let owner: Readonly<GameState> | null = null;
  return {
    root,
    notify(events: readonly GameEvent[], state: Readonly<GameState>): void {
      for (const event of events) {
        if (event.type !== 'chest') continue;
        const gains = event.gains.map((choice) => h('b', {}, gainText(choice)));
        root.replaceChildren(h('span', {}, '도장 상자'), ...gains);
        owner = state;
        until = state.time + TOAST_SECONDS;
      }
    },
    update(state: Readonly<GameState>): void {
      root.hidden = owner !== state || state.time >= until;
    },
  };
}

/** 보스 체력 띠. 둘이 함께 있으면 아래로 쌓는다. */
function createBossBars() {
  const root = h('div', { class: 'boss-bars' });
  const bars = new Map<number, { root: HTMLElement; fill: HTMLElement }>();
  return {
    root,
    update(state: Readonly<GameState>): void {
      const bosses = state.enemies.filter((enemy) => enemy.rank === 'boss' && enemy.hp > 0);
      for (const [id, bar] of bars) {
        if (bosses.some((boss) => boss.id === id)) continue;
        bar.root.remove();
        bars.delete(id);
      }
      for (const boss of bosses) {
        let bar = bars.get(boss.id);
        if (!bar) {
          const fill = h('i');
          const name = h('span', {}, bossData(boss.type as BossId).name);
          bar = { fill, root: h('div', { class: 'boss-bar' }, name, h('div', {}, fill)) };
          bars.set(boss.id, bar);
          root.append(bar.root);
        }
        bar.fill.style.width = `${Math.max(0, (100 * boss.hp) / boss.maxHp).toFixed(1)}%`;
      }
    },
  };
}

export interface Hud {
  root: HTMLElement;
  notify(events: readonly GameEvent[], state: Readonly<GameState>): void;
  update(state: Readonly<GameState>, settings: Readonly<Settings>, waiting: boolean): void;
}

function createSlots(count: number): { root: HTMLElement; fill(items: string[][]): void } {
  const slots = Array.from({ length: count }, () => {
    const name = h('span');
    const level = h('b');
    return { root: h('div', { class: 'slot empty' }, name, level), name, level };
  });
  return {
    root: h('div', { class: 'slots' }, ...slots.map((slot) => slot.root)),
    fill(items) {
      slots.forEach((slot, index) => {
        const [name = '', level = ''] = items[index] ?? [];
        slot.root.classList.toggle('empty', name === '');
        setText(slot.name, name);
        setText(slot.level, level);
      });
    },
  };
}

export function createHud(): Hud {
  const xp = h('div', { class: 'xp-fill' });
  const time = h('div', { class: 'time' });
  const level = h('span', { class: 'level' });
  const kills = h('div', { class: 'kills' });
  const coach = h('div', { class: 'coach' }, COACH);
  const ready = h('div', { class: 'ready' }, READY);
  const keys = h('div', { class: 'keys' });
  const weapons = createSlots(LEVELING.weaponSlots);
  const passives = createSlots(LEVELING.passiveSlots);
  const left = h('div', { class: 'hud-left' }, level, weapons.root, passives.root);
  const bar = h('div', { class: 'xp' }, xp);
  const bosses = createBossBars();
  const toast = createToast();
  const root = h('div', { class: 'hud' }, bar, time, kills, left, bosses.root);
  root.append(toast.root, ready, coach, keys);
  return {
    root,
    notify: toast.notify,
    update(state, settings, waiting) {
      const { player, stats } = state;
      xp.style.width = `${Math.min(100, (100 * player.xp) / player.xpNeed).toFixed(1)}%`;
      setText(time, clock(state.time));
      setText(level, `Lv ${player.level}`);
      setText(kills, `처치 ${stats.kills} · 올가미 ${stats.loops}`);
      weapons.fill(
        state.weapons.map((slot) => {
          const data = weaponData(slot.id);
          const evolved = slot.evolution ? data.evolutions?.[slot.evolution].name : undefined;
          return [evolved ?? data.name, `${slot.level}`];
        }),
      );
      bosses.update(state);
      toast.update(state);
      passives.fill(state.passives.map((slot) => [passiveData(slot.id).name, `${slot.level}`]));
      ready.hidden = !waiting;
      coach.hidden = stats.loops > 0;
      const sound = settings.sound ? '켜짐' : '꺼짐';
      setText(keys, `ESC 일시정지 · F9 숨기기 · M 소리 ${sound}(준비 중)`);
    },
  };
}
