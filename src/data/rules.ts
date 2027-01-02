/** 게임 전체에 걸친 수치. 거리는 px, 시간은 초, 각도는 라디안. */

/**
 * 규칙 판 번호. 저장된 판(margin.v1.run)과 다르면 이어하지 않고 골드만 준다.
 * 배포된 뒤에 규칙 · data/ 수치 · GameState 모양을 바꾸면 하나 올린다.
 */
export const RULES_VERSION = 20;

/** 한 틱 */
export const TICK = 1 / 60;

/** 한 박(초). 오선지의 적과 보스가 맞춰 움직인다. */
export const BEAT = 0.8;

/** 논리 화면. 창 크기와 관계없이 언제나 이만큼 보인다. */
export const VIEW = { width: 1280, height: 720 } as const;

export const PLAYER = {
  radius: 9,
  hp: 100,
  speed: 200,
  magnet: 80,
  /** 맞은 뒤 다시 맞지 않는 시간 */
  invulnerable: 0.6,
  rerolls: 1,
} as const;

/** 올가미 */
export const LOOP = {
  length: 600,
  /** 서 있을 때 1초당 짧아지는 길이 */
  idleShrink: 250,
  /** 머리 바로 뒤의 이만큼은 판정하지 않는다. */
  skip: 80,
  /** 지나온 길에 이만큼 다가가면 닫힌다. */
  reach: 24,
  minArea: 2500,
  damage: 30,
  damagePerLevel: 6,
  /** 보스에게는 시간 배율 없이 이 비율만 들어간다. */
  bossRate: 0.5,
  /** 올가미로 지운 적이 주는 경험치의 배율 */
  xpRate: 1.5,
  /** 형광펜으로 칠해진 적을 올가미로 지웠을 때 한 번 더 곱하는 경험치 배율 */
  markedXpRate: 2,
  /** 덧그리기: 고리가 닫힌 뒤 두 번째 고리까지의 시간 */
  echoDelay: 0.6,
  cooldown: 1,
  /** 형광펜 '표시'가 붙은 적이 받는 올가미 피해 배율 */
  markedRate: 2,
  /** 닫힌 뒤 맞지 않는 시간 */
  invulnerable: 1,
  /** 한 번에 이만큼 지우면 별을 준다. */
  starKills: 5,
  starXp: 5,
  /** 별을 줄 때 함께 회복하는 체력. 다른 회복처럼 덧칠의 배율이 걸린다. */
  starHeal: 2,
  /** 한 번에 이만큼 지우면 'N마리!'와 함께 둘레의 남은 적을 밀쳐 낸다. */
  bigKills: 10,
  /** 이만큼이면 바닥의 경험치와 별도 모두 끌어온다. */
  hugeKills: 20,
  /** 밀쳐 내기: 그은 고리에서 reach 안(안쪽 포함)의 적을 가운데에서 바깥으로 distance만큼. 보스와 무거운 적은 아니다. */
  shove: { reach: 100, distance: 90 },
  /** 선을 이루는 점 사이의 거리 */
  spacing: 6,
  /** 적의 몸이 선에서 이만큼 안이면 닿은 것(풀) */
  inkReach: 4,
} as const;

export const LEVELING = {
  firstXp: 5,
  xpStep: 8,
  choices: 3,
  weaponSlots: 4,
  passiveSlots: 4,
  /** 고를 것이 모자랄 때의 대체 선택지 */
  heal: 30,
  gold: 25,
} as const;

/** 적이 태어나는 시각에 따른 배율 */
export const SCALING = {
  /** 체력: 1 + a×분 + b×분² */
  hpLinear: 0.52,
  hpQuadratic: 0.025,
  damageLinear: 0.015,
  /** 단단해지기: 체력에 한 번 더 곱하는 1 + toughRate × 시간 ÷ toughSpan(많아야 toughMax). 보스는 아니다. */
  toughRate: 0.8,
  toughSpan: 15 * 60,
  toughMax: 1.8,
} as const;

export const SPAWN = {
  /** 화면 가장자리에서 이만큼 밖에 나타난다. */
  margin: 40,
  /** 가장자리에서 이만큼 넘게 뒤처진 적은 플레이어 건너편으로 다시 들어온다. */
  leash: 260,
  /** 보스가 살아 있으면 일반 적 등장이 이 비율이 된다. */
  bossRate: 0.5,
  /** 사방 포위의 원 반경. 좌우는 화면 안, 위아래는 화면 밖에 걸친다. */
  ringRadius: 430,
  /** 떼가 모여 나타나는 반경 */
  swarmRadius: 150,
  /** 사건으로 상한을 넘겨도 이 수는 넘지 않는다(성능). */
  eventCap: 360,
} as const;

/** 도장 상자가 1 · 2 · 3개를 올려 줄 비율 */
export const CHEST = { odds: [6, 3, 1] } as const;

export const CROWD = {
  /** 겹친 만큼 중 한 틱에 풀어 주는 비율 */
  separation: 0.2,
  /** 밀려난 속도가 줄어드는 빠르기(1/초) */
  pushDecay: 9,
  gridCell: 64,
} as const;

export const PICKUP = {
  radius: 6,
  starRadius: 10,
  chestRadius: 15,
  itemRadius: 14,
  /** 정예가 남긴 아이템은 도장 상자에서 이만큼 옆에 놓는다. */
  itemBeside: 40,
  /** 끌려올 때의 속도와 가속 */
  pullSpeed: 260,
  pullGain: 900,
  /** 바닥에 이보다 많이 깔리면 오래된 것부터 새것에 합친다. */
  limit: 300,
  /** 한 자리에 여러 개가 떨어질 때 흩어지는 거리 */
  scatter: 14,
} as const;

export const GOLD = { killsPerGold: 10, perMinute: 10 } as const;

/**
 * 이번 판의 낙서. 길은 every초마다 보고 straight px 안으로 곧은 점들은 합친다(한 토막에 tail개까지).
 * path개를 넘으면 성기게 줄인다. 저장이 60KB 넘게 커지지 않는다.
 */
export const DOODLE = {
  every: 0.25,
  straight: 3,
  tail: 40,
  path: 2500,
  thinned: 1900,
  loops: 150,
  loopPoints: 12,
} as const;
