# 여백 (MARGIN)

종이 위에서 버티는 PC 키보드 · 마우스 게임. TypeScript + Canvas 2D + DOM, 런타임 의존성 없음, `deploy/index.html` 한 파일로 빌드한다.
규칙과 수치는 `docs/design/GAME.md`, 폴더 사이의 계약은 `docs/design/ARCHITECTURE.md`, 1.1 설계는 `docs/design/UPDATE-1.md`, 1.2 설계는 `docs/design/UPDATE-2.md`, 1.3 설계(질감)는 `docs/design/UPDATE-3.md`, 1.4 설계(마우스 · 터치)는 `docs/design/UPDATE-4.md`, 1.5 설계(오선지)는 `docs/design/UPDATE-5.md`, 1.6 설계(화면의 라인 보일 · UI 소리 · 균형)는 `docs/design/UPDATE-6.md`, 1.7 설계(우클릭 · 가진 것 자세히 보기)는 `docs/design/UPDATE-7.md`, 1.8 설계(지우개 · 테이프 · 이번 판의 낙서)는 `docs/design/UPDATE-8.md`, 1.9 설계(두 지면 다듬기 — 예고 · 사건 · 아이템)는 `docs/design/UPDATE-9.md`, 2.0 설계(캐릭터 개성)는 `docs/design/UPDATE-10.md`, 2.1 설계(세 번째 지면 원고지)는 `docs/design/UPDATE-11.md`, 2.0-6 설계(상태 표시)는 `docs/design/UPDATE-12.md`, 2.2 설계(올가미를 주역으로)는 `docs/design/UPDATE-13.md`, 2.3 설계(안내 · 연습장 · 도감)는 `docs/design/UPDATE-14.md`.

## 구조 원칙

**처음 보는 사람이나 AI도 어느 기능이 어느 파일에 있는지 바로 찾고, 한 곳만 고치면 되어야 한다.**

- 파일 하나에 책임 하나. 이름으로 내용을 알 수 있게 하고 맨 위에 한 줄 설명을 단다. 300줄 전이라도 고치는 이유가 둘이면 나눈다.
- 기능을 더하기 전에 손댈 곳을 먼저 정리한다. 정리는 동작을 바꾸지 않고 따로 커밋한다
  (시험은 import 경로 말고 그대로, 같은 시드의 `npm run sim` 결과가 똑같아야 한다).
- 파일을 더하거나 옮기면 아래 지도를 고친다. `tests/map.test.ts`가 빠진 파일과 없는 경로를 잡는다.

## 명령

- `npm run check` — 타입 + lint + 형식 + 시험 + 빌드. 커밋 전에 돌린다. CI도 이것이다.
- `npm test` — 시험만. 하나만: `node --experimental-strip-types --test tests/loop.test.ts`
- `npm run full` — 빌드한 파일로 한 판 전체를 Chromium에서 점검(Playwright 필요).
- `npm run sim -- 4 15` — 봇 자동 플레이(`tier=3`처럼 덧칠 단계도, `stage=staff`처럼 지면도 준다). 균형을 보거나 동작이 그대로인지 비교할 때. 무기 하나씩은 `weapons`, 감싸기 성공률은 `wraps`, 도구 하나의 힘은 `with=echo`. 나머지는 `README.md`.

## 지킬 것

- 의존 방향: `data ← sim ← (render, ui, audio) ← app`. render · ui · audio는 서로 모른다. eslint와 시험이 막는다.
- 상태를 바꾸는 길은 `step` · `choose` · `reroll`뿐이다. 화면과 소리는 `GameState`와 `state.events`를 읽기만 한다.
- `sim`: `Math.random` · `Date.now` 금지(난수는 `state.rng`), 숫자는 `data/`에. `GameState`에는 JSON으로 옮길 수 있는 값만.
- 저장 `margin.v1`은 1.0의 것도 읽어야 한다. 새 칸은 더하기만 한다. 배포된 뒤 규칙이 바뀌면 `RULES_VERSION`을 올린다.
- 지워지는 타입 문법만(`enum` · 생성자 매개변수 속성 금지), 상대 import에 `.ts`. 식별자는 영어, 주석과 화면 글은 한국어.

## 무엇을 고치려면

