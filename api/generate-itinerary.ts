// api/generate-itinerary.ts
// Vercel Serverless Function — 이 파일만 ANTHROPIC_API_KEY를 알고 있다.
// 프론트엔드(src/*)는 절대 이 키를 보지 않는다. Vercel 프로젝트 설정 > Environment Variables 에
// ANTHROPIC_API_KEY 를 등록해야 한다 (.env.local 은 로컬 개발용).

import type { VercelRequest, VercelResponse } from '@vercel/node'

// 요구사항 정의서 3.1~3.2 를 그대로 반영한 입력 타입 (src/types.ts 의 TripFormData 와 동일 구조)
interface RequestBody {
  departureRegion: string
  destination: string
  startDate: string
  endDate: string
  companion: 'couple' | 'friends' | 'family' | 'solo' | 'colleagues'
  headcount: number
  budgetType: 'total' | 'per-person'
  budget: string
  interests: string[]
  transportStatus: 'none' | 'transport' | 'accommodation' | 'both'
  accommodation?: { name: string; location: string; checkIn: string; checkOut: string }
  transport?: { type: string; departure: string; arrival: string }
  // 사용자가 반드시 일정에 포함되길 원하는 장소 (선택 입력)
  mustVisitPlaces?: string[]
  // 재추천(다시 추천받기) 시, 이전에 나온 장소 이름들을 넘겨서 제외 요청
  excludePlaceNames?: string[]
}

const MODEL = 'claude-sonnet-4-6' // 필요 시 docs.claude.com/en/docs/about-claude/models 에서 최신 모델 확인 후 교체

// 결과 화면(src/screens/ResultScreen.tsx)의 PlaceCard / DayPlan 구조와 1:1로 맞춘 스키마
const JSON_SCHEMA_INSTRUCTIONS = `
먼저 아래 조건의 "출발지역"과 "여행지"가 실제로 존재하는 대한민국 국내 지명인지 판단해라.
오타로 보이거나, 실제로 존재하지 않는 지명이거나, 국내 지명이 아니라고 판단되면 절대 일정을 만들지 말고
아래 형태의 JSON 객체 하나만 반환해라 (다른 필드는 절대 포함하지 마라):

{
  "unrecognizedLocation": true,
  "message": "어떤 필드(출발지역 또는 여행지)가 문제인지와 그 이유를 담은 한글 메시지. 예: '입력하신 여행지 \\"아무말대잔치같은거\\"는 실제 지명으로 보이지 않습니다.'"
}

두 지명 모두 실제 국내 지명으로 확신할 수 있을 때만 아래 스키마를 사용해서 일정을 생성해라.
반드시 아래 JSON 스키마만 출력해라. 설명, 코드블록(\`\`\`), 전후 텍스트 없이 순수 JSON 객체 하나만 반환한다.

{
  "days": [
    {
      "day": 1,
      "date": "7월 31일 (금)",
      "places": [
        {
          "name": "장소명",
          "category": "food | cafe | sight | activity | transport | stay 중 하나",
          "desc": "한 줄 설명 (30자 내외)",
          "duration": "예: 1시간 30분",
          "cost": "예: 약 15,000원 (없으면 '무료' 또는 '포함')",
          "confirmed": false,
          "type": "morning | lunch | afternoon | evening 중 하나"
        }
      ]
    }
  ],
  "totalBudgetEstimate": "예: 35만원 이상 (문자열)",
  "accommodationRecommendations": [
    {
      "name": "숙소명",
      "desc": "한 줄 설명 (위치, 특징 등 30자 내외)",
      "estimatedCost": "예: 1박 8만원대"
    }
  ]
}

- 사용자가 확정한 숙소/교통 항목은 confirmed: true 로 표시하고, 그 위치를 기준으로 나머지 코스의 동선을 짜라.
- 실시간 가격이 아닌 '예상 가격대'임을 desc 또는 cost에 자연스럽게 드러내라. 정확한 실시간 최저가처럼 단정하지 마라.
- 하루 최대 5~6개 장소, 각 시간대(morning/lunch/afternoon/evening)에 최소 1개 이상 배치.
- accommodationRecommendations 필드는 숙소가 미확정인 경우에만 2~3개를 채워서 포함하고, 숙소가 이미 확정된 경우나 0박(당일치기) 여행인 경우에는 이 필드 자체를 응답에서 생략해라.
- 사용자가 "꼭 가고 싶은 장소"로 지정한 곳은 확정 숙소/교통과 동일하게 취급해 반드시 confirmed: true로 표시하고, 그 위치를 기준으로 나머지 코스의 동선을 짜라. 단, 지정한 장소 수가 여행 기간에 비해 너무 많아 전부 자연스럽게 배치하기 어려우면 하루 최대 장소 수(5~6개)나 동선을 억지로 깨뜨리지 말고, 우선순위를 스스로 판단해 최대한 많이 자연스럽게 들어갈 수 있는 곳부터 배치해라.
`.trim()

