import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Link, useNavigate } from "../navigation";
import { useAuth } from "../context/auth";
import { useCart } from "../context/cart";
import { useSettings } from "../context/settings";
import { formatPrice } from "../catalog";
import BackLink from "../components/BackLink";
import { PANEL_BUTTON } from "../components/OrderSummary";
import { formatLongDate } from "../utils/formatLongDate";
import logoImage from "../assets/logo.webp";
import { PRIVATE_PAGE_HEADERS } from "../utils/cacheHeaders";

// Never cached by Vercel's CDN: see utils/cacheHeaders.js.
export const headers = () => PRIVATE_PAGE_HEADERS;

export function meta() {
  return [
    { title: "Order Receipt – Ouroboros Printables" },
    { name: "description", content: "Your order receipt and confirmation." },
  ];
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const STATUS = {
  paid: { heading: "Order Confirmed", label: "Paid", badge: "bg-green-100 text-green-800", icon: "M20 6 9 17l-5-5" },
  pending: { heading: "Payment Pending", label: "Pending", badge: "bg-blue-100 text-blue-800", icon: "M12 6v6l4 2" },
  failed: { heading: "Payment Failed", label: "Failed", badge: "bg-red-100 text-red-800", icon: "M18 6 6 18M6 6l12 12" },
  refunded: { heading: "Order Refunded", label: "Refunded", badge: "bg-primary-200 text-primary-700", icon: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" },
};

function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="font-secondary text-detail text-primary-600">{label}</dt>
      <dd className="mt-text font-secondary font-semibold text-primary-900 wrap-anywhere">{children}</dd>
    </div>
  );
}

const PAGE = "mx-auto max-w-2xl px-4 py-10 sm:px-6";
const SKELETON = "animate-pulse rounded motion-reduce:animate-none";

function ReceiptSkeleton() {
  return (
    <div role="status" className={PAGE}>
      <span className="sr-only">Loading your receipt</span>
      <div className="mt-14 rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-8">
        <div className={`h-12 w-12 bg-primary-200 ${SKELETON}`} />
        <div className={`mt-5 h-8 w-3/5 bg-primary-200 ${SKELETON}`} />
        <div className={`mt-4 h-4 w-4/5 bg-primary-100 ${SKELETON}`} />
        <div className="mt-10 space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-4 bg-primary-100 ${SKELETON}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** How the buyer gets their files, following the admin's delivery settings. */
function DeliveryNote({ order, methods }) {
  const byEmail = methods.email !== false && order.productDeliveryStatus !== "failed";
  const byDownload = methods.directDownload !== false;
  const profileLink = (
    <Link to="/profile" className="font-semibold text-primary-900 underline underline-offset-2">your profile</Link>
  );

  if (!byEmail) return byDownload ? <>You can download your files from {profileLink}.</> : null;
  return (
    <>
      {/* Emails go out about a minute after the payment. */}
      {order.productDeliveryStatus === "sent" ? "Your files have been sent to " : "Your files will be emailed in a few minutes to "}
      <strong className="wrap-anywhere">{order.customerEmail}</strong>.
      {byDownload && <> You can also download them from {profileLink}.</>}
    </>
  );
}

async function fetchOrder(orderId) {
  const res = await fetch(`${API_BASE}/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${window.localStorage.getItem("token")}` },
  });
  return { res, data: await res.json() };
}

