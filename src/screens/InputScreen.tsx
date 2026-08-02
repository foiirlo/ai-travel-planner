import { useState } from 'react'
import type { TripFormData, TravelCompanion, TransportStatus, BudgetType, Interest } from '../types'
import MbtiMatchModal from '../components/MbtiMatchModal'

const DESTINATIONS = [
  '제주도', '부산', '경주', '전주', '강릉', '속초', '여수', '통영', '남해', '거제',
  '안동', '춘천', '가평', '포항', '울릉도', '목포', '광주', '대구', '인천', '수원'
]

const DEPARTURE_REGIONS = [
  '서울/경기', '인천', '대전/충청', '대구/경북', '부산/경남', '광주/전라', '강원', '제주'
]

const MAX_TRIP_NIGHTS = 6 // 최대 6박 7일
const ERROR_COLOR = '#dc4a4a'

function toDateInputValue(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return toDateInputValue(d)
}

const COMPANION_OPTIONS: { value: TravelCompanion; label: string; emoji: string }[] = [
  { value: 'couple', label: '연인', emoji: '💑' },
  { value: 'friends', label: '친구', emoji: '👯' },
  { value: 'family', label: '가족', emoji: '👨‍👩‍👧' },
  { value: 'solo', label: '혼자', emoji: '🧳' },
  { value: 'colleagues', label: '직장동료', emoji: '💼' },
]

const INTEREST_OPTIONS: { value: Interest; label: string; emoji: string }[] = [
  { value: 'food', label: '맛집', emoji: '🍽️' },
  { value: 'nature', label: '자연·풍경', emoji: '🏞️' },
  { value: 'photo', label: '사진맛집', emoji: '📸' },
  { value: 'activity', label: '액티비티', emoji: '🏄' },
  { value: 'healing', label: '힐링·휴식', emoji: '🛁' },
  { value: 'shopping', label: '쇼핑', emoji: '🛍️' },
]

const TRANSPORT_OPTIONS: { value: TransportStatus; label: string }[] = [
  { value: 'none', label: '미정' },
  { value: 'transport', label: '교통만 확정' },
  { value: 'accommodation', label: '숙소만 확정' },
  { value: 'both', label: '둘 다 확정' },
]

interface Props {
  onSubmit: (data: TripFormData) => void
}

