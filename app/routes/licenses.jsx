import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { Link, useNavigate } from "../navigation";
import BackLink from "../components/BackLink";
import OrderSummary, { PANEL_BUTTON } from "../components/OrderSummary";
import { useSettings } from "../context/settings";
import { useAuth } from "../context/auth";
import { getLicenses, formatPrice } from "../catalog";
import { goToCheckout } from "../utils/goToCheckout";
import { formatLongDate } from "../utils/formatLongDate";
import { isRenewal, newExpiry, periodName, purchaseBlocker } from "../utils/licenseRules";
import { loadInBrowser, loadOnServer, usePageData } from "../utils/pageData";
import { pageHeaders } from "../utils/cacheHeaders";

const loadPage = async (_params, options) => ({ licenses: await getLicenses(options) });

export const loader = ({ params }) => loadOnServer(() => loadPage(params));
export const clientLoader = ({ params }) => loadInBrowser(() => loadPage(params, { staleOk: true }));
export const headers = pageHeaders;

export function meta() {
  return [
    { title: "Choose Your License - Ouroboros Printables" },
    { name: "description", content: "Choose your license." },
  ];
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-green-700" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

/** Back to where the buyer was asked to get a license. */
function PageBackLink({ redirect }) {
  if (redirect === "/checkout") return <BackLink to="/cart">Back to Cart</BackLink>;
  if (redirect === "/profile") return <BackLink to="/profile">Back to Profile</BackLink>;
  return <BackLink to="/shop">Continue Shopping</BackLink>;
}

function LicenseOption({ license, currency, user, isSelected, onSelect }) {
  const id = `license-${license._id}`;
  const isCurrent = isRenewal(user, license._id);
  const blocker = purchaseBlocker(user, license._id);
  const disabled = !!blocker && !isCurrent;

  return (
    <div
      className={`relative flex flex-col rounded-xl border bg-white p-5 shadow-sm transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-900 sm:p-6 ${
        isSelected ? "border-primary-900 ring-1 ring-primary-900" : `border-primary-200 ${disabled ? "" : "hover:border-primary-400"}`
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-primary text-title-card text-primary-900">
          {/* The label covers the whole card, so a click anywhere selects it. */}
          <label htmlFor={id} className={`after:absolute after:inset-0 after:rounded-xl ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
            {license.title}
          </label>
        </h2>
        <input
          type="radio"
          id={id}
          name="license"
          value={license._id}
          checked={isSelected}
          disabled={disabled}
          onChange={onSelect}
          aria-describedby={`${id}-details`}
          className="mt-1 h-5 w-5 shrink-0 accent-primary-900 focus:outline-none"
        />
      </div>

      <div id={`${id}-details`} className="flex flex-1 flex-col">
        <p className="mt-4 flex flex-wrap items-baseline gap-x-2 text-primary-900">
          <span className="font-primary text-price-main tabular-nums">{formatPrice(license.price, currency)}</span>
          <span className="font-secondary text-detail text-primary-600">for {periodName(license)}</span>
        </p>
        <p className="mt-4 whitespace-pre-line font-secondary text-detail text-primary-600">{license.description}</p>
        <ul className="mb-5 mt-5 space-y-2 border-t border-primary-200 pt-5 font-secondary text-detail text-primary-900">
          {license.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <CheckIcon />
              <span className="block first-letter:uppercase">{feature}</span>
            </li>
          ))}
        </ul>
        {isCurrent && (
          <p className="mt-auto rounded-lg bg-green-50 px-3 py-2 font-secondary text-detail text-green-800">
            <span className="block font-semibold">Your current license</span>
            {user.licenseExpiresAt
              ? `Active until ${formatLongDate(user.licenseExpiresAt)}. Renew it to add ${periodName(license)}.`
              : "No end date"}
          </p>
        )}
        {disabled && <p className="mt-auto rounded-lg bg-primary-100 px-3 py-2 font-secondary text-detail text-primary-700">{blocker}</p>}
      </div>
    </div>
  );
}

const SKELETON = "animate-pulse rounded motion-reduce:animate-none";

