/** 사건의 예고, 보스의 등장 · 퇴장, 낙서 상자, 지면 고유 사건의 수치(UPDATE-9.md 1 ~ 3 · 5 ~ 6절). */

/** 포위 · 떼 · 줄지어 오기 · 보스는 이만큼 전에 올 자리를 보여 준다(초). */
export const FOREWARN = { lead: 2 } as const;

/**
 * 보스는 내 점 둘레의 타원(reachX × reachY) 위에 나타난다. 위아래로도 화면 안이다.
 * time 동안 그려지며 서로 닿지 않고, 이름은 linger만큼 더 남는다.
 */
export const BOSS_ENTRANCE = { time: 1.6, linger: 1, reachX: 320, reachY: 200 } as const;

/** 지워지는 시간. 마지막 보스면 결과 화면이 이만큼 뒤에 뜬다. */
export const BOSS_EXIT = { time: 1.2 } as const;

/**
 * 낙서 상자. life초 안에 올가미로 감싸야 열린다. 놓이는 자리는 내 점 둘레의 타원 위로,
 * 가로는 near ~ far, 세로는 그 squash배라 옆으로 넓은 화면 안에 든다.
 */
export const BOX = { life: 40, near: 220, far: 340, squash: 0.65, radius: 16 } as const;

/**
 * 빈칸 문제. time초 안에 blanks칸(한 변 half의 두 배)을 모두 감싸면 도장 상자를 받는다.
 * 칸의 자리는 낙서 상자처럼 옆으로 넓은 타원 위다.
 */
export const QUIZ = { time: 30, blanks: 3, half: 46, near: 220, far: 320, squash: 0.65 } as const;

/**
 * 박자 맞추기. time초 동안, 박의 앞뒤 window초 안에 닫은 고리는 피해와 경험치가 damage · xp배다.
 * goal번 맞추면 도장 상자를 받는다.
 */
export const BEAT_GAME = { time: 20, window: 0.15, goal: 3, damage: 2, xp: 2 } as const;

/**
 * 맞춤법. time초 동안 rounds문제, goal문제를 맞히면 도장 상자. 카드는 글자마다 원고지 칸(한 변 cell) 하나다.
 * 두 장은 내 점의 왼쪽과 오른쪽에, 가로로 near ~ far, 세로로 sway 안에 놓인다.
 */
export const SPELLING = {
  time: 30,
  rounds: 3,
  goal: 2,
  cell: 44,
  near: 200,
  far: 280,
  sway: 110,
} as const;

/** 지면 고유 사건의 상으로 놓는 도장 상자는 내 점에서 이만큼 옆이다(px). */
export const REWARD_BESIDE = 60;
