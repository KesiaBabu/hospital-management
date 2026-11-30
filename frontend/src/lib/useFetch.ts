'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';

/** GET a JSON endpoint. Pass `null` as the path to skip the request. */
export function useFetch<T>(path: string | null, query?: Record<string, string | number | null | undefined>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(path !== null);
  const queryKey = JSON.stringify(query ?? {});

  const load = useCallback(async () => {
    if (path === null) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setData(await api<T>(path, { query: JSON.parse(queryKey) }));
      setError(null);
    } catch (e) {
      setData(null);
      setError(e instanceof ApiError ? e : new ApiError(0, 'Something went wrong.'));
    } finally {
      setLoading(false);
    }
  }, [path, queryKey]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}
