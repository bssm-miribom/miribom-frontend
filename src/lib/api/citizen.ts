import { request } from './client';
import type { Health, Notice, PlaceForecast, PlaceSearchResult, PlaceTimeSlots } from './types';

export function getHealth() {
  return request<Health>('/health');
}

export type Coords = { lat: number; lon: number };

// C0·C1 장소 검색. q가 비면 전체. 내 위치를 주면 가까운 순으로 받는다
export function searchPlaces(q: string, coords?: Coords) {
  return request<PlaceSearchResult[]>('/places/search', { query: { q, lat: coords?.lat, lon: coords?.lon } });
}

// C2 3일 혼잡 안내
export function getPlaceForecast(id: string) {
  return request<PlaceForecast>(`/places/${encodeURIComponent(id)}/forecast`);
}

// C2 내일 시간대별. available false면 카드를 숨긴다
export function getPlaceTimeSlots(id: string) {
  return request<PlaceTimeSlots>(`/places/${encodeURIComponent(id)}/forecast/timeslots`);
}

export function getNotices() {
  return request<Notice[]>('/notices');
}