export default function InputScreen({ onSubmit }: Props) {
  const [departureRegion, setDepartureRegion] = useState('')
  const [departOpen, setDepartOpen] = useState(false)
  const [destination, setDestination] = useState('')
  const [destOpen, setDestOpen] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [companion, setCompanion] = useState<TravelCompanion | ''>('')
  const [headcount, setHeadcount] = useState(1)
  const [budgetType, setBudgetType] = useState<BudgetType>('total')
  const [budget, setBudget] = useState('')
  const [interests, setInterests] = useState<Interest[]>([])
  const [transportStatus, setTransportStatus] = useState<TransportStatus>('none')
  const [accommodation, setAccommodation] = useState({ name: '', location: '', checkIn: '', checkOut: '' })
  const [transport, setTransport] = useState({ type: '', departure: '', arrival: '' })
  const [mustVisitPlaces, setMustVisitPlaces] = useState<string[]>([])
  const [mustVisitInput, setMustVisitInput] = useState('')
  const [showMbtiModal, setShowMbtiModal] = useState(false)
  // 제출을 한 번 시도하기 전까진 에러 표시를 숨긴다. 이후엔 매 렌더마다 다시 계산되는
  // errors 값 덕분에, 필드를 고치는 즉시 해당 에러가 자동으로 사라진다.
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const filteredDest = destination ? DESTINATIONS.filter(d => d.includes(destination)) : DESTINATIONS
  const filteredDepart = departureRegion ? DEPARTURE_REGIONS.filter(d => d.includes(departureRegion)) : DEPARTURE_REGIONS

  const today = toDateInputValue(new Date())
  const maxEndDate = startDate ? addDays(startDate, MAX_TRIP_NIGHTS) : undefined

  const showAccomFields = transportStatus === 'accommodation' || transportStatus === 'both'
  const showTransportFields = transportStatus === 'transport' || transportStatus === 'both'

  const errors: Record<string, string> = {}
  if (!departureRegion.trim()) errors.departureRegion = '출발지역을 입력해주세요'
  if (!destination.trim()) errors.destination = '여행지를 입력해주세요'
  if (!startDate) errors.startDate = '출발일을 선택해주세요'
  else if (startDate < today) errors.startDate = '출발일은 오늘 이후로 선택해주세요'
  if (!endDate) errors.endDate = '귀환일을 선택해주세요'
  else if (startDate && endDate < startDate) errors.endDate = '귀환일은 출발일 이후여야 해요'
  else if (startDate && endDate > addDays(startDate, MAX_TRIP_NIGHTS)) errors.endDate = '최대 6박 7일까지만 선택할 수 있어요'
  if (!companion) errors.companion = '동행 유형을 선택해주세요'
  const budgetValue = Number(budget.replace(/,/g, ''))
  if (!budget.trim()) errors.budget = '예산을 입력해주세요'
  else if (!budgetValue || budgetValue <= 0) errors.budget = '0보다 큰 금액을 입력해주세요'
  if (showAccomFields) {
    if (!accommodation.name.trim()) errors.accommodationName = '숙소명을 입력해주세요'
    if (!accommodation.location.trim()) errors.accommodationLocation = '위치를 입력해주세요'
    if (!accommodation.checkIn) errors.accommodationCheckIn = '체크인 시간을 선택해주세요'
    if (!accommodation.checkOut) errors.accommodationCheckOut = '체크아웃 시간을 선택해주세요'
  }
  if (showTransportFields) {
    if (!transport.type.trim()) errors.transportType = '교통 수단을 입력해주세요'
    if (!transport.departure) errors.transportDeparture = '출발 시간을 선택해주세요'
    if (!transport.arrival) errors.transportArrival = '도착 시간을 선택해주세요'
  }
  const showError = (key: string) => hasSubmitted && Boolean(errors[key])

  const toggleInterest = (i: Interest) => {
    setInterests(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])
  }

  const addMustVisitPlace = () => {
    const trimmed = mustVisitInput.trim()
    if (!trimmed || mustVisitPlaces.includes(trimmed)) {
      setMustVisitInput('')
      return
    }
    setMustVisitPlaces(prev => [...prev, trimmed])
    setMustVisitInput('')
  }

  const removeMustVisitPlace = (index: number) => {
    setMustVisitPlaces(prev => prev.filter((_, i) => i !== index))
  }

  const handleStartDateChange = (value: string) => {
    setStartDate(value)
    if (endDate && (endDate < value || endDate > addDays(value, MAX_TRIP_NIGHTS))) {
      setEndDate('')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setHasSubmitted(true)
    if (Object.keys(errors).length > 0) return
    onSubmit({
      departureRegion,
      destination, startDate, endDate,
      companion: companion as TravelCompanion,
      headcount, budgetType, budget, interests,
      transportStatus,
      accommodation: { ...accommodation },
      transport: { ...transport },
      mustVisitPlaces,
    })
  }

  return (
    <div className="min-h-screen pb-32" style={{ background: 'linear-gradient(160deg, #fff9f5 0%, #faf8f4 60%, #f0ebe0 100%)' }}>
      {/* Header */}
      <header className="sticky top-0 z-20 px-4 py-4 flex items-center gap-3" style={{ background: 'rgba(250,248,244,0.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #e8e0d0' }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-bold" style={{ background: 'linear-gradient(135deg, #1e3a5f, #3d6b9e)' }}>
            ✈
          </div>
          <span className="font-bold text-lg tracking-tight" style={{ fontFamily: 'NanumSquareNeo, sans-serif', color: '#1c1a16' }}>
            AI <span style={{ color: '#1e3a5f' }}>TRAVEL PLANNER</span>
          </span>
        </div>
      </header>

      <form onSubmit={handleSubmit} noValidate className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 pt-6 space-y-4">
        {/* Hero text */}
        <div className="mb-6">
          <h1 className="text-3xl font-semibold leading-tight mb-1" style={{ fontFamily: 'NanumSquareNeo, sans-serif', color: '#1c1a16' }}>
            어디로 떠나볼까요?
          </h1>
          <p className="text-sm" style={{ color: '#8a7d68' }}>
            조건을 입력하면 AI가 최적의 여행 코스를 만들어드려요
          </p>
          <button
            type="button"
            onClick={() => setShowMbtiModal(true)}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95"
            style={{
              background: '#fff',
              color: '#1e3a5f',
              border: '1.5px solid #1e3a5f',
              boxShadow: '0 3px 10px rgba(30,58,95,0.18)',
            }}
          >
            🎲 우리 팀 여행 스타일 테스트
            <span aria-hidden style={{ color: '#3d6b9e' }}>›</span>
          </button>
        </div>

        {/* 출발지역 입력 */}
        <SectionCard title="출발지역" icon="🚏">
          <div className="relative">
            <div
              className="w-full flex items-center gap-2 px-4 py-3 rounded-xl transition-all"
              style={{
                background: departureRegion ? '#dce6f2' : '#f5f0e8',
                border: '1.5px solid',
                borderColor: showError('departureRegion') ? ERROR_COLOR : departureRegion ? '#4a7fb550' : '#e8e0d0',
              }}
            >
              <input
                type="text"
                value={departureRegion}
                onChange={e => { setDepartureRegion(e.target.value); setDepartOpen(true) }}
                onFocus={() => setDepartOpen(true)}
                onBlur={() => setDepartOpen(false)}
                placeholder="출발지역을 입력하세요 (예: 서울/경기)"
                className="flex-1 min-w-0 bg-transparent text-sm font-medium outline-none"
                style={{ color: departureRegion ? '#1e3a5f' : '#1c1a16' }}
              />
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={e => e.preventDefault()}
                onClick={() => setDepartOpen(o => !o)}
                className="flex-shrink-0"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: departOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <path d="M4 6l4 4 4-4" stroke="#8a7d68" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
            {departOpen && filteredDepart.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 rounded-xl shadow-xl overflow-hidden z-30" style={{ background: '#fff', border: '1px solid #e8e0d0' }}>
                <div className="max-h-48 overflow-y-auto">
                  {filteredDepart.map(d => (
                    <button
                      key={d}
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => { setDepartureRegion(d); setDepartOpen(false) }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors"
                      style={{ color: departureRegion === d ? '#1e3a5f' : '#1c1a16', fontWeight: departureRegion === d ? '600' : '400' }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {showError('departureRegion') ? (
            <FieldError message={errors.departureRegion} />
          ) : (
            <p className="mt-1.5 text-xs" style={{ color: '#b8aca0' }}>목록에 없는 지역도 직접 입력할 수 있어요</p>
          )}
        </SectionCard>

        {/* 여행지 입력 */}
        <SectionCard title="여행지" icon="📍">
          <div className="relative">
            <div
              className="w-full flex items-center gap-2 px-4 py-3 rounded-xl transition-all"
              style={{
                background: destination ? '#dce6f2' : '#f5f0e8',
                border: '1.5px solid',
                borderColor: showError('destination') ? ERROR_COLOR : destination ? '#4a7fb550' : '#e8e0d0',
              }}
            >
              <input
                type="text"
                value={destination}
                onChange={e => { setDestination(e.target.value); setDestOpen(true) }}
                onFocus={() => setDestOpen(true)}
                onBlur={() => setDestOpen(false)}
                placeholder="여행지를 입력하세요 (예: 제주도, 부산)"
                className="flex-1 min-w-0 bg-transparent text-sm font-medium outline-none"
                style={{ color: destination ? '#1e3a5f' : '#1c1a16' }}
              />
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={e => e.preventDefault()}
                onClick={() => setDestOpen(o => !o)}
                className="flex-shrink-0"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: destOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <path d="M4 6l4 4 4-4" stroke="#8a7d68" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
            {destOpen && filteredDest.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 rounded-xl shadow-xl overflow-hidden z-30" style={{ background: '#fff', border: '1px solid #e8e0d0' }}>
                <div className="max-h-48 overflow-y-auto">
                  {filteredDest.map(d => (
                    <button
                      key={d}
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => { setDestination(d); setDestOpen(false) }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors"
                      style={{ color: destination === d ? '#1e3a5f' : '#1c1a16', fontWeight: destination === d ? '600' : '400' }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {showError('destination') ? (
            <FieldError message={errors.destination} />
          ) : (
            <p className="mt-1.5 text-xs" style={{ color: '#b8aca0' }}>목록에 없는 지역도 직접 입력할 수 있어요</p>
          )}
        </SectionCard>

        {/* 여행 기간 */}
        <SectionCard title="여행 기간" icon="📅">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs mb-1.5 font-medium" style={{ color: '#8a7d68' }}>출발일</label>
              <input
                type="date"
                value={startDate}
                min={today}
                onChange={e => handleStartDateChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('startDate') ? ERROR_COLOR : '#e8e0d0' }}
              />
              <FieldError message={showError('startDate') ? errors.startDate : undefined} />
            </div>
            <div>
              <label className="block text-xs mb-1.5 font-medium" style={{ color: '#8a7d68' }}>귀환일</label>
              <input
                type="date"
                value={endDate}
                min={startDate || today}
                max={maxEndDate}
                disabled={!startDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none disabled:opacity-50"
                style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('endDate') ? ERROR_COLOR : '#e8e0d0' }}
              />
              <FieldError message={showError('endDate') ? errors.endDate : undefined} />
            </div>
          </div>
          <p className="mt-2 text-xs" style={{ color: '#b8aca0' }}>최대 6박 7일까지 선택할 수 있어요</p>
          {startDate && endDate && (
            <p className="mt-1 text-xs font-medium" style={{ color: '#1e3a5f' }}>
              {getDayCount(startDate, endDate)}박 {getDayCount(startDate, endDate) + 1}일
            </p>
          )}
        </SectionCard>

        {/* 동행 유형 */}
        <SectionCard title="동행 유형" icon="👥">
          <div className="grid grid-cols-5 gap-2">
            {COMPANION_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCompanion(opt.value)}
                className="flex flex-col items-center gap-1 py-3 rounded-xl transition-all"
                style={{
                  background: companion === opt.value ? '#dce6f2' : '#f5f0e8',
                  border: '2px solid',
                  borderColor: companion === opt.value ? '#1e3a5f' : showError('companion') ? ERROR_COLOR : 'transparent',
                  transform: companion === opt.value ? 'scale(1.04)' : 'scale(1)',
                }}
              >
                <span className="text-xl">{opt.emoji}</span>
                <span className="text-xs font-medium" style={{ color: companion === opt.value ? '#1e3a5f' : '#5a4e3c' }}>{opt.label}</span>
              </button>
            ))}
          </div>
          <FieldError message={showError('companion') ? errors.companion : undefined} />
        </SectionCard>

        {/* 인원수 */}
        <SectionCard title="인원수" icon="🧑">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setHeadcount(h => Math.max(1, h - 1))}
              className="w-10 h-10 rounded-full flex items-center justify-center text-xl font-light transition-all active:scale-95"
              style={{ background: '#f5f0e8', color: '#1e3a5f', border: '1.5px solid #e8e0d0' }}
            >−</button>
            <span className="text-2xl font-semibold w-8 text-center" style={{ color: '#1c1a16', fontFamily: 'NanumSquareNeo, sans-serif' }}>{headcount}</span>
            <button
              type="button"
              onClick={() => setHeadcount(h => Math.min(20, h + 1))}
              className="w-10 h-10 rounded-full flex items-center justify-center text-xl font-light transition-all active:scale-95"
              style={{ background: '#1e3a5f', color: '#fff' }}
            >+</button>
            <span className="text-sm" style={{ color: '#8a7d68' }}>명</span>
          </div>
        </SectionCard>

        {/* 예산 */}
        <SectionCard title="예산" icon="💰">
          <div className="flex gap-2 mb-3">
            {(['total', 'per-person'] as BudgetType[]).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setBudgetType(t)}
                className="flex-1 py-2 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: budgetType === t ? '#1e3a5f' : '#f5f0e8',
                  color: budgetType === t ? '#fff' : '#5a4e3c',
                }}
              >
                {t === 'total' ? '총액' : '1인당'}
              </button>
            ))}
          </div>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={budget}
              onChange={e => setBudget(e.target.value.replace(/[^0-9]/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','))}
              className="w-full pl-4 pr-12 py-3 rounded-xl text-sm outline-none"
              style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('budget') ? ERROR_COLOR : '#e8e0d0' }}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium" style={{ color: '#8a7d68' }}>원</span>
          </div>
          <FieldError message={showError('budget') ? errors.budget : undefined} />
        </SectionCard>

        {/* 관심사 */}
        <SectionCard title="관심사" icon="✨">
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleInterest(opt.value)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium transition-all"
                style={{
                  background: interests.includes(opt.value) ? '#1e3a5f' : '#f5f0e8',
                  color: interests.includes(opt.value) ? '#fff' : '#5a4e3c',
                  border: '1.5px solid',
                  borderColor: interests.includes(opt.value) ? '#1e3a5f' : 'transparent',
                }}
              >
                <span>{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
          {interests.length > 0 && (
            <p className="mt-2 text-xs" style={{ color: '#8a7d68' }}>{interests.length}개 선택됨</p>
          )}
        </SectionCard>

        {/* 꼭 가고 싶은 장소 */}
        <SectionCard title="꼭 가고 싶은 장소" icon="📌">
          <div className="flex gap-2">
            <input
              type="text"
              value={mustVisitInput}
              onChange={e => setMustVisitInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addMustVisitPlace()
                }
              }}
              placeholder="예: 흑돼지거리, 성산일출봉"
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid #e8e0d0' }}
            />
            <button
              type="button"
              onClick={addMustVisitPlace}
              className="flex-shrink-0 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95"
              style={{ background: '#1e3a5f', color: '#fff' }}
            >
              추가
            </button>
          </div>
          <p className="mt-1.5 text-xs" style={{ color: '#b8aca0' }}>
            장소명을 입력하고 Enter 또는 추가 버튼을 눌러주세요 (선택 입력)
          </p>
          {mustVisitPlaces.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {mustVisitPlaces.map((place, i) => (
                <span
                  key={i}
                  className="flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full text-sm font-medium"
                  style={{ background: '#dce6f2', color: '#1e3a5f' }}
                >
                  {place}
                  <button
                    type="button"
                    onClick={() => removeMustVisitPlace(i)}
                    aria-label={`${place} 삭제`}
                    className="w-4 h-4 rounded-full flex items-center justify-center text-xs leading-none transition-all active:scale-90"
                    style={{ background: 'rgba(30,58,95,0.15)' }}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </SectionCard>

        {/* 교통/숙소 확정 여부 */}
        <SectionCard title="교통 · 숙소 확정 여부" icon="🏨">
          <div className="grid grid-cols-2 gap-2">
            {TRANSPORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTransportStatus(opt.value)}
                className="py-2.5 px-3 rounded-xl text-sm font-medium transition-all text-center"
                style={{
                  background: transportStatus === opt.value ? '#1c1a16' : '#f5f0e8',
                  color: transportStatus === opt.value ? '#fff' : '#5a4e3c',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* 조건부 필드: 숙소 */}
          {showAccomFields && (
            <div className="mt-4 space-y-3 pt-4" style={{ borderTop: '1px dashed #e8e0d0' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#1e3a5f' }}>숙소 정보</p>
              <div>
                <input
                  type="text"
                  placeholder="숙소명"
                  value={accommodation.name}
                  onChange={e => setAccommodation(a => ({ ...a, name: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('accommodationName') ? ERROR_COLOR : '#e8e0d0' }}
                />
                <FieldError message={showError('accommodationName') ? errors.accommodationName : undefined} />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="위치 (주소 또는 랜드마크)"
                  value={accommodation.location}
                  onChange={e => setAccommodation(a => ({ ...a, location: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('accommodationLocation') ? ERROR_COLOR : '#e8e0d0' }}
                />
                <FieldError message={showError('accommodationLocation') ? errors.accommodationLocation : undefined} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1" style={{ color: '#8a7d68' }}>체크인</label>
                  <input
                    type="time"
                    value={accommodation.checkIn}
                    onChange={e => setAccommodation(a => ({ ...a, checkIn: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('accommodationCheckIn') ? ERROR_COLOR : '#e8e0d0' }}
                  />
                  <FieldError message={showError('accommodationCheckIn') ? errors.accommodationCheckIn : undefined} />
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: '#8a7d68' }}>체크아웃</label>
                  <input
                    type="time"
                    value={accommodation.checkOut}
                    onChange={e => setAccommodation(a => ({ ...a, checkOut: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('accommodationCheckOut') ? ERROR_COLOR : '#e8e0d0' }}
                  />
                  <FieldError message={showError('accommodationCheckOut') ? errors.accommodationCheckOut : undefined} />
                </div>
              </div>
            </div>
          )}

          {/* 조건부 필드: 교통 */}
          {showTransportFields && (
            <div className="mt-4 space-y-3 pt-4" style={{ borderTop: '1px dashed #e8e0d0' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#3b7dd8' }}>교통 정보</p>
              <div>
                <input
                  type="text"
                  placeholder="교통 수단 (KTX, 버스, 자차 등)"
                  value={transport.type}
                  onChange={e => setTransport(t => ({ ...t, type: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('transportType') ? ERROR_COLOR : '#e8e0d0' }}
                />
                <FieldError message={showError('transportType') ? errors.transportType : undefined} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs mb-1" style={{ color: '#8a7d68' }}>출발 시간</label>
                  <input
                    type="time"
                    value={transport.departure}
                    onChange={e => setTransport(t => ({ ...t, departure: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('transportDeparture') ? ERROR_COLOR : '#e8e0d0' }}
                  />
                  <FieldError message={showError('transportDeparture') ? errors.transportDeparture : undefined} />
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: '#8a7d68' }}>도착 시간</label>
                  <input
                    type="time"
                    value={transport.arrival}
                    onChange={e => setTransport(t => ({ ...t, arrival: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ background: '#f5f0e8', color: '#1c1a16', border: '1.5px solid', borderColor: showError('transportArrival') ? ERROR_COLOR : '#e8e0d0' }}
                  />
                  <FieldError message={showError('transportArrival') ? errors.transportArrival : undefined} />
                </div>
              </div>
            </div>
          )}
        </SectionCard>

        {/* Submit */}
        <div className="fixed bottom-0 left-0 right-0 px-4 pb-6 pt-4 z-20" style={{ background: 'linear-gradient(to top, #faf8f4 70%, transparent)' }}>
          <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto">
            {hasSubmitted && Object.keys(errors).length > 0 && (
              <p className="mb-2 text-center text-xs font-medium" style={{ color: ERROR_COLOR }}>
                입력하지 않은 항목이 있어요. 빨간색으로 표시된 부분을 확인해주세요.
              </p>
            )}
            <button
              type="submit"
              className="w-full py-4 rounded-2xl text-white font-semibold text-base flex items-center justify-center gap-2 transition-all active:scale-98 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #3d6b9e 100%)', boxShadow: '0 8px 24px rgba(30,58,95,0.35)' }}
            >
              <span>✨</span>
              AI 일정 만들기
            </button>
          </div>
        </div>
      </form>

      {showMbtiModal && (
        <MbtiMatchModal
          onClose={() => setShowMbtiModal(false)}
          onSelectDestination={dest => setDestination(dest)}
        />
      )}
    </div>
  )
}

function SectionCard({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: '#ffffff', border: '1px solid #e8e0d0', boxShadow: '0 2px 12px rgba(28,26,22,0.04)' }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">{icon}</span>
        <span className="text-sm font-semibold" style={{ color: '#1c1a16' }}>{title}</span>
      </div>
      {children}
    </div>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="mt-1.5 text-xs font-medium" style={{ color: ERROR_COLOR }}>
      ⚠ {message}
    </p>
  )
}

function getDayCount(start: string, end: string): number {
  const s = new Date(start)
  const e = new Date(end)
  return Math.max(0, Math.round((e.getTime() - s.getTime()) / 86400000))
}
