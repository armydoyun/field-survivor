/** 쪽지의 목록과, 적 · 보스가 아닌 쪽지의 글: 낙서 상자 · 완성형 카드 · 덧칠. */
import { BOSSES } from '../bosses.ts';
import { ENEMIES } from '../enemies.ts';
import { LASSO_MAX } from '../lasso.ts';
import type { NoteId } from '../schema.ts';
import { WEAPONS } from '../weapons.ts';
import { BOSS_TEXT } from './bosses.ts';

/** 저장에서 읽을 수 있는 쪽지 전부 */
export const NOTE_IDS: readonly NoteId[] = [
  ...[...ENEMIES, ...BOSSES].map(({ id }): NoteId => `foe:${id}`),
  ...BOSSES.map(({ id }): NoteId => `wrap:${BOSS_TEXT[id].wrap.id}`),
  'box',
  'evolve',
  'coat',
];

export interface NoteText {
  title: string;
  text: string;
}

export const NOTE_TEXT: Record<'box' | 'evolve' | 'coat', NoteText> = {
  box: {
    title: '낙서 상자',
    text: '닿아도 열리지 않아요. 고리로 감싸면 열립니다.',
  },
  evolve: {
    title: '완성형',
    text: `무기 Lv${WEAPONS[0].levels.length}와 올가미 Lv${LASSO_MAX - 1} 다음에는 두 갈래 중 하나를 고릅니다. 이번 판 내내 갑니다.`,
  },
  coat: {
    title: '덧칠',
    text: '이기면 더 어려운 덧칠이 열립니다. 단계마다 조건이 쌓이고 골드를 더 받습니다.',
  },
};
