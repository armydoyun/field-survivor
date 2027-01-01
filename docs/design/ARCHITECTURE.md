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

파일마다 무엇이 있는지는 루트의 [CLAUDE.md](../../CLAUDE.md)에 있는 코드 지도를 본다. 여기에는 폴더의 책임만 적는다.

```
src/
  data/    수치와 글. 로직 없음. 표의 모양은 schema.ts(입구)와 schema/
  sim/     순수 게임 규칙. DOM · Canvas · 소리 · 저장을 모른다. 계약은 types.ts(입구)와 types/
           systems/ 틱의 한 단계씩 · weapons/ enemies/ bosses/ 하나에 파일 하나
  render/  상태를 읽어 그린다. 상태를 바꾸지 않는다
  ui/      DOM 화면. screens/에 화면 하나씩
  audio/   이벤트를 읽어 소리를 낸다
  app/     모두 잇는다: 화면 전환 · 판 진행 · 입력 · 저장
tests/     규칙 · 저장 · 화면 흐름의 시험
tools/     빌드 · 봇 자동 플레이 · 브라우저 점검
```

`sim/types.ts`와 `data/schema.ts`는 다시 내보내기만 한다. 쓰는 쪽은 이 둘만 import하고, 고칠 때는 폴더 안의 파일을 연다.

## 3. 규칙

1. 의존 방향: `data ← sim ← (render, ui, audio) ← app`. `sim`과 `data`는 바깥을 import하지 않는다. ESLint로 막는다.
2. `sim`에는 모듈 수준의 변하는 값이 없다. 모든 것은 `GameState` 안에 있다.
3. `sim`의 난수는 `state.rng`만 쓴다. `Math.random` · `Date.now` 금지. 같은 시드 + 같은 입력 = 같은 결과.
4. 고정 시간 간격 1/60초. 화면 주사율과 무관하다.
5. 수치는 `data/`에만 둔다. 규칙 코드에 숫자를 박지 않는다(0, 1, 수학 상수 제외).
6. `sim`은 화면 효과를 모른다. 일어난 일을 `state.events`에 남기고 `render` · `audio` · `ui`가 읽는다.
7. 파일 300줄 이하, 함수 60줄 안팎. 한 줄에 여러 문장을 쓰지 않는다. 식별자는 영어, 주석과 화면 글은 한국어.
8. 테스트는 **규칙**을 확인한다. 스냅숏, 해시, 기준값 고정 테스트를 만들지 않는다.
9. 저장 키는 `margin.v1`(기록)과 `margin.v1.run`(하던 판). 이전 게임의 키(`field-survivor.v1`)는 읽지도 지우지도 않는다.
10. `GameState`에는 JSON으로 그대로 옮길 수 있는 값만 둔다. `Infinity` · `NaN` · `undefined`를 넣은 칸 · `Map` · `Set` · 함수 금지.
    같은 객체를 두 곳에서 가리키고 한쪽을 고치는 것도 안 된다(불러오면 둘로 갈라진다). `tests/resume.test.ts`가 지킨다.

## 4. 계약

아래는 1.0의 뼈대다. **지금의 정확한 모양은 `src/sim/types/`에 있고, 1.1에서 더한 것은 8절에 있다.**
변경은 **추가만** 하고, 바꾸거나 지워야 하면 보고에 적는다.