- 무기 · 적 · 보스 · 도구의 **수치**: `src/data/`의 `weapons.ts` · `enemies.ts` · `bosses.ts` · `passives.ts`. 공통 규칙 수치는 `rules.ts`
- **무기 추가**: `src/data/schema/ids.ts` → `src/data/weapons.ts` → `src/sim/weapons/` 파일 + `src/sim/weapons/index.ts` → 그림 `src/render/shot-art.ts`(발사체) · `src/render/zones.ts`(범위) · `src/render/swings.ts`(휘두르기) → 아이콘 `src/render/icons/weapons.ts` · 완성형 `src/render/icons/evolutions.ts` → 소리 `src/audio/cues.ts` · `src/audio/weapon-sounds.ts`
- **도구 추가**: `src/data/schema/ids.ts` → `src/data/passives.ts` → 아이콘 `src/render/icons/passives.ts` → 새 규칙이면 쓰는 곳(아래 '올가미 도구')
- **아이콘 모양**: `src/render/icons/`. 고친 뒤 `node tools/look.mjs`의 `icons.png`에서 카드 크기와 HUD 크기를 함께 본다
- **레벨업 카드**: 글 `src/ui/cards.ts`, 배치 `src/ui/screens/choice.ts` · `src/ui/cards.css`
- **캐릭터 선택**: 배치 `src/ui/screens/select.ts` · `src/ui/select.css`, 카드 `screens/character-card.ts`, 패널 `screens/character-panel.ts`, 고른 것은 `src/app/menu-choices.ts` · `pick-run.ts`, 키(줄 옮기기 · Enter) `src/ui/navigate.ts` · `src/app/shortcuts.ts`
- **캐릭터의 소품**: `src/render/looks/`의 그 캐릭터 파일 하나(좌표는 점 반지름 9), 초상 `src/render/portrait.ts`
- **제목 화면의 그림**: `src/render/title-demo.ts`, 자리와 글 `src/ui/screens/title.ts`
- **적 추가**: `src/data/schema/ids.ts` → `src/data/enemies.ts` · `src/data/stages/`(나오는 지면마다) → `src/sim/enemies/` 파일 + `src/sim/enemies/index.ts` → `src/render/enemy-art.ts`
- **캐릭터의 버릇(올가미를 닫는 순간)**: 수치 `src/data/habits.ts`, 규칙 `src/sim/habits/`의 그 캐릭터 파일 하나(목록 `index.ts`), 연출 `src/render/habit-marks.ts`(이벤트) · `habit-rings.ts`(둘레) · `status/`(적에게 붙는 표시) · `paint-pool.ts`(물감), 설명 글과 여는 조건 `src/data/characters.ts`. 덧그린 고리는 버릇을 일으키지 않는다
- **올가미 규칙**: 닫힌 순간 `src/sim/systems/lasso.ts`(피해 `loop-damage.ts`, 덤 `loop-spoils.ts`), 선 `src/sim/systems/trail.ts`, 지금 수치(선 · 피해 · 재사용) `src/sim/loop-stats.ts`, 고리 찾기 `src/sim/loop-geometry.ts`, 연출 `src/render/loop-effect.ts`(빗금 · 테두리 · 지운 자국 · 조여들기는 `loop-*.ts`)
- **도장 판정**: `src/sim/systems/stamps.ts`, 이름 · 조건의 수 · 골드 `src/data/stamps.ts`
- **덧칠**: 수치 `src/data/tiers.ts`. 쓰는 곳 — 체력 `src/sim/entities.ts` · 올가미 피해 · 재사용 `loop-stats.ts` · 등장 `systems/spawn.ts` · 회복 `healing.ts` · 보스 간격 `bosses/pace.ts` · 골드 `gold.ts`
- **큰 고리의 보상**: 수치 `src/data/rules.ts`의 `LOOP`(`bigKills` · `hugeKills` · `shove`), 밀치기와 끌어오기 `src/sim/systems/big-loop.ts`, 획 `src/render/shove-marks.ts`, 'N마리!' `src/render/loop-events.ts`
- **올가미 레벨 · 완성**: 수치 `src/data/lasso.ts`, 지금 수치 `src/sim/loop-stats.ts`, 카드에 섞기 `src/sim/systems/choices.ts`, 잉크 튐 `systems/ink-splash.ts`, 소용돌이의 경험치 `systems/loop-spoils.ts`, 카드 글 `src/ui/cards.ts`, 아이콘 `src/render/icons/lasso.ts`
- **올가미 도구**: 풀 `src/sim/systems/ink-slow.ts`, 덧그리기 `echo.ts`, 압지(재사용 시간) `src/sim/loop-stats.ts`의 `loopCooldown`
- **감싸기**: 판정 `src/sim/systems/wrap.ts`, 상태 `src/sim/wrap-state.ts`, 언제 열리는가와 닦을 것은 그 보스 파일, 표시와 늘임표의 예고 `src/render/wrap-marks.ts`, 수치 `WRAP`(`src/data/bosses.ts`)
- **상태 표시(몸에 붙는 것)**: 자리 `src/data/statuses.ts`(id `src/data/schema/ids.ts`), 남은 시간 읽기 `src/sim/status.ts`, 그림 `src/render/status/`의 그 파일 + `status/index.ts` 한 줄. 상태가 하는 일은 그 규칙이 있는 `sim` 파일
- **질감**: 획으로 바로 그리는 이펙트 `src/render/pen-shapes.ts`, 그 칠의 종이 결 `src/render/grain.ts`, 내 선 `src/render/pen-line.ts`, 적 · 보스 · 내 점 · 발사체 · 아이콘 `src/render/pen-sprite.ts`(입힐 그림은 `blit` · `stamp`에 `bend`를 준다)
- **형광펜에 칠해진 적**: 시간(언제 얼마나) `src/render/wear-timing.ts`, 칠(색 · 테) `src/render/marker-coat.ts`, 맨 그림과 겹쳐 찍기 `src/render/worn-layers.ts`, 맞음 알리기 `src/render/effect-events.ts`, 올가미 잔상에 넘기기 `src/render/loop-events.ts`
- **지우개에 문질리는 적**: 덧칠(줄 · 지우는 양)과 발밑 가루 `src/render/rub-coat.ts`, 시간 `src/render/wear-timing.ts`
- **테이프에 붙은 적의 조각**: `src/render/tape-patch.ts`(붙어 있는 시간은 `sim`이 적는 `memory.taped`)
- **형광펜 · 도장 · 띠의 모양**: `src/render/highlighter.ts` · `src/render/chrome/stamp.ts` · `src/render/chrome/gauge.ts`(자르기 `src/ui/gauge.ts`)
- **화면의 글을 바꿀 때 · 글꼴**: 모든 글은 손글씨 석 벌(`assets/fonts/`)이고 게임의 글자만 담겨 있다. 새 글자가 생기면(`tests/lettering.test.ts`가 잡는다) **사용자에게 맡기지 말고 작업하는 쪽이** `python3 tools/font.py`를 돌려 글꼴 석 벌을 같은 커밋에 넣는다(필요한 것은 그 파일 맨 위). Gaegu에 없는 기호는 그 파일의 `drawn()`, 흔들림 · 크기도 거기서. 화면의 글꼴 `src/ui/lettering.css`, 캔버스는 `src/render/palette.ts`의 `penFont`
- **흔들리는 그림(라인 보일)**: 화면의 박자 `src/ui/boil-beat.ts`, 보이는 장 `src/ui/boil.css`, 장마다의 그림 `src/ui/penned.ts` · `src/render/chrome/` · `src/render/icons/index.ts` · `src/render/stick-mark.ts`, 내 점 `src/render/dot.ts`, 적 `src/render/enemies.ts`, 발사체 · 적 탄 · 줍는 것은 박자 `src/render/boil.ts` + 윤곽 흔들림 `src/render/pen-sprite.ts`
- **선 색**: 색 `src/data/inks.ts` → 농도 `src/render/ink.ts`, 고르기 `src/ui/screens/settings.ts`
- **지면**: 웨이브 · 사건 · 바탕 · 최종 보스는 `src/data/stages/`의 그 지면 파일 하나. 새 지면은 id(`src/data/schema/ids.ts`) + 파일 + `stages/index.ts` 한 줄, 새 바탕은 `src/render/paper-staff.ts`처럼 파일 하나 + `src/render/paper.ts` 한 줄. 여는 조건은 그 파일의 `needs`, 잠긴 것을 바로 보려면 주소 끝의 `#debug=staff`(`src/app/debug.ts`)
- **지면 고르기 · 잠김**: 줄 `src/ui/screens/select-stage.ts`, 고르기 `src/app/pick-run.ts`, 열렸나 `src/app/unlocks.ts`, 지면마다 따로 세는 덧칠 `src/app/profile.ts`의 `coatsOf`
- **원고지의 적**: 행동 `src/sim/enemies/`의 그 파일(올가미에 다르게 반응하면 `looped`, 선에 붙어 닫을 때 함께 맞으면 `clings`, 멈춰도 계속 가는 일은 `linger` 훅), 수치 `src/data/enemies.ts`, 그림 `src/render/manuscript-art.ts` · `manuscript-marks.ts`
- **오선지의 적**: 행동 `src/sim/enemies/`의 그 파일, 수치 `src/data/enemies.ts`, 그림 `src/render/staff-art.ts` · 보와 점선 `src/render/staff-marks.ts`. 박자는 `src/sim/beat.ts`, 선 끊기는 `src/sim/cut-trail.ts`. 봇이 아는 버릇은 `tools/sim/habits.ts`
- **예고 · 보스의 등장과 퇴장**: 수치 `src/data/events.ts`, 예고의 때 `src/sim/systems/forewarn.ts` · 자리 `formations.ts` · 등장 중의 규칙 `src/sim/entrance.ts`, 그림 `src/render/forewarn.ts` · `boss-entrance.ts` · `boss-exit.ts`, 알림 `src/ui/toast.ts`
- **연습장**: 걸음과 장면 `src/sim/systems/practice.ts`, 수치 `src/data/stages/practice.ts`, 글 `src/ui/practice-card.ts`, 연필 길 `src/render/practice-marks.ts`, 언제 저절로 여나 `src/app/practice-run.ts`
- **낙서 상자 · 문구 아이템**: 상자의 시각 `src/data/stages/`의 `box` 사건, 수치 `src/data/events.ts`의 `BOX`, 놓기 · 열기 `src/sim/systems/doodle-box.ts`, 아이템의 이름 · 비율 `src/data/items.ts`, 하는 일 `src/sim/systems/items.ts`, 그림 `src/render/doodle-box.ts` · `item-art.ts` · `whiteout.ts`, 소리 `src/audio/item-sounds.ts`
- **지면 고유 사건(빈칸 문제 · 박자 맞추기 · 맞춤법)**: 시각 `src/data/stages/`의 `quiz` · `beat` · `spelling` 사건, 수치 `src/data/events.ts`의 `QUIZ` · `BEAT_GAME` · `SPELLING`, 낱말 쌍 `src/data/spelling.ts`, 카드 `src/sim/systems/spelling.ts` · `src/render/spelling-marks.ts`, 시작 · 남은 시간 · 상 `src/sim/systems/challenge.ts`, 채우기 `quiz.ts` · 박에 맞았나 `beat-game.ts`, 그림 `src/render/quiz-marks.ts` · `beat-ring.ts` · `challenge-events.ts`, 제목 띠 `src/ui/event-banner.ts`, 소리 `src/audio/challenge-sounds.ts`
- **보스 행동**: `src/sim/bosses/`, 그림 `src/render/boss-art.ts` · `src/render/metronome-art.ts` · `src/render/redpen-art.ts`(빨간 원 · 밑줄은 `src/render/redpen-marks.ts`), 예고 그림 `src/render/hazards.ts` · `src/render/dash-warning.ts`
- **도감**: 화면 `src/ui/screens/book.ts` · 갈피 `book-*.ts`, '그 밖'의 글 `src/data/book/guide.ts`, 그림 `src/render/book-art.ts` · `book-marks.ts`, 모양 `src/ui/book.css`, 넘길 값(나오는 지면 · 수) `src/app/book-view.ts`, 만난 것 · 지운 수 `src/app/seen.ts`
- **쪽지 · 도감의 글**: `src/data/book/`, 언제 띄우나 `src/app/notes.ts`, 모양 `src/ui/note.ts` · `src/ui/note.css`, 그림 `src/render/book-art.ts`
- **새 이벤트**: `src/sim/types/events.ts` → 연출 `src/render/effect-events.ts`(갈래별 파일) → 소리 `src/audio/cues.ts` → 알림 `src/ui/toast.ts`
- **`GameState`의 새 칸**: `src/sim/types/run.ts` → 처음 값 `src/sim/create-run.ts`
- **가진 것 자세히 보기**: 설명 글 `src/ui/owned-info.ts`(숫자는 `data/` · `sim`에서), 아이콘 `src/ui/loadout.ts`, 작은 설명 `src/ui/tooltip.ts`, 일시정지 화면 `src/ui/screens/owned-view.ts`, 모양 `src/ui/owned.css`
- **이번 판의 낙서**: 적는 것 `src/sim/doodle.ts`(수는 `DOODLE`, `rules.ts`), 그림 `src/render/doodle.ts`, 결과 화면 `src/ui/screens/result.ts`, 저장 `src/app/save-doodle.ts`
- **화면 하나**: `src/ui/screens/`의 그 이름. 화면에 넘길 값은 `src/ui/view.ts` + `src/app/screen-data.ts`, 버튼의 동작은 `src/app/game.ts`
- **키**: 메뉴와 단축키 `src/app/shortcuts.ts`, 이동 `src/app/keyboard.ts`
- **휴대폰**: 크기 · 일시정지 버튼 `src/ui/touch.css` · `src/ui/hud.ts`, 해상도 상한 `src/app/touch-device.ts`, 키 안내를 빼는 글은 화면마다 `data.touch`, 점검 `tools/full/phone.mjs`(이동은 `joystick.mjs`)
- **조이스틱(손가락 이동)**: 크기 · 따라오기 `src/app/joystick.ts`, 두 번 치기의 시간 · 거리 `src/app/double-tap.ts`, 모양 `src/render/stick-mark.ts` · `src/ui/hud.css`, 시작 안내 `src/ui/hud.ts`
- **마우스 이동**: 누르기 `src/app/mouse-press.ts`, 목적지 `src/app/pointer.ts`, 키보드와 합치기 `src/app/steering.ts`, 목적지 표시 `src/render/goal-mark.ts`
- **동그라미 선택지의 모양**: `src/ui/options.ts` · `src/ui/options.css`, 그림 `src/render/chrome/marks.ts`
- **테 · 버튼의 칠 · 초점**: 무엇에 입히나 `src/ui/penned.ts`, 색 `src/ui/penned.css`, 그림 `src/render/chrome/frame.ts`
- **화면의 소리**: 모양 `src/audio/ui-sounds.ts`, 어느 조작에 어느 소리인가 `src/app/voiced-actions.ts`(키로 초점 옮김은 `src/app/shortcuts.ts`)
- **설정 한 칸**: `src/data/settings.ts` → 읽기 `src/app/profile-parse.ts` → 바꾸기 `src/app/adjust-setting.ts`(저장 `settings-desk.ts`) → `src/ui/screens/settings.ts`
- **저장되는 기록의 새 칸**: `src/app/profile.ts` → `src/app/profile-parse.ts`. 정산 `src/app/payout.ts`, 이어하기 `src/app/saved-run.ts` · `src/app/archive.ts`

