// ─── Page caching on Vercel ───────────────────────────────────────────────────
// Pages are rendered on Vercel's servers in the US. Their HTML is the same for
// every visitor (products, prices, the cart and sign-in are all loaded in the
// browser), so Vercel's CDN may keep a copy near the visitor and serve it
// straight away. `s-maxage` applies only to Vercel's CDN; browsers still check
// for a new page every time (`max-age=0`). Each deploy gets a fresh cache, so a
// new release shows at once.
export const PUBLIC_PAGE_HEADERS = {
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
};

// For pages tied to one visitor (sign-in, which receives the Google sign-in
// token in its URL, checkout, receipts, the profile and the admin panel).
export const PRIVATE_PAGE_HEADERS = { "Cache-Control": "private, no-store" };
