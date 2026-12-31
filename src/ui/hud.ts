/** 판 도중의 정보: 경험치 · 시각 · 처치 · 무기와 도구 칸 · 도움말. */
import { passiveData } from '../data/passives.ts';
import { LEVELING } from '../data/rules.ts';
import type { GuideId } from '../data/schema.ts';
import type { Settings } from '../data/settings.ts';
import { weaponData } from '../data/weapons.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { createBossBars } from './boss-bars.ts';
import { clock, h, setText } from './dom.ts';
import { createToast } from './toast.ts';

/** 첫 판 안내. 무엇을 언제 띄울지는 app/guides.ts가 정한다. */
const GUIDES: Partial<Record<GuideId, string>> = {
  loop: '지나온 선에 다시 닿아 고리를 만드세요. 안에 갇힌 것이 지워집니다.',
  chest: '도장 상자는 직접 가서 주워야 합니다. 가진 것의 레벨이 저절로 오릅니다.',
};

/** 처음 움직일 때까지 시간이 멈춰 있는 동안 */
const READY = 'WASD · 방향키로 움직이면 시작합니다';

export interface Hud {
  root: HTMLElement;
  notify(events: readonly GameEvent[], state: Readonly<GameState>): void;
  update(
    state: Readonly<GameState>,
    settings: Readonly<Settings>,
    waiting: boolean,
    guide: GuideId | null,
  ): void;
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
  const coach = h('div', { class: 'coach' });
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
    update(state, settings, waiting, guide) {
      const { player, stats } = state;
      xp.style.width = `${Math.min(100, (100 * player.xp) / player.xpNeed).toFixed(1)}%`;
      setText(time, clock(state.time));
      const { tier } = state.config;
      setText(level, tier > 0 ? `Lv ${player.level} · 덧칠 ${tier}` : `Lv ${player.level}`);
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
      const hint = guide ? (GUIDES[guide] ?? '') : '';
      setText(coach, hint);
      coach.hidden = hint === '';
      const sound = settings.sound ? '켜짐' : '꺼짐';
      setText(keys, `ESC 일시정지 · F9 숨기기 · M 소리 ${sound}`);
    },
  };
}
