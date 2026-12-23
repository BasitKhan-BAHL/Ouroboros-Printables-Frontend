import { useEffect, useState } from "react";
import { data, useLoaderData } from "react-router";
import { INCOMPLETE_PAGE_HEADERS } from "./cacheHeaders";

// ─── Public data of a page (categories, products, licenses) ───────────────────
// A page describes what it needs in one function, `load`, used three times:
//   1. on the server (`loader`), so a page arrives with its content in it
//   2. in the browser when a link is followed (`clientLoader`), usually from
//      what catalog.js already has, so the next page is complete at once
//   3. once the page shows (`usePageData`), to correct anything out of date
// If the data takes too long, the page shows its placeholders until it's there.

const SERVER_WAIT_MS = 2500;
const BROWSER_WAIT_MS = 250;

/** The promise's value, or null if it fails or takes longer than `ms`. */
function within(ms, promise) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(resolve, ms, null);
  });
  return Promise.race([promise.catch(() => null), timeout]).finally(() => clearTimeout(timer));
}

/** For a route's `loader`. */
export async function loadOnServer(load) {
  const page = await within(SERVER_WAIT_MS, load());
  return page ? { page } : data({ page: null }, { headers: INCOMPLETE_PAGE_HEADERS });
}

/** For a route's `clientLoader`. */
export async function loadInBrowser(load) {
  return { page: await within(BROWSER_WAIT_MS, load()) };
}

/**
 * The page's data: { page, failed, retry }. `page` is null while it loads, and
 * after a failure.
 */
export function usePageData(load) {
  const loaded = useLoaderData();
  const [latest, setLatest] = useState({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    load().then(
      (page) => !ignore && setLatest({ loaded, page }),
      (err) => {
        console.error(err);
        if (!ignore) setLatest({ loaded, failed: true });
      }
    );
    return () => {
      ignore = true;
    };
    // `loaded` is new for every page that is opened, also for another product
    // or category on the same route.
  }, [loaded, attempt]);

  // Left over from the page before this one?
  const current = latest.loaded === loaded ? latest : {};
  const page = current.page ?? loaded?.page ?? null;
  const retry = () => {
    setLatest({});
    setAttempt((n) => n + 1);
  };
  return { page, failed: !page && !!current.failed, retry };
}
