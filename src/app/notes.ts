/** 처음 만난 것의 쪽지: 언제 무엇을 띄울지 고르고 줄을 세우며, 본 것을 기록에 남긴다. 판은 멈추지 않는다. */
import { BOSS_TEXT } from '../data/book/bosses.ts';
import { VIEW } from '../data/rules.ts';
import type { NoteId } from '../data/schema.ts';
import type { BossId, GameState } from '../sim/types.ts';
import type { Hints, ScreenData, ScreenName } from '../ui/view.ts';
import type { Archive } from './archive.ts';
import { fieldGuide } from './guides.ts';

/** 한 장이 떠 있는 시간(판의 시계로 초) */
export const NOTE_SECONDS = 4;

/** 작을수록 먼저. 감싸기는 틈이 짧고, 상자와 보스는 눈앞의 일이다. */
function urgency(id: NoteId): number {
  if (id.startsWith('wrap:')) return 0;
  return id === 'box' || id.slice('foe:'.length) in BOSS_TEXT ? 1 : 2;
}

/** 지금 화면에 보이는 것들에 붙을 수 있는 쪽지 */
function inSight(state: Readonly<GameState>): NoteId[] {
  const { player, enemies, boxes, hazards } = state;
  const found: NoteId[] = [];
  for (const enemy of enemies) {
    const near =
      Math.abs(enemy.x - player.x) <= VIEW.width / 2 &&
      Math.abs(enemy.y - player.y) <= VIEW.height / 2;
    if (near) found.push(`foe:${enemy.type}`);
    if (enemy.wrap?.open) found.push(`wrap:${BOSS_TEXT[enemy.type as BossId].wrap.id}`);
  }
  // 닦기는 여는 때가 따로 없다. 웅덩이가 처음 생기면 알린다.
  if (hazards.some((hazard) => hazard.attack === 'puddle')) found.push('wrap:wipe');
  if (boxes.length > 0) found.push('box');
  return found;
}

export class Notes {
  private readonly archive: Archive;
  private owner: Readonly<GameState> | null = null;
  private queue: NoteId[] = [];
  private current: { id: NoteId; until: number } | null = null;
  /** 지금 화면에 붙여 둔 쪽지. 같은 화면을 다시 그려도 남는다. */
  private held: NoteId | null = null;

  constructor(archive: Archive) {
    this.archive = archive;
  }

  /** 전투 화면에 지금 띄울 것. 쪽지가 떠 있는 동안 상자 안내 한 줄은 비켜 있다. */
  hints(run: Readonly<GameState> | null): Hints {
    const { profile } = this.archive;
    // 연습장은 제 안내가 따로 있다.
    if (run?.practice) return { note: null, guide: null };
    const note = profile.settings.notes && run ? (this.current?.id ?? null) : null;
    return { note, guide: run && !note ? fieldGuide(profile, run) : null };
  }

  /** 전투 화면의 프레임마다 부른다. */
  watch(state: Readonly<GameState>): void {
    const { profile } = this.archive;
    if (state !== this.owner) this.clear(state);
    // 고리 긋기를 아직 못 해 봤으면 그 안내가 먼저다.
    if (state.practice || state.time === 0) return;
    if (!profile.settings.notes || !profile.guides.includes('loop')) return;
    for (const id of inSight(state)) {
      if (profile.notes.includes(id) || this.queue.includes(id)) continue;
      this.queue.push(id);
    }
    if (this.current && state.time < this.current.until) return;
    this.queue.sort((a, b) => urgency(a) - urgency(b));
    const id = this.queue.shift();
    this.current = id ? { id, until: state.time + NOTE_SECONDS } : null;
    if (id) this.mark(id);
  }

  /** 판 밖의 화면(완성형 카드 · 처음 열린 덧칠)에 함께 띄울 쪽지 */
  forScreen(screen: ScreenName, data: ScreenData): NoteId | null {
    const due = this.dueOn(screen, data);
    const { profile } = this.archive;
    if (!due || !profile.settings.notes) return null;
    if (this.held !== due && profile.notes.includes(due)) return null;
    this.held = due;
    this.mark(due);
    return due;
  }

  /** 다른 화면으로 간다. 붙여 둔 것은 한 번 본 것이다. */
  leave(): void {
    this.held = null;
  }

  /** 본 안내와 쪽지를 잊는다. */
  forget(): void {
    this.clear(this.owner);
    this.archive.update((profile) => {
      profile.guides = [];
      profile.notes = [];
    });
  }

  private dueOn(screen: ScreenName, data: ScreenData): NoteId | null {
    if (screen === 'select') {
      return data.characters.some((row) => row.maxTier > 0) ? 'coat' : null;
    }
    if (screen !== 'choice') return null;
    const final = data.state?.choices?.some(
      (choice) => choice.kind === 'evolve' || (choice.kind === 'lasso' && choice.form !== ''),
    );
    return final ? 'evolve' : null;
  }

  private clear(owner: Readonly<GameState> | null): void {
    this.owner = owner;
    this.queue = [];
    this.current = null;
    this.held = null;
  }

  private mark(id: NoteId): void {
    if (this.archive.profile.notes.includes(id)) return;
    this.archive.update((profile) => {
      profile.notes = [...new Set([...profile.notes, id])];
    });
  }
}
