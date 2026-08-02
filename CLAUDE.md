# CLAUDE.md — AI 국내 여행 플래너

이 파일은 VSCode + Claude Code로 이 프로젝트를 개발할 때 Claude가 항상 참고해야 하는 컨텍스트다.
`AGENTS.md`(Figma Make 스캐폴드 기본 안내)를 대체하지 않고 보완한다. 두 파일이 충돌하면 **이 파일이 우선**한다.

@AGENTS.md

---

## 1. 프로젝트 한 줄 요약

동행 유형·인원·예산·관심사·교통숙소 확정 여부를 입력받아, LLM이 국내 여행 일정을 자동 생성해주는 1~2일 스코프의 웹앱.
전체 요구사항 원본은 저장소 루트의 요구사항 정의서(제공된 문서)를 참고하되, 아래 요약이 실제 구현 기준이다.

## 2. 지금 코드베이스 상태 (매우 중요)

**Figma Make로 만든 결과물은 UI 프로토타입이며, LLM 연동이 전혀 없다.** `src/App.tsx`는 `setTimeout`으로
로딩 화면을 3.2초 보여준 뒤 `ResultScreen`의 `makeMockData()`가 만든 **하드코딩된 목업 일정**을 보여줄 뿐이다.
"AI가 일정을 만든다"는 부분은 아직 구현 대상이지 완성된 기능이 아니다. 이 사실을 전제하지 않고
"이미 되어 있는 기능을 수정해줘"처럼 접근하면 안 된다 — **핵심 기능(LLM 연동)은 처음부터 새로 만들어야 한다.**

### 2.1 실제 파일 구조

```
src/
  App.tsx                 # 화면 전환 상태머신 (input → loading → result), 지금은 setTimeout으로 목업 전환
  types.ts                # TripFormData 등 도메인 타입 (그대로 재사용 가능, 확장 필요)
  screens/
    InputScreen.tsx        # 여행 조건 입력 폼 (완성도 높음, 대부분 재사용 가능)
    LoadingScreen.tsx       # 로딩 애니메이션 (재사용 가능, 실제 API 호출 대기로 트리거만 바꾸면 됨)
    ResultScreen.tsx        # 결과 타임라인 UI + makeMockData() 목업 데이터 생성기 (← 여기를 실제 API 응답으로 교체)
  components/Icons.tsx     # SVG 아이콘 세트 — 현재 screens에서 import되지 않는 죽은 코드 (미사용)
  index.css               # Tailwind v4 진입점. green/mustard 톤 디자인 토큰(.btn, .card, .chip 등)이 정의되어 있으나
                            # 실제 화면은 이 토큰을 쓰지 않고 orange(#e8622a)/cream 톤 인라인 style을 사용함 (아래 4장 참고)
```

### 2.2 알려진 불일치 (정리 필요, 착수 전 사용자와 확인)

- `index.css`의 유틸리티 클래스(`.btn-primary`, `.card`, `.chip`, `.seg-btn`, `--color-green` 등)와
  `components/Icons.tsx`는 실제 화면 어디에서도 사용되지 않는다. 화면들은 전부 `style={{ ... }}` 인라인 스타일 +
  이모지로 구현되어 있다. 새 코드를 짤 때 **어느 쪽을 정식 디자인 시스템으로 삼을지 먼저 정한다** — 지시가 없으면
  기존 화면들이 실제로 쓰고 있는 인라인 orange/cream 톤(4장 참고)을 따르고, 미사용 CSS/아이콘은 건드리지 않거나
  삭제 여부를 사용자에게 확인한다.
- `package.json`의 `dependencies`에는 LLM 호출을 위한 SDK나 fetch 래퍼가 전혀 없다. API 연동 작업의 일부다.

## 3. 핵심 기능 요구사항 (요구사항 정의서 요약)

### 3.1 입력 항목 (`InputScreen.tsx`에 이미 구현됨)

| 항목 | 필수 | 비고 |
| --- | --- | --- |
| 여행지 | 필수 | 드롭다운(검색 가능) — `DESTINATIONS` 배열, 자유 텍스트는 아직 미지원 |
| 여행 기간 | 필수 | 시작일/종료일 date input, N박 M일 자동 계산(`getDayCount`) |
| 동행 유형 | 필수 | 연인/친구/가족/혼자/직장동료 |
| 인원수 | 필수 | 숫자 |
| 예산 | 필수 | 총액/1인당 선택 + 금액 |
| 관심사 | 선택(다중) | 맛집/자연·풍경/사진맛집/액티비티/힐링·휴식/쇼핑 |
| 교통·숙소 확정 여부 | 필수 | 미정/교통만 확정/숙소만 확정/둘 다 확정 → 조건부 입력란 |

타입 정의는 `src/types.ts`의 `TripFormData`를 그대로 따른다.

