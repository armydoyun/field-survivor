/** 만난 적과 지운 수: 판에서 모았다가 판을 적거나 정산할 때만 기록에 더한다. */
import { VIEW } from '../data/rules.ts';
import type { FoeId, GameEvent, GameState } from '../sim/types.ts';
import type { Archive } from './archive.ts';

/** 지금 화면 안에 있는 적 · 보스 */
export function onScreen({ player, enemies }: Readonly<GameState>): FoeId[] {
  const near = enemies.filter(
    (enemy) =>
      Math.abs(enemy.x - player.x) <= VIEW.width / 2 &&
      Math.abs(enemy.y - player.y) <= VIEW.height / 2,
  );
  return near.map(({ type }) => type);
}

export class Seen {
  private readonly archive: Archive;
  /** 아직 기록에 더하지 않은 것. 0은 만나기만 했다. */
  private readonly pending = new Map<FoeId, number>();

  constructor(archive: Archive) {
    this.archive = archive;
  }

  /** 새 판. 적지 못한 것은 버린다. 이어하면 그 자리부터 다시 일어난다. */
  clear(): void {
    this.pending.clear();
  }

  meet(state: Readonly<GameState>): void {
    for (const id of onScreen(state)) {
      if (this.archive.profile.seen[id] === undefined && !this.pending.has(id)) {
        this.pending.set(id, 0);
      }
    }
  }

  count(events: readonly GameEvent[]): void {
    for (const event of events) {
      if (event.type !== 'kill') continue;
      this.pending.set(event.enemy, (this.pending.get(event.enemy) ?? 0) + 1);
    }
  }

  flush(): void {
    if (this.pending.size === 0) return;
    this.archive.update(({ seen }) => {
      for (const [id, count] of this.pending) seen[id] = (seen[id] ?? 0) + count;
    });
    this.pending.clear();
  }
}
