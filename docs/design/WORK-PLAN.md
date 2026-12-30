# 여백 (MARGIN) — 작업 분할

조율 세션은 설계와 검토만 한다. 구현은 하위 세션이 한다.
모든 하위 세션은 시작할 때 [GAME.md](GAME.md)와 [ARCHITECTURE.md](ARCHITECTURE.md)를 읽는다.

## 단계

| 단계 | 내용 | 모델 · 노력 | 브랜치 |
| --- | --- | --- | --- |
| 1 | 뼈대 + 손맛 시제품 | Opus · high | `claude/rebuild-1-core` |
| 2A | 전투 콘텐츠 | Sonnet · high | `claude/rebuild-2a-combat` |
| 2B | 그림 · 소리 | Sonnet · high | `claude/rebuild-2b-look` |
| 2C | 화면 · 메타 · 저장 | Sonnet · medium | `claude/rebuild-2c-ui` |
| 3 | 통합 · 밸런스 · 성능 | Opus · high | `claude/rebuild-3-tune` |

2A · 2B · 2C는 1단계가 합쳐진 뒤 동시에 진행한다. 검토를 통과한 브랜치만 `claude/exciting-turing-n74qii`에 합친다.

## 1단계 — 뼈대 + 손맛 시제품

목적: **올가미가 재미있는지 먼저 확인한다.** 사용자가 직접 해 보고 통과해야 2단계를 시작한다.

- 이전 게임의 `src/` · `tests/` · `tools/` · 루트의 문서와 검증 파일 · `style.css` · `debug.html` · `visual-review/`를 지운다.
  `docs/design/`, `.github/`(새 명령에 맞게 고침), `.gitignore`는 남긴다.
- 도구 설정, `npm run check`, 새 README(짧게), CI.
- `types.ts` 계약 전체, 고정 틱 루프, 시드 난수, 공간 해시, 입력.
- 이동, 올가미, 연필 · 자, 먼지 · 책벌레 · 클립, 경험치, 레벨업 3택 1(무기 2 + 도구 3), 사망과 다시 시작.
- 임시 그림(단순 도형이지만 GAME.md 12절의 색 사용), F9 숨김, 창 맞춤.
- 테스트: 올가미 판정(사각형 · 원 · 직선 왕복 · 제자리), 결정성, 레벨업, 의존 규칙.

완료 조건: `npm run check` 통과 · 빌드한 파일을 Chromium으로 열어 3분 진행 시 오류 없음 · 스크린숏 첨부.

## 2A — 전투 콘텐츠

담당: `src/sim/` · `src/data/`(무기, 도구, 적, 웨이브, 캐릭터) · 해당 테스트
무기 8종과 완성형 16, 도구 8, 적 6, 정예와 도장 상자, 보스 3, 웨이브 표, 캐릭터 특성.
새 모습은 `render`의 기본 그림으로만 보이면 된다(꾸미기는 2B).
`data/labels.ts`도 담당한다. 보스를 잡으면 `stats.bosses`와 `stats.bonusGold`를 채운다. 캐릭터는 시작 무기와 함께 더한다.
1단계에서 넘어온 것: 시작 먼지 뭉치(350px)가 위아래 방향이면 화면 끝에 걸려 시간 표시와 겹친다. 280px 안팎으로 당긴다.

## 2B — 그림 · 소리

담당: `src/render/` · `src/audio/`
소리는 `src/audio/index.ts`의 `AudioPort` 안에서만 만든다(`app`에는 1단계에서 이미 이어 둔다).
손그림 스프라이트, 무기 · 적 · 보스 모습, 올가미 연출, 파티클, 흔들림, 합성 효과음.
`data/`에 있는 모든 id를 그릴 수 있어야 하고, 모르는 id는 기본 도형으로 그린다.

## 2C — 화면 · 메타 · 저장

담당: `src/ui/` · `src/app/` · `src/data/meta.ts` · 해당 테스트
전투 중 정보(HUD)는 DOM(`src/ui/hud.ts`)이며 이 단계 몫이다.
11절의 모든 화면, 영구 강화, 캐릭터 해금, 설정, 저장(손상된 저장은 초기값으로), F9 문서 화면.
키보드만으로 모든 화면을 쓸 수 있다.
캐릭터 선택은 `CHARACTERS`에 있는 만큼 그린다. 화면 흐름이 바뀌면 `tools/play-check.mjs` · `tools/first-minute.mjs`도 함께 고친다.

## 3 — 통합 · 밸런스 · 성능

`tools/sim-run.ts` 봇(올가미를 쓰는 봇과 안 쓰는 봇)으로 여러 시드를 돌려
레벨 곡선, 무기별 피해 비중, 보스 처치 시간을 보고하고 `data/`를 조정한다.
목표: GAME.md 13절 · 15분 레벨 30 ~ 35 · 보스 처치 20 ~ 60초 · 단독 무기 성능이 중앙값의 0.8 ~ 1.3배.
보정 배율을 새로 만들지 않고 무기 수치 자체를 고친다.
소리가 들어온 뒤 HUD의 "(준비 중)" 표시를 지운다.

### GitHub Pages 배포 (3단계에 포함)

- `.github/workflows/pages.yml`: `main`에 push할 때와 수동 실행(`workflow_dispatch`)에서 돈다.
  `npm ci` → `npm run check` → `deploy/`를 올려 배포한다. 검사가 실패하면 배포하지 않는다.
- 배포물은 지금의 한 파일 빌드 그대로다. 서버도 외부 요청도 없다.
- 저장소 설정(Pages Source를 GitHub Actions로, 기본 브랜치를 `main`으로)은 저장소 주인이 한다.
- README에 플레이 주소를 적는다: `https://armydoyun.github.io/field-survivor/`

## 하위 세션 보고 형식

1. 만든 것 / 만들지 못한 것
2. `npm run check` 결과
3. 설계와 다르게 한 것과 이유
4. 계약(`types.ts`) 변경
5. 직접 확인하지 못한 것

## 검토 항목 (조율 세션)

- `npm run check`를 직접 다시 돌린다.
- 빌드를 Chromium에서 열어 플레이하고 스크린숏으로 확인한다(1366×768 · 1920×1080).
- 의존 규칙 · 파일 길이 · 규칙 코드의 박힌 숫자 · `Math.random` 사용.
- 테스트가 실제 규칙을 확인하는지(통과시키려고 약하게 만들지 않았는지).
- GAME.md와 다른 동작.
- 문제가 있으면 같은 하위 세션에 돌려보낸다. 조율 세션이 직접 고치지 않는다.
