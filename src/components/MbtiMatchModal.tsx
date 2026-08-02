import { useState } from 'react'
import { matchMbtiStyle, type MbtiMatchResult } from '../lib/api'

const MBTI_TYPES = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
]

type Screen = 'select' | 'loading' | 'result' | 'error'

interface Props {
  onClose: () => void
  onSelectDestination: (destination: string) => void
}

export default function MbtiMatchModal({ onClose, onSelectDestination }: Props) {
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [screen, setScreen] = useState<Screen>('select')
  const [result, setResult] = useState<MbtiMatchResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const toggleType = (type: string) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    )
  }

  const resetSelection = () => {
    setSelectedTypes([])
  }

  const handleSubmit = async () => {
    if (selectedTypes.length === 0) return
    setScreen('loading')
    setError(null)
    try {
      const res = await matchMbtiStyle(selectedTypes)
      setResult(res)
      setScreen('result')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MBTI 매칭에 실패했어요. 다시 시도해주세요.')
      setScreen('error')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(20,18,15,0.55)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl flex flex-col animate-fade-in-up"
        style={{ background: '#faf8f4', maxHeight: '90vh', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-start justify-between flex-shrink-0" style={{ borderBottom: '1px solid #e8e0d0' }}>
          <div>
            <h2 className="text-xl font-bold" style={{ fontFamily: 'NanumSquareNeo, sans-serif', color: '#1c1a16' }}>
              🎲 우리 팀 여행 스타일 테스트
            </h2>
            <p className="text-xs mt-1" style={{ color: '#8a7d68' }}>
              같이 가는 사람들 MBTI를 골라주면 어울리는 여행지를 알려드려요
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90"
            style={{ background: '#f5f0e8', color: '#5a4e3c' }}
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 overflow-y-auto flex-1">
          {screen === 'select' && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {MBTI_TYPES.map(type => {
                  const selected = selectedTypes.includes(type)
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleType(type)}
                      aria-pressed={selected}
                      className="aspect-square rounded-xl flex items-center justify-center text-xs font-bold transition-all active:scale-95"
                      style={{
                        background: selected ? '#1e3a5f' : '#f5f0e8',
                        color: selected ? '#fff' : '#5a4e3c',
                        border: '1.5px solid',
                        borderColor: selected ? '#1e3a5f' : '#e8e0d0',
                      }}
                    >
                      {type}
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 text-xs text-center" style={{ color: '#b8aca0' }}>
                해당하는 타입을 모두 탭해서 선택하세요
              </p>
              {selectedTypes.length > 0 && (
                <div className="mt-2 flex items-center justify-center gap-2">
                  <p className="text-xs text-center font-semibold" style={{ color: '#1e3a5f' }}>
                    {selectedTypes.length}개 선택됨
                  </p>
                  <button
                    type="button"
                    onClick={resetSelection}
                    className="text-xs font-semibold underline underline-offset-2 transition-all active:scale-95"
                    style={{ color: '#8a7d68' }}
                  >
                    전체 취소
                  </button>
                </div>
              )}
            </>
          )}

          {screen === 'loading' && (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="text-4xl animate-pulse-dot">🔮</div>
              <p className="text-sm font-medium" style={{ color: '#8a7d68' }}>환상의 조합을 분석하는 중...</p>
            </div>
          )}

          {screen === 'result' && result && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl p-4" style={{ background: '#dce6f2' }}>
                <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: '#1e3a5f' }}>
                  추천 여행지
                </p>
                <p className="text-lg font-bold mb-2" style={{ fontFamily: 'NanumSquareNeo, sans-serif', color: '#1c1a16' }}>
                  📍 {result.recommendedDestination}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: '#5a4e3c' }}>{result.reason}</p>
              </div>
            </div>
          )}

          {screen === 'error' && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="text-3xl">😥</div>
              <p className="text-sm" style={{ color: '#8a7d68' }}>{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-2 flex-shrink-0 space-y-2">
          {screen === 'select' && (
            <button
              type="button"
              disabled={selectedTypes.length === 0}
              onClick={handleSubmit}
              className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm transition-all active:scale-98 disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #3d6b9e 100%)', boxShadow: '0 6px 20px rgba(30,58,95,0.3)' }}
            >
              우리 여행 스타일 보기
            </button>
          )}

          {screen === 'result' && result && (
            <>
              <button
                type="button"
                onClick={() => { onSelectDestination(result.recommendedDestination); onClose() }}
                className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm transition-all active:scale-98"
                style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #3d6b9e 100%)', boxShadow: '0 6px 20px rgba(30,58,95,0.3)' }}
              >
                이 여행지로 시작하기
              </button>
              <button
                type="button"
                onClick={() => setScreen('select')}
                className="w-full py-3 rounded-2xl text-sm font-semibold transition-all active:scale-98"
                style={{ background: '#f5f0e8', color: '#5a4e3c' }}
              >
                다시 선택하기
              </button>
            </>
          )}

          {screen === 'error' && (
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm transition-all active:scale-98"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #3d6b9e 100%)', boxShadow: '0 6px 20px rgba(30,58,95,0.3)' }}
            >
              다시 시도
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
