/**
 * api.js — single entry point for all data access.
 *
 * Routes every request to either the in-browser demo store or a live
 * backend, based on the configuration chosen in the Cloud Setup wizard.
 */
import { loadCloudConfig } from './cloudConfig';
import { handle as demoHandle } from './demoStore';

function liveBase(baseUrl) {
  if (baseUrl) return baseUrl.replace(/\/+$/, '');
  if (typeof window !== 'undefined') return window.location.origin;
  return '';
}

/**
 * @param {string} path    API path without the /api prefix, e.g. '/jobs/4'
 * @param {object} opts    { method, body, auth } — auth is the enrollment no
 * @returns {Promise<{ok:boolean, status:number, data:object}>}
 */
export async function apiFetch(path, { method = 'GET', body, auth } = {}) {
  const cfg = loadCloudConfig();

  if (!cfg || cfg.mode === 'demo') {
    return demoHandle(path, { method, body, auth });
  }

  const base = liveBase(cfg.baseUrl);
  const headers = { 'Content-Type': 'application/json' };
  if (auth) headers['x-enrollment-no'] = auth;

  let res;
  try {
    res = await fetch(base + '/api' + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    window.dispatchEvent(new CustomEvent('amity:api-unreachable'));
    throw new Error('Cannot reach the API. Open Cloud Setup (☁ in the navbar) to reconfigure.');
  }

  let data = {};
  try { data = await res.json(); } catch { /* non-JSON response */ }
  return { ok: res.ok, status: res.status, data };
}

export default apiFetch;
