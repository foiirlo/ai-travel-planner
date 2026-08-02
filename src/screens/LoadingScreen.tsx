import { useEffect, useState } from 'react'
import type { TripFormData } from '../types'

const MESSAGES = [
  '여행지 정보를 분석하고 있어요...',
  '최적의 동선을 계획하는 중이에요...',
  '맛집과 명소를 큐레이션하고 있어요...',
  '예산에 맞게 코스를 조율하고 있어요...',
  '마지막으로 일정을 다듬고 있어요...',
]

const ICONS = ['✈️', '🗺️', '🍜', '📸', '🏞️', '🛖', '🚂', '🌅']

interface Props {
  formData: TripFormData | null
}

export default function LoadingScreen({ formData }: Props) {
  const [msgIdx, setMsgIdx] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const msgTimer = setInterval(() => {
      setMsgIdx(i => (i + 1) % MESSAGES.length)
    }, 600)
    const progTimer = setInterval(() => {
      setProgress(p => Math.min(95, p + Math.random() * 4))
    }, 120)
    return () => {
      clearInterval(msgTimer)
      clearInterval(progTimer)
    }
  }, [])

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: 'linear-gradient(160deg, #fff9f5 0%, #faf8f4 60%, #f0ebe0 100%)' }}
    >
      {/* Floating icons orbit */}
      <div className="relative w-48 h-48 mb-8">
        {/* Center compass */}
        <div
          className="absolute inset-0 m-auto w-20 h-20 rounded-full flex items-center justify-center text-4xl shadow-xl"
          style={{ background: 'linear-gradient(135deg, #1e3a5f, #3d6b9e)', boxShadow: '0 12px 40px rgba(30,58,95,0.4)' }}
        >
          🧭
        </div>
        {/* Orbit ring */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            border: '2px dashed rgba(30,58,95,0.2)',
            animation: 'spin-slow 8s linear infinite',
          }}
        />
        {/* Orbiting dots */}
        {[0, 1, 2, 3].map(i => (
          <OrbitDot key={i} index={i} total={4} emoji={ICONS[i]} />
        ))}
        {/* Outer ring */}
        <div
          className="absolute rounded-full"
          style={{
            inset: '-16px',
            border: '1.5px dashed rgba(30,58,95,0.1)',
            animation: 'spin-slow 14s linear infinite reverse',
          }}
        />
        {[4, 5, 6, 7].map(i => (
          <OrbitDot key={i} index={i - 4} total={4} emoji={ICONS[i]} radius={88} delay={i * 0.3} />
        ))}
      </div>

      <h1 className="text-2xl font-semibold mb-2" style={{ fontFamily: 'NanumSquareNeo, sans-serif', color: '#1c1a16' }}>
        AI가 최적의 여행 코스를<br />짜고 있어요
      </h1>

      {formData && (
        <div className="flex items-center gap-2 mt-3 mb-4">
          <span className="text-sm px-3 py-1 rounded-full font-medium" style={{ background: '#dce6f2', color: '#1e3a5f' }}>
            📍 {formData.destination}
          </span>
          <span className="text-sm px-3 py-1 rounded-full font-medium" style={{ background: '#f5f0e8', color: '#5a4e3c' }}>
            {formData.headcount}명
          </span>
        </div>
      )}

      {/* Animated message */}
      <div className="h-6 overflow-hidden mb-8">
        <p
          key={msgIdx}
          className="text-sm animate-fade-in-up"
          style={{ color: '#8a7d68' }}
        >
          {MESSAGES[msgIdx]}
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-64 h-1.5 rounded-full overflow-hidden" style={{ background: '#e8e0d0' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #1e3a5f, #3d6b9e)',
          }}
        />
      </div>
      <p className="mt-2 text-xs font-medium" style={{ color: '#1e3a5f' }}>
        {Math.round(progress)}%
      </p>

      {/* Floating travel keyword pills */}
      <div className="flex flex-wrap gap-2 justify-center mt-8 max-w-xs">
        {['맛집 탐방', '포토스팟', '최적 동선', '예산 절약', '숨은 명소', '현지 체험'].map((tag, i) => (
          <span
            key={tag}
            className="text-xs px-2.5 py-1 rounded-full font-medium"
            style={{
              background: '#f5f0e8',
              color: '#8a7d68',
              animation: `pulse-dot 2s ease-in-out infinite`,
              animationDelay: `${i * 0.3}s`,
            }}
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  )
}

function OrbitDot({
  index, total, emoji, radius = 72, delay = 0
}: {
  index: number; total: number; emoji: string; radius?: number; delay?: number
}) {
  const angle = (360 / total) * index
  const cx = 96 // center of 192px container
  return (
    <div
      className="absolute flex items-center justify-center text-base"
      style={{
        width: 32,
        height: 32,
        top: cx - 16,
        left: cx - 16,
        transformOrigin: '16px 16px',
        transform: `rotate(${angle}deg) translateY(-${radius}px)`,
        animation: `spin-slow ${radius === 72 ? 8 : 14}s linear infinite`,
        animationDelay: `-${delay}s`,
      }}
    >
      <span style={{ transform: `rotate(-${angle}deg)`, display: 'block' }}>{emoji}</span>
    </div>
  )
}
