/** 사건의 예고, 보스의 등장 · 퇴장, 낙서 상자의 수치(UPDATE-9.md 1 ~ 3절). */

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
