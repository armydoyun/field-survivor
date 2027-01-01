/** 캐릭터의 시작 무기 · 보너스 · 해금 조건. */
import type { CharacterData, CharacterId } from './schema.ts';

export const CHARACTERS: readonly CharacterData[] = [
  {
    id: 'clerk',
    name: '서기',
    text: '올가미 선이 20% 길다.',
    weapon: 'pencil',
    bonus: { trail: 0.2 },
  },
  {
    id: 'drafter',
    name: '제도사',
    text: '범위가 10% 넓다. 둥근 고리는 바깥까지 지운다.',
    weapon: 'compass',
    bonus: { area: 0.1 },
    unlock: { boss: 'crumple' },
  },
  {
    id: 'librarian',
    name: '사서',
    text: '흡수 반경이 30% 넓다. 고리를 닫으면 둘레의 적이 잠깐 멈춘다.',
    weapon: 'plane',
    bonus: { magnetRate: 0.3 },
    unlock: { boss: 'spill' },
  },
  {
    id: 'painter',
    name: '화가',
    text: '올가미로 감싼 자리에 물감이 3초 남아 적을 해친다.',
    weapon: 'marker',
    bonus: {},
    unlock: { stamp: 'bigLoop', note: '한 번에 10마리' },
  },
  {
    id: 'prankster',
    name: '개구쟁이',
    text: '선이 짧은 대신 올가미를 아주 빨리 다시 쓴다.',
    weapon: 'band',
    bonus: {},
    unlock: { stamp: 'hundredLoops', note: '올가미 100번' },
  },
  {
    id: 'proofreader',
    name: '교정자',
    text: '선이 스친 적은 올가미로 지울 때 경험치를 두 배로 준다.',
    weapon: 'eraser',
    bonus: {},
    unlock: { stamp: 'won', note: '첫 승리' },
  },
];

export function characterData(id: CharacterId): CharacterData {
  const data = CHARACTERS.find((character) => character.id === id);
  if (!data) throw new Error(`캐릭터 데이터가 없다: ${id}`);
  return data;
}
