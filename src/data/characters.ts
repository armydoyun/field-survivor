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
    unlockedBy: 'crumple',
  },
  {
    id: 'librarian',
    name: '사서',
    text: '흡수 반경이 30% 넓다. 고리를 닫으면 둘레의 적이 잠깐 멈춘다.',
    weapon: 'plane',
    bonus: { magnetRate: 0.3 },
    unlockedBy: 'spill',
  },
];

export function characterData(id: CharacterId): CharacterData {
  const data = CHARACTERS.find((character) => character.id === id);
  if (!data) throw new Error(`캐릭터 데이터가 없다: ${id}`);
  return data;
}