### 3.2 확정 여부 분기 로직 (LLM 프롬프트 설계 시 반드시 반영)

- **Case A (미정)**: 교통편 추천(수단 + 예상 가격대, 참고용 명시) + 숙소 추천 2~3곳(동행 유형 반영) + 예상 가격대
  + 숙소 위치 기준 일자별 코스 + 총 예상 예산(교통+숙소+식비+액티비티).
- **Case B (일부/전체 확정)**: 확정 항목(숙소명/위치/체크인아웃, 교통수단/출도착 시간)을 프롬프트에 그대로 전달하고,
  그 위치 반경 내 동선 최적화 코스만 생성. 결과 화면에서 "확정"과 "AI 추천" 항목을 시각적으로 구분
  — `ResultScreen.tsx`의 `PlaceCardItem`에 `confirmed` 배지가 이미 있으니 이 필드를 LLM 응답 스키마에도 그대로
  포함시켜야 한다.

### 3.3 결과물 요구사항

- Day별 카드 타임라인 (오전/점심/오후/저녁) — `ResultScreen.tsx`의 `TIME_BLOCKS`, `PlaceCard` 구조를 그대로 스키마 기준으로 삼는다.
- 카드 필드: 이름, 카테고리(밥/카페/관광/액티비티/이동/숙소), 한줄 설명, 예상 소요시간, 예상 비용, confirmed 여부.
- 상단 요약: 총 예상 예산, 동행유형 뱃지, 여행지/기간.
- "예약하러 가기": 실제 결제 아님. 네이버여행/야놀자 등 **외부 검색 딥링크**로만 연결.
- "다시 추천받기": 이전 추천 목록을 제외하고 재생성 요청 (재추천 시 프롬프트에 이전 결과를 "제외 목록"으로 포함).

### 3.4 명시적 범위 제외 (구현하지 않음)

- 실시간 교통/숙소 최저가 검색·크롤링 → LLM 지식 기반 "예상 가격대" + "실제 예매 시점 확인 필요" 문구로 대체.
- 실제 결제/예약 → 외부 서비스 딥링크 버튼으로만 대체.
- 실제 지도 API 시각화 → 위치는 텍스트/주소로만 표시 (우선순위 낮음).

이 세 가지를 "당연히 나중에 더 붙이면 되는 기능"으로 취급해서 구현 범위를 스스로 넓히지 말 것. 사용자가 명시적으로
요청하기 전까지는 스코프 밖으로 유지한다.

## 4. 비주얼/톤 가이드 (현재 화면 기준)

- 배경: cream 계열 그라디언트 `linear-gradient(160deg, #fff9f5 0%, #faf8f4 60%, #f0ebe0 100%)`
- 포인트 컬러: orange `#e8622a` → `#f5a623` 그라디언트, 보조 텍스트 `#8a7d68`, 본문 텍스트 `#1c1a16`
- 제목 폰트: `Fraunces, serif` (본문은 `index.css`의 Pretendard 상속), 카드: `border-radius: 1rem~1.5rem`,
  `border: 1px solid #e8e0d0`, 은은한 shadow
- 새 UI를 추가할 때 이 톤(오렌지/크림, Fraunces 제목)을 따르고, `index.css`의 green/mustard 토큰과 섞어 쓰지 않는다.

## 5. LLM 연동 아키텍처 (확정됨)

**결정: Vercel Serverless Functions.** 별도 백엔드 서버를 두지 않고, `api/generate-itinerary.ts` 하나가
Anthropic API 키를 서버 사이드에서만 들고 있다. 프론트엔드는 절대 `ANTHROPIC_API_KEY`를 참조하지 않는다.

```
src/lib/api.ts            # 클라이언트: fetch('/api/generate-itinerary', ...) 만 호출, 키를 모른다
api/generate-itinerary.ts # 서버: 여기서만 process.env.ANTHROPIC_API_KEY 사용, LLM 호출 + JSON 파싱
```

- 로컬 개발: `vercel dev` 로 실행해야 `/api` 라우트가 동작한다. `vite dev`만으로는 API 라우트가 안 뜬다.
- 환경변수: 로컬은 `.env.local`(커밋 금지, `.gitignore`에 포함됨), 배포는 Vercel 프로젝트 설정의
  Environment Variables에 `ANTHROPIC_API_KEY`를 등록한다. `.env.example`을 참고.
- 모델: 기본값 `claude-sonnet-4-6` (api/generate-itinerary.ts의 `MODEL` 상수). 모델 스트링은 자주
  바뀌므로 실제 배포 전 docs.claude.com에서 최신 값 확인.
- 이 구조를 다른 방식(Cloudflare Workers, Netlify Functions, 별도 Express 서버 등)으로 바꾸려면
  `api/generate-itinerary.ts`의 요청/응답 계약(POST body = TripFormData + excludePlaceNames,
  response = `{ days, totalBudgetEstimate }`)만 유지하면 된다 — 이 계약이 `src/lib/api.ts`와의 인터페이스다.

