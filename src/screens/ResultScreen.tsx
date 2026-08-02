import { useEffect, useState } from 'react'
import type { TripFormData } from '../types'
import type { GeneratedAccommodationRecommendation, GeneratedItinerary, GeneratedPlace } from '../lib/api'

type PlaceCard = GeneratedPlace

const CATEGORY_CONFIG = {
  food: { emoji: '🍽️', label: '식사', color: '#1e3a5f', bg: '#dce6f2' },
  cafe: { emoji: '☕', label: '카페', color: '#7a5c3a', bg: '#f5e8d8' },
  sight: { emoji: '🏛️', label: '관광', color: '#3b7dd8', bg: '#dceffe' },
  activity: { emoji: '🏄', label: '액티비티', color: '#2da870', bg: '#d4f5e7' },
  transport: { emoji: '🚌', label: '이동', color: '#8a7d68', bg: '#f0ebe0' },
  stay: { emoji: '🏨', label: '숙소', color: '#7b5ea7', bg: '#ede8f5' },
} satisfies Record<string, { emoji: string; label: string; color: string; bg: string }>

// AI가 6개 카테고리 중 정확히 일치하지 않는 값을 응답하면(오타·새 카테고리 등)
// CATEGORY_CONFIG[place.category]가 undefined가 되어 화면이 통째로 죽는 걸 막는 기본값.
const DEFAULT_CATEGORY_CONFIG = { emoji: '📍', label: '기타', color: '#8a7d68', bg: '#f0ebe0' }

const TIME_BLOCKS = [
  { key: 'morning', label: '오전', icon: '🌅', range: '09:00–12:00' },
  { key: 'lunch', label: '점심', icon: '☀️', range: '12:00–14:00' },
  { key: 'afternoon', label: '오후', icon: '🌤️', range: '14:00–18:00' },
  { key: 'evening', label: '저녁', icon: '🌙', range: '18:00–21:00' },
] as const

const COMPANION_LABEL: Record<string, string> = {
  couple: '💑 연인', friends: '👯 친구', family: '👨‍👩‍👧 가족',
  solo: '🧳 혼자', colleagues: '💼 직장동료'
}

interface Props {
  formData: TripFormData | null
  itinerary: GeneratedItinerary
  historyCount: number
  currentIndex: number
  onSelectHistory: (index: number) => void
  onRetry: () => void
  onBack: () => void
}

