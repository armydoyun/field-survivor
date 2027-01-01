/** 상태의 발사체를 shot-art.ts의 그림으로 찍는다. */
import { boilFrame } from './boil.ts';
import { bendOf } from './pen-sprite.ts';
import { between, isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { shotLook } from './shot-art.ts';
import { blit } from './sprites.ts';

/** 내 발사체. 무기와 완성형에 따라 모습이 다르다. */
export function drawShots(scene: Scene): void {
  const { pen, sprites, state } = scene;
  const evolved = new Map(state.weapons.map((slot) => [slot.id, slot.evolution]));
  for (const shot of state.shots) {
    const at = between(shot, scene.alpha);
    if (!isVisible(scene, at, 48)) continue;
    const look = shotLook(shot.weapon, shot.radius, evolved.get(shot.weapon) ?? null, shot.id);
    const angle = look.spin
      ? scene.clock * look.spin + shot.id
      : Math.atan2(shot.vy, shot.vx || 1e-6);
    blit(pen, sprites, at, {
      key: `shot:${look.name}`,
      size: look.size,
      angle,
      bend: bendOf(look.size / 3) * (look.rough ? 1 : 0.5),
      boil: { frame: boilFrame(scene, shot.id), reach: look.size / 3 },
      paint: look.paint,
    });
  }
}
