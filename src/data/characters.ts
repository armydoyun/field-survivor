import type { CharacterData, CharacterId } from './schema.ts';

export const CHARACTERS: readonly CharacterData[] = [
  {
    id: 'clerk',
    name: '서기',
    text: '올가미 선이 20% 길다.',
    weapon: 'pencil',
    bonus: { trail: 0.2 },
  },
];

export function characterData(id: CharacterId): CharacterData {
  const data = CHARACTERS.find((character) => character.id === id);
  if (!data) throw new Error(`캐릭터 데이터가 없다: ${id}`);
  return data;
}