## 코드 지도

제목이 폴더이고 그 아래 이름은 그 폴더 기준이다.

### `src/data/` — 수치와 글. 로직 없음

- `schema.ts` 표 모양의 입구(다른 곳은 이것만 import) · `schema/ids.ts` 모든 id · `schema/weapons.ts` · `schema/growth.ts` 배율 · 도구 · 캐릭터 · 강화 · `schema/foes.ts` · `schema/waves.ts` · `schema/stages.ts` 지면 · `schema/tiers.ts` · `schema/stamps.ts`
- `weapons.ts` 무기의 레벨별 · 완성형 수치(`weapons-guard.ts` 지우개 · 테이프) · `weapon-rules.ts` 카드에 안 보이는 무기 상수
- `enemies.ts` · `bosses.ts`(감싸기 수치 포함)
- 지면(언제 무엇이 나오는가 · 바탕 · 최종 보스): `stages/index.ts` 목록 · `stages/practice.ts` 연습장의 수치(지면은 아니다) · `stages/grid.ts` 1지면 '모눈' · `stages/staff.ts` 2지면 '오선지' · `stages/manuscript.ts` 3지면 '원고지'
- `passives.ts` 도구 · `lasso.ts` 올가미 레벨과 완성 · `characters.ts` · `meta.ts` 영구 강화 · `tiers.ts` 덧칠 · `stamps.ts` 도장 · `inks.ts` 선 색
- `rules.ts` 플레이어 · 올가미 · 레벨업 · 등장 · 골드의 공통 수치, `RULES_VERSION`
- `events.ts` 예고 · 보스의 등장과 퇴장 · 낙서 상자 · 지면 고유 사건 수치 · `items.ts` 문구 아이템 · `spelling.ts` 맞춤법의 낱말 쌍
- `habits.ts` 캐릭터의 버릇 수치 · `statuses.ts` 상태 표시의 자리
- 도감 · 쪽지의 글: `book/foes.ts` 적 · `book/bosses.ts` 보스와 감싸기 · `book/characters.ts` 캐릭터의 요령 · `book/notes.ts` 쪽지 목록과 상자 · 완성형 · 덧칠 · `book/guide.ts` 도감 '그 밖'
- `settings.ts` 설정의 칸과 초기값 · `stat-labels.ts` 수치의 화면 이름과 단위

