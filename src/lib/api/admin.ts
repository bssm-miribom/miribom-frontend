import { request } from './client';
import type {
  AlertCriteria,
  Alias,
  AliasRequest,
  BottleneckRequest,
  Checklist,
  Contact,
  Notification,
  PlaceCreateRequest,
  PlacePatchRequest,
  VisitorRequest,
  Dashboard,
  JudgeQuery,
  Notice,
  NoticeRequest,
  PlaceDetail,
  PlaceWithAliases,
  ReplayRequest,
  Run,
  ResponseRequest,
  ResponseTarget,
  ResponseResult,
  ScenarioRequest,
} from './types';

// A2 대시보드. 기본은 최근 운영 판정, judge_day·replay로 재현 결과 조회
export function getDashboard(query: JudgeQuery = {}) {
  return request<Dashboard>('/admin/dashboard', { auth: true, query });
}

// A3 장소 상세
export function getPlaceDetail(id: string, query: JudgeQuery = {}) {
  return request<PlaceDetail>(`/admin/places/${encodeURIComponent(id)}`, { auth: true, query });
}

// 경보 기준(1㎡당 5명)과 단계별 대책
export function getAlertCriteria() {
  return request<AlertCriteria>('/admin/alert-criteria', { auth: true });
}

// 별칭 등록 때 고를 장소 목록 (관할 안만)
export function getAdminPlaces() {
  return request<PlaceWithAliases[]>('/admin/places', { auth: true });
}

// 별칭 (부산시만). 중복이면 409
export function getAliases() {
  return request<Alias[]>('/admin/aliases', { auth: true });
}

export function createAlias(body: AliasRequest) {
  return request<Alias>('/admin/aliases', { method: 'POST', auth: true, body });
}

export function deleteAlias(id: number) {
  return request<void>(`/admin/aliases/${id}`, { method: 'DELETE', auth: true });
}

// A4 과거 사례 재현 (부산시만). 몇십 초 걸릴 수 있음
export function runReplay(body: ReplayRequest) {
  return request<Dashboard>('/admin/replay', { method: 'POST', auth: true, body });
}

// 가상 시나리오 (부산시만, 실제 데이터 아님). 기본값: 2026-09-21 북항 검색 1배 + '검색 증가 = 방문 증가' 가정
export function runScenario(body: ScenarioRequest = {}) {
  return request<Dashboard>('/admin/scenario', { method: 'POST', auth: true, body });
}

// 오늘 판정 바로 실행 (부산시만)
export function runToday() {
  return request<Dashboard>('/admin/run', { method: 'POST', auth: true });
}

// 공지 (부산시만)
export function createNotice(body: NoticeRequest) {
  return request<Notice>('/admin/notices', { method: 'POST', auth: true, body });
}

export function deleteNotice(id: number) {
  return request<void>(`/admin/notices/${id}`, { method: 'DELETE', auth: true });
}

// A3+ 조치 요청 (부산시만). 대응 수준을 정하고 기관에 알림을 보낸다
export function putResponse(placeId: string, body: ResponseRequest) {
  return request<ResponseResult>(`/admin/places/${encodeURIComponent(placeId)}/response`, { method: 'PUT', auth: true, body });
}

// 조치 요청을 보낼 수 있는 기관 목록 (부산시만). org 값을 request_to에 넣는다
export function getResponseTargets(placeId: string) {
  return request<ResponseTarget[]>(`/admin/places/${encodeURIComponent(placeId)}/response-targets`, { auth: true });
}

// 최근 판정 실행 기록 (부산시만). 재현 기록은 trigger가 replay
export function getRuns(limit = 20) {
  return request<Run[]>('/admin/runs', { auth: true, query: { limit } });
}

// 대응 점검표와 항목 체크 (관할 기관만 체크 가능)
export function getChecklists(placeId: string, judgeDay: string) {
  return request<Checklist[]>('/admin/checklists', { auth: true, query: { place_id: placeId, judge_day: judgeDay } });
}

export function setChecklistItem(checklistId: number, itemId: string, done: boolean) {
  return request<Checklist>(`/admin/checklists/${checklistId}/items/${encodeURIComponent(itemId)}`, { method: 'PATCH', auth: true, body: { done } });
}

// 보낸 알림 기록
export function getNotifications(query: { judge_day?: string; place_id?: string } = {}) {
  return request<Notification[]>('/admin/notifications', { auth: true, query });
}

// A-08 병목 구간 지정 (부산시만)
export function putBottleneck(placeId: string, body: BottleneckRequest) {
  return request<unknown>(`/admin/places/${encodeURIComponent(placeId)}/bottleneck`, { method: 'PUT', auth: true, body });
}

// 새 장소 추가 (부산시만). 중복이면 409
export function createPlace(body: PlaceCreateRequest) {
  return request<unknown>('/admin/places', { method: 'POST', auth: true, body });
}

// 장소 수정 (부산시만). 이름이 겹치면 409
export function patchPlace(placeId: string, body: PlacePatchRequest) {
  return request<unknown>(`/admin/places/${encodeURIComponent(placeId)}`, { method: 'PATCH', auth: true, body });
}

// 실측 방문객 회신 입력. 재학습 자료로만 쓰고 그날 판정에는 넣지 않는다. 장소 상세에는 판정일 전날까지만 보인다
export function addVisitors(placeId: string, body: VisitorRequest) {
  return request<unknown>(`/admin/places/${encodeURIComponent(placeId)}/visitors`, { method: 'POST', auth: true, body });
}

// 기관별 받는 곳 (부산시만). org는 기관 계정 아이디
export function getContacts() {
  return request<Contact[]>('/admin/contacts', { auth: true });
}

export function setContact(org: string, body: Pick<Contact, 'channel' | 'to'>) {
  return request<Contact>(`/admin/contacts/${encodeURIComponent(org)}`, { method: 'PUT', auth: true, body });
}
