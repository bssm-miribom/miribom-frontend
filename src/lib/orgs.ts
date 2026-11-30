// 조치 요청을 받을 기관. 백엔드에 기관 목록 API가 아직 없어서 시연 계정 코드만 둔다 (API.md PUT /response 예시와 같은 코드).
// 목록 API가 생기면 이 파일을 지우고 응답으로 바꾼다.
export type Org = { code: string; label: string; district: string };

const ORGS: Org[] = [
  { code: 'donggu', label: '동구청', district: '동구' },
  { code: 'police_dong', label: '관할 경찰서', district: '동구' },
];

export function orgsForDistrict(district: string) {
  return ORGS.filter((o) => o.district === district);
}
