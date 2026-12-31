/** 시간에 따라 커지는 적의 체력과 피해. */
import { SCALING } from '../data/rules.ts';

const SECONDS_PER_MINUTE = 60;

/** 이 시각에 태어나는 일반 적의 체력 배율. 올가미 피해도 같은 배율로 커진다. */
export function hpScale(time: number): number {
  const minutes = time / SECONDS_PER_MINUTE;
  return 1 + SCALING.hpLinear * minutes + SCALING.hpQuadratic * minutes ** 2;
}

export function damageScale(time: number): number {
  return 1 + (SCALING.damageLinear * time) / SECONDS_PER_MINUTE;
}
