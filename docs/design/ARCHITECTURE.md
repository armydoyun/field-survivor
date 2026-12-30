# 여백 (MARGIN) — 코드 구조

게임 규칙과 수치는 [GAME.md](GAME.md). 이 문서는 **모든 구현 세션이 지켜야 하는 계약**이다.

## 1. 도구

- TypeScript(strict) · ES 모듈 · Canvas 2D · DOM 오버레이 · WebAudio. **런타임 의존성 없음.**
- 빌드: esbuild → `deploy/index.html` 한 파일. `file://`로 열린다.
- 테스트: `node --experimental-strip-types --test tests/*.test.ts`. 그래서 지워지는 문법만 쓴다
  (`enum`, `namespace`, 생성자 매개변수 속성 금지). 상대 경로 import에는 `.ts`를 붙인다.
- 검사: `tsc --noEmit` · ESLint · Prettier(줄 길이 100).
- `npm run check` = 타입 + lint + 형식 + 테스트 + 빌드. CI도 이것을 돌린다. Node 22 이상.

## 2. 폴더

```
src/
  sim/          순수 게임 규칙. DOM · Canvas · 소리 · 저장을 모른다
    types.ts    계약(아래 4절)
    state.ts    createRun
    step.ts     한 틱: 시스템을 정해진 순서로 부른다
    rng.ts      시드 난수
    grid.ts     공간 해시
    systems/    movement · trail · spawn · enemies · bosses · projectiles · pickups · progression
    weapons/    무기 하나에 파일 하나 + index.ts
  data/         수치와 글. 로직 없음: weapons · passives · enemies · waves · characters · meta
  render/       상태를 읽어 그린다. 상태를 바꾸지 않는다
  ui/           DOM 화면(제목, 레벨업, 일시정지, 결과, 강화, 설정)
  audio/        이벤트를 읽어 소리를 낸다
  app/          main · loop · input · storage · disguise(F9)
tests/          sim · data · storage 규칙 테스트
tools/          build.mjs · sim-run.ts(봇 자동 플레이)
```

## 3. 규칙

1. 의존 방향: `data ← sim ← (render, ui, audio) ← app`. `sim`과 `data`는 바깥을 import하지 않는다. ESLint로 막는다.
2. `sim`에는 모듈 수준의 변하는 값이 없다. 모든 것은 `GameState` 안에 있다.
3. `sim`의 난수는 `state.rng`만 쓴다. `Math.random` · `Date.now` 금지. 같은 시드 + 같은 입력 = 같은 결과.
4. 고정 시간 간격 1/60초. 화면 주사율과 무관하다.
5. 수치는 `data/`에만 둔다. 규칙 코드에 숫자를 박지 않는다(0, 1, 수학 상수 제외).
6. `sim`은 화면 효과를 모른다. 일어난 일을 `state.events`에 남기고 `render` · `audio` · `ui`가 읽는다.
7. 파일 300줄 이하, 함수 60줄 안팎. 한 줄에 여러 문장을 쓰지 않는다. 식별자는 영어, 주석과 화면 글은 한국어.
8. 테스트는 **규칙**을 확인한다. 스냅숏, 해시, 기준값 고정 테스트를 만들지 않는다.
9. 저장 키는 `margin.v1`. 이전 게임의 키(`field-survivor.v1`)는 읽지도 지우지도 않는다.

## 4. 계약

뼈대 단계에서 `src/sim/types.ts`로 옮긴다. 이후 변경은 **추가만** 하고, 바꾸거나 지워야 하면 보고에 적는다.