### `src/sim/` — 순수한 규칙. 화면 · 소리 · 저장을 모른다

- `index.ts` 바깥이 부르는 함수 전부 · `create-run.ts` 새 판 · `step.ts` 한 틱의 순서
- `types.ts` 계약의 입구 · `types/run.ts` `GameState`와 통계 · `types/director.ts` 정해진 시각의 일들의 상태 · `types/player.ts` · `types/body.ts` · `types/foes.ts` 적 · `types/attacks.ts` 발사체 · 위험 · 범위 · `types/growth.ts` 칸과 선택지 · `types/events.ts` · `types/defs.ts` 무기 · 적을 만드는 모양
- `context.ts` 무기와 적이 받는 도구 · `entrance.ts` 보스가 그려지는 동안 · `entities.ts` 적 · 발사체 · 범위 · 위험 만들기 · `drops.ts` 주울 것 떨어뜨리기 · `doodle.ts` 이번 판의 낙서 적기 · `damage.ts` 피해 주기 · `wrap-state.ts` 보스의 감싸기 상태 · `status.ts` 표시가 붙는 상태의 남은 시간 · `healing.ts` 회복 배율 · `pull.ts` 끌려가 미끄러지는 적 · `beat.ts` 박자 · `cut-trail.ts` 그어 온 선 끊기
- `mods.ts` 배율 합계 · `weapon-stats.ts` 무기의 최종 수치 · `scaling.ts` 시간에 따른 적의 강해짐 · `gold.ts` 판에서 번 골드
- `loop-stats.ts` 올가미의 지금 수치(선 · 피해 · 재사용) · `geometry.ts` 거리 · 다각형 · `loop-geometry.ts` 선 자르기와 고리 찾기 · `grid.ts` 가까운 적 찾기 · `rng.ts` 시드 난수