export default function ResultScreen({
  formData, itinerary, historyCount, currentIndex, onSelectHistory, onRetry, onBack
}: Props) {
  const days = itinerary.days
  const [activeDay, setActiveDay] = useState(0)

  // 이전 추천 칩을 눌러 다른 itinerary로 바뀌면 Day 탭도 1일차로 되돌린다.
  useEffect(() => {
    setActiveDay(0)
  }, [currentIndex])

  // days.length가 바뀌는 순간(위 effect 반영 전) activeDay가 범위를 벗어나지 않도록 방어.
  const safeActiveDay = Math.min(activeDay, days.length - 1)
  const current = days[safeActiveDay]

  return (
    <div className="min-h-screen pb-28" style={{ background: '#faf8f4' }}>
      {/* Top summary card */}
      <div style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #3d6b9e 100%)', paddingTop: '0' }}>
        <div className="px-4 pt-12 pb-6">
          <button onClick={onBack} className="flex items-center gap-1 text-sm mb-4 opacity-80 text-white">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            다시 입력하기
          </button>
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-white text-xs font-medium opacity-80">AI 맞춤 일정</span>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: 'rgba(255,255,255,0.25)', color: '#fff' }}>완성</span>
              </div>
              <h2 className="text-white text-2xl font-bold leading-tight" style={{ fontFamily: 'NanumSquareNeo, sans-serif' }}>
                {formData?.destination ?? '제주도'} 여행
              </h2>
            </div>      
          </div>
          <div className="text-white text-xs opacity-80 mb-1">예상 총 비용</div>
            <div className="text-white text-xl font-bold">{itinerary.totalBudgetEstimate}</div>
          {/* Badges */}
          <div className="flex flex-wrap gap-2 mt-3">
            {formData?.startDate && (
              <Badge>{formData.startDate} ~ {formData.endDate}</Badge>
            )}
            {formData?.companion && (
              <Badge>{COMPANION_LABEL[formData.companion]}</Badge>
            )}
            {formData?.headcount && (
              <Badge>👤 {formData.headcount}명</Badge>
            )}
            <Badge>📅 {days.length}일 일정</Badge>
          </div>
        </div>
      </div>

      {/* 추천 기록 (재추천을 한 번이라도 했을 때만 노출) */}
      {historyCount > 1 && (
        <div className="px-4 pt-3 pb-1" style={{ background: '#fff', borderBottom: '1px solid #e8e0d0' }}>
          <div className="flex gap-2 overflow-x-auto max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto">
            {Array.from({ length: historyCount }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSelectHistory(i)}
                className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  background: i === currentIndex ? '#1e3a5f' : '#f5f0e8',
                  color: i === currentIndex ? '#fff' : '#5a4e3c',
                }}
              >
                🔄 추천 {i + 1}{i === historyCount - 1 ? ' (최신)' : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Day tabs */}
      <div className="sticky top-0 z-10 flex gap-0 overflow-x-auto" style={{ background: '#fff', borderBottom: '1px solid #e8e0d0' }}>
        {days.map((d, i) => (
          <button
            key={i}
            onClick={() => setActiveDay(i)}
            className="flex-1 min-w-[72px] py-3 px-2 text-center transition-all relative"
          >
            <div className="text-xs font-semibold" style={{ color: safeActiveDay === i ? '#1e3a5f' : '#8a7d68' }}>
              Day {d.day}
            </div>
            <div className="text-xs mt-0.5" style={{ color: safeActiveDay === i ? '#1e3a5f' : '#aaa' }}>
              {d.date.split(' ').slice(0, 2).join(' ')}
            </div>
            {safeActiveDay === i && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full" style={{ background: '#1e3a5f' }} />
            )}
          </button>
        ))}
      </div>

      {/* Accommodation recommendations (숙소 미확정 시에만 내려옴) */}
      {itinerary.accommodationRecommendations && itinerary.accommodationRecommendations.length > 0 && (
        <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 pt-4">
          <div className="flex items-center gap-2 mb-2 px-1">
            <span className="text-sm">🏨</span>
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#8a7d68' }}>추천 숙소</span>
            <div className="flex-1 h-px" style={{ background: '#e8e0d0' }} />
          </div>
          <div className="space-y-3">
            {itinerary.accommodationRecommendations.map((acc, idx) => (
              <AccommodationCardItem key={idx} accommodation={acc} delay={idx * 0.08} />
            ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 pt-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-base">📅</span>
          <span className="text-sm font-semibold" style={{ color: '#1c1a16' }}>{current.date}</span>
        </div>

        {TIME_BLOCKS.map(block => {
          const items = current.places.filter(p => p.type === block.key)
          if (items.length === 0) return null
          return (
            <div key={block.key}>
              {/* Time block header */}
              <div className="flex items-center gap-2 mb-2 px-1">
                <span className="text-sm">{block.icon}</span>
                <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#8a7d68' }}>{block.label}</span>
                <span className="text-xs" style={{ color: '#b8aca0' }}>{block.range}</span>
                <div className="flex-1 h-px" style={{ background: '#e8e0d0' }} />
              </div>
              <div className="space-y-3">
                {items.map((place, idx) => (
                  <PlaceCardItem key={idx} place={place} delay={idx * 0.08} />
                ))}
              </div>
            </div>
          )
        })}

        {/* AI 응답의 type 값이 morning/lunch/afternoon/evening 중 하나와 정확히 안 맞는 경우를 대비한
            안전장치 — 조용히 사라지지 않고 여기 모아서 보여준다. */}
        {(() => {
          const knownTypes = new Set<string>(TIME_BLOCKS.map(b => b.key))
          const unmatched = current.places.filter(p => !knownTypes.has(p.type))
          if (unmatched.length === 0) return null
          return (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <span className="text-sm">📌</span>
                <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#8a7d68' }}>기타 일정</span>
                <div className="flex-1 h-px" style={{ background: '#e8e0d0' }} />
              </div>
              <div className="space-y-3">
                {unmatched.map((place, idx) => (
                  <PlaceCardItem key={idx} place={place} delay={idx * 0.08} />
                ))}
              </div>
            </div>
          )
        })()}

        {current.places.length === 0 && (
          <p className="text-sm text-center py-8" style={{ color: '#b8aca0' }}>
            이 날짜에는 추천된 일정이 없어요. "다시 추천받기"를 눌러 새로 받아보세요.
          </p>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-6 pt-3 z-20" style={{ background: 'linear-gradient(to top, #faf8f4 70%, transparent)' }}>
        <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto flex gap-3">
          <button
            onClick={onRetry}
            className="flex-1 py-3.5 rounded-2xl text-sm font-semibold transition-all active:scale-98"
            style={{ background: '#f5f0e8', color: '#5a4e3c', border: '1.5px solid #e8e0d0' }}
          >
            🔄 다시 추천받기
          </button>
          <button
            className="flex-[2] py-3.5 rounded-2xl text-sm font-semibold text-white transition-all active:scale-98 shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1e3a5f, #3d6b9e)', boxShadow: '0 6px 20px rgba(30,58,95,0.35)' }}
          >
            🏷️ 예약하러 가기
          </button>
        </div>
      </div>
    </div>
  )
}

function PlaceCardItem({ place, delay }: { place: PlaceCard; delay: number }) {
  const cfg = CATEGORY_CONFIG[place.category] ?? DEFAULT_CATEGORY_CONFIG
  return (
    <div
      className="rounded-2xl p-4 animate-fade-in-up"
      style={{
        background: '#fff',
        border: '1px solid #e8e0d0',
        boxShadow: '0 2px 12px rgba(28,26,22,0.04)',
        animationDelay: `${delay}s`,
        animationFillMode: 'both',
      }}
    >
      <div className="flex items-start gap-3">
        {/* Category icon */}
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-base" style={{ background: cfg.bg }}>
          {cfg.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className="font-semibold text-sm truncate" style={{ color: '#1c1a16' }}>{place.name}</span>
            {place.confirmed ? (
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0" style={{ background: '#dceffe', color: '#3b7dd8' }}>확정</span>
            ) : (
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0" style={{ background: '#dce6f2', color: '#1e3a5f' }}>AI 추천</span>
            )}
          </div>
          <p className="text-xs mb-2 leading-relaxed" style={{ color: '#8a7d68' }}>{place.desc}</p>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-[10px] sm:text-xs" style={{ color: '#b8aca0' }}>
              <span>⏱</span>{place.duration}
            </span>
            <span className="flex items-center gap-1 text-[10px] sm:text-xs font-medium" style={{ color: '#5a4e3c' }}>
              <span>💸</span>{place.cost}
            </span>
            <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap" style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function AccommodationCardItem({
  accommodation, delay
}: { accommodation: GeneratedAccommodationRecommendation; delay: number }) {
  return (
    <div
      className="rounded-2xl p-4 animate-fade-in-up"
      style={{
        background: '#fff',
        border: '1px solid #e8e0d0',
        boxShadow: '0 2px 12px rgba(28,26,22,0.04)',
        animationDelay: `${delay}s`,
        animationFillMode: 'both',
      }}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-base" style={{ background: '#ede8f5' }}>
          🏨
        </div>
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-sm" style={{ color: '#1c1a16' }}>{accommodation.name}</span>
          <p className="text-xs mt-0.5 mb-2 leading-relaxed" style={{ color: '#8a7d68' }}>{accommodation.desc}</p>
          <span className="flex items-center gap-1 text-xs font-medium" style={{ color: '#5a4e3c' }}>
            <span>💸</span>{accommodation.estimatedCost}
          </span>
        </div>
      </div>
    </div>
  )
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: 'rgba(255,255,255,0.25)', color: '#fff' }}>
      {children}
    </span>
  )
}
