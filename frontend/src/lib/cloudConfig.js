/**
 * cloudConfig.js — runtime cloud/deployment configuration.
 *
 * Persisted in localStorage so a deployed build can be pointed at any
 * backend without rebuilding. Shape:
 *   { mode: 'live', baseUrl: '' | 'https://api.example.com', label }
 *   { mode: 'demo' }
 */
const KEY = 'amity_cloud_config_v1';

export function loadCloudConfig() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const cfg = JSON.parse(raw);
    return cfg && (cfg.mode === 'demo' || cfg.mode === 'live') ? cfg : null;
  } catch {
    return null;
  }
}

export function saveCloudConfig(cfg) {
  localStorage.setItem(KEY, JSON.stringify(cfg));
}

export function clearCloudConfig() {
  localStorage.removeItem(KEY);
}

/** Turn whatever the user typed into a clean https://… origin (no trailing slash). */
export function normalizeBaseUrl(input) {
  let v = (input || '').trim().replace(/\/+$/, '');
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) {
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(v)) v = 'http://' + v;
    else v = 'https://' + v;
  }
  try {
    const u = new URL(v);
    if (!u.hostname) throw new Error('no host');
    return u.origin;
  } catch {
    throw new Error('That does not look like a valid URL or hostname.');
  }
}

function fetchWithTimeout(url, ms = 7000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

/**
 * Verify a backend really speaks Amity WorkGraph API.
 * baseUrl '' means "this deployment" (same origin).
 * Returns { ok, info } or { ok:false, error }.
 */
export async function testBackend(baseUrl) {
  const base = baseUrl ? baseUrl.replace(/\/+$/, '') : '';
  const candidates = [`${base}/api/health`, `${base}/health`];
  let lastError = 'No response from the API.';

  for (const url of candidates) {
    try {
      const res = await fetchWithTimeout(url);
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.status === 'ok' || data.service)) {
        return { ok: true, info: data };
      }
      lastError = res.ok
        ? 'The endpoint responded but is not an Amity WorkGraph API.'
        : `The API answered with HTTP ${res.status}.`;
    } catch (err) {
      lastError =
        err && err.name === 'AbortError'
          ? 'The API took too long to respond (7s).'
          : 'Could not reach the API — check the URL, that it is running, and that CORS is enabled.';
    }
  }
  return { ok: false, error: lastError };
}