### `src/sim/systems/` — 틱의 한 단계씩

- `movement.ts` 플레이어 이동 · `trail.ts` 잉크 선 · `lasso.ts` 올가미가 닫힌 순간의 순서 · `loop-damage.ts` 고리 안의 적에게 주는 피해 · `loop-spoils.ts` 별 · 흡수 · 탄 지우기 · `wrap.ts` 감싸기 판정 · `echo.ts` 덧그리기의 두 번째 고리 · `ink-slow.ts` 풀 · `ink-splash.ts` 잉크 튐 · `big-loop.ts` 큰 고리의 보상 · `crumb-slow.ts` 지우개 가루의 느려짐
- `spawn.ts` 웨이브의 일반 적 · `director.ts` 정해진 시각의 사건(때) · `forewarn.ts` 2초 전의 예고 · `formations.ts` 포위 · 떼 · 줄지어 오기 · 보스가 나오는 모양 · `elite.ts` 정예 · `enemies.ts` 적의 틱
- `weapons.ts` 무기의 틱 · `projectiles.ts` 내 발사체와 범위 · `hazards.ts` 피격과 패배 · `deaths.ts` 처치 · 승리
- `pickups.ts` 먹기 · `progression.ts` 레벨업과 고르기 · `choices.ts` 선택지 뽑기 · `chest.ts` 도장 상자 · `doodle-box.ts` 낙서 상자 · `items.ts` 문구 아이템 · `challenge.ts` 지면 고유 사건의 흐름 · `quiz.ts` 빈칸 문제 · `beat-game.ts` 박자 맞추기 · `spelling.ts` 맞춤법 · `stamps.ts` 도장(업적) 판정 · `practice.ts` 연습장의 네 걸음

### `src/sim/habits/` · 버릇이 있는 캐릭터마다 파일 하나

- `index.ts` 목록과 버릇의 모양 · `drafter.ts` 제도사 '반듯하게' · `librarian.ts` 사서 '정숙' · `painter.ts` 화가 '덧칠' · `prankster.ts` 개구쟁이 '잽싸게' · `proofreader.ts` 교정자 '교정 표시'

### `src/sim/weapons/` · 무기 하나에 파일 하나

- `index.ts` 목록 · `common.ts` 폭발 · 부채꼴 · 끌어당기기
- `pencil.ts` 연필 · `ruler.ts` 자 · `compass.ts` 컴퍼스 · `tack.ts` 압정 · `band.ts` 고무줄 · `stapler.ts` 스테이플러 · `marker.ts` 형광펜 · `plane.ts` 종이비행기 · `eraser.ts` 지우개(무기) · `tape.ts` 테이프

### `src/sim/enemies/` · 적 하나에 파일 하나

- `index.ts` 목록(보스 포함) · `steer.ts` 방향 · 걷기 · 공격 알림
- `dust.ts` 먼지 · `bug.ts` 책벌레 · `blot.ts` 잉크 방울 · `clip.ts` 클립 · `pin.ts` 압정병 · `smudge.ts` 얼룩
- 오선지: `note.ts` 음표 · `pair.ts` 쌍음표 · `rest.ts` 쉼표 · `staccato.ts` 스타카토
- 원고지: `paren.ts` 괄호 · `bang.ts` 느낌표 · `ellipsis.ts` 말줄임표 · `cursive.ts` 흘림 글씨

### `src/sim/bosses/` · 보스 하나에 파일 하나

- `index.ts` 목록 · `chase.ts` 걷기 · `pace.ts` 덧칠이 줄이는 패턴 간격 · `crumple.ts` 구겨진 뭉치 · `spill.ts` 쏟아진 잉크 · `shredder.ts` 파쇄기 · `metronome.ts` 메트로놈(오선지) · `redpen.ts` 빨간 펜(원고지)

