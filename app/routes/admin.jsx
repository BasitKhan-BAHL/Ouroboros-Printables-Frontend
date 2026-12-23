import { useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router";
import { Link, NavLink } from "../navigation";
import logo from "../assets/logo.webp";
import Icon from "../components/admin/Icon";
import { CARD, PRIMARY, TextField } from "../components/admin/ui";
import { FormError } from "../components/form";
import { useAdminSession } from "../context/adminAuth";
import { PRIVATE_PAGE_HEADERS } from "../utils/cacheHeaders";

// Never cached by Vercel's CDN: see utils/cacheHeaders.js.
export const headers = () => PRIVATE_PAGE_HEADERS;

export function meta() {
  return [{ title: "Admin – Ouroboros Printables" }];
}

const PAGES = [
  { to: "/admin", icon: "overview", label: "Overview", end: true },
  { to: "/admin/categories", icon: "categories", label: "Categories" },
  { to: "/admin/products", icon: "products", label: "Products" },
  { to: "/admin/licenses", icon: "licenses", label: "Licenses" },
  { to: "/admin/settings", icon: "settings", label: "Settings" },
];

function SignIn({ onSignIn }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsBusy(true);
    try {
      await onSignIn(username === "admin" ? "support@ouroborosprintables.com" : username, password);
    } catch {
      setError("That username and password don't match an admin account.");
      setIsBusy(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-primary-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <img src={logo} alt="" className="mx-auto h-12 w-12 rounded-full object-cover" />
        <h1 className="mt-4 text-center font-primary text-title-section text-primary-900">Admin sign-in</h1>
        <form onSubmit={handleSubmit} className={`${CARD} mt-6 space-y-4 p-6`}>
          <TextField label="Username" required autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} />
          <TextField label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <FormError>{error}</FormError>
          <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full`}>{isBusy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="mt-5 text-center font-secondary text-detail">
          <Link to="/" className="text-primary-600 underline underline-offset-4 hover:text-primary-900">Back to the shop</Link>
        </p>
      </div>
    </main>
  );
}

const FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-900";
const SIDE_LINK = `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-secondary text-detail font-medium transition-colors ${FOCUS}`;
const QUIET = "text-primary-600 hover:bg-primary-100 hover:text-primary-900";

function Sidebar({ admin, onSignOut }) {
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-primary-200 bg-white lg:flex">
      <div className="flex items-center gap-3 px-6 py-5 font-primary">
        <img src={logo} alt="" className="h-9 w-9 rounded-full object-cover" />
        <p className="text-detail font-semibold text-primary-900">Ouroboros Printables</p>
      </div>
      <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {PAGES.map(({ to, icon, label, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `${SIDE_LINK} ${isActive ? "bg-primary-900 text-white" : QUIET}`}>
            <Icon name={icon} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-primary-200 p-3">
        <a href="/" target="_blank" rel="noreferrer" className={`${SIDE_LINK} ${QUIET}`}>
          <Icon name="external" />
          View shop
        </a>
        <button type="button" onClick={onSignOut} className={`${SIDE_LINK} ${QUIET}`}>
          <Icon name="signOut" />
          Sign out
        </button>
        <p className="truncate px-3 pt-2 font-secondary text-label font-normal text-primary-600">Signed in as {admin.name}</p>
      </div>
    </aside>
  );
}

/** Below lg: the same links in a bar at the top. */
function TopBar({ onSignOut }) {
  const button = `flex h-11 w-11 items-center justify-center rounded-lg ${QUIET} ${FOCUS}`;
  return (
    <header className="sticky top-0 z-10 border-b border-primary-200 bg-white lg:hidden">
      <div className="flex items-center gap-3 px-4 pt-2 sm:px-6">
        <img src={logo} alt="" className="h-8 w-8 rounded-full object-cover" />
        <p className="min-w-0 flex-1 truncate font-primary text-detail font-semibold text-primary-900">Ouroboros Printables</p>
        <a href="/" target="_blank" rel="noreferrer" aria-label="View shop" title="View shop" className={button}><Icon name="external" /></a>
        <button type="button" onClick={onSignOut} aria-label="Sign out" title="Sign out" className={button}><Icon name="signOut" /></button>
      </div>
      <nav aria-label="Admin" className="grid grid-cols-5 px-1 sm:px-3">
        {PAGES.map(({ to, icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 border-b-2 pt-2 pb-2 font-secondary text-[0.6875rem]/4 font-medium sm:flex-row sm:justify-center sm:gap-2 sm:text-detail ${FOCUS} ${isActive ? "border-primary-900 text-primary-900" : "border-transparent text-primary-600"}`
            }
          >
            <Icon name={icon} />
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

/** A short confirmation in the corner, gone after a few seconds. */
function Notice({ notice, onDone }) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDone, 4000);
    return () => clearTimeout(timer);
  }, [notice, onDone]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-20 flex justify-center sm:inset-x-auto sm:right-6">
      {notice && (
        <p className="flex items-center gap-2 rounded-lg bg-primary-900 px-4 py-3 font-secondary text-detail font-medium text-white shadow-lg">
          <Icon name="check" size={16} className="text-green-400" />
          {notice.text}
        </p>
      )}
    </div>
  );
}

export default function AdminLayout() {
  // While the saved sign-in is being checked, show the loading screen rather
  // than flashing the login form.
  const { admin, login, logout, isInitializing } = useAdminSession();
  const [notice, setNotice] = useState(null);
  const notify = useCallback((text) => setNotice({ text }), []);
  const clearNotice = useCallback(() => setNotice(null), []);

  if (isInitializing) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center bg-primary-50 font-secondary text-detail text-primary-600">
        Opening the admin…
      </div>
    );
  }
  if (!admin) return <SignIn onSignIn={login} />;

  return (
    <div className="min-h-dvh bg-primary-50 lg:pl-64">
      <Sidebar admin={admin} onSignOut={logout} />
      <TopBar onSignOut={logout} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <Outlet context={{ notify }} />
      </main>
      <Notice notice={notice} onDone={clearNotice} />
    </div>
  );
}
