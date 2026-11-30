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

/** "2026-09-21T07:00:00+09:00" → "09.21 07:00" (항상 한국 시간으로 바꿔 보여 준다. 서버가 UTC로 줘도 맞다) */
export function judgeTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
  const v = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${v('month')}.${v('day')} ${v('hour') === '24' ? '00' : v('hour')}:${v('minute')}`;
}

export function formatDistance(meters: number) {
  return meters < 1000 ? `${Math.round(meters / 10) * 10}m` : `${(meters / 1000).toFixed(1)}km`;
}