### `src/render/` — 상태를 읽어 캔버스에 그린다

- `index.ts` 입구와 겹치는 순서 · `scene.ts` 함께 들고 다니는 것 · `palette.ts` 색
- `effects.ts` 연출의 상태와 진행 · `rings.ts` 퍼지는 고리 · 섬광 · `particles.ts` 튀는 잉크 방울과 가루 · `float-text.ts` 떠오르는 글자 · `overlays.ts` 화면 전체를 덮는 것
- 이벤트 → 연출: `effect-events.ts` 입구 · `loop-events.ts` 올가미 · 덧그리기 · 지운 탄 · 끊긴 선 · `wrap-events.ts` 감싸기 · `attack-events.ts` 적의 공격
- `status/index.ts` 상태 표시의 자리와 그리는 차례 · `status/fast.ts` 빨라짐의 속도선 · `status/slow.ts` 느려짐의 발밑 자국 · `status/stun.ts` 멈칫의 심 · `status/hush.ts` 멈춘 '…' · `status/check.ts` 교정 ✓
- `habit-marks.ts` 버릇의 이벤트 → 연출('반듯!' · '쉿' · '톡!' · '×2') · `habit-rings.ts` 그 둘레(제도사의 자 눈금 · 사서의 연필 호) · `paint-pool.ts` 화가의 붓질과 발치의 방울
- `peel-events.ts` 박스 테이프가 떼어짐 · `combat-events.ts` 피해 · 처치 · 휘두르기 · `moment-events.ts` 줍기 · 피격 · 레벨업 · 보스 · `item-events.ts` 낙서 상자 · 아이템
- `wrap-marks.ts` 감싸기 표시(보스 · 닦을 웅덩이의 파란 점선, 늘임표의 예고, 남은 시간) · `echo-hint.ts` 덧그릴 고리 미리 보기 · `ink.ts` 선 색
- `loop-effect.ts` 올가미가 닫힌 연출의 순서 · `loop-hatch.ts` 안의 빗금 · `loop-rim.ts` 테두리 · `loop-squeeze.ts` 조여들기 · `loop-residue.ts` 지운 자국 · `loop-eraser.ts` 그 지우개 · `shove-marks.ts` 밀쳐 낸 바람 획 · `eraser-crumb.ts` 남는 지우개 똥 한 조각(무기 지우개의 가루와 함께) · `trail.ts` 잉크 선과 '곧 닫힘' 예고
- 질감: `pen-stroke.ts` 필압이 있는 획 · `pen-line.ts` 볼펜 선의 결(겹획 · 고인 잉크) · `pen-sprite.ts` 구운 그림과 아이콘의 펜 결 · `boil.ts` 라인 보일의 박자
- `enemies.ts` 적과 그 표시 · `wear-timing.ts` 맞은 적의 몸에 남는 것의 시간 · `worn-layers.ts` 그것을 겹쳐 찍기 · `marker-coat.ts` 구운 적 그림에 입히는 형광펜 칠 · `rub-coat.ts` 지우개가 문지른 덧칠과 가루 · `enemy-art.ts` 1지면 적의 그림 · `staff-art.ts` 오선지 적의 그림 · `staff-marks.ts` 쌍음표의 보 · 쉼표의 둘레 · 착지 자리 · `manuscript-art.ts` 원고지 적의 그림 · `manuscript-marks.ts` 괄호 · 벗겨지는 괄호 · 말줄임표의 눈 · 선을 타는 속도선 · 터진 자리의 얼룩 · `boss-art.ts` 1지면 보스의 그림 · `metronome-art.ts` 메트로놈의 몸과 추 · `redpen-art.ts` 빨간 펜의 몸과 뚜껑 · `redpen-marks.ts` 빨간 펜의 밑줄과 그려 나가는 원 · `boss-arrows.ts` 화면 밖의 보스 · 상자 · 빈칸 화살표
- `forewarn.ts` 곧 올 것의 연필 밑그림과 화살표 · `boss-sketch.ts` 보스의 밑그림 · `boss-entrance.ts` 등장(펜과 이름) · `boss-exit.ts` 퇴장(지우개와 가루) · `banner.ts` 형광펜을 칠한 큰 글
- `doodle-box.ts` 낙서 상자와 남은 시간 · 열린 상자 · 화살표 · `item-art.ts` 문구 아이템 · `whiteout.ts` 수정액 띠
- `quiz-marks.ts` 빈칸 문제의 칸 · `beat-ring.ts` 박자 고리 · `spelling-marks.ts` 맞춤법의 낱말 카드 · `challenge-events.ts` 지면 사건의 이벤트 → 연출
- `hazards.ts` 적의 위험(예고 · 경계 · 칼날) · `puddle.ts` 쏟아진 잉크 웅덩이 · `bullets.ts` 적 탄 · `dash-warning.ts` 돌진 예고
- `practice-marks.ts` 연습장의 연필 길 · `goal-mark.ts` 눌러서 정한 목적지의 표시 · `stick-mark.ts` 손가락 조이스틱의 모양 · `dot.ts` 내 점 · `looks/index.ts` 캐릭터의 소품(`looks/strokes.ts` 함께 쓰는 펜질 · `looks/clerk.ts` 연필 · `looks/drafter.ts` 삼각자 · `looks/librarian.ts` 안경 · `looks/painter.ts` 베레모 · `looks/prankster.ts` 뻗친 머리와 반창고 · `looks/proofreader.ts` 챙모자) · `portrait.ts` 고르기 화면의 초상 · `player.ts` 내 점과 체력 · 재사용 고리 · `shots.ts` 발사체 찍기 · `shot-art.ts` 발사체의 그림 · `shot-lead.ts` 그 가운데 연필 심 · `swings.ts` 휘두르기 · `pickups.ts` 주울 것 · `paper.ts` 바탕(결 · 줄을 한 장 구워 잇는다) · `paper-grid.ts` 모눈 · `paper-staff.ts` 오선 · `paper-manuscript.ts` 원고지 칸 · `paper-grain.ts` 종이 결
- `book-art.ts` 쪽지 · 도감의 적 · 보스 그림 · `book-marks.ts` 도감의 상태 표시 · 아이템 그림 · `title-demo.ts` 제목 화면의 반복 그림 · `doodle.ts` 이번 판의 낙서 그림(결과 화면 · PNG)
- `pen-shapes.ts` 바로 그리는 도형의 흔들린 윤곽과 필압 획(무기 이펙트) · `swing-tape.ts` 줄자 · `danger-shapes.ts` 적 위험(원 · 부채 · 띠)의 흔들린 둘레 · `health-bar.ts` 내 체력과 정예 체력의 막대 · `path-cache.ts` 흔들린 도형의 경로 보관 · `zones.ts` 내 범위와 폭발 · `zone-stripe.ts` 형광펜 띠 · `highlighter.ts` 형광펜 한 획(띠 · 표시 · 큰 글자의 밑줄) · `zone-compass.ts` 컴퍼스 · `zone-tack.ts` 압정 · `zone-rubber.ts` 무기 지우개와 가루 · `zone-tape.ts` 테이프 · `tape-sheets.ts` 붙은 테이프를 구워 두는 곳 · `tape-patch.ts` 붙은 적의 몸에 남는 조각
- `grain.ts` 색에 종이 결을 뚫은 무늬(바로 그리는 선 · 면의 칠) · `zone-blast.ts` 폭발 · `trail-coating.ts` 내 선에 덧입는 굵은 마커 · `trail-glue.ts` 풀 자국 · `trail-anchors.ts` 그 꾸밈(과 쉬는 토막)의 세계에 고정된 자리
- `sketch.ts` 손그림 도구 · `sprites.ts` 구운 그림 보관 · `redraws.ts` 배율이 바뀌면 다시 그릴 캔버스

