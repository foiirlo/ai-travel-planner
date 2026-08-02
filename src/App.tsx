import { useEffect, useRef, useState } from 'react'
import InputScreen from './screens/InputScreen'
import LoadingScreen from './screens/LoadingScreen'
import ResultScreen from './screens/ResultScreen'
import ErrorScreen from './screens/ErrorScreen'
import { generateItinerary, UnrecognizedLocationError } from './lib/api'
import type { GeneratedItinerary } from './lib/api'
import type { TripFormData } from './types'

type Screen = 'input' | 'loading' | 'result' | 'error'

// 새로고침해도 결과/에러 화면이 유지되도록 세션 동안만 보관한다 (탭 종료 시 자동 소멸).
const STORAGE_KEY = 'ai-travel-app-state-v1'

interface PersistedState {
  screen: 'result' | 'error'
  formData: TripFormData | null
  history: GeneratedItinerary[]
  currentIndex: number
  error: string | null
  errorVariant: 'generic' | 'location'
  lastExclude?: string[]
}

function loadPersisted(): PersistedState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as PersistedState) : null
  } catch {
    return null
  }
}

function savePersisted(state: PersistedState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 프라이빗 브라우징 등으로 sessionStorage를 못 쓰는 경우 조용히 무시
  }
}

function clearPersisted() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // no-op
  }
}

const persisted = loadPersisted()

export default function App() {
  const [screen, setScreen] = useState<Screen>(persisted?.screen ?? 'input')
  const [formData, setFormData] = useState<TripFormData | null>(persisted?.formData ?? null)
  // "다시 추천받기"로 새로 받은 결과도 기존 것들을 지우지 않고 history에 계속 쌓는다.
  // 현재 화면에 보여줄 대상은 currentIndex로 가리키며, 사용자가 이전 추천 칩을 클릭하면 이 값만 바뀐다.
  const [history, setHistory] = useState<GeneratedItinerary[]>(persisted?.history ?? [])
  const [currentIndex, setCurrentIndex] = useState<number>(persisted?.currentIndex ?? 0)
  const [error, setError] = useState<string | null>(persisted?.error ?? null)
  const [errorVariant, setErrorVariant] = useState<'generic' | 'location'>(persisted?.errorVariant ?? 'generic')
  const [lastExclude, setLastExclude] = useState<string[] | undefined>(persisted?.lastExclude)
  // setHistory는 비동기라 같은 이벤트 핸들러 안에서 "초기화 후 바로 append" 같은 걸 하면
  // 직전 값을 못 읽는 stale closure 문제가 생긴다. ref로 항상 최신 배열을 동기적으로 들고 있는다.
  const historyRef = useRef<GeneratedItinerary[]>(history)

  const itinerary = history[currentIndex] ?? null

  // loading 화면은 새로고침 시 이어갈 수 없으므로(요청이 끊김) 저장하지 않는다.
  // 그 사이엔 직전에 저장된 result/error 상태가 그대로 유지된다.
  useEffect(() => {
    if (screen === 'result' || screen === 'error') {
      savePersisted({ screen, formData, history, currentIndex, error, errorVariant, lastExclude })
    }
  }, [screen, formData, history, currentIndex, error, errorVariant, lastExclude])

  // 현재 화면을 브라우저 히스토리 엔트리에 태깅해서, "다시 입력하기"로 input으로 넘어간 뒤
  // 브라우저 뒤로가기를 누르면 직전 결과 화면(및 데이터)으로 돌아올 수 있게 한다.
  // formData/history는 React state에 그대로 남아있으므로 popstate 시 화면만 되돌리면 된다.
  useEffect(() => {
    window.history.replaceState({ screen }, '')
  }, [])

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const state = e.state as { screen?: Screen } | null
      setScreen(state?.screen && state.screen !== 'loading' ? state.screen : 'input')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // pushHistory: input 화면에서 새로 제출한 경우에만 true로 넘겨 브라우저 히스토리에 새 엔트리를 쌓는다.
  // 그래야 결과/에러 화면에서 브라우저 뒤로가기를 누르면 항상 input 폼으로 돌아간다.
  // "다시 추천받기"/"다시 시도하기" 같은 재시도는 같은 엔트리를 replaceState로 갱신한다.
  //
  // resetHistory: 완전히 새로운 검색을 시작할 때(=처음 제출)만 true로 넘겨 추천 기록 목록을 비운다.
  // 재시도는 항상 false로, 기존 기록 뒤에 새 추천을 이어 붙인다.
  const runGeneration = async (
    data: TripFormData,
    excludePlaceNames: string[] | undefined,
    pushBrowserHistory: boolean,
    resetHistory: boolean
  ) => {
    setScreen('loading')
    setError(null)
    setLastExclude(excludePlaceNames)
    try {
      const result = await generateItinerary(data, excludePlaceNames)
      const base = resetHistory ? [] : historyRef.current
      historyRef.current = [...base, result]
      setHistory(historyRef.current)
      setCurrentIndex(historyRef.current.length - 1)
      setScreen('result')
      if (pushBrowserHistory) {
        window.history.pushState({ screen: 'result' }, '')
      } else {
        window.history.replaceState({ screen: 'result' }, '')
      }
    } catch (err) {
      if (err instanceof UnrecognizedLocationError) {
        setError(`여행지를 다시 확인해주세요: ${err.message}`)
        setErrorVariant('location')
      } else {
        setError(err instanceof Error ? err.message : '일정 생성에 실패했어요. 다시 시도해주세요.')
        setErrorVariant('generic')
      }
      setScreen('error')
      if (pushBrowserHistory) {
        window.history.pushState({ screen: 'error' }, '')
      } else {
        window.history.replaceState({ screen: 'error' }, '')
      }
    }
  }

  const handleSubmit = (data: TripFormData) => {
    setFormData(data)
    runGeneration(data, undefined, true, true)
  }

  const handleRetry = () => {
    if (!formData || history.length === 0) return
    // 이번 세션에서 이미 추천했던 장소는 전부 제외해서 재추천이 겹치지 않게 한다.
    const excludeNames = Array.from(
      new Set(history.flatMap(it => it.days.flatMap(d => d.places.map(p => p.name))))
    )
    runGeneration(formData, excludeNames, false, false)
  }

  const handleErrorRetry = () => {
    if (!formData) return
    runGeneration(formData, lastExclude, false, false)
  }

  const handleBack = () => {
    setScreen('input')
    setError(null)
    clearPersisted()
    window.history.pushState({ screen: 'input' }, '')
  }

  const handleSelectHistory = (index: number) => {
    setCurrentIndex(index)
  }

  return (
    <div className="min-h-screen" style={{ background: '#faf8f4' }}>
      {screen === 'input' && <InputScreen onSubmit={handleSubmit} />}
      {screen === 'loading' && <LoadingScreen formData={formData} />}
      {screen === 'result' && itinerary && (
        <ResultScreen
          formData={formData}
          itinerary={itinerary}
          historyCount={history.length}
          currentIndex={currentIndex}
          onSelectHistory={handleSelectHistory}
          onRetry={handleRetry}
          onBack={handleBack}
        />
      )}
      {screen === 'error' && (
        <ErrorScreen message={error} variant={errorVariant} onRetry={handleErrorRetry} onBack={handleBack} />
      )}
    </div>
  )
}
