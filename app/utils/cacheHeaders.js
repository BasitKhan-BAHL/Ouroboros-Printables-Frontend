// ─── Page caching on Vercel ───────────────────────────────────────────────────
// Pages are rendered on Vercel's servers in the US. Their HTML is the same for
// every visitor (the cart and sign-in are loaded in the browser), so Vercel's
// CDN keeps a copy near the visitor and serves it straight away. After a minute
// a visit still gets that copy at once, and Vercel fetches a new one behind it.
// Products and prices in an older copy are corrected in the browser: see
// pageData.js. `s-maxage` applies only to Vercel's CDN; browsers still check for
// a new page every time (`max-age=0`). Each deploy gets a fresh cache, so a new
// release shows at once.
export const PUBLIC_PAGE_HEADERS = {
  "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400",
};

// For a page whose data couldn't be loaded in time: replaced as soon as possible.
export const INCOMPLETE_PAGE_HEADERS = {
  "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=86400",
};

// For pages tied to one visitor (sign-in, which receives the Google sign-in
// token in its URL, checkout, receipts, the profile and the admin panel).
export const PRIVATE_PAGE_HEADERS = { "Cache-Control": "private, no-store" };

const PRIVATE_PAGES = /^\/(account|checkout|receipt|profile|admin)(\/|$)/;
export const isPrivatePage = (pathname) => PRIVATE_PAGES.test(pathname);

/** `headers` for pages with a loader: a loader's own headers win over the default. */
export function pageHeaders({ loaderHeaders, parentHeaders }) {
  const own = [loaderHeaders, parentHeaders].find((headers) => headers?.has("Cache-Control"));
  return own ? { "Cache-Control": own.get("Cache-Control") } : PUBLIC_PAGE_HEADERS;
}