### `src/render/icons/` — 카드와 HUD의 아이콘

- `index.ts` 선택지 → 그림, 해상도 · `layers.ts` 겹과 칠하는 도구 · `weapons.ts` 무기 · `evolutions.ts` 완성형 · `passives.ts` 도구 · `lasso.ts` 올가미 · `rests.ts` 회복 · 골드

### `src/render/chrome/` — 화면의 버튼 · 카드 · 선택지에 입히는 펜 그림

- `index.ts` 입구와 둘레 여유 · `frame.ts` 두 번 덧그은 테 · 칠한 면 · 초점 · `marks.ts` 동그라미 · 색 점 · 음량 막대 · `stamp.ts` 고무도장 · `gauge.ts` 빗금 띠 · `lettering.ts` 제목의 글자 · `reuse.ts` 같은 그림 옮겨 찍기

### `src/ui/` — DOM 화면

- `index.ts` 화면 띄우기와 초점 · `view.ts` app과 주고받는 모양 · `dom.ts` 요소 도구 · `key-hints.ts` 버튼 글의 키 이름 · `cards.ts` 레벨업 선택지를 글로 · `navigate.ts` 메뉴의 방향키 · `options.ts` 동그라미 치는 선택지(설정 · 덧칠) · `penned.ts` 무엇에 어떤 펜 그림을 입히나 · `boil-beat.ts` 라인 보일의 화면 박자
- `hud.ts` 판 도중의 정보 · `loadout.ts` 왼쪽 위의 가진 것(그림과 레벨 점, 올가미 포함) · `tooltip.ts` 그 아이콘의 작은 설명 · `owned-info.ts` 가진 것의 설명 글(작은 설명과 일시정지 화면이 함께) · `boss-bars.ts` 보스 체력 띠 · `note.ts` 처음 만난 것의 쪽지 · `event-banner.ts` 지면 고유 사건의 제목 띠 · `gauge.ts` 값만큼 보이는 띠 · `toast.ts` 알림 · `practice-card.ts` 연습장의 걸음 상자와 건너뛰기
- `screens/title.ts` · `screens/discard.ts` 접기 확인 · `screens/select.ts` 지면 · 캐릭터 · 덧칠(`screens/select-stage.ts` 지면 줄 · `screens/character-card.ts` · `screens/character-panel.ts` · `screens/coat-picker.ts`) · `screens/upgrade.ts` 영구 강화 · `screens/book.ts` 도감(함께 쓰는 조각 `screens/book-parts.ts`, 갈피 `screens/book-foes.ts` 적 · 보스 · `screens/book-gear.ts` 무기 · 도구 · 올가미 · `screens/book-people.ts` 캐릭터 · `screens/book-other.ts` 그 밖)
- `screens/settings.ts` · `screens/stamps.ts` 도장첩
- `screens/choice.ts` 레벨업 · `screens/pause.ts`(가진 것의 목록 · 설명은 `screens/owned-view.ts`) · `screens/result.ts` · `screens/facts.ts` 이름과 값의 표 · `screens/notes.ts` 함께 쓰는 문구
- 모양(뒤의 것이 앞을 덮는다. 순서는 `tools/build.mjs`): `base.css` 색과 바탕 · `hud.css` · `note.css` 쪽지와 시작 글 · `practice.css` 연습장 · `loadout.css` · `screens.css` 화면 공통 · `cards.css` · `title.css` · `cover.css` 숨김 화면 · `menus.css` 목록과 강조 · `select.css` 캐릭터 선택 · `owned.css` 가진 것 자세히 보기 · `options.css` 동그라미 · 음량 막대 · `book.css` 도감 · `penned.css` 펜 그림의 자리와 색 · `boil.css` 라인 보일의 장 · `lettering.css` 큰 글자의 손글씨 · `touch.css` 손가락 기기에서만 다른 크기와 일시정지 버튼

