interface Props {
  message: string | null
  onRetry: () => void
  onBack: () => void
  // 'location': 출발지역/여행지를 인식하지 못한 경우 — 같은 입력 재시도는 의미가 없으므로
  // "다시 입력하기"를 우선 노출한다.
  variant?: 'generic' | 'location'
}

export default function ErrorScreen({ message, onRetry, onBack, variant = 'generic' }: Props) {
  const isLocationError = variant === 'location'

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: 'linear-gradient(160deg, #fff9f5 0%, #faf8f4 60%, #f0ebe0 100%)' }}
    >
      <div
        className="w-20 h-20 rounded-full flex items-center justify-center text-4xl mb-6"
        style={{ background: '#dce6f2' }}
      >
        😥
      </div>

      <h1 className="text-xl font-semibold mb-2" style={{ fontFamily: 'NanumSquareNeo, sans-serif', color: '#1c1a16' }}>
        {isLocationError ? '여행지 정보를 확인해주세요' : '일정을 만들지 못했어요'}
      </h1>
      <p className="text-sm mb-8 max-w-xs leading-relaxed" style={{ color: '#8a7d68' }}>
        {message ?? '알 수 없는 오류가 발생했어요. 잠시 후 다시 시도해주세요.'}
      </p>

      <div className="w-full max-w-xs flex flex-col gap-3">
        {isLocationError ? (
          <>
            <button
              onClick={onBack}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold text-white transition-all active:scale-98 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #3d6b9e)', boxShadow: '0 6px 20px rgba(30,58,95,0.35)' }}
            >
              ✏️ 다시 입력하기
            </button>
            <button
              onClick={onRetry}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold transition-all active:scale-98"
              style={{ background: '#f5f0e8', color: '#5a4e3c', border: '1.5px solid #e8e0d0' }}
            >
              동일 조건으로 다시 시도
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onRetry}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold text-white transition-all active:scale-98 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #3d6b9e)', boxShadow: '0 6px 20px rgba(30,58,95,0.35)' }}
            >
              🔄 다시 시도하기
            </button>
            <button
              onClick={onBack}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold transition-all active:scale-98"
              style={{ background: '#f5f0e8', color: '#5a4e3c', border: '1.5px solid #e8e0d0' }}
            >
              처음부터 다시 입력하기
            </button>
          </>
        )}
      </div>
    </div>
  )
}
