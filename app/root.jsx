import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import { NotificationBanner } from "./components/NotificationBanner";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { CartProvider } from "./context/cart";
import { AuthProvider, useAuth } from "./context/auth";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { SettingsProvider } from "./context/settings";
import { PUBLIC_PAGE_HEADERS } from "./utils/cacheHeaders";
import "./app.css";

// Every page inherits this unless its route sets its own: see cacheHeaders.js.
export const headers = () => PUBLIC_PAGE_HEADERS;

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
  {
    rel: "icon",
    type: "image/svg+xml",
    href: "/favicon.svg",
  },
  { rel: "apple-touch-icon", href: "/favicon.svg" },
  { rel: "manifest", href: "/manifest.json" },
];

export function Layout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Ouroboros Printables",
    "url": "https://ouroborosprintables.com",
    "logo": "https://ouroborosprintables.com/favicon.svg",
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

export default function App() {
  const location = useLocation();
  const isAdminPage = /^\/admin(\/|$)/.test(location.pathname);

  useEffect(() => {
    // ── Load LemonSqueezy Globally ──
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

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  // Re-initialize LemonSqueezy on route changes to ensure overlay links/logic are bound
  useEffect(() => {
    if (window.createLemonSqueezy) {
      window.createLemonSqueezy();
    }
  }, [location.pathname]);

  return (
    <AuthProvider>
      <SettingsProvider>
        <CartProvider>
          {/* The admin has a frame of its own: see routes/admin.jsx. */}
          {isAdminPage ? (
            <Outlet />
          ) : (
            <>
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
