// api/mbti-match.ts
// 메인 일정 생성(api/generate-itinerary.ts)과는 완전히 독립된 가벼운 재미 기능용 엔드포인트.
// 이 파일만 ANTHROPIC_API_KEY를 알고 있다 — 프론트엔드(src/*)는 절대 이 키를 보지 않는다.

import type { VercelRequest, VercelResponse } from '@vercel/node'

interface RequestBody {
  mbtiTypes: string[]
}

const MODEL = 'claude-sonnet-4-6'

const VALID_MBTI_TYPES = new Set([
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
])

// 후보를 넓게 제시하지 않으면 모델이 "무난하게 다 어울리는" 경주/전주 같은 곳으로
// 계속 수렴하는 경향이 있어서, 다양한 국내 여행지 후보를 명시적으로 나열해준다.
const DESTINATION_POOL = [
  '제주도', '부산', '경주', '전주', '강릉', '속초', '여수', '통영', '남해', '거제',
  '안동', '춘천', '가평', '포항', '울릉도', '목포', '광주', '대구', '인천', '수원',
  '서울', '대전', '군산', '보성', '순천', '단양', '정선', '태안', '무주', '거창',
]

const JSON_SCHEMA_INSTRUCTIONS = `
반드시 아래 JSON 스키마만 출력해라. 설명, 코드블록(\`\`\`), 전후 텍스트 없이 순수 JSON 객체 하나만 반환한다.

{
  "recommendedDestination": "국내 여행지 1~2곳 (문자열, 예: '강릉 또는 속초')",
  "reason": "이 MBTI 조합에 이 여행지가 어울리는 이유를 짧고 재밌는 톤으로 2~3문장 (한글)"
}

다음은 참고할 수 있는 국내 여행지 후보들이다 (이 목록 밖의 실제 존재하는 국내 여행지를 골라도 된다):
${DESTINATION_POOL.join(', ')}

- 진지한 여행 가이드 톤이 아니라, 친한 친구가 장난스럽게 툭 던지는 듯한 유쾌한 톤으로 작성해라.
- reason에는 이 MBTI 조합의 성향(계획형/즉흥형, 외향/내향, 감정형/사고형 등)을 가볍게 짚으면서
  왜 이 여행지가 이 조합에 어울리는지 재치 있게 설명해라.
- recommendedDestination은 실제로 존재하는 대한민국 국내 여행지만 사용해라.
- 매번 "무난하게 다 어울리는" 곳으로 도망치지 마라. 주어진 MBTI 조합의 구체적인 성향
  (계획적인지 즉흥적인지, 사람 많은 곳을 좋아하는지 한적한 곳을 좋아하는지, 액티비티 지향인지
  힐링 지향인지 등)을 실제로 반영해서, 같은 무난한 1~2곳(예: 경주, 전주)에 계속 의존하지 말고
  후보군 전체에서 그 조합에 진짜 어울리는 곳을 골라라.
`.trim()

function buildPrompt(mbtiTypes: string[]): string {
  const summary = mbtiTypes.filter(type => VALID_MBTI_TYPES.has(type)).join(', ')

  return `다음은 함께 여행 가는 사람들의 MBTI 조합이다: ${summary}\n\n이 조합에 어울리는 국내 여행 스타일과 여행지를 추천해줘.\n\n${JSON_SCHEMA_INSTRUCTIONS}`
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
  const mbtiTypes = body?.mbtiTypes
  const hasValidSelection =
    Array.isArray(mbtiTypes) && mbtiTypes.some(type => VALID_MBTI_TYPES.has(type))
  if (!hasValidSelection) {
    res.status(400).json({ error: '선택된 MBTI가 없습니다.' })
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
        max_tokens: 1000,
        // 가벼운 재미 기능이라 정확도보다 답변 다양성이 중요 — 매번 같은 "무난한" 곳으로
        // 수렴하지 않도록 샘플링 온도를 최대로 준다.
        temperature: 1,
        messages: [{ role: 'user', content: buildPrompt(mbtiTypes) }],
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

    res.status(200).json(parsed)
  } catch (err) {
    res.status(500).json({ error: '서버 오류', detail: err instanceof Error ? err.message : String(err) })
  }
}
