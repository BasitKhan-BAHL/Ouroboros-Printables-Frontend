import { useCallback } from "react";
import { Link as RouterLink, NavLink as RouterNavLink, useNavigate as useRouterNavigate } from "react-router";

// ─── Links and page changes ───────────────────────────────────────────────────
// The router's own, set up for this site. Use these instead of the ones from
// "react-router":
//   - the old page fades into the new one (see "Page changes" in app.css)
//   - pointing at a link, or touching it, already loads the code of its page

export const Link = (props) => <RouterLink viewTransition prefetch="intent" {...props} />;
export const NavLink = (props) => <RouterNavLink viewTransition prefetch="intent" {...props} />;

export function useNavigate() {
  const navigate = useRouterNavigate();
  // A number goes back or forward. The router then fades by itself, if the page
  // was opened that way.
  return useCallback(
    (to, options) => (typeof to === "number" ? navigate(to) : navigate(to, { viewTransition: true, ...options })),
    [navigate]
  );
}