function LicensesSkeleton() {
  return (
    <div role="status" className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:gap-8">
      <span className="sr-only">Loading licenses</span>
      <div className="grid gap-6 sm:grid-cols-2 lg:col-span-2">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-4 rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-6">
            <div className={`h-6 w-3/4 bg-primary-200 ${SKELETON}`} />
            <div className={`h-8 w-1/3 bg-primary-200 ${SKELETON}`} />
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className={`h-4 bg-primary-100 ${SKELETON}`} />
            ))}
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-xl border border-primary-200 bg-white p-5 shadow-sm sm:p-6">
        <div className={`h-5 w-32 bg-primary-200 ${SKELETON}`} />
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-4 bg-primary-100 ${SKELETON}`} />
        ))}
        <div className={`h-12 bg-primary-200 ${SKELETON}`} />
      </div>
    </div>
  );
}

export default function Licenses() {
  const { currency } = useSettings();
  const { user, isInitializing, refreshUser, applyLocalLicense } = useAuth();
  const location = useLocation();
  // Until the buyer picks one, it's the one they have. After a full page load
  // that's known only once their sign-in is restored.
  const [pickedLicense, setPickedLicense] = useState(null);
  const selectedLicense = pickedLicense || (user?.license === "enterprise" ? "enterprise" : "commercial");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParams = searchParams.get("redirect");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const { page, failed: loadFailed, retry } = usePageData(() => loadPage());
  const licenses = page?.licenses ?? [];
  const [success, setSuccess] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  useEffect(() => {
    // Check for success query param
    if (searchParams.get("success") === "true") {
      setSuccess(true);
      setIsActivating(true);
      const boughtLicense = searchParams.get("license");
      // Only for a renewal: when the license ended before it. The buyer has this
      // license already, so the new end date is what shows the payment arrived.
      const renewedFrom = searchParams.get("from");
      
      // Poll for user update
      const pollInterval = setInterval(async () => {
        try {
          const updatedUser = await refreshUser();
          const isActive = boughtLicense
            ? updatedUser?.license === boughtLicense &&
              (!renewedFrom || new Date(updatedUser.licenseExpiresAt) > new Date(renewedFrom))
            : updatedUser?.license && updatedUser.license !== "free";
          if (isActive) {
            setSuccess(false);
            setIsActivating(false);
            clearInterval(pollInterval);
            clearTimeout(timeout);
            
            // Redirect if we have a redirect param
            if (redirectParams) {
              navigate(redirectParams);
            } else {
              navigate("/profile");
            }
          }
        } catch (err) {
          console.error("Polling error:", err);
        }
      }, 3000);

      // Stop polling after 30 seconds to avoid infinite loops
      const timeout = setTimeout(() => {
        clearInterval(pollInterval);
        setIsActivating(false);
        setPaymentNotice("Your payment is still being confirmed. Please check your profile in a few minutes before buying again.");
      }, 30000);

      return () => {
        clearInterval(pollInterval);
        clearTimeout(timeout);
      };
    }
    // Not refreshUser: it's new after every check, which would restart the 30 seconds.
  }, [searchParams]);

  useEffect(() => {
    const handlePaymentSuccess = () => {
      // Payment was successful, now we can confidently update the UI.
      // Wait a moment for webhooks to process on the backend, then refresh user.
      applyLocalLicense(selectedLicense);
      setSuccess(true);
      setIsActivating(true);
      
      setTimeout(() => {
        refreshUser().finally(() => {
          setIsActivating(false);
          // If we are in the overlay, it might still be open. 
          // Redirecting or refreshing state will happen.
        });
      }, 2000);
    };

    window.addEventListener("lemon-squeezy-success", handlePaymentSuccess);
    return () => window.removeEventListener("lemon-squeezy-success", handlePaymentSuccess);
  }, [selectedLicense, applyLocalLicense, refreshUser]);

  const renews = isRenewal(user, selectedLicense);

  const handleContinue = async () => {
    try {
      setIsProcessing(true);
      setError("");
      const token = window.localStorage.getItem("token");
      if (!token) throw new Error("Please sign in first.");
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
      const res = await fetch(`${apiUrl}/orders/license`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          licenseType: selectedLicense, 
          renew: renews,
          customerEmail: user?.email,
          redirect: redirectParams 
        }),
      });
      const data = await res.json();
      // The license changed since this page was opened, maybe in another tab.
      if (res.status === 409) refreshUser().catch(() => {});
      if (!res.ok) throw new Error(data.message || "Failed to start license checkout");

      if (data.provider === "stripe") {
        await goToCheckout(data.checkoutUrl);
        return;
      }

      if (!window.LemonSqueezy || !data.checkoutUrl) {
        throw new Error("LemonSqueezy is not ready. Please try again in a moment.");
      }

      // We should NOT optimistically update the UI here. 
      // The UI should only update when the payment is actually successful.
      
      // ── Open LemonSqueezy overlay (Robust Method) ─────────────────────────
      if (window.LemonSqueezy && data.checkoutUrl) {
        const checkoutLink = document.createElement("a");
        checkoutLink.href = data.checkoutUrl;
        checkoutLink.className = "lemonsqueezy-button";
        checkoutLink.style.display = "none";
        document.body.appendChild(checkoutLink);
        
        if (window.createLemonSqueezy) {
          window.createLemonSqueezy();
        }
        
        checkoutLink.click();
        document.body.removeChild(checkoutLink);
      } else if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }

    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to start license checkout.");
    } finally {
      setIsProcessing(false);
    }
  };

  const selected = licenses.find((license) => license._id === selectedLicense);
  const blocker = purchaseBlocker(user, selectedLicense);

  let content;
  if (isActivating) {
    content = (
      <div role="status" className="flex flex-col items-center rounded-xl border border-primary-200 bg-white px-6 py-16 text-center shadow-sm">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-900" />
        <p className="mt-5 font-primary text-title-card text-primary-900">{searchParams.get("from") ? "Renewing" : "Activating"} your license…</p>
        <p className="mt-text max-w-prose font-secondary text-detail text-primary-600">Please wait while we confirm your payment. This usually takes a few seconds.</p>
      </div>
    );
  } else if (!page && !loadFailed) {
    content = <LicensesSkeleton />;
  } else if (loadFailed || !selected) {
    content = (
      <div className="rounded-xl border border-primary-200 bg-white px-6 py-12 text-center shadow-sm">
        <p className="font-primary text-title-card text-primary-900">The licenses couldn't be loaded</p>
        <button
          type="button"
          onClick={retry}
          className="mt-6 rounded-lg bg-primary-900 px-8 py-3 font-secondary font-semibold text-white transition-colors hover:bg-primary-800"
        >
          Try again
        </button>
      </div>
    );
  } else {
    let action;
    if (isInitializing) {
      action = <button type="button" disabled className={PANEL_BUTTON}>One moment…</button>;
    } else if (!user) {
      action = (
        <Link to={`/account?redirect=${encodeURIComponent(location.pathname + location.search)}`} className={PANEL_BUTTON}>
          Sign In to Continue
        </Link>
      );
    } else if (blocker) {
      action = <p className="mt-text font-secondary text-detail text-primary-300">{blocker}.</p>;
    } else {
      action = (
        <>
          {renews && (
            <p className="mt-text font-secondary text-detail text-primary-300">
              Renewing adds {periodName(selected)} to the license you have.
            </p>
          )}
          <button type="button" onClick={handleContinue} disabled={isProcessing} className={PANEL_BUTTON}>
            {isProcessing ? "Opening payment…" : renews ? "Renew License" : "Continue to Payment"}
          </button>
          {error && <p role="alert" className="mt-3 font-secondary text-detail text-red-300">{error}</p>}
        </>
      );
    }

    content = (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:gap-8">
        <div role="radiogroup" aria-label="License" className="grid gap-6 sm:grid-cols-2 lg:col-span-2">
          {licenses.map((license) => (
            <LicenseOption
              key={license._id}
              license={license}
              currency={currency}
              user={user}
              isSelected={selectedLicense === license._id}
              onSelect={() => {
                setPickedLicense(license._id);
                setError("");
              }}
            />
          ))}
        </div>
        <OrderSummary
          rows={[
            ["License", selected.title],
            renews && !blocker && ["Current end date", formatLongDate(user.licenseExpiresAt)],
            // Depends on the license the visitor has, so it waits for the sign-in.
            !blocker && [renews ? "New end date" : "Valid until", isInitializing ? "…" : formatLongDate(newExpiry(user, selected))],
          ].filter(Boolean)}
          total={formatPrice(selected.price, currency)}
          action={action}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
      <PageBackLink redirect={redirectParams} />
      <h1 className="font-primary text-title-page text-primary-900">Choose Your License</h1>
      <p className="mt-text font-secondary text-primary-600">Pay once. Your license doesn't renew by itself.</p>
      {paymentNotice && (
        <p role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 font-secondary text-detail text-amber-900">{paymentNotice}</p>
      )}
      <div className="mt-8">{content}</div>
    </div>
  );
}
