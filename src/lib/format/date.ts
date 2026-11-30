// 날짜 이름은 판정일 기준 내일·모레·글피 (API가 판정일 다음 날부터 3일을 준다)
const DAY_NAMES = ['내일', '모레', '글피'] as const;

export function dayName(index: number) {
  return DAY_NAMES[index] ?? '';
}

/** "2026-09-21" → "9월 21일" */
export function monthDay(date: string) {
  const [, m, d] = date.split('-');
  return `${Number(m)}월 ${Number(d)}일`;
}

/** "2026-09-21T07:00:00+09:00" → "09.21 07:00" (문자열 그대로 자른다. 기기 시간대 영향 없음) */
export function judgeTime(iso: string) {
  const m = iso.match(/^\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? `${m[1]}.${m[2]} ${m[3]}:${m[4]}` : '';
}

export function formatDistance(meters: number) {
  return meters < 1000 ? `${Math.round(meters / 10) * 10}m` : `${(meters / 1000).toFixed(1)}km`;
}
