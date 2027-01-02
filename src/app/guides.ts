/** 첫 판 안내: 지금 무엇을 알려 줄지 고르고, 본 것을 기록에 남긴다(처음 한 번만). */
import type { GuideId } from '../data/schema.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import type { Archive } from './archive.ts';
import type { Profile } from './profile.ts';

/** 전투 화면에 띄울 안내. 고리 그리기가 먼저이고, 상자는 바닥에 떨어져 있을 때만 알린다. */
export function fieldGuide(profile: Profile, state: Readonly<GameState>): GuideId | null {
  if (!profile.settings.notes) return null;
  if (!profile.guides.includes('loop')) return 'loop';
  if (profile.guides.includes('chest')) return null;
  return state.pickups.some((pickup) => pickup.kind === 'chest') ? 'chest' : null;
}

/** 일어난 일로 이미 해 본 것: 고리를 한 번 닫았고, 상자를 주웠다. */
export function learned(events: readonly GameEvent[]): GuideId[] {
  return events.flatMap((event): GuideId[] => {
    if (event.type === 'loop') return ['loop'];
    return event.type === 'chest' ? ['chest'] : [];
  });
}

/** 처음 본 것만 저장한다. 다른 탭의 기록을 덮지 않게 Archive를 거친다. */
export function markGuides(archive: Archive, seen: readonly GuideId[]): void {
  const fresh = seen.filter((id) => !archive.profile.guides.includes(id));
  if (fresh.length === 0) return;
  archive.update((profile) => {
    profile.guides = [...new Set([...profile.guides, ...fresh])];
  });
}