이 계약을 벗어나는 임의의 응답 형태를 새로 만들지 말고, 위 인터페이스를 그대로 따른다.

### 5.1 프롬프트/파싱 규칙

1. **응답은 JSON 스키마로 강제한다.** 일자/시간대(`morning|lunch|afternoon|evening`)/장소명/카테고리
   (`food|cafe|sight|activity|transport|stay`)/한줄설명/예상 소요시간/예상 비용/`confirmed` 여부 필드를 포함하는
   구조를 프롬프트에 명시하고, 응답을 파싱해 `ResultScreen`의 `DayPlan[]` 형태로 매핑한다.
   `api/generate-itinerary.ts`에 기본 스키마 프롬프트가 이미 구현되어 있으니 그대로 확장한다.
2. **파싱 실패 대비 예외처리**를 반드시 넣는다 (JSON.parse 실패, 필드 누락 등) + API 실패 시 재시도 UI.
   서버(`api/generate-itinerary.ts`)에서 502로 원본 텍스트와 함께 실패를 반환하도록 이미 구현되어 있다.
3. **재추천 로직**: 이전 추천 장소 목록을 `excludePlaceNames`로 넘겨 프롬프트에 "제외" 조건으로 포함한다.
   `ResultScreen`에서 "다시 추천받기" 클릭 시 현재 `DayPlan[]`의 모든 장소 이름을 모아 전달한다.
4. 실시간 가격/재고 정보를 실제로 조회하는 것처럼 보이는 표현은 쓰지 않는다 — 항상 "AI 예상 가격대,
   실제 예매 시점에 확인 필요" 문구를 결과에 포함한다 (3.4 범위 제외 참고).

## 6. 개발 명령어

```
pnpm install   # 또는 npm install — pnpm-lock.yaml 기준이지만 스캐폴드는 npm/pnpm 무관하게 동작
pnpm dev       # Vite 개발 서버만 뜬다 — /api 라우트는 동작하지 않음 (UI만 볼 때)
pnpm build
pnpm format    # oxfmt

npm install -g vercel   # 최초 1회
vercel dev              # 프론트 + /api 서버리스 함수를 함께 로컬에서 실행 (LLM 연동 테스트 시 이걸로)
```

## 7. 코드 컨벤션 (AGENTS.md에서 이어받음, 재확인)

- 작은따옴표 문자열에 아포스트로피가 들어가면 겹따옴표를 쓰거나 이스케이프한다.
- JSX 태그/중괄호 짝을 항상 맞춘다.
- 컴포넌트는 default export.
- 새 화면/컴포넌트를 추가할 때는 기존 `screens/*.tsx`처럼 props 인터페이스를 파일 상단에 명시한다.

## 8. AI 개발 로그

`docs/AI-LOG.md`에 "AI 제안을 검증 없이 그대로 쓰지 않고, 의심 → 검증 → 재요청한 과정"을 기록한다.
세션(작업 단위)이 끝날 때 사용자가 "오늘 세션 정리해서 로그에 추가해줘"라고 요청하면, 그 세션에서 있었던
이슈 중 다음 템플릿에 맞는 것들을 골라 `docs/AI-LOG.md` 맨 아래에 이어서 추가한다 — 매번 있었던 모든 일을
다 적는 게 아니라, 실제로 "AI 제안이 처음엔 틀렸거나 부족했고 그걸 확인한 뒤 다시 요청해서 고친" 지점만 고른다.

각 항목에는 아래 5가지 기준 중 해당하는 것을 `[태그: ...]`로 표시한다 (여러 개 해당 가능):

1. 문제 발견 — 예시/튜토리얼을 그대로 따르지 않고 실제 사용/코드에서 스스로 진짜 문제를 찾아냈는가
2. AI를 도구로 잘 부리는가 — 문제를 쪼개고·맥락을 주고·결과를 검증하며 주도적으로 활용했는가
3. 검증과 판단 — AI 결과를 그대로 믿지 않고 틀린 곳을 찾아내 더 나은 방향으로 끌고 갔는가
4. 문제 해결 과정 — 막혔을 때 포기하지 않고 다른 길을 찾았는가
5. 소통 — 본인이 한 일과 판단을 남이 이해할 수 있게 설명했는가

```markdown
### [날짜] 한 줄 제목
[태그: 해당하는 기준 나열]
- **시도**: 무엇을 하려고 했는지
- **막힘**: 어디서, 어떤 문제로 막혔는지
- **AI 1차 제안**: AI가 처음 제안한 방식
- **검증 결과**: 왜 그 제안이 틀렸는지/부족했는지 판단 근거
- **재요청**: 어떻게 다시 요청했는지
- **결과**: 최종적으로 어떻게 해결됐는지
```