export default function Receipt() {
  const { currency: shopCurrency, deliveryMethods, loading: settingsLoading } = useSettings();
  const { user, isInitializing } = useAuth();
  const { clear } = useCart();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const cameFromPayment = searchParams.get("checkout") === "success";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Stripe sends the buyer here after paying. Empty the cart once, then drop the
  // marker so reloading this page later leaves a new cart alone.
  useEffect(() => {
    if (!cameFromPayment) return;
    clear();
    setSearchParams(
      (params) => {
        params.delete("checkout");
        return params;
      },
      { replace: true, preventScrollReset: true }
    );
  }, [cameFromPayment]);

  // After a full page load, the order is asked for alongside the sign-in check
  // instead of after it.
  const firstRequest = useRef(null);
  const requestOrder = () => {
    if (firstRequest.current?.orderId !== orderId) {
      firstRequest.current = { orderId, promise: fetchOrder(orderId) };
    }
    return firstRequest.current.promise;
  };
  useEffect(() => {
    // The effect below shows the error, if it gets that far.
    if (orderId && window.localStorage.getItem("token")) requestOrder().catch(() => {});
  }, [orderId]);

  useEffect(() => {
    // After a full page load the sign-in is restored a moment later.
    if (isInitializing) return;
    const load = async () => {
      // 1️⃣  Try session storage first (just paid — instant data)
      if (!orderId) {
        const cached = sessionStorage.getItem("lastOrder");
        if (cached) {
          try {
            setOrder(JSON.parse(cached));
            setLoading(false);
            return;
          } catch { /* ignore */ }
        }
      }

      // 2️⃣  Fetch from API (viewing historical order)
      if (!user) {
        navigate("/account?redirect=/receipt" + (orderId ? `?orderId=${orderId}` : ""));
        return;
      }
      const token = window.localStorage.getItem("token");
      if (!token || !orderId) {
        setError("No order found. Please check your order history in your profile.");
        setLoading(false);
        return;
      }
      try {
        const { res, data } = await requestOrder();
        if (!res.ok || !data.order) throw new Error(res.status === 404 ? "We couldn't find this order." : "Your receipt couldn't be loaded. Please try again.");
        setOrder(data.order);

        // 3️⃣  If pending, poll for updates
        if (data.order.paymentStatus === "pending") {
          const pollInterval = setInterval(async () => {
            try {
              const { res, data: pollData } = await fetchOrder(orderId);
              if (res.ok && pollData.order.paymentStatus !== "pending") {
                setOrder(pollData.order);
                clearInterval(pollInterval);
              }
            } catch (err) {
              console.error("Polling error:", err);
            }
          }, 3000);

          // Stop polling after 30 seconds
          setTimeout(() => clearInterval(pollInterval), 30000);
          return () => clearInterval(pollInterval);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orderId, user, isInitializing]);

  const handlePrint = () => window.print();

  if (loading) return <ReceiptSkeleton />;

  if (error || !order) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="font-primary text-title-section text-primary-900">{error || "We couldn't find this order."}</h1>
        <Link to="/profile" className="mt-6 rounded-lg bg-primary-900 px-8 py-3 font-secondary font-semibold text-white transition-colors hover:bg-primary-800">
          View Your Orders
        </Link>
      </div>
    );
  }

  const shortId = order._id?.toString().slice(-8).toUpperCase();
  const isPaid = order.paymentStatus === "paid";
  const status = STATUS[order.paymentStatus] || STATUS.pending;
  const canDownload = isPaid && !settingsLoading && deliveryMethods.directDownload !== false;
  const currency = order.currencySymbol || shopCurrency;
  // Tax is either added to the prices or already inside them.
  const taxAdded = order.total - (order.subtotal - (order.discount || 0)) > 0.005;
  const totalRows = [
    ["Subtotal", formatPrice(order.subtotal, currency)],
    order.discount > 0 && ["Discount", `-${formatPrice(order.discount, currency)}`],
    order.tax > 0 && [taxAdded ? "Tax" : "Tax (included)", formatPrice(order.tax, currency)],
  ].filter(Boolean);

  return (
    <>
      {/* No page margin, so the browser doesn't print its own header and footer.
          The card's padding takes its place, repeated on every page. */}
      <style>{`
        @page { margin: 0; }
        @media print {
          html, body { background: #fff !important; }
          body > :not(main), .no-print { display: none !important; }
          .receipt-page { max-width: none !important; padding: 0 !important; }
          .receipt-card {
            padding: 10mm !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
            -webkit-box-decoration-break: clone;
            box-decoration-break: clone;
          }
          .receipt-card li, .receipt-card dl, .receipt-total { break-inside: avoid; }
          .receipt-card dl { break-before: avoid; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      <div className={`receipt-page ${PAGE}`}>
        <div className="no-print mb-6 flex items-center justify-between gap-4">
          <BackLink to="/profile" className="">Order History</BackLink>
          <button
            type="button"
            id="btn-download-receipt"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg border border-primary-200 bg-white px-4 py-2.5 font-secondary text-detail font-semibold text-primary-900 shadow-sm transition-colors hover:bg-primary-100"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
            </svg>
            Download PDF
          </button>
        </div>

        <article className="receipt-card overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-primary-200 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-2.5">
              <img src={logoImage} alt="" className="h-8 w-8 rounded-full object-cover" />
              <span className="font-primary text-title-item text-primary-900">Ouroboros Printables</span>
            </div>
            <span className="font-secondary text-detail text-primary-600">Receipt</span>
          </div>

          <div className="px-5 py-8 sm:px-8">
            <div className={`flex h-12 w-12 items-center justify-center rounded-full ${status.badge}`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={status.icon} />
              </svg>
            </div>
            <h1 className="mt-5 font-primary text-title-page text-primary-900">{status.heading}</h1>
            <p className="mt-text max-w-prose font-secondary text-primary-600">
              {isPaid && (
                <>
                  Thank you for your purchase, <strong className="text-primary-900">{order.customerName}</strong>!{" "}
                  {/* Wait for the shop's settings, so this never names a delivery method that's off. */}
                  {!settingsLoading && <DeliveryNote order={order} methods={deliveryMethods} />}
                </>
              )}
              {order.paymentStatus === "pending" &&
                "We haven't received the payment for this order yet. If you've just paid, this page updates in a few seconds. Some bank payments take a few days."}
              {order.paymentStatus === "failed" && "The payment for this order didn't go through, so nothing was charged."}
              {order.paymentStatus === "refunded" && "This order was refunded, so its downloads are no longer available."}
            </p>
            {import.meta.env.DEV && order.paymentStatus === "pending" && (
              // Only on a developer's computer: shows the paid receipt without paying.
              <button type="button" onClick={() => setOrder((prev) => ({ ...prev, paymentStatus: "paid" }))} className="no-print mt-3 text-detail font-bold text-amber-700 underline">
                DEV: Mock Paid
              </button>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-primary-200 bg-primary-50 px-5 py-6 sm:px-8">
            <Detail label="Order number">{shortId}</Detail>
            <Detail label="Date">{formatLongDate(order.createdAt)}</Detail>
            <Detail label="Billed to">
              {order.customerName}
              <span className="block text-detail font-normal text-primary-600">{order.customerEmail}</span>
            </Detail>
            <Detail label="Payment">
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-badge uppercase ${status.badge}`}>{status.label}</span>
            </Detail>
          </dl>

          <div className="px-5 py-6 sm:px-8">
            <h2 className="font-primary text-title-card text-primary-900">Items</h2>
            <ul className="mt-2 divide-y divide-primary-200 border-b border-primary-200">
              {order.items.map((item, i) => (
                <li key={i} className="flex items-start justify-between gap-6 py-4">
                  <div className="min-w-0">
                    <p className="font-primary text-title-item text-primary-900 wrap-anywhere">{item.title}</p>
                    <p className="mt-text font-secondary text-detail tabular-nums text-primary-600">
                      {item.quantity} × {formatPrice(item.price, currency)}
                    </p>
                  </div>
                  <p className="shrink-0 font-secondary font-semibold tabular-nums text-primary-900">{formatPrice(item.price * item.quantity, currency)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-text font-secondary text-detail">
              {totalRows.map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-primary-600">{label}</dt>
                  <dd className="tabular-nums text-primary-900">{amount}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* The same dark panel as the cart and checkout. */}
          <div className="receipt-total bg-primary-900 px-5 py-5 text-white sm:px-8">
            <div className="flex items-baseline justify-between gap-4 font-primary text-title-card">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(order.total, currency)}</span>
            </div>
            <Link to="/profile#order-history" className={`no-print ${PANEL_BUTTON}`}>
              {canDownload ? "Go to Your Downloads" : "View Your Orders"}
            </Link>
          </div>
        </article>

        <p className="no-print mt-6 text-center">
          <Link to="/shop" className="inline-block py-1 font-secondary text-detail text-primary-600 underline underline-offset-4 transition-colors hover:text-primary-900">
            Continue Shopping
          </Link>
        </p>
      </div>
    </>
  );
}
