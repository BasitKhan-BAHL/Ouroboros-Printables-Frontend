import { getAdminToken } from "./context/adminAuth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ─── Shared cache for public catalogue data ──────────────────────────────────
// Categories, products, settings and licenses change only when an admin edits
// them, but every page used to fetch them again. Each API call costs about half
// a second on the live servers, so responses are kept for a few minutes:
//   - in memory, so moving between pages doesn't refetch them
//   - in sessionStorage, so reloading a page shows them at once
// Concurrent requests for the same data share one fetch. The admin helpers
// further down clear the matching entries after every change, and admin pages
// load with { fresh: true } so they always show the current data. With
// { staleOk: true } an older response is fine too: used to show a page at once,
// which then checks for changes (see utils/pageData.js).
const CACHE_TTL_MS = 5 * 60 * 1000;
const SESSION_PREFIX = "catalog-cache:";
const memoryCache = new Map();
const inFlight = new Map();
const isBrowser = () => typeof window !== "undefined";

function readSession(key) {
  try {
    const raw = window.sessionStorage.getItem(SESSION_PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSession(key, entry) {
  try {
    window.sessionStorage.setItem(SESSION_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Storage full or blocked: the in-memory cache still works.
  }
}

// A cached response, or null. Only a recent one, unless an older one is fine.
function peek(key, { staleOk = false } = {}) {
  if (!isBrowser()) return null;
  const hit = memoryCache.get(key) || readSession(key);
  if (!hit) return null;
  memoryCache.set(key, hit);
  return staleOk || Date.now() - hit.at < CACHE_TTL_MS ? hit.data : null;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error(`Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

async function cachedGet(key, url, { fresh = false, staleOk = false } = {}) {
  if (!fresh) {
    const cached = peek(key, { staleOk });
    if (cached !== null) return cached;
  }
  // Requests made while one is loading share it. clearCatalogCache() detaches
  // a loading request, so anything asked for after a change loads again.
  if (inFlight.has(key)) return inFlight.get(key);

  const request = fetchJson(url).then((data) => {
    // Cache only in the browser (the server renders pages for every visitor)
    // and only if no change was made while this was loading.
    if (isBrowser() && inFlight.get(key) === request) {
      const entry = { at: Date.now(), data };
      memoryCache.set(key, entry);
      writeSession(key, entry);
    }
    return data;
  });
  inFlight.set(key, request);
  const done = () => {
    if (inFlight.get(key) === request) inFlight.delete(key);
  };
  request.then(done, done);
  return request;
}

/** Forgets cached responses whose key starts with `prefix` (all if empty). */
export function clearCatalogCache(prefix = "") {
  for (const map of [memoryCache, inFlight]) {
    for (const key of [...map.keys()]) {
      if (key.startsWith(prefix)) map.delete(key);
    }
  }
  if (!isBrowser()) return;
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(SESSION_PREFIX + prefix)) window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

export async function getCategories(options = {}) {
  const { search, ...cacheOptions } = typeof options === "string" ? { search: options } : options;
  if (search) {
    const url = new URL(`${API_URL}/categories`);
    url.searchParams.append("search", search);
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch categories");
    return (await res.json()).categories;
  }
  try {
    return (await cachedGet("categories", `${API_URL}/categories`, cacheOptions)).categories;
  } catch {
    throw new Error("Failed to fetch categories");
  }
}

export async function getSettings({ fresh = false } = {}) {
  try {
    return await cachedGet("settings", `${API_URL}/settings`, { fresh });
  } catch {
    throw new Error("Failed to fetch settings");
  }
}

// One item. Usually already in the list; if not, it's new or doesn't exist.
async function getOne(id, list, kind, field) {
  const listed = list.find((item) => item._id === id);
  if (listed) return listed;
  try {
    return (await cachedGet(`${kind}/${id}`, `${API_URL}/${kind}/${encodeURIComponent(id)}`))[field];
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export async function getCategory(slug, options) {
  const categories = await getCategories(options);
  try {
    return await getOne(slug, categories, "categories", "category");
  } catch {
    throw new Error("Failed to fetch category");
  }
}

// All products are fetched as one list, a few hundred bytes each. It answers for
// every category, product and cart page, so they don't each ask the server.
export async function getProducts(options = {}) {
  const { categoryId, search, ...cacheOptions } = typeof options === "string" ? { categoryId: options } : options;
  if (search) {
    const url = new URL(`${API_URL}/products`);
    if (categoryId) url.searchParams.append("category", categoryId);
    url.searchParams.append("search", search);
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch products");
    return (await res.json()).products;
  }
  try {
    const { products } = await cachedGet("products", `${API_URL}/products`, cacheOptions);
    return categoryId ? products.filter((product) => product.categoryId === categoryId) : products;
  } catch {
    throw new Error("Failed to fetch products");
  }
}

export async function getProduct(productId, options) {
  const products = await getProducts(options);
  try {
    return await getOne(productId, products, "products", "product");
  } catch {
    throw new Error("Failed to fetch product");
  }
}

export function formatPrice(value, symbol = "€") {
  if (typeof value !== 'number') return `${symbol}0.00`;
  return `${symbol}${value.toFixed(2)}`;
}

// ─── ADMIN API HELPERS ────────────────────────────────────────────────────────

function getAuthHeaders() {
  const token = getAdminToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function createCategory(payload) {
  const res = await fetch(`${API_URL}/categories`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("categories");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to create category");
  return data;
}

export async function updateCategory(slug, payload) {
  const res = await fetch(`${API_URL}/categories/${slug}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("categories");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to update category");
  return data;
}

export async function deleteCategory(slug) {
  const res = await fetch(`${API_URL}/categories/${slug}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  clearCatalogCache("categories");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to delete category");
  return data;
}

export async function createProduct(payload) {
  const res = await fetch(`${API_URL}/products`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("products");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to create product");
  return data;
}

export async function updateProduct(id, payload) {
  const res = await fetch(`${API_URL}/products/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("products");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to update product");
  return data;
}

export async function deleteProduct(id) {
  const res = await fetch(`${API_URL}/products/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  clearCatalogCache("products");
  if (!res.ok) throw new Error("Failed to delete product");
  return res.json();
}

export async function getStats() {
  const res = await fetch(`${API_URL}/stats`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function getLicenses(options) {
  try {
    return await cachedGet("licenses", `${API_URL}/licenses`, options);
  } catch {
    throw new Error("Failed to fetch licenses");
  }
}

export async function updateSettings(payload) {
  const res = await fetch(`${API_URL}/settings`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("settings");
  if (!res.ok) throw new Error("Failed to update settings");
  return res.json();
}

export async function createLicense(payload) {
  const res = await fetch(`${API_URL}/licenses`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("licenses");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to create license");
  return data;
}

export async function updateLicense(id, payload) {
  const res = await fetch(`${API_URL}/licenses/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  clearCatalogCache("licenses");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Failed to update license");
  return data;
}

export async function deleteLicense(id) {
  const res = await fetch(`${API_URL}/licenses/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  clearCatalogCache("licenses");
  if (!res.ok) throw new Error("Failed to delete license");
  return res.json();
}
