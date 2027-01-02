/** 메뉴에서 고르는 동작: 캐릭터 선택의 지면 · 카드 · 덧칠과 영구 강화 사기. */
import type { CharacterId, MetaId, StageId } from '../sim/types.ts';
import type { BookTab, ScreenName } from '../ui/view.ts';
import type { Archive } from './archive.ts';
import type { RunSession } from './run-session.ts';
import type { Selection } from './pick-run.ts';
import { buy } from './shop.ts';

export abstract class MenuChoices {
  abstract screen: ScreenName;
  abstract readonly selection: Selection;
  protected abstract readonly archive: Archive;
  protected abstract readonly session: RunSession;
  protected abstract show(name: ScreenName): void;

  /** 도감에서 보고 있는 갈피 */
  bookPage: BookTab = 'foe';

  openUpgrade(): void {
    this.session.close();
    this.show('upgrade');
  }

  openStamps(): void {
    this.session.close();
    this.show('stamps');
  }

  /** 도감 · 설정에서 돌아갈 곳 */
  protected returnTo: 'title' | 'pause' = 'title';

  /** 일시정지에서 열면 판을 그대로 두고, 닫으면 일시정지로 돌아간다. */
  openBook(): void {
    this.returnTo = this.screen === 'pause' ? 'pause' : 'title';
    if (this.returnTo === 'title') this.session.close();
    this.bookPage = 'foe';
    this.show('book');
  }

  bookTab(tab: BookTab): void {
    if (this.screen !== 'book') return;
    this.bookPage = tab;
    this.show('book');
  }

  pickStage(direction: -1 | 0 | 1): void {
    this.reselect(() => this.selection.stageStep(direction));
  }

  setStage(stage: StageId): void {
    this.reselect(() => this.selection.setStage(stage));
  }

  pickCharacter(character: CharacterId): void {
    this.reselect(() => this.selection.pickCharacter(character));
  }

  pickTier(character: CharacterId, direction: -1 | 1): void {
    this.reselect(() => this.selection.tierStep(character, direction));
  }

  setTier(character: CharacterId, tier: number): void {
    this.reselect(() => this.selection.setTier(character, tier));
  }

  buy(id: MetaId): void {
    if (this.screen !== 'upgrade') return;
    this.archive.update((profile) => buy(profile, id));
    this.show('upgrade');
  }

  /** 캐릭터 선택에서만 고르고, 고른 대로 다시 그린다. */
  private reselect(change: () => void): void {
    if (this.screen !== 'select') return;
    change();
    this.show('select');
  }
}
