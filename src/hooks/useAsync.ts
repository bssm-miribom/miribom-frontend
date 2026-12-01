import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

type Settled<T> = { key: string; nonce: number; result: Exclude<AsyncState<T>, { status: 'loading' }> };

// 가져오는 중 · 오류 · 성공 세 상태를 한 곳에서. key가 바뀌거나 다시 시도하면 다시 가져오고, 오래된 응답은 버린다
export function useAsync<T>(load: () => Promise<T>, key: string) {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [nonce, setNonce] = useState(0);
  const latest = useRef(load);

  useEffect(() => {
    latest.current = load;
  });

  useEffect(() => {
    let stale = false;
    latest.current().then(
      (data) => !stale && setSettled({ key, nonce, result: { status: 'ready', data } }),
      (e: unknown) =>
        !stale &&
        setSettled({
          key,
          nonce,
          result: { status: 'error', message: e instanceof Error ? e.message : '잠시 후 다시 시도' },
        }),
    );
    return () => {
      stale = true;
    };
  }, [key, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  // 결과가 지금 key·시도 번호의 것이 아니면 아직 가져오는 중
  const state: AsyncState<T> =
    settled && settled.key === key && settled.nonce === nonce ? settled.result : { status: 'loading' };
  return { state, reload };
}
