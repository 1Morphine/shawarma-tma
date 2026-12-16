import { useCallback, useEffect, useRef, useState } from 'react';

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

export interface UsePollingOptions<T> {
  /** Интервал фонового опроса в мс или функция от текущих данных. Если не передан — опрос выключен. */
  intervalMs?: number | null | ((data: T | null) => number | null);
}

export interface UsePollingResult<T> {
  data: T | null;
  loading: boolean;
  error: string;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
  reload: () => void;
}

/**
 * Загружает данные и при наличии `intervalMs` обновляет их в фоне.
 * Пропускает запросы при скрытой вкладке и сразу обновляет при возвращении.
 */
export function usePolling<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  options: UsePollingOptions<T> = {},
): UsePollingResult<T> {
  const { intervalMs = null } = options;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const resolvedIntervalMs =
    typeof intervalMs === 'function' ? intervalMs(data) : intervalMs;

  const fetcherRef = useRef(fetcher);
  const hasDataRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  useEffect(() => {
    hasDataRef.current = data !== null;
  }, [data]);

  const reload = useCallback(() => {
    if (!hasDataRef.current) {
      setLoading(true);
    }
    setError('');
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const currentRequestId = ++requestIdRef.current;

    fetcher(controller.signal)
      .then((result) => {
        if (!alive || currentRequestId !== requestIdRef.current) return;
        setData(result);
        setError('');
      })
      .catch((err: unknown) => {
        if (!alive || currentRequestId !== requestIdRef.current || isAbortError(err)) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      })
      .finally(() => {
        if (alive && currentRequestId === requestIdRef.current) {
          setLoading(false);
        }
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [fetcher, reloadTick]);

  useEffect(() => {
    if (typeof resolvedIntervalMs !== 'number' || resolvedIntervalMs <= 0) {
      return;
    }

    let alive = true;
    let bgController: AbortController | null = null;

    const runBackgroundRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      bgController?.abort();
      const controller = new AbortController();
      bgController = controller;
      const currentRequestId = ++requestIdRef.current;

      fetcherRef.current(controller.signal)
        .then((result) => {
          if (!alive || currentRequestId !== requestIdRef.current) return;
          setData(result);
          setError('');
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (!alive || currentRequestId !== requestIdRef.current || isAbortError(err)) {
            return;
          }
          if (!hasDataRef.current) {
            setError(err instanceof Error ? err.message : 'Ошибка загрузки');
          }
        });
    };

    const timerId = window.setInterval(runBackgroundRefresh, resolvedIntervalMs);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runBackgroundRefresh();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      alive = false;
      bgController?.abort();
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [resolvedIntervalMs]);

  return { data, loading, error, setData, reload };
}
