// src/lib/api.ts
// 프론트엔드는 이 함수를 통해서만 일정 생성을 요청한다. API 키는 절대 여기 들어가지 않는다.
import type { TripFormData } from '../types'

export interface GeneratedPlace {
  name: string
  category: 'food' | 'cafe' | 'sight' | 'activity' | 'transport' | 'stay'
  desc: string
  duration: string
  cost: string
  confirmed?: boolean
  type: 'morning' | 'lunch' | 'afternoon' | 'evening'
}

export interface GeneratedDayPlan {
  day: number
  date: string
  places: GeneratedPlace[]
}

export interface GeneratedAccommodationRecommendation {
  name: string
  desc: string
  estimatedCost: string
}

export interface GeneratedItinerary {
  days: GeneratedDayPlan[]
  totalBudgetEstimate: string
  // transportStatus가 'none'이라 숙소가 미확정이었던 경우에만 내려온다.
  accommodationRecommendations?: GeneratedAccommodationRecommendation[]
}

// 출발지역/여행지가 실제 국내 지명으로 인식되지 않을 때(422) 던지는 전용 에러.
// 같은 입력으로 재시도해봐야 소용없으므로 일반 네트워크/서버 에러와 구분해서 처리한다.
export class UnrecognizedLocationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnrecognizedLocationError'
  }
}

export async function generateItinerary(
  formData: TripFormData,
  excludePlaceNames?: string[]
): Promise<GeneratedItinerary> {
  const res = await fetch('/api/generate-itinerary', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...formData, excludePlaceNames }),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    if (res.status === 422 && body?.error === 'unrecognized_location') {
      throw new UnrecognizedLocationError(body?.message ?? '입력하신 출발지역 또는 여행지를 확인할 수 없습니다.')
    }
    throw new Error(body?.error ?? `일정 생성 요청 실패 (${res.status})`)
  }

  return res.json()
}

// 메인 일정 생성 플로우와는 독립된 재미 기능: 동행자 MBTI 조합으로 여행지를 추천받는다.
export interface MbtiMatchResult {
  recommendedDestination: string
  reason: string
}

export async function matchMbtiStyle(mbtiTypes: string[]): Promise<MbtiMatchResult> {
  const res = await fetch('/api/mbti-match', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mbtiTypes }),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.error ?? `MBTI 매칭 요청 실패 (${res.status})`)
  }

  return res.json()
}