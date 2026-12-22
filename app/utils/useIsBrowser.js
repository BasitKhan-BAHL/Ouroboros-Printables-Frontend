import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/**
 * False while the server renders, and on the first client render that has to
 * match it. For pages that depend on something only the browser knows, such as
 * the saved cart.
 */
export function useIsBrowser() {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}
