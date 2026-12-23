import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "../navigation";
import { useAuth } from "../context/auth";
import { useCart } from "../context/cart";
import { useSettings } from "../context/settings";
import { formatPrice } from "../catalog";
import { formatLongDate } from "../utils/formatLongDate";
import { useLicenseDetails } from "../utils/useLicenseDetails";
import { PRIVATE_PAGE_HEADERS } from "../utils/cacheHeaders";
import ArrowRight from "../components/ArrowRight";

// Never cached by Vercel's CDN: see utils/cacheHeaders.js.
export const headers = () => PRIVATE_PAGE_HEADERS;

export function meta() {
  return [
    { title: "Your Profile - Ouroboros Printables" },
    { name: "description", content: "Manage your account, licenses and order history." },
  ];
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ─── Icons ────────────────────────────────────────────────────────────────────
function ChevronIcon({ open }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="shrink-0" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg className="shrink-0" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function StatusBadge({ status }) {
  const map = {
    completed: "bg-green-100 text-green-800 border-green-200",
    paid: "bg-green-100 text-green-800 border-green-200",
    processing: "bg-blue-100 text-blue-800 border-blue-200",
    pending: "bg-blue-100 text-blue-800 border-blue-200",
    failed: "bg-red-100 text-red-800 border-red-200",
    refunded: "bg-gray-100 text-gray-600 border-gray-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-px font-secondary text-[0.625rem]/4 font-semibold uppercase tracking-wide ${map[status] || map.processing}`}>
      {status === "pending" ? "payment pending" : status}
    </span>
  );
}

function getAvatarColor(name = "") {
  const colors = [
    "bg-blue-500", "bg-purple-500", "bg-pink-500", "bg-indigo-500", 
    "bg-teal-500", "bg-emerald-500", "bg-rose-500", "bg-amber-500"
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

function ProfileAvatar({ user }) {
  const [imageFailed, setImageFailed] = useState(false);
  const googleFallbackUrl =
    typeof user.email === "string" && user.email.trim()
      ? `https://www.google.com/s2/photos?sz=256&email=${encodeURIComponent(
          user.email.trim()
        )}`
      : "";
  const avatarCandidates = [
    typeof user.avatar === "string" ? user.avatar.trim() : "",
    googleFallbackUrl,
  ].filter(Boolean);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const activeAvatar = imageFailed ? "" : avatarCandidates[avatarIndex] || "";
  const showImage = !!activeAvatar;

  useEffect(() => {
    setImageFailed(false);
    setAvatarIndex(0);
  }, [user.avatar, user.email]);

  return (
    <div
      className={`flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-full text-white shadow-sm overflow-hidden ${
        showImage ? "bg-primary-200" : getAvatarColor(user.name)
      }`}
    >
      {showImage ? (
        <img
          src={activeAvatar}
          alt={user.name}
          className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover"
          onError={() => {
            const nextIndex = avatarIndex + 1;
            if (nextIndex < avatarCandidates.length) {
              setAvatarIndex(nextIndex);
              return;
            }
            setImageFailed(true);
          }}
        />
      ) : (
        <span className="font-primary text-title-section uppercase">
          {user.name?.[0] || "?"}
        </span>
      )}
    </div>
  );
}

// ─── Order Row ────────────────────────────────────────────────────────────────
const ORDER_NOTES = {
  pending: "We haven't received the payment for this order yet. Some bank payments take a few days.",
  failed: "The payment for this order didn't go through, so nothing was charged.",
  refunded: "This order was refunded, so its downloads are no longer available.",
};

function OrderRow({ order }) {
  const { currency: shopCurrency, deliveryMethods } = useSettings();
  const currency = order.currencySymbol || shopCurrency;
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const shortId = order._id?.toString().slice(-8).toUpperCase();
  const panelId = `order-${order._id}`;
  const items = order.items || [];
  const isPaid = order.paymentStatus === "paid";
  const canDownload = isPaid && deliveryMethods?.directDownload !== false;
  // Only worth a breakdown when the total isn't simply the items added up.
  const breakdown = [
    order.discount > 0 && ["Discount", `-${formatPrice(order.discount, currency)}`],
    order.tax > 0 && ["Tax", formatPrice(order.tax, currency)],
  ].filter(Boolean);

  const handleDownload = async (productId, title, fileName) => {
    setDownloading(productId);
    setDownloadError("");
    try {
      const token = window.localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/products/${productId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 404 || errorData.message === "Product file not found.") {
          setDownloadError(`${title} has no file yet. Please contact support.`);
          return;
        }
        throw new Error(errorData.message || "Please try again.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || `${title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(`${title} couldn't be downloaded. ${err.message}`);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <li>
      {/* Summary. On phones the status sits under the title instead of beside it. */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 px-4 py-4 text-left transition-colors hover:bg-primary-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-900 sm:grid-cols-[minmax(0,1fr)_auto_minmax(4.5rem,auto)_auto] sm:px-6"
      >
        <span className="min-w-0">
          <span className="line-clamp-2 font-secondary text-detail font-semibold text-primary-900 sm:line-clamp-1">
            {items.map((item) => item.title).join(", ") || "Order"}
          </span>
          <span className="mt-text block font-secondary text-detail text-primary-600">
            {formatDate(order.createdAt)}
            <span className="ml-3 text-primary-500">#{shortId}</span>
          </span>
        </span>
        <span className="col-start-1 row-start-2 mt-2 flex justify-self-start sm:col-start-2 sm:row-start-1 sm:mt-0">
          <StatusBadge status={isPaid ? order.orderStatus : order.paymentStatus} />
        </span>
        <span className="col-start-2 row-start-1 text-right font-secondary text-detail font-semibold tabular-nums text-primary-900 sm:col-start-3">
          {formatPrice(order.total, currency)}
        </span>
        <span className="col-start-3 row-start-1 text-primary-500 sm:col-start-4">
          <ChevronIcon open={open} />
        </span>
      </button>

      {/* Details. The row grows from 0 to its full height; `inert` keeps the
          closed content out of reach of the keyboard and screen readers. */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-primary-100 bg-primary-50 px-4 py-4 sm:px-6">
            {!isPaid && ORDER_NOTES[order.paymentStatus] && (
              <p className="mb-3 max-w-prose font-secondary text-detail text-primary-700">{ORDER_NOTES[order.paymentStatus]}</p>
            )}

            <ul className="divide-y divide-primary-200">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                >
                  <div className="min-w-0">
                    <p className="font-secondary text-label font-semibold text-primary-900 wrap-anywhere">{item.title}</p>
                    <p className="font-secondary text-detail tabular-nums text-primary-600">
                      {item.quantity} × {formatPrice(item.price, currency)}
                    </p>
                  </div>
                  <span className="text-right font-secondary text-detail tabular-nums text-primary-900 sm:min-w-20">
                    {formatPrice(item.price * item.quantity, currency)}
                  </span>
                  {canDownload && (
                    <button
                      type="button"
                      onClick={() => handleDownload(item.productId, item.title, item.fileName)}
                      disabled={downloading === item.productId}
                      aria-label={`Download ${item.title}`}
                      className="col-span-2 inline-flex min-w-32 items-center justify-center gap-1.5 rounded-lg bg-primary-900 px-4 py-2 font-secondary text-detail font-semibold text-white transition-colors hover:bg-primary-800 disabled:opacity-60 sm:col-span-1"
                    >
                      <DownloadIcon />
                      {downloading === item.productId ? "Downloading…" : "Download"}
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {downloadError && (
              <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-detail text-red-700">
                {downloadError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-4 border-t border-primary-200 pt-4 sm:flex-row sm:items-end sm:justify-between">
              <Link
                to={`/receipt?orderId=${order._id}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-detail font-semibold text-primary-900 transition-colors hover:bg-primary-100"
              >
                <ReceiptIcon />
                View receipt
              </Link>
              <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-text font-secondary text-detail tabular-nums text-primary-700 sm:text-right">
                {breakdown.map(([label, amount]) => (
                  <Fragment key={label}>
                    <dt>{label}</dt>
                    <dd className="text-right">{amount}</dd>
                  </Fragment>
                ))}
                <dt className="font-semibold text-primary-900">Total</dt>
                <dd className="text-right font-semibold text-primary-900">{formatPrice(order.total, currency)}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

// ─── Order History ────────────────────────────────────────────────────────────
const ORDERS_SHOWN_FIRST = 5;

/** The customer's orders, or null when nobody is signed in. */
async function fetchOrders() {
  const token = window.localStorage.getItem("token");
  if (!token) return null;
  const res = await fetch(`${API_BASE}/orders/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load orders");
  return data.orders;
}

/** `firstRequest`: returns the request for the orders that is already on its way. */
function OrderHistory({ firstRequest }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);

  const load = async (request) => {
    setLoading(true);
    setError("");
    try {
      setOrders((await request) || []);
    } catch (err) {
      console.error(err);
      setError("Your orders couldn't be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(firstRequest());
  }, []);

  const visibleOrders = showAll ? orders : orders.slice(0, ORDERS_SHOWN_FIRST);

  return (
    <section aria-labelledby="order-history" className="mt-12">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="order-history" className="font-primary text-title-section text-primary-900">Order History</h2>
        {orders.length > 0 && (
          <Link to="/shop" className="inline-flex shrink-0 items-center gap-1 py-1 font-secondary text-detail text-primary-600 underline underline-offset-4 transition-colors hover:text-primary-900">
            Shop more
            <ArrowRight />
          </Link>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm">
        {loading ? (
          <div role="status" className="divide-y divide-primary-100">
            <span className="sr-only">Loading your orders</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 px-4 py-5 sm:px-6">
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 animate-pulse rounded bg-primary-200 motion-reduce:animate-none" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-primary-100 motion-reduce:animate-none" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded bg-primary-200 motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
            <p className="font-secondary text-detail text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => load(fetchOrders())}
              className="rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-detail font-semibold text-primary-900 transition-colors hover:bg-primary-100"
            >
              Try again
            </button>
          </div>
        ) : !orders.length ? (
          <div className="px-6 py-12 text-center">
            <p className="font-primary text-title-item text-primary-900">No orders yet</p>
            <p className="mt-text font-secondary text-detail text-primary-600">What you buy is listed here, with its receipt.</p>
            <Link to="/shop" className="mt-5 inline-block rounded-lg bg-primary-900 px-5 py-2 font-secondary text-detail font-semibold text-white transition-colors hover:bg-primary-800">
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-primary-200">
              {visibleOrders.map((order) => (
                <OrderRow key={order._id} order={order} />
              ))}
            </ul>
            {orders.length > ORDERS_SHOWN_FIRST && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="w-full border-t border-primary-200 px-4 py-3 font-secondary text-detail font-semibold text-primary-900 transition-colors hover:bg-primary-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-900"
              >
                {showAll ? "Show fewer orders" : `Show all ${orders.length} orders`}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

// ─── Active Subscription ──────────────────────────────────────────────────────
const DAY_MS = 24 * 60 * 60 * 1000;
const ENDS_SOON_DAYS = 7;

function SubscriptionCard({ user }) {
  const hasLicense = user.license !== "free";
  const details = useLicenseDetails(user.license);

  if (!hasLicense) {
    return (
      <section aria-labelledby="subscription" className="flex flex-col rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-6 md:col-span-3">
        <h2 id="subscription" className="font-primary text-title-card text-primary-900">Active Subscription</h2>
        <p className="mt-5 font-primary text-title-item text-primary-900">You don't have an active license</p>
        <p className="mt-text max-w-prose font-secondary text-detail text-primary-600">You need a paid license before you can buy products.</p>
        <div className="mt-auto pt-6">
          <Link
            to="/licenses?redirect=/profile"
            className="inline-block rounded-lg bg-primary-900 px-5 py-2.5 font-secondary text-detail font-semibold text-white transition-colors hover:bg-primary-800"
          >
            Choose a License
          </Link>
        </div>
      </section>
    );
  }

  const daysLeft = user.licenseExpiresAt
    ? Math.max(0, Math.ceil((new Date(user.licenseExpiresAt) - Date.now()) / DAY_MS))
    : null;
  const endsSoon = daysLeft !== null && daysLeft <= ENDS_SOON_DAYS;

  return (
    <section aria-labelledby="subscription" className="flex flex-col rounded-xl bg-primary-900 p-5 text-white shadow-sm sm:p-6 md:col-span-3">
      <div className="flex items-start justify-between gap-4">
        <h2 id="subscription" className="font-primary text-title-card">Active Subscription</h2>
        <span className={`mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 font-secondary text-badge uppercase ${endsSoon ? "bg-amber-400/20 text-amber-200" : "bg-green-500/20 text-green-300"}`}>
          {endsSoon ? "Ends soon" : "Active"}
        </span>
      </div>

      {details === undefined ? (
        <div className="mt-5 space-y-3" aria-hidden="true">
          <div className="h-5 w-3/5 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-white/10 motion-reduce:animate-none" />
          <div className="h-4 w-3/5 animate-pulse rounded bg-white/10 motion-reduce:animate-none" />
        </div>
      ) : (
        <div className="mt-5">
          <p className="font-primary text-title-item capitalize">{details?.title || `${user.license} License`}</p>
          {details?.description && (
            <p className="mt-text max-w-prose whitespace-pre-line font-secondary text-detail text-primary-300">{details.description}</p>
          )}
        </div>
      )}

      <div className="mt-auto pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
          <div className="font-secondary">
            {user.licenseExpiresAt ? (
              <>
                <p className="text-title-item">
                  {daysLeft <= 1 ? "Last day" : `${daysLeft} days left`}
                </p>
                <p className="text-detail text-primary-300">Active until {formatLongDate(user.licenseExpiresAt)}</p>
              </>
            ) : (
              <p className="text-detail text-primary-300">No end date</p>
            )}
          </div>
          <Link
            to="/licenses?redirect=/profile"
            className="rounded-lg bg-white px-5 py-2.5 font-secondary text-detail font-semibold text-primary-900 transition-colors hover:bg-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Update License
          </Link>
        </div>
      </div>
    </section>
  );
}

// ─── Account Settings ─────────────────────────────────────────────────────────
function AccountCard({ user, onSignOut }) {
  const rows = [
    ["Business", user.businessName],
    ["Location", user.businessLocation],
    ["Phone", user.phone],
    ["Member since", user.createdAt && new Date(user.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })],
  ].filter(([, value]) => value);

  return (
    // The name and email are at the top of the page, so they aren't repeated here.
    <section aria-labelledby="account-settings" className="flex flex-col rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-6 md:col-span-2">
      <h2 id="account-settings" className="font-primary text-title-card text-primary-900">Account Settings</h2>
      <dl className="mt-3 divide-y divide-primary-100 font-secondary text-detail">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-6 py-2.5">
            <dt className="shrink-0 text-primary-600">{label}</dt>
            <dd className="text-right font-semibold text-primary-900 wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto pt-6">
        <button
          id="btn-logout"
          type="button"
          onClick={onSignOut}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-secondary text-detail font-semibold text-primary-900 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
        >
          <SignOutIcon />
          Sign Out
        </button>
      </div>
    </section>
  );
}

// ─── Main Profile Component ───────────────────────────────────────────────────
export default function Profile() {
  const { user, logout, isInitializing } = useAuth();
  const { clear } = useCart();
  const navigate = useNavigate();
  const isLoggingOut = useRef(false);

  // After a full page load, the orders are asked for alongside the sign-in check
  // instead of after it.
  const ordersRequest = useRef(null);
  const requestOrders = () => (ordersRequest.current ??= fetchOrders());
  useEffect(() => {
    // OrderHistory shows the error, if it gets that far.
    requestOrders().catch(() => {});
  }, []);

  useEffect(() => {
    if (!isInitializing && !user && !isLoggingOut.current) {
      navigate("/account?redirect=/profile", { replace: true });
    }
  }, [isInitializing, user, navigate]);

  if (isInitializing) {
    return <div className="p-8 text-center text-primary-500">Loading...</div>;
  }

  if (!user) return null;

  const handleLogout = () => {
    isLoggingOut.current = true;
    logout();
    clear();
    navigate("/");
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-16 sm:px-8">
      {/* Header */}
      <div className="flex items-center gap-4 sm:gap-6">
        <ProfileAvatar user={user} />
        <div className="min-w-0">
          <h1 className="font-primary text-title-page text-primary-900 wrap-anywhere">Welcome, {user.name}</h1>
          <p className="mt-text font-secondary text-primary-600 wrap-anywhere">{user.email}</p>
          {user.isVerified === false && (
            <span className="mt-1 inline-flex items-center rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 font-secondary text-badge uppercase text-amber-700">
              Email not verified
            </span>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-5">
        <SubscriptionCard user={user} />
        <AccountCard user={user} onSignOut={handleLogout} />
      </div>

      <OrderHistory firstRequest={requestOrders} />
    </div>
  );
}
