import { useSyncExternalStore } from 'react';

// 관리자 즐겨찾기 장소. 웹은 localStorage, 앱은 저장소가 없어 실행 중에만 기억한다
export type Favorite = { id: string; name: string };

const KEY = 'miribom.favorites';
let list: Favorite[] = load();
const listeners = new Set<() => void>();

function load(): Favorite[] {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '[]') as Favorite[];
  } catch {
    return [];
  }
}

function save(next: Favorite[]) {
  list = next;
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

export function toggleFavorite(f: Favorite) {
  save(list.some((x) => x.id === f.id) ? list.filter((x) => x.id !== f.id) : [...list, f]);
}

export function useFavorites() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => list,
    () => list,
  );
}
