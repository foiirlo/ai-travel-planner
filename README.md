# AI 국내 여행 플래너
https://ai-travel-planner-nu-murex.vercel.app/

## 1. 프로젝트 소개

- 여행지, 기간, 동행 유형, 예산, 관심사, 교통·숙소 확정 여부를 입력받는다.
- 입력값을 바탕으로 Anthropic Claude API가 국내 여행 일정을 자동으로 생성한다.
- 결과는 일자별 타임라인(오전/점심/오후/저녁)과 장소 카드, 예상 총 비용으로 화면에 보여준다.

## 2. 핵심 기능

> 아래 "기본 기능"은 [`docs/requirements.md`](docs/requirements.md) 요구사항 정의서 2.1~2.3 기준이다.
> "확장 기능"은 정의서 범위 밖에서 개발 세션을 진행하며 이후에 추가된 것들이다.

### 기본 기능

- **여행 조건 입력**: 출발지역, 여행지, 여행 기간(자동으로 N박 M일 계산), 동행 유형(연인/친구/가족/혼자/직장동료),
  인원수, 예산(총액/1인당), 관심사(다중 선택)
- **교통·숙소 확정 여부에 따른 분기**
  - 미정: 교통수단 + 숙소 2~3곳을 추천(예상 가격대 포함)하고, 그 숙소 위치를 기준으로 일자별 코스를 짠다.
  - 일부/전체 확정: 사용자가 입력한 숙소/교통 정보를 그대로 반영해 그 위치 반경의 동선만 최적화한다.
    확정 항목은 결과 화면에서 "확정" 배지로, AI가 새로 제안한 항목은 "AI 추천" 배지로 구분해서 보여준다.
- **결과 화면**: 일자별 타임라인, 장소 카드(이름/카테고리/한줄 설명/예상 소요시간/예상 비용/확정 여부),
  상단 요약(총 예상 예산, 동행 유형, 여행지/기간)
- **다시 추천받기**: 이전에 나온 장소들을 제외 목록으로 넘겨서 겹치지 않는 새 일정을 재생성한다.
- **명시적으로 구현하지 않은 것**: 실시간 최저가 크롤링(대신 LLM 기반 "예상 가격대"), 실제 결제/예약
  (외부 서비스로 넘어가는 버튼 자리만 존재), 지도 API 시각화.

### 확장 기능

- 여행지·출발지역을 드롭다운 목록뿐 아니라 자유 텍스트로도 입력 가능. 실제 존재하지 않는 지명을
  입력하면 LLM이 이를 판별해 별도 에러로 안내한다.
- 여행 기간 상한(최대 6박 7일), 출발일은 오늘 이후로만 선택 가능.
- 입력 폼 필드별 인라인 유효성 검사(미입력/조건 위반 시 항목별 에러 메시지).
- "꼭 가고 싶은 장소"를 미리 지정하면 결과에 확정 항목으로 포함.
- 새로고침해도 결과 화면 유지, 브라우저 뒤로가기로 입력 화면 ↔ 결과 화면 자연스럽게 이동.
- "다시 추천받기"로 나온 이전 추천들을 기록으로 남겨서 다시 돌아가 볼 수 있음.
- 동행자 MBTI 조합으로 어울리는 여행 스타일/여행지를 추천해주는 별도의 가벼운 미니 모달 기능
  (메인 일정 생성 플로우와는 독립된 엔드포인트).

## 3. 기술 스택 및 아키텍처

| 구분 | 사용 기술 |
| --- | --- |
| 언어 | TypeScript 5 |
| 프론트엔드 프레임워크 | React 19 |
| 빌드 도구 | Vite 8 (`@vitejs/plugin-react`) |
| 스타일링 | Tailwind CSS v4 (`@tailwindcss/vite`) — 단, 실제 화면은 `index.css`의 유틸리티 클래스 대신 인라인 `style`로 구현되어 있음 |
| 폰트 | NanumSquareNeo (자체 호스팅, `public/fonts/`에서 `@font-face`로 로드 — 외부 CDN 미사용) |
| 상태/라우팅 | 별도 라이브러리 없음. 화면 전환은 `App.tsx`의 `useState` 상태머신, 뒤로가기/새로고침 대응은 브라우저 `History API` + `sessionStorage`를 직접 사용 |
| 백엔드 | 별도 서버 없이 **Vercel Serverless Functions**만 사용 |
| LLM | **Anthropic Claude API** (`claude-sonnet-4-6`, `api/*.ts`의 `MODEL` 상수로 관리) — ChatGPT/OpenAI 미사용 |
| 배포 | Vercel (CLI 배포, `vercel --prod`) |
| 패키지 매니저 | npm (`package-lock.json` 단일 lockfile) |
| 포맷터 | oxfmt |

**백엔드 구조**: 프론트는 API 키를 모르고, 두 개의 서버리스 함수만 각자의 목적으로 키를 사용한다.

```
src/lib/api.ts             → fetch('/api/generate-itinerary' | '/api/mbti-match') 만 호출, API 키를 모른다
api/generate-itinerary.ts  → 메인 일정 생성. 여기서만 process.env.ANTHROPIC_API_KEY 사용
api/mbti-match.ts          → MBTI 미니 기능용 별도 엔드포인트. 마찬가지로 서버 사이드에서만 키 사용
```