### `src/audio/` — 이벤트를 소리로

- `index.ts` 입구와 음량 · `cues.ts` 이벤트 → 소리 · `synth.ts` 파형 도구 · `voices.ts` 겹침 제한
- `ui-sounds.ts` 화면에서 누르고 고를 때의 소리 · `sounds.ts` 판 안의 소리 목록 · `sound-shape.ts` 소리의 모양 · `loop-sounds.ts` 올가미 · 덧그리기 · 탄 지우기 · 선 끊김 · `wrap-sounds.ts` 감싸기
- `foe-sounds.ts` 적의 공격 · `weapon-sounds.ts` 무기 · 타격 · `moment-sounds.ts` 피격 · 줍기 · 도장 · 보스 · 끝 · `item-sounds.ts` 낙서 상자 · 아이템 · `challenge-sounds.ts` 지면 고유 사건

### `src/app/` — 모두 잇는 곳

- `main.ts` 시작점 · `index.html` 바탕 문서 · `ports.ts` render · audio · ui에 기대하는 모양 · `viewport.ts` 창 크기
- `game.ts` 화면 전환과 버튼의 동작 · `menu-choices.ts` 그중 메뉴에서 고르는 것(지면 · 캐릭터 · 덧칠 · 강화) · `practice-run.ts` 연습장을 언제 열고 끝내는가 · `seen.ts` 만난 적과 지운 수 세기 · `book-view.ts` 도감에 넘길 것 · `screen-wait.ts` 판이 멈춘 뒤 선택 · 결과 화면까지 기다리기 · `settings-desk.ts` 설정을 바꾸고 저장해 소리에 알리기 · `run-session.ts` 하는 판 하나(진행 · 알림 · 저장 · 정산) · `ticker.ts` 고정 간격 · `pick-run.ts` 캐릭터 선택에서 고른 것(`Selection`) · `new-run.ts` 새 판의 설정 · `screen-data.ts` 화면에 넘길 값과 알림 글 · `guides.ts` 첫 판 안내 · `notes.ts` 처음 만난 것의 쪽지를 고르고 줄 세우기
- `keyboard.ts` 키 읽기 · `pointer.ts` 마우스 · 손가락 읽기와 목적지 · `press.ts` 누른 것의 모양 · `mouse-press.ts` 누른 쪽으로 가기 · `finger-press.ts` 조이스틱과 두 번 치기 잇기 · `joystick.ts` 조이스틱의 셈 · `double-tap.ts` 두 번 톡 치기 알아보기 · `steering.ts` 둘을 한 방향으로 · `stray-press.ts` 저절로 뜬 화면의 직후에 누른 것 무시 · `shortcuts.ts` 키 → 동작 · `disguise.ts` F9 · `debug.ts` 주소 끝의 `#debug` · `context-menu.ts` 우클릭 메뉴 막기 · `unlock-audio.ts` 첫 입력에 소리 풀기 · `adjust-setting.ts` 설정 바꾸기 · `voiced-actions.ts` 사람의 조작에 붙는 화면의 소리
- 손가락 기기: `touch-device.ts` 알아보기 · 해상도 상한 · 브라우저의 끼어들기 막기 · `second-tap.ts` 둘째 손가락의 탭 · `orientation.ts` 세로 안내
- `profile.ts` 기록의 모양 · `profile-parse.ts` 저장된 글 읽기 · `unlocks.ts` 무엇이 풀렸나 · `shop.ts` 구매 · `payout.ts` 끝난 판 정산
- `save-doodle.ts` 낙서 PNG 내려받기 · `archive.ts` 저장을 바꾸는 유일한 길(두 탭) · `saved-run.ts` 하던 판의 글 · `storage.ts` localStorage · `loose-json.ts` 믿을 수 없는 값 꺼내기

## 시험과 도구

- `tests/`: 파일 이름이 다루는 영역이다. 규칙을 확인하고 수치는 `data/`에서 읽는다(스냅숏 금지). 함께 쓰는 것은 `tests/helpers.ts`(규칙) · `tests/browser.ts`(app) · `tests/canvas.ts`(그림) · `tests/fake-audio.ts`(소리 장치).
- `assets/fonts/`: 잘라 흔든 손글씨 글꼴 석 벌(Yeobaek Pen, Gaegu에서)과 그 라이선스 고지(OFL). 빌드가 배포 파일에 함께 넣는다.
- `tools/`: 빌드 `tools/build.mjs`(글꼴 넣기 `tools/font-face.mjs`), 글꼴 만들기 `tools/font.py`, 봇 `tools/sim-run.ts` + `tools/sim/`(판단 `bot.ts` · 걸음 `stroll.ts` · 감싸기 `wrapping.ts` · 어림 `foresee.ts` + `habits.ts`), 그림 점검 `tools/look.mjs` + `tools/look/`, 통합 점검 `tools/full-run.mjs` + `tools/full/`(점검이 쓰는 무기 목록 `weapon-list.mjs`).