```ts
export interface Input {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

export type Status = 'running' | 'choosing' | 'dead' | 'won';

export interface GameState {
  time: number; // 초
  status: Status;
  rng: number;
  player: Player;
  trail: Trail; // 점 목록, 남은 길이, 재사용 대기
  enemies: Enemy[];
  shots: Shot[]; // 내 발사체
  hazards: Hazard[]; // 적 탄 · 예고 범위 · 웅덩이
  zones: Zone[]; // 내 지속 범위(형광펜, 압정)
  pickups: Pickup[];
  weapons: WeaponSlot[]; // 최대 4
  passives: PassiveSlot[]; // 최대 4
  choices: Choice[] | null; // status === 'choosing'일 때
  director: Director; // 웨이브 진행
  stats: RunStats; // 처치, 올가미 최고, 무기별 피해
  events: GameEvent[]; // step()이 시작할 때 비운다
}

export function createRun(config: RunConfig): GameState; // { seed, characterId, meta }
export function step(state: GameState, input: Input): void; // 정확히 1/60초
export function choose(state: GameState, index: number): void;
export function reroll(state: GameState): void;

export type GameEvent =
  | { type: 'fire'; weapon: WeaponId; x: number; y: number }
  | { type: 'hit'; x: number; y: number; amount: number }
  | { type: 'kill'; enemy: EnemyId; x: number; y: number }
  | { type: 'hurt'; amount: number }
  | { type: 'loop'; points: Point[]; kills: number }
  | { type: 'pickup'; kind: PickupKind }
  | { type: 'levelup'; level: number }
  | { type: 'chest'; gains: Choice[] }
  | { type: 'boss'; boss: BossId; phase: 'spawn' | 'down' }
  | { type: 'end'; result: 'dead' | 'won' };

export interface WeaponDef {
  id: WeaponId;
  update(ctx: SimContext, slot: WeaponSlot, stats: WeaponStats): void;
}
// WeaponStats = data의 레벨/완성형 수치에 도구 · 영구 강화를 적용한 최종값.
// SimContext = 무기가 쓰는 좁은 도구: state, 주변 적 찾기, 피해 주기, 발사체/범위 만들기, 난수, 이벤트.
```

`render` · `ui` · `audio`는 `GameState`를 읽기 전용(`Readonly`)으로 받는다.
바꾸는 길은 `step` · `choose` · `reroll`뿐이다.

## 5. 틱 순서

`movement → trail(올가미) → spawn → enemies/bosses → weapons → projectiles/zones → hazards(피격) → 죽음 정리 → pickups → progression(레벨업)`

같은 틱에 죽으면 그 틱의 경험치로 되살아나지 않는다.

## 6. 성능

- 적 · 발사체 탐색은 공간 해시. 전체 × 전체 비교 금지.
- 헤드리스에서 적 300 · 발사체 400일 때 `step` 평균 4ms 이하(테스트로 확인).
- 렌더는 화면 밖을 건너뛰고 스프라이트를 캐시한다. 파티클 상한 600.

## 7. 전투와 그림 사이의 약속 (2단계)

2A와 2B는 동시에 작업하므로, 화면에 보여야 하는 것은 아래 모양으로만 상태와 이벤트에 담는다.
`Shot.kind` · `Zone.kind`는 그림을 고르는 이름이다. 적지 않으면 그 무기의 기본 모습이다.

| 무기 | 담는 곳 | kind |
| --- | --- | --- |
| 연필 · 고무줄 · 스테이플러 · 종이비행기 | `shots` | 없음 |
| 자 (완성형 포함) | `fire` 이벤트의 `angle` · `radius` · `arc` | 줄자는 좁은 `arc`와 긴 `radius` |
| 컴퍼스 | `zones`, 원. 틱마다 자리를 옮긴다 | `needle` |
| 압정: 바닥에 놓인 것 | `zones`, 원(밟는 반경) | `tack` |
| 형광펜: 띠 | `zones`, `band` | `stripe` |
| 폭발(압정 · 종이비행기) | `zones`, 원, 수명 0.25초 안팎 | `blast` |

그림은 완성형을 `state.weapons`의 `evolution`으로 안다. 완성형 전용 모습이 필요하면 `kind`를 새로 만들지 말고 이것을 본다.

| 적 · 보스의 것 | 담는 곳 |
| --- | --- |
| 적 탄 | `hazards`, `isBullet: true`, `owner` |
| 바닥 예고 · 웅덩이 · 칼날 띠 | `hazards`, `warn`이 0보다 크면 예고 |
| 돌진 예고 | `Enemy.warning` |
| 파쇄기가 빨아들이는 중 | `Enemy.pose === 'suck'` |
| 정예 | `Enemy.rank === 'elite'` (크기는 `radius`) |
| 도장 상자 | `pickups`, `kind: 'chest'` |

**담당 경계**
- 화면 밖 보스 방향 표시: 2B(캔버스).
- 보스 체력 띠, 상자 획득 알림: 2C(HUD). 보스 이름은 `data/bosses.ts`.
- `data/meta.ts`의 가격: 2C. `data/characters.ts` · `data/bosses.ts`: 2A.
- `types.ts` · `schema.ts`는 추가만 한다. 겹쳐서 충돌이 나면 나중에 합치는 쪽 세션이 해결한다.