**아키텍처 결정 요약** (`CLAUDE.md` 5장 기준)

- 프론트엔드는 `ANTHROPIC_API_KEY`를 절대 참조하지 않는다 — 키는 서버리스 함수 안에서만 존재.
- LLM 응답은 고정된 JSON 스키마로 강제하고, 파싱 실패 시 502로 원본 텍스트와 함께 실패를 반환한다.
- 다른 백엔드 방식(Express, Cloudflare Workers 등)으로 교체하더라도 `api/generate-itinerary.ts`의
  요청/응답 계약(`TripFormData` + `excludePlaceNames` → `{ days, totalBudgetEstimate, ... }`)만 지키면
  프론트는 그대로 동작하도록 인터페이스를 고정해뒀다.
- 로컬 개발은 `vercel dev`로 띄워야 `/api` 라우트가 함께 동작한다 — `vite dev`(= `npm run dev`)만 실행하면
  프론트 화면은 뜨지만 API 호출은 실패한다.

## 4. 실행 방법

```bash
npm install

# .env.local 파일을 프로젝트 루트에 만들고 아래 내용을 채운다 (git에 커밋되지 않음)
echo "ANTHROPIC_API_KEY=여기에_키_입력" > .env.local

npm install -g vercel   # 최초 1회
vercel dev              # 프론트 + /api 서버리스 함수를 함께 로컬에서 실행
```

배포 환경(Vercel)에서는 프로젝트 설정의 Environment Variables에 `ANTHROPIC_API_KEY`를 등록해야 한다.

그 외 스크립트:

```bash
npm run build     # 프로덕션 빌드
npm run preview   # 빌드 결과 미리보기
npm run format    # oxfmt로 포맷
```

## 5. 프로젝트 구조

```
api/
  generate-itinerary.ts   # 메인 일정 생성 엔드포인트
  mbti-match.ts            # MBTI 여행 스타일 매칭 엔드포인트 (독립 기능)
src/
  App.tsx                  # 화면 전환 상태머신 (input → loading → result/error)
  types.ts                 # TripFormData 등 도메인 타입
  lib/api.ts                # 프론트에서 API를 호출하는 유일한 창구
  screens/
    InputScreen.tsx         # 여행 조건 입력 폼
    LoadingScreen.tsx        # 로딩 화면
    ResultScreen.tsx         # 결과 타임라인 화면
    ErrorScreen.tsx          # 요청 실패 시 안내 화면
  components/
    MbtiMatchModal.tsx       # MBTI 여행 스타일 매칭 모달
    Icons.tsx                # SVG 아이콘 세트 (현재 화면에서는 사용되지 않음)
  index.css                 # Tailwind 진입점 + 폰트(@font-face) 정의
docs/
  AI-LOG.md                 # 개발 과정에서 AI 제안을 검증하고 고친 기록
public/fonts/                # 자체 호스팅 폰트 파일
```

## 6. AI 활용 개발 과정

이 프로젝트는 Claude Code와 함께 개발했다. `docs/AI-LOG.md`에는 기능을 그냥 추가한 기록이 아니라,
**AI의 1차 제안/구현을 그대로 믿지 않고 검증해서 실제로 틀렸거나 부족했던 지점을 찾아 고친 과정**만
골라서 남겼다 — 예를 들어 응답 스키마에 없던 필드를 발견한 것, 프롬프트에 출발지 정보가 빠져 있어
교통 추천이 항상 서울 기준으로 고정되던 문제, 긴 일정에서 응답 토큰 제한 때문에 JSON이 잘려 파싱이
실패하던 버그, MBTI 추천이 매번 같은 여행지로 수렴하던 문제 등을 재현 → 원인 파악 → 검증 → 재요청
순서로 정리해뒀다.

전체 기록은 → [`docs/AI-LOG.md`](docs/AI-LOG.md)

## 7. 스크린샷 / 데모
<p align="center">
  <img src="https://github.com/user-attachments/assets/be45d439-c472-483f-b6da-1ce10247a77e" width="32%" />
  <img src="https://github.com/user-attachments/assets/a7d7c2f8-a6ad-44a5-8c92-451786eb341a" width="32%" />
  <img src="https://github.com/user-attachments/assets/cbe41a63-dd5a-475c-8865-6dabf34e5968" width="32%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/db5e4df1-fc48-42cd-bd9a-a1d03c1ac135" width="32%" />
  <img src="https://github.com/user-attachments/assets/f1d94269-c570-4e30-bdcc-4b56cad72d85" width="32%" />
  <img src="https://github.com/user-attachments/assets/1bf3d861-8942-43f3-a76a-d38a43e4c7dc" width="32%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/bbd2a15b-aea8-46a6-b4ac-cdc2c092278a" width="32%" />
  <img src="https://github.com/user-attachments/assets/8d86d16d-8e34-4bad-af31-39636f61613a" width="32%" />
  <img src="https://github.com/user-attachments/assets/1f3f5885-105c-42e9-a644-e66354b49d38" width="32%" />
</p>

