/** 메뉴에서 고르는 동작: 캐릭터 선택의 지면 · 카드 · 덧칠과 영구 강화 사기. */
import type { CharacterId, MetaId, StageId } from '../sim/types.ts';
import type { ScreenName } from '../ui/view.ts';
import type { Archive } from './archive.ts';
import type { Selection } from './pick-run.ts';
import { buy } from './shop.ts';

export abstract class MenuChoices {
  abstract screen: ScreenName;
  abstract readonly selection: Selection;
  protected abstract readonly archive: Archive;
  protected abstract show(name: ScreenName): void;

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
