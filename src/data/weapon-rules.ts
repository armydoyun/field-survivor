/** 무기 규칙 파일이 쓰는 나머지 상수. 고를 때 보는 수치는 weapons.ts에 있다. */

export const PENCIL = {
  /** 같은 적을 여러 발로 노릴 때 벌어지는 각도 */
  spread: 0.12,
  /** 색연필의 갈래 사이 각도 */
  fanSpread: 0.26,
} as const;

export const COMPASS = {
  /** 바늘 끝의 크기(반지름) */
  needle: 11,
  /** 겹원의 안쪽 바늘이 도는 반경(바깥에 대한 비율) */
  innerRate: 0.55,
  /** 다음 틱에 다시 늘리는 수명 */
  life: 1,
} as const;

export const TACK = {
  /** 밟았다고 보는 반경 */
  trigger: 12,
  /** 놓은 뒤 이만큼 지나야 터진다. */
  arm: 0.15,
  /** 밟히지 않아도 이만큼 지나면 사라진다. */
  life: 60,
  /** 자석 압정이 당기는 시간과 빠르기 */
  pullTime: 0.45,
  pullSpeed: 220,
  /** 압정 상자의 파편 */
  shardSpeed: 380,
  shardLife: 0.35,
  shardRate: 0.5,
  shardRadius: 4,
  shardPierce: 1,
} as const;

export const BAND = {
  /** 다음 적을 찾는 거리 */
  reach: 240,
  /** 발사체가 살아 있는 시간. 튕길 때마다 다시 채운다. */
  life: 0.9,
  /** 여러 발이 같은 적을 노릴 때 벌어지는 각도 */
  spread: 0.2,
} as const;

export const STAPLER = {
  /** 연발 사이의 시간 */
  gap: 0.07,
  /** 총구가 좌우로 흔들리는 거리 */
  offset: 6,
  /** 제본기가 무리를 가운데로 끌어당기는 비율 */
  bindRate: 0.8,
  /** 끌려오는 데 걸리는 시간 */
  bindTime: 0.25,
} as const;

export const MARKER = {
  /** 가까운 적 중 이만큼만 보고 무리를 고른다. */
  candidates: 12,
  /** 무리의 크기를 셀 때 보는 반경 */
  crowd: 60,
  /** 두 번째 띠는 첫 띠와 이만큼은 벌어진다(rad). */
  apart: 0.6,
  /** 잉크 선을 따라 피해를 줄 때 점을 건너뛰는 간격(px) */
  inkStep: 16,
  /** 굵은 마커의 선 폭. 화면이 선 밑에 칠하는 형광 폭과 같아야 닿은 적만 아프다. */
  inkWidth: 18,
} as const;

export const PLANE = {
  radius: 8,
  /** 폭격기의 몸 크기. 화면은 발사체 반경으로 크기를 정한다. */
  bomberRadius: 12,
  /** 방향을 트는 빠르기(rad/s) */
  turn: 5,
  life: 3.5,
  /** 여러 대가 벌어지며 날아오르는 각도 */
  spread: 0.5,
} as const;

export const ERASER = {
  /** 목표까지 날아가는 데 이보다 오래 걸리지 않는다. */
  flight: 0.6,
  /** 가루 위의 적이 느려지는 비율(보스 제외) */
  dustSlow: 0.4,
  /** 가루가 한 적을 다치게 하는 간격과 피해 */
  dustTick: 0.5,
  dustDamage: 5,
  /** 따라갈 적이 없을 때 모래 지우개가 플레이어 곁에서 머무는 거리 */
  rest: 70,
} as const;

export const TAPE = {
  /** 무리를 고를 때 보는 가까운 적의 수와, 무리의 크기를 세는 반경 */
  candidates: 12,
  crowd: 60,
  /** 두 번째 테이프는 첫 테이프와 이만큼은 벌어진 쪽에 붙인다(rad). */
  apart: 0.9,
  /** 나와 무리 사이의 이 비율 자리에 붙인다. 아무리 가까워도 near보다 안쪽에는 붙이지 않는다. */
  between: 0.55,
  near: 48,
  /** 정예는 붙잡는 시간이 이 비율이다. */
  eliteRate: 0.5,
} as const;

/** 폭발 그림이 남는 시간 */
export const BLAST_TIME = 0.25;