function buildPrompt(body: RequestBody): string {
  // nights: 0이면 당일치기(0박1일). 기존엔 Math.max(1, ...)로 같은 날짜를 골라도
  // 항상 최소 1박으로 계산돼서 당일치기에도 "1박 2일"로 안내되던 버그가 있었다.
  const nights = Math.max(0, Math.round((new Date(body.endDate).getTime() - new Date(body.startDate).getTime()) / 86400000))
  const days = nights + 1

  const lines = [
    `출발지역: ${body.departureRegion}`,
    `여행지: ${body.destination}`,
    `기간: ${body.startDate} ~ ${body.endDate} (${nights}박 ${days}일)`,
    `동행 유형: ${body.companion}`,
    `인원수: ${body.headcount}명`,
    `예산: ${body.budgetType === 'total' ? '총액' : '1인당'} ${body.budget}원`,
    body.interests.length ? `관심사: ${body.interests.join(', ')}` : null,
  ].filter(Boolean)

  if (body.transportStatus === 'accommodation' || body.transportStatus === 'both') {
    if (body.accommodation) {
      lines.push(
        `[확정] 숙소: ${body.accommodation.name} (${body.accommodation.location}), 체크인 ${body.accommodation.checkIn} / 체크아웃 ${body.accommodation.checkOut}`
      )
    }
  }
  if (body.transportStatus === 'transport' || body.transportStatus === 'both') {
    if (body.transport) {
      lines.push(
        `[확정] 교통: ${body.transport.type}, 출발 ${body.transport.departure} / 도착 ${body.transport.arrival}`
      )
    }
  }
  if (body.transportStatus === 'none') {
    if (nights > 0) {
      lines.push(
        '교통/숙소 모두 미정 — 동행 유형에 맞는 숙소 2~3곳을 accommodationRecommendations 필드에 추천으로 채우고, 교통수단은 일정(days) 안에 추천 항목으로 포함해라.'
      )
    } else {
      lines.push(
        '당일치기 여행(0박)이라 숙박이 필요 없다 — accommodationRecommendations 필드는 절대 포함하지 말고, 교통수단만 일정(days) 안에 추천 항목으로 포함해라.'
      )
    }
  }

  if (body.mustVisitPlaces?.length) {
    lines.push(`다음 장소는 반드시 일정에 포함하고 confirmed: true로 표시해라: ${body.mustVisitPlaces.join(', ')}`)
  }

  if (body.excludePlaceNames?.length) {
    lines.push(`다시 추천 요청: 아래 장소들은 이미 이전에 추천했으니 제외하고 새로운 장소로 구성해라 — ${body.excludePlaceNames.join(', ')}`)
  }

  return `다음 조건으로 국내 여행 일정을 짜줘.\n\n${lines.join('\n')}\n\n${JSON_SCHEMA_INSTRUCTIONS}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST만 지원합니다.' })
    return
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    res.status(500).json({ error: '서버에 ANTHROPIC_API_KEY가 설정되지 않았습니다.' })
    return
  }

  const body = req.body as RequestBody
  if (!body?.departureRegion || !body?.destination || !body?.startDate || !body?.endDate || !body?.companion) {
    res.status(400).json({ error: '필수 입력값이 누락되었습니다.' })
    return
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        // 여러 날짜 + 숙소 추천까지 포함된 JSON은 4000 토큰으로는 잘려서 파싱 실패가 났다.
        // 논스트리밍 호출이라 SDK 타임아웃을 피하려면 ~16000 이내로 유지한다.
        max_tokens: 8000,
        messages: [{ role: 'user', content: buildPrompt(body) }],
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      res.status(502).json({ error: 'LLM 호출 실패', detail: errText })
      return
    }

    const data = await response.json()
    const rawText: string = data?.content?.find((b: { type: string }) => b.type === 'text')?.text ?? ''

    // 모델이 코드블록으로 감싸는 경우 대비 (```json ... ``` 제거)
    const cleaned = rawText.replace(/^```json\s*|\s*```$/g, '').trim()

    let parsed: unknown
    try {
      parsed = JSON.parse(cleaned)
    } catch {
      res.status(502).json({ error: 'AI 응답을 JSON으로 파싱하지 못했습니다.', raw: rawText })
      return
    }

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as { unrecognizedLocation?: unknown }).unrecognizedLocation === true
    ) {
      const message = (parsed as { message?: string }).message ?? '입력하신 출발지역 또는 여행지를 확인할 수 없습니다.'
      res.status(422).json({ error: 'unrecognized_location', message })
      return
    }

    res.status(200).json(parsed)
  } catch (err) {
    res.status(500).json({ error: '서버 오류', detail: err instanceof Error ? err.message : String(err) })
  }
}