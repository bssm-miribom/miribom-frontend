import { request } from './client';
import type { Health, Notice, PlaceForecast, PlaceSearchResult, PlaceTimeSlots } from './types';

export function getHealth() {
  return request<Health>('/health');
}

export type Coords = { lat: number; lon: number };

// 시연용 보기: replay_day(과거 날짜 재현) 또는 scenario(가상 시나리오, 실제 데이터 아님). 둘 다 없으면 오늘 예보
export type ViewQuery = { replay_day?: string; scenario?: string };

// C0·C1 장소 검색. q가 비면 전체. 내 위치를 주면 가까운 순으로 받는다
export function searchPlaces(q: string, coords?: Coords, view: ViewQuery = {}) {
  return request<PlaceSearchResult[]>('/places/search', { query: { q, lat: coords?.lat, lon: coords?.lon, ...view } });
}

// C2 3일 혼잡 안내
export function getPlaceForecast(id: string, view: ViewQuery = {}) {
  return request<PlaceForecast>(`/places/${encodeURIComponent(id)}/forecast`, { query: { ...view } });
}

// C2 내일 시간대별. available false면 카드를 숨긴다
export function getPlaceTimeSlots(id: string, view: ViewQuery = {}) {
  return request<PlaceTimeSlots>(`/places/${encodeURIComponent(id)}/forecast/timeslots`, { query: { ...view } });
}

export function getNotices() {
  return request<Notice[]>('/notices');
}
