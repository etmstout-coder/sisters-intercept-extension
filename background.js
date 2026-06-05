if (chrome.storage.session?.setAccessLevel) {
  chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }).catch(() => {});
}

const API_URL = 'https://www.sisters.delivery/api/intercept/search';
const CACHE_TTL_MS = 60 * 60 * 1000;

function normalizeQuery(query) {
  return String(query || '').trim().replace(/\s+/g, ' ').slice(0, 120);
}

function cacheKey(query) {
  return `search:${normalizeQuery(query).toLowerCase()}`;
}

async function getCachedResult(key) {
  const cached = await chrome.storage.session.get(key);
  const entry = cached[key];
  if (!entry || typeof entry.expiresAt !== 'number') return null;
  if (entry.expiresAt <= Date.now()) {
    await chrome.storage.session.remove(key);
    return null;
  }
  return entry.payload || null;
}

async function setCachedResult(key, payload) {
  await chrome.storage.session.set({
    [key]: {
      payload,
      expiresAt: Date.now() + CACHE_TTL_MS,
    },
  });
}

async function searchSisters(query) {
  const normalized = normalizeQuery(query);
  if (!normalized) return { query: normalized, matches: [], total: 0 };

  const key = cacheKey(normalized);
  const cached = await getCachedResult(key);
  if (cached) return cached;

  const url = new URL(API_URL);
  url.searchParams.set('q', normalized);

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Sister's search failed: ${response.status}`);
  }

  const payload = await response.json();
  const safePayload = {
    query: payload.query || normalized,
    matches: Array.isArray(payload.matches) ? payload.matches : [],
    total: Number(payload.total || 0),
  };

  await setCachedResult(key, safePayload);
  return safePayload;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.action !== 'search') return false;

  searchSisters(message.query)
    .then((payload) => sendResponse({ ok: true, payload }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});
