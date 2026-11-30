/**
 * Thin fetch wrapper for the Django REST API.
 *
 * All requests go to the same origin (/api/...). next.config.mjs proxies them to Django, so the
 * Django session cookie and CSRF protection behave exactly as in the original site.
 */
export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  level?: string;

  constructor(status: number, message: string, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.data = data;
    this.level = typeof data.level === 'string' ? data.level : undefined;
  }
}

type Json = Record<string, unknown> | unknown[];
interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  json?: Json;
  form?: FormData;
  query?: Record<string, string | number | null | undefined>;
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie.split('; ').find((c) => c.startsWith(name + '='));
  return hit ? decodeURIComponent(hit.split('=').slice(1).join('=')) : null;
}

async function csrfToken(): Promise<string> {
  let token = readCookie('csrftoken');
  if (!token) {
    await fetch('/api/auth/csrf/', { credentials: 'same-origin' });
    token = readCookie('csrftoken');
  }
  return token ?? '';
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;

  if (opts.form) body = opts.form;
  else if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  }
  if (method !== 'GET') headers['X-CSRFToken'] = await csrfToken();

  let url = '/api' + path;
  if (opts.query) {
    const qs = new URLSearchParams();
    Object.entries(opts.query).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') qs.set(k, String(v));
    });
    const s = qs.toString();
    if (s) url += (url.includes('?') ? '&' : '?') + s;
  }

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the Django backend running on port 8000?');
  }

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.();
    const detail =
      (typeof data.detail === 'string' && data.detail) ||
      (res.status >= 500 ? 'Something went wrong on the server. Please try again.' : `Request failed (${res.status})`);
    throw new ApiError(res.status, detail, data);
  }
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