```ts
export interface Input {
  x: number; // 방향만 본다. 길이는 상관없고 0, 0이면 선다
  y: number;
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
  | { type: 'forewarn'; kind: 'ring' | 'swarm' | 'march' | 'boss'; foe: FoeId }
  | { type: 'box'; phase: 'drop' | 'open' | 'gone'; x: number; y: number }
  | { type: 'challenge'; kind: 'quiz' | 'beat'; phase: 'start' | 'tick' | 'score' | 'solved' | 'end';
      count: number; x: number; y: number; blanks?: Point[] }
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

`movement → echo(덧그린 고리) → trail(올가미) → spawn → forewarn(2초 전의 예고) → 사건 → 지면 고유 사건 → 낙서 상자 → enemies/bosses → weapons → projectiles/zones → hazards(피격) → 죽음 정리 → 도장 판정 → pickups → progression(레벨업)`

같은 틱에 죽으면 그 틱의 경험치로 되살아나지 않는다.

## 6. 성능

- 적 · 발사체 탐색은 공간 해시. 전체 × 전체 비교 금지.
- 헤드리스에서 적 360(`SPAWN.eventCap`) · 발사체 400일 때 `step` 중앙값 4ms 이하(`tests/speed.test.ts`).
  그리기는 `node tools/look.mjs`가 같은 수로 잰다.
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

## 8. 1.1에서 넓힌 계약

U1이 모양과 데이터를 만들었다. **채우기**가 U2인 것은 지금 언제나 빈 값(0 · false · 빈 목록)이고 이벤트도 오지 않는다.
U3은 U2를 기다리지 않고 상태와 이벤트를 손으로 만들어(`tools/look/state.ts`) 그림과 소리를 만든다.

### 상태

| 칸 | 뜻 | 채우기 |
| --- | --- | --- |
| `config.tier` · `config.stamps` | 덧칠 단계 · 이미 가진 도장 | U1(app이 넘긴다) |
| `Enemy.wrap: WrapState \| null` | 보스에게만 있다. `open`: 지금 감싸면 통한다(파란 점선 테두리). `held` / `heldTotal`: 남은 / 처음 기절 · 멈춤 시간. `cooldown`: 10초 제한 | U2 |
| `Enemy.pull: Pull \| null` | 무기(제본기)에 끌려 `(x, y)`까지 미끄러지는 중. `left`초 동안 `speed`(px/s)로 옮긴다 | U5 |
| `echoes: Echo[]` | 덧그리기가 곧 다시 그을 고리와 남은 시간. 처음 값은 `LOOP.echoDelay` | U2 |
| `Hazard.attack` | 이것을 만든 공격. `'puddle'`이면 감싸서 닦을 수 있다 | U1 |
| `mods.inkSlow` · `echo` · `loopCooldown` | 풀 · 덧그리기 · 압지. 값은 이미 들어온다. 쓰는 곳이 U2 | U1 |
| `stats.wraps` · `unhurt` · `stamps` | 감싸기가 통한 횟수 · 안 맞은 시간 · 이 판에서 새로 찍은 도장 | U2 |

- `open`은 제한 시간(`cooldown > 0`)이나 멈춰 있는 동안(`held > 0`) false다. 화면은 `open`만 보면 된다.
- 쏟아진 잉크의 `open`은 언제나 false다. 통하는 것이 보스가 아니라 웅덩이이기 때문이다.
- `held`는 멈칫(`stun`)과 다르다. 보스는 여전히 멈칫에 면역이다. 걸린 파쇄기는 `pose: 'suck'`을 지워야
  끌어당기기(`systems/movement.ts`)도 멈춘다.
- `DamageSource`에 `'echo'`가 늘었다. `'echo'`로 지운 적은 흡수되지 않고 올가미 경험치 배율도 받지 않는다.
  닦기가 보스에게 주는 피해는 `'loop'`이다.

### 이벤트

| 이벤트 | 언제 | 내기 |
| --- | --- | --- |
| `attack` (`phase: 'warn' \| 'act'`) | 적의 공격이 예고된 / 시작된 순간. 아래 표 | U1 |
| `erase` | 올가미가 지운 적 탄 하나마다. 같은 틱의 `loop`보다 먼저 | U1 |
| `wrap` | 감싸기가 통했다. `unfold` · `wipe` · `jam` · `halt` | U2 |
| `echo` | 덧그린 고리가 그어졌다. `loop`와 따로 온다 | U2 |
| `stamp` | 새 도장. `config.stamps`에 있는 것은 오지 않는다 | U2 |

| `attack` | 누가 | warn | act |
| --- | --- | --- | --- |
| `dash` | 클립 · 구겨진 뭉치 | 예고선 | 돌진 시작 |
| `scatter` | 구겨진 뭉치 | | 멈추며 조각 |
| `puddle` · `blade` | 쏟아진 잉크 · 파쇄기 | 바닥 예고 하나마다 | 아프기 시작할 때 하나마다 |
| `summon` | 쏟아진 잉크 | | 방울 소환 |
| `suck` | 파쇄기 | 멈춰 섬 | 빨아들이기 시작 |
| `shot` | 압정병 | | 탄 한 발 |

웅덩이와 칼날은 같은 틱에 여러 개가 온다. 소리는 한 번만 나게 거른다.

### 데이터

| 파일 | 내용 |
| --- | --- |
| `data/bosses.ts`의 `WRAP` | 감싸기 제한 · 기절 시간 · 피해 배율 |
| `data/passives.ts` | 도구 3종. 레벨에 비례하지 않아 `levels`(그 레벨의 합계)를 쓴다. 읽을 때는 `passiveBonus()` |
| `data/tiers.ts` | 덧칠 5단계. `tierRules(tier)`가 쌓인 합계를 준다. 규칙은 `tierRules(state.config.tier)`로 읽는다 |
| `data/stamps.ts` · `data/inks.ts` | 도장 12개(판정 수는 `goal`)와 골드 · 선 색 4가지(색과 필요한 도장 수) |
| `data/rules.ts` | `LOOP.echoDelay` · `LOOP.markedXpRate` · `RULES_VERSION` |

### 저장

`margin.v1`은 **1.0과 같은 `VERSION` 1**이다. 새 칸은 더하기만 했고, 없으면 `parseProfile`이 채운다.
`VERSION`을 올리면 1.0의 기록이 통째로 사라지므로, 올리려면 옮기는 코드를 함께 쓴다.

| `Profile`의 새 칸 | 뜻 |
| --- | --- |
| `tier` | 마지막으로 고른 덧칠 단계 |
| `tiers` | 캐릭터마다 이긴 가장 높은 단계(없으면 못 이김). `maxTier()`가 고를 수 있는 단계를 준다 |
| `stamps` | 찍은 도장. 선 색은 `unlockedInks()` |
| `guides` | 이미 본 첫 판 안내(`loop` · `choice` · `chest`) |
| `settled` | 골드를 준 판의 id, 최근 20개 |
| `settings.allNumbers` | 피해 숫자를 모든 적에게(1.2). 없으면 false. `damageNumbers`만 켜져 있으면 정예와 보스에게만 띄운다 |
| `settings.ink` | 선 색. 풀리지 않은 색이면 처음 색으로 읽는다 |

`margin.v1.run`은 `{ rules, id, owner, summary, state }`다. `summary`(시각 · 레벨 · 골드 등)는 `state`를 못 읽어도
쓸 수 있게 따로 적는다. 저장된 것은 `app/archive.ts`의 `Archive`로만 바꾼다.

- **규칙 판 번호:** 배포된 뒤에 규칙 · `data/` 수치 · `GameState` 모양을 바꾸면 `RULES_VERSION`을 올린다.
  1.1이 처음 배포되기 전까지는 1로 둔다. `GameState`에 칸이 늘거나 종류가 바뀐 것은 번호가 같아도 알아채고 골드만 준다.
- **골드는 한 번만:** 골드와 판의 id(`settled`)를 같은 글에 적는다. 저장이 되살아나거나 두 탭이 끝내도 한 번만 받는다.
- **두 탭:** 마지막에 이어받은 탭이 `owner`다. 먼저 하던 탭은 다음 저장 · 계속 · 정산 때 알아채고 제목으로 돌아간다.
- **기록:** `Archive.update()`는 바꾸기 전에 다시 읽어 다른 탭이 번 골드를 덮지 않는다. 설정만 탭마다 지킨다.

### 아이콘과 제목 그림 (1.2)

`ui`는 `render`를 모르므로 그림을 만드는 함수만 받는다. `app/main.ts`가 둘을 잇는다.

| 약속 | 내용 |
| --- | --- |
| `MakeIcon` (`ui/view.ts`) | `(choice, size) => HTMLElement`. 라인 보일의 석 장을 옆으로 붙인 캔버스(`.icon`, `ui/boil.css`가 한 장을 보인다). `createUi`가 받는 `Art`의 `icon`. 가진 것도 선택지 모양으로 부른다(완성형은 `evolve`) |
| `createIcons()` (`render/icons/index.ts`) | `make`가 `MakeIcon`이다. `resize(scale)`은 `renderer.resize`와 같은 값을 받아 이미 띄운 아이콘도 다시 그린다 |
| `Art.pen` (`ui/view.ts`) | `(canvas, { shape, width, height, color, seed, frame }) => void`. `render/chrome/`의 `draw`다. `ui/penned.ts`가 요소의 크기가 정해지거나 바뀔 때 부른다. `resize(scale)`은 아이콘과 같다 |
| `Art.grain` (`ui/view.ts`) | 종이 결 그림의 주소와 한 장의 크기. CSS의 `--grain`이 된다 |
| `Art.title` (`ui/view.ts`) | `(settings) => HTMLElement`. `render/title-demo.ts`의 `open`이다. 부를 때마다 처음부터 다시 시작한다. `advance(dt)`는 `main.ts`가 `game.titleShown`이고 창이 보일 때만 부른다 |
| `#stage[data-boil]` (`ui/boil-beat.ts`) | 라인 보일의 화면 박자 `0 · 1 · 2`. 화면 · 전투 정보의 석 장과 아이콘은 `ui/boil.css`가, 조이스틱은 `main.ts`가 읽어 고른다. `.calm`이면 첫 장 |
| 그림 | 48×48 칸(가운데가 0)의 SVG 경로를 겹친 자료. 선 굵기는 `index.ts`가 크기에 맞춰 하나로 정한다. 빨강(위험)과 초록(경험치)은 쓰지 않는다 |

