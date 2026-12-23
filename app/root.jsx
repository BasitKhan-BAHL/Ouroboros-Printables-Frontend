import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  PrefetchPageLinks,
  Scripts,
  ScrollRestoration,
} from "react-router";

import { NotificationBanner } from "./components/NotificationBanner";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { CartProvider } from "./context/cart";
import { AuthProvider, useAuth } from "./context/auth";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { SettingsProvider, useSettings } from "./context/settings";
import { getCategories, getLicenses, getProducts, getSettings } from "./catalog";
import { useNavigate } from "./navigation";
import { isPrivatePage, pageHeaders } from "./utils/cacheHeaders";
import { loadOnServer } from "./utils/pageData";
import "./app.css";

// Every page inherits this unless its route sets its own: see cacheHeaders.js.
export const headers = pageHeaders;

// The shop's settings (currency, banner) come with the page, so prices and the
// banner are right from the start. Private pages aren't kept by Vercel's CDN and
// would have to wait for them on every visit, so there the browser asks.
export async function loader({ request }) {
  if (isPrivatePage(new URL(request.url).pathname)) return { page: null };
  return loadOnServer(getSettings);
}

// Once is enough: SettingsProvider checks for changes.
export const shouldRevalidate = () => false;

// The API is on another domain. Opening the connection while the page loads
// saves the visitor a few hundred milliseconds on the first request.
const API_ORIGIN = (() => {
  try {
    return new URL(import.meta.env.VITE_API_URL || "http://localhost:5000/api").origin;
  } catch {
    return null;
  }
})();

export const links = () => [
  // Two connections: one for API requests (sent without cookies) and one for
  // images, which browsers load with cookies.
  ...(API_ORIGIN
    ? [
        { rel: "preconnect", href: API_ORIGIN, crossOrigin: "anonymous" },
        { rel: "preconnect", href: API_ORIGIN },
      ]
    : []),
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
  // Made from app/assets/logo.jpeg.
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/manifest.json" },
];

export function Layout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Ouroboros Printables",
    "url": "https://ouroborosprintables.com",
    "logo": "https://ouroborosprintables.com/logo-512.png",
    "description": "Premium digital escape rooms, coloring packs, and educational stationary.",
    "sameAs": [
      // Add social links here if any
    ]
  };

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#071326" />
        <meta name="author" content="Ouroboros Printables" />
        <meta name="robots" content="index, follow" />
        
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Ouroboros Printables" />
        
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

function ProfileGuard({ children }) {
  const { user, isProfileComplete, isInitializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // If user is logged in but profile is incomplete, and they are NOT on /account, redirect them
    if (!isInitializing && user && !isProfileComplete && location.pathname !== "/account") {
      navigate("/account");
    }
  }, [user, isProfileComplete, isInitializing, location.pathname, navigate]);

  return children;
}

/** Lemon Squeezy's payment window, only while the shop still sells through it. */
function LemonSqueezy() {
  const { settings, loading } = useSettings();
  const { pathname } = useLocation();
  const isUsed = !loading && settings.payment_provider !== "stripe";

  useEffect(() => {
    if (!isUsed) return;
    const script = document.createElement("script");
    script.src = "https://app.lemonsqueezy.com/js/lemon.js";
    script.async = true;
    script.onload = () => {
      if (window.createLemonSqueezy) {
        window.createLemonSqueezy();
      }
      if (window.LemonSqueezy) {
        window.LemonSqueezy.Setup({
          eventHandler: (event) => {
            if (event.event === "Checkout.Success") {
              console.log("Payment successful!");
              window.dispatchEvent(new CustomEvent("lemon-squeezy-success", { detail: event.data }));
            }
          }
        });
      }
    };
    document.body.appendChild(script);
    return () => script.remove();
  }, [isUsed]);

  // Re-initialize LemonSqueezy on route changes to ensure overlay links/logic are bound
  useEffect(() => {
    if (window.createLemonSqueezy) {
      window.createLemonSqueezy();
    }
  }, [pathname]);

  return null;
}

// The pages a visitor is likely to open next. "-" stands for any category or
// product: their code is the same.
const LIKELY_PAGES = ["/shop", "/shop/category/-", "/shop/category/-/-", "/cart", "/licenses", "/about", "/policies"];

/**
 * Once the page has finished loading, fetches the code of the likely next pages
 * and the public data they show, so they open at once. Skipped when the visitor's
 * browser asks to save data.
 */
function GetAhead() {
  const [isIdle, setIsIdle] = useState(false);

  useEffect(() => {
    if (navigator.connection?.saveData) return;
    const start = () => {
      setIsIdle(true);
      for (const get of [getCategories, getProducts, getLicenses]) get().catch(() => {});
    };
    // Safari has no requestIdleCallback.
    const whenIdle = () => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 300));
    if (document.readyState === "complete") {
      whenIdle();
      return;
    }
    window.addEventListener("load", whenIdle, { once: true });
    return () => window.removeEventListener("load", whenIdle);
  }, []);

  return isIdle && LIKELY_PAGES.map((page) => <PrefetchPageLinks key={page} page={page} />);
}

export default function App({ loaderData }) {
  const { pathname } = useLocation();
  const isAdminPage = /^\/admin(\/|$)/.test(pathname);

  return (
    <AuthProvider>
      <SettingsProvider initial={loaderData?.page}>
        <LemonSqueezy />
        <CartProvider>
          {/* The admin has a frame of its own: see routes/admin.jsx. */}
          {isAdminPage ? (
            <Outlet />
          ) : (
            <>
              <GetAhead />
              <NotificationBanner />
              <ProfileGuard>
                <Header />
                <main className="min-h-[60vh]">
                  <Outlet />
                </main>
                <Footer />
              </ProfileGuard>
            </>
          )}
        </CartProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export function ErrorBoundary({ error }) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-center sm:px-8">
      <h1 className="font-primary text-title-page text-primary-900">{message}</h1>
      <p className="mt-text font-secondary text-primary-600">{details}</p>
      <a
        href="/"
        className="mt-6 inline-block rounded-lg bg-primary-900 px-6 py-3 font-secondary font-semibold text-white transition hover:bg-primary-800"
      >
        Return to Home
      </a>
      {stack && (
        <pre className="mt-8 w-full overflow-x-auto p-4 text-left text-detail">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
