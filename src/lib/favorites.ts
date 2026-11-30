import { useSyncExternalStore } from 'react';

import { getSession, useSession } from '@/lib/session';

// 관리자 즐겨찾기 장소. 계정(아이디)별로 따로 저장한다.
// 웹은 localStorage, 앱은 저장소가 없어 실행 중에만 기억한다
export type Favorite = { id: string; name: string };

const KEY = 'miribom.favorites.v2';
let all: Record<string, Favorite[]> = load();
const EMPTY: Favorite[] = [];
const listeners = new Set<() => void>();

function load(): Record<string, Favorite[]> {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') as Record<string, Favorite[]>;
  } catch {
    return {};
  }
}

function save(next: Record<string, Favorite[]>) {
  all = next;
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

export function toggleFavorite(f: Favorite) {
  const user = getSession()?.account.username;
  if (!user) return;
  const mine = all[user] ?? EMPTY;
  save({ ...all, [user]: mine.some((x) => x.id === f.id) ? mine.filter((x) => x.id !== f.id) : [...mine, f] });
}

export function useFavorites() {
  const user = useSession()?.account.username;
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (user ? (all[user] ?? EMPTY) : EMPTY),
    () => EMPTY,
  );
}