## 9. 1.5에서 넓힌 계약: 지면

| 칸 | 뜻 |
| --- | --- |
| `config.stage` | 이 판의 지면(`'grid'` 모눈 · `'staff'` 오선지). 규칙과 그림은 `stageData(state.config.stage)`로 읽는다 |
| `StageData` (`data/stages/`) | 지면마다 달라지는 것: 웨이브 · 사건 · 처음 무리 · 바탕(`paper`) · 최종 보스(`finalBoss`) |
| `EnemyDef.wipe` | 바닥에 깔아 둔 것을 닦을 수 있는 보스. `systems/wrap.ts`는 보스 이름을 모른다 |
| `EnemyData.group` · `limit` | 한 번에 함께 나오는 마리 수 · 동시에 있을 수 있는 수 |
| `EnemyDef.gather` | 줄 · 짝을 지어 나오는 적이 자기 무리를 만든다. 자리가 모자라면 빈 배열도 된다 |
| `EnemyDef.recalled` | 뒤처졌다가 화면 밖에서 다시 들어온 직후 |
| `EnemyDef.touches` | 몸 말고도 닿으면 아픈 곳(쌍음표의 보) |
| `EnemyDef.xpRate` | 같은 틱에 죽은 것들을 보고 정하는 경험치의 배율 |
| `Enemy.mate` · `Enemy.landing` | 짝의 id · 뛰어내릴 자리. 1지면의 적에는 없다 |
| 이벤트 `cut` | 선이 끊겼다: 끊긴 자리와 버려진 점들 |
| 이벤트 `hurt`의 `foe` | 누구에게 맞았는가 |
| 박자 (`sim/beat.ts`) | `BEAT`와 `state.time`에서 셈한다. 새 전역 상태는 없다 |
| `Hazard.shape`의 `fan` | (x, y)에서 `angle`을 가운데로 펼친 부채꼴(`half`는 반각). 판정은 `geometry.ts`의 `touchesFan`. 내 범위(`Zone`)에는 없다 |
| 공격 `beat` · `hold` | 메트로놈의 부채(target은 Hazard의 id) · 늘임표(warn은 기울이기, act는 멈추기) |
| 감싸기 `halt` | 멈춤. 추의 기울기는 `enemy.memory.tilt`(-1 ~ 1) |
| `StageData.needs` | 몇 번 이겨야 열리는가와 화면에 적는 조건. 없으면 처음부터 열려 있다. `openStages()` · `allowedStage()`(`app/unlocks.ts`)로 읽는다 |
| `Profile.stage` · `Profile.stages` | 마지막에 고른 지면 · 1지면이 아닌 지면의 덧칠. 1지면의 것은 `tier` · `tiers`에 그대로 있으므로, 어느 지면이든 `coatsOf(profile, stage)`로 읽고 쓴다 |
| `RunSummary.stage` | 정산이 지면을 안다. 이긴 단계는 그 지면에만 적는다 |
| `ScreenData.stages` · `UiActions.pickStage` · `setStage` | 고를 지면과 고르기. `characters`의 덧칠은 고른 지면의 것 |

하던 판에 `stage`가 없으면(1.4까지) 1지면으로 읽는다. 1지면의 규칙은 같으므로 `RULES_VERSION`은 그대로다.
모르는 지면의 판은 이어하지 않고 골드만 준다.
