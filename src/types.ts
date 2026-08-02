export interface AccommodationInfo {
  name: string
  location: string
  checkIn: string
  checkOut: string
}

export interface TransportInfo {
  type: string
  departure: string
  arrival: string
}

export type TravelCompanion = 'couple' | 'friends' | 'family' | 'solo' | 'colleagues'
export type TransportStatus = 'none' | 'transport' | 'accommodation' | 'both'
export type BudgetType = 'total' | 'per-person'
export type Interest = 'food' | 'nature' | 'photo' | 'activity' | 'healing' | 'shopping'

export interface TripFormData {
  departureRegion: string
  destination: string
  startDate: string
  endDate: string
  companion: TravelCompanion
  headcount: number
  budgetType: BudgetType
  budget: string
  interests: Interest[]
  transportStatus: TransportStatus
  accommodation: AccommodationInfo
  transport: TransportInfo
  // 사용자가 반드시 일정에 포함되길 원하는 장소 (선택 입력, 응답에선 confirmed: true로 표시됨)
  mustVisitPlaces: string[]
}
