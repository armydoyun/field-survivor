/** 도감에 넘길 것: 공개한 지면에 나오는 적 · 보스와, 어디서 언제 나오는가, 기록의 만난 것. */
import { BOSSES } from '../data/bosses.ts';
import { ENEMIES } from '../data/enemies.ts';
import type { FoeId, StageData } from '../data/schema.ts';
import { PUBLIC_STAGES } from '../data/stages/index.ts';
import type { BookEntry, BookTab, BookView } from '../ui/view.ts';
import type { Profile } from './profile.ts';

/** 그 지면에 처음 나오는 시각(초). 안 나오면 null */
function firstSeen({ opening, waves, events }: StageData, id: FoeId): number | null {
  if (opening.enemy === id) return 0;
  const wave = waves.find(({ enemies }) => enemies.some((entry) => entry.id === id));
  const times = wave ? [wave.from] : [];
  for (const event of events) {
    const who = event.type === 'boss' ? event.boss : 'enemy' in event ? event.enemy : null;
    if (who === id) times.push(event.at);
  }
  return times.length > 0 ? Math.min(...times) : null;
}

function entries(list: readonly { id: string; name: string }[], { seen }: Profile): BookEntry[] {
  return list.flatMap(({ id, name }) => {
    const foe = id as FoeId;
    const where = PUBLIC_STAGES.flatMap((stage) => {
      const from = firstSeen(stage, foe);
      return from === null ? [] : [{ stage: stage.name, from }];
    });
    if (where.length === 0) return [];
    return [{ id: foe, name, met: seen[foe] !== undefined, count: seen[foe] ?? 0, where }];
  });
}

export function bookView(profile: Profile, tab: BookTab): BookView {
  return { tab, pages: { foe: entries(ENEMIES, profile), boss: entries(BOSSES, profile) } };
}
