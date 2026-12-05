import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Poll an async loader. Keeps the last good value (marked stale on failure) and never invents data.
 * @template T
 * @param {(opts:{signal:AbortSignal})=>Promise<T>} loader
 * @param {number} intervalMs
 * @param {any[]} deps
 */
export default function usePolling(loader, intervalMs = 2000, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true, updatedAt: null, failures: 0 });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const timer = useRef(null);
  const controller = useRef(null);

  const run = useCallback(async () => {
    controller.current?.abort();
    const ctl = new AbortController();
    controller.current = ctl;
    try {
      const data = await loaderRef.current({ signal: ctl.signal });
      if (ctl.signal.aborted) return;
      setState({ data, error: null, loading: false, updatedAt: Date.now(), failures: 0 });
    } catch (error) {
      if (error?.name === 'AbortError') return;
      setState((prev) => ({ ...prev, error, loading: false, failures: prev.failures + 1 }));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      await run();
      if (!cancelled && intervalMs > 0) timer.current = setTimeout(tick, intervalMs);
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
      controller.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, run, ...deps]);

  return { ...state, refresh: run };
}
