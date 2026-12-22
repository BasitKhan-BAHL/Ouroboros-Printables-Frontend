import { useState, useEffect, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router";
import { useCart } from "../context/cart";
import { useAuth } from "../context/auth";
import { useSettings } from "../context/settings";
import { formatPrice } from "../catalog";
import { formatLongDate } from "../utils/formatLongDate";
import { goToCheckout } from "../utils/goToCheckout";
import { useLicenseDetails } from "../utils/useLicenseDetails";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { PRIVATE_PAGE_HEADERS } from "../utils/cacheHeaders";

// Never cached by Vercel's CDN: see utils/cacheHeaders.js.
export const headers = () => PRIVATE_PAGE_HEADERS;

export function meta() {
  return [
    { title: "Checkout – Ouroboros Printables" },
    { name: "description", content: "Complete your purchase." },
  ];
}

function LockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

// False while the server renders and on the first client render that has to
// match it. The cart is only known in the browser.
const subscribeToNothing = () => () => {};
const useIsBrowser = () => useSyncExternalStore(subscribeToNothing, () => true, () => false);

const CARD = "rounded-xl border border-primary-200 bg-white shadow-sm";
const MAIN_BUTTON =
  "inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-900 px-6 py-3 font-secondary font-semibold text-white transition-colors hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto";

function CardSkeleton({ lines }) {
  return (
    <div className={`${CARD} space-y-4 p-5 sm:p-6`}>
      <div className="h-5 w-32 animate-pulse rounded bg-primary-200 motion-reduce:animate-none" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-primary-100 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

function Detail({ label, value, note }) {
  return (
    <div className="min-w-0">
      <dt className="font-secondary text-detail text-primary-600">{label}</dt>
      <dd className="mt-text">
        <span className="block font-secondary font-semibold text-primary-900 wrap-anywhere">{value}</span>
        {note && <span className="block font-secondary text-detail text-primary-600">{note}</span>}
      </dd>
    </div>
  );
}

function DetailsCard({ user, hasPaidLicense, phone, onPhoneChange }) {
  const license = useLicenseDetails(user.license);
  // A plain space holds the line while the license's name loads.
  const licenseName = !hasPaidLicense
    ? "No active license"
    : license === undefined
      ? "\u00a0"
      : license?.title || <span className="capitalize">{user.license} License</span>;

  return (
    <section aria-labelledby="details-title" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="details-title" className="font-primary text-title-card text-primary-900">Your Details</h2>
      <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <dl className="contents">
          <Detail label="Name" value={user.name} />
          <Detail label="Email" value={user.email} note="Your receipt will be sent here" />
          <Detail
            label="License"
            value={licenseName}
            note={hasPaidLicense && user.licenseExpiresAt ? `Active until ${formatLongDate(user.licenseExpiresAt)}` : null}
          />
        </dl>
        <div className="min-w-0">
          <label htmlFor="checkout-phone" className="block font-secondary text-detail text-primary-600">Phone (optional)</label>
          <PhoneInput
            id="checkout-phone"
            international
            defaultCountry="US"
            // The field's own word for empty is undefined. Handing it "" would
            // make it start over while someone is typing.
            value={phone || undefined}
            onChange={(value) => onPhoneChange(value || "")}
            className="mt-text w-full rounded-lg border border-primary-200 bg-white px-4 py-2 font-secondary text-primary-900 focus-within:border-primary-900 focus-within:ring-2 focus-within:ring-primary-100 [&_.PhoneInputInput]:min-w-0 [&_.PhoneInputInput]:border-none [&_.PhoneInputInput]:pl-2 [&_.PhoneInputInput]:focus:outline-none [&_.PhoneInputInput]:focus:ring-0"
          />
        </div>
      </div>
    </section>
  );
}

function SummaryCard({ items, subtotal, total, currency }) {
  return (
    <section aria-labelledby="summary-title" className={`${CARD} overflow-hidden`}>
      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="summary-title" className="font-primary text-title-card text-primary-900">Order Summary</h2>
          <Link to="/cart" className="shrink-0 py-1 font-secondary text-detail text-primary-600 underline underline-offset-4 transition-colors hover:text-primary-900">
            Edit cart
          </Link>
        </div>

        <ul className="mt-2 divide-y divide-primary-100">
          {items.map((item) => (
            <li key={item.productId} className="flex items-center gap-4 py-4">
              <img src={item.categoryImage} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-primary-100 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-primary text-title-item text-primary-900 wrap-anywhere">{item.product.title}</p>
                <p className="mt-text font-secondary text-detail tabular-nums text-primary-600">
                  {item.quantity} × {formatPrice(item.product.price, currency)}
                </p>
              </div>
              <p className="shrink-0 font-secondary font-semibold tabular-nums text-primary-900">{item.lineTotalFormatted}</p>
            </li>
          ))}
        </ul>

        <dl className="space-y-text border-t border-primary-200 pt-4 font-secondary text-detail">
          <div className="flex justify-between gap-4">
            <dt className="text-primary-600">Subtotal</dt>
            <dd className="tabular-nums text-primary-900">{subtotal}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-primary-600">Sales tax</dt>
            <dd className="text-right text-primary-900">Shown before you pay</dd>
          </div>
        </dl>
      </div>

      {/* The same dark panel as the receipt and the license card. */}
      <div className="flex items-baseline justify-between gap-4 bg-primary-900 px-5 py-4 font-primary text-title-card text-white sm:px-6">
        <span>Total</span>
        <span className="tabular-nums">{total}</span>
      </div>
    </section>
  );
}

function PaymentCard({ user, hasPaidLicense, usesStripe, hasDownloads, isProcessing, error, onPay }) {
  let message;
  let action;
  if (!user) {
    message = <p>Sign in to finish your order. Your cart will still be here.</p>;
    action = <Link to="/account?redirect=/checkout" className={MAIN_BUTTON}>Sign In</Link>;
  } else if (!hasPaidLicense) {
    message = <p>You need a paid license before you can buy products. You'll come back here afterwards.</p>;
    action = <Link to="/licenses?redirect=/checkout" className={MAIN_BUTTON}>Choose a License</Link>;
  } else {
    message = usesStripe ? (
      <>
        <p>
          You'll pay on Stripe's secure page, which shows any sales tax before you confirm. Then you come back here for
          your receipt{hasDownloads && " and downloads"}.
        </p>
        <p className="mt-2 flex items-start gap-2 text-primary-600">
          <span className="mt-[0.2em]"><LockIcon /></span>
          Your card details go straight to Stripe. We never see them.
        </p>
      </>
    ) : (
      <p>Payment is processed securely. You'll see any sales tax before you pay.</p>
    );
    action = (
      <button id="btn-pay" type="button" onClick={onPay} disabled={isProcessing} className={MAIN_BUTTON}>
        {isProcessing && <Spinner />}
        {isProcessing ? "Opening payment…" : "Continue to Payment"}
      </button>
    );
  }

  return (
    <section aria-labelledby="payment-title" className={`${CARD} p-5 sm:p-6`}>
      <h2 id="payment-title" className="font-primary text-title-card text-primary-900">Payment</h2>
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-secondary text-detail text-red-700">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <div className="max-w-prose font-secondary text-detail text-primary-700">{message}</div>
        {action}
      </div>
    </section>
  );
}

export default function Checkout() {
  const { items, subtotalFormatted, totalFormatted, clear, isLoading: isCartLoading, loadFailed } = useCart();
  const { user, isInitializing } = useAuth();
  const { settings, currency, deliveryMethods } = useSettings();
  const isBrowser = useIsBrowser();
  const navigate = useNavigate();
  const hasPaidLicense = !!user?.license && user.license !== "free";

  // Starts as the number on the account. null: not edited here.
  const [editedPhone, setEditedPhone] = useState(null);
  const accountPhone = /^\+\d{6,15}$/.test(user?.phone || "") ? user.phone : "";
  const phone = editedPhone ?? accountPhone;
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  // Holds the order data after API call — needed to store in session for receipt
  const [pendingOrder, setPendingOrder] = useState(null);

  useEffect(() => {
    const handleSuccess = (event) => {
      // Clear cart and navigate to receipt
      clear();
      if (pendingOrder?._id) {
        navigate(`/receipt?orderId=${pendingOrder._id}`);
      } else {
        // Fallback if pendingOrder isn't set yet (though it should be)
        navigate("/receipt");
      }
    };

    window.addEventListener("lemon-squeezy-success", handleSuccess);
    return () => window.removeEventListener("lemon-squeezy-success", handleSuccess);
  }, [pendingOrder, clear, navigate]);

  const handlePay = async () => {
    setIsProcessing(true);
    setError("");
    try {
      const token = window.localStorage.getItem("token");
      if (!token) throw new Error("Authentication required. Please log in first.");

      const orderItems = items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
      const res = await fetch(`${apiUrl}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: orderItems,
          customerEmail: user?.email,
          customerName: user?.name,
          phone: phone,
        }),
      });

      const data = await res.json();
      if (res.status === 409) {
        throw new Error(data.message || "Session mismatch detected. Please sign in again.");
      }
      if (res.status === 403 && data.requiresLicense) {
        navigate("/licenses?redirect=/checkout");
        return;
      }
      if (!res.ok) throw new Error(data.message || "Failed to place order");

      if (data.provider === "stripe") {
        // The cart is emptied on the receipt page, once the payment went through.
        await goToCheckout(data.checkoutUrl);
        return;
      }

      // Keep order in state
      setPendingOrder(data.order);

      // ── Open LemonSqueezy overlay (Robust Method) ─────────────────────────
      if (data.checkoutUrl && window.LemonSqueezy) {
        const checkoutLink = document.createElement("a");
        checkoutLink.href = data.checkoutUrl;
        checkoutLink.className = "lemonsqueezy-button";
        checkoutLink.style.display = "none";
        document.body.appendChild(checkoutLink);
        
        // Re-initialize to ensure the script binds to this new element
        if (window.createLemonSqueezy) {
          window.createLemonSqueezy();
        }
        
        checkoutLink.click();
        document.body.removeChild(checkoutLink);
      } else {
        throw new Error("Unable to initialize payment. Please try again or contact support.");
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const isEmpty = isBrowser && !isCartLoading && !items.length;

  if (isEmpty) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center sm:px-8">
        <h1 className="font-primary text-title-page text-primary-900">
          {loadFailed ? "Your cart couldn't be loaded" : "Your cart is empty"}
        </h1>
        <p className="mt-text font-secondary text-primary-600">
          {loadFailed ? "Nothing was removed from it. Please try again." : "Add some products to your cart before checking out."}
        </p>
        {loadFailed ? (
          <button type="button" onClick={() => window.location.reload()} className={`mt-6 ${MAIN_BUTTON}`}>
            Try again
          </button>
        ) : (
          <Link to="/shop" className={`mt-6 ${MAIN_BUTTON}`}>
            Start Shopping
          </Link>
        )}
      </div>
    );
  }

  const isLoading = !isBrowser || isCartLoading || isInitializing;

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
      <Link to="/cart" className="mb-5 inline-flex items-center gap-1 py-1 font-secondary text-detail text-primary-600 hover:text-primary-900 transition">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back to Cart
      </Link>
      <h1 className="font-primary text-title-page text-primary-900">Checkout</h1>

      {/* Phones: details, summary, payment. Desktop: the summary moves to the right. */}
      {isLoading ? (
        <div role="status" className="mt-8 grid gap-6 lg:grid-cols-3 lg:gap-8">
          <span className="sr-only">Loading your order</span>
          <div className="lg:col-span-2"><CardSkeleton lines={4} /></div>
          <div><CardSkeleton lines={4} /></div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-3 lg:grid-rows-[auto_1fr] lg:gap-x-8">
          {user && (
            <div className="min-w-0 lg:col-span-2 lg:col-start-1 lg:row-start-1">
              <DetailsCard user={user} hasPaidLicense={hasPaidLicense} phone={phone} onPhoneChange={setEditedPhone} />
            </div>
          )}
          <div className="min-w-0 lg:col-start-3 lg:row-span-2 lg:row-start-1">
            <SummaryCard items={items} subtotal={subtotalFormatted} total={totalFormatted} currency={currency} />
          </div>
          <div className={`min-w-0 lg:col-span-2 lg:col-start-1 ${user ? "lg:row-start-2" : "lg:row-start-1"}`}>
            <PaymentCard
              user={user}
              hasPaidLicense={hasPaidLicense}
              usesStripe={settings.payment_provider === "stripe"}
              hasDownloads={deliveryMethods.directDownload !== false}
              isProcessing={isProcessing}
              error={error}
              onPay={handlePay}
            />
          </div>
        </div>
      )}
    </div>
  );
}
