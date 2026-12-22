import { Link } from "react-router";
import OrderSummary from "../components/OrderSummary";
import { useCart } from "../context/cart";
import { useAuth } from "../context/auth";
import { useSettings } from "../context/settings";
import { formatPrice } from "../catalog";
import { useIsBrowser } from "../utils/useIsBrowser";

export function meta() {
  return [
    { title: "Your Cart – Ouroboros Printables" },
    { name: "description", content: "Review your cart and proceed to checkout." },
  ];
}

function RemoveIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

function StepIcon({ plus }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12h14" />
      {plus && <path d="M12 5v14" />}
    </svg>
  );
}

const STEP_BUTTON =
  "grid h-11 w-11 place-items-center text-primary-900 transition-colors hover:bg-primary-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-900 disabled:cursor-not-allowed disabled:text-primary-300 disabled:hover:bg-transparent";

function CartItem({ item, currency, onIncrease, onDecrease, onRemove }) {
  const { product, quantity } = item;
  const productPath = `/shop/category/${product.categoryId}/${item.productId}`;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-4 p-4 sm:gap-x-6 sm:p-6">
      {/* The title is the link; this one only makes the picture clickable too. */}
      <Link to={productPath} tabIndex={-1} aria-hidden="true" className="sm:row-span-2">
        <img src={item.categoryImage} alt="" className="h-20 w-20 rounded-lg bg-primary-100 object-cover sm:h-28 sm:w-28" />
      </Link>
      <div className="min-w-0">
        <h2 className="font-primary text-title-item text-primary-900 wrap-anywhere">
          <Link to={productPath} className="underline-offset-4 hover:underline">{product.title}</Link>
        </h2>
        <p className="mt-text font-secondary text-detail tabular-nums text-primary-600">{formatPrice(product.price, currency)} each</p>
      </div>

      <div className="col-span-full flex items-center justify-between gap-4 sm:col-span-1 sm:col-start-2 sm:self-end">
        <div className="flex items-center gap-2">
          <div role="group" aria-label={`Quantity of ${product.title}`} className="flex items-center overflow-hidden rounded-lg border border-primary-200 bg-white">
            {/* Stops at 1, so a product only leaves the cart through Remove. */}
            <button type="button" aria-label="Decrease quantity" className={STEP_BUTTON} disabled={quantity <= 1} onClick={onDecrease}>
              <StepIcon />
            </button>
            <span aria-live="polite" className="min-w-8 text-center font-secondary font-semibold tabular-nums text-primary-900">{quantity}</span>
            <button type="button" aria-label="Increase quantity" className={STEP_BUTTON} onClick={onIncrease}>
              <StepIcon plus />
            </button>
          </div>
          <button
            type="button"
            aria-label={`Remove ${product.title}`}
            onClick={onRemove}
            className="inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-3 font-secondary text-detail text-primary-600 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <RemoveIcon />
            <span className="max-sm:hidden">Remove</span>
          </button>
        </div>
        <p className="font-secondary text-price tabular-nums text-primary-900">{item.lineTotalFormatted}</p>
      </div>
    </li>
  );
}

const PANEL_BUTTON =
  "mt-4 block w-full rounded-lg bg-white px-6 py-3 text-center font-secondary font-semibold text-primary-900 transition-colors hover:bg-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function NextStep({ user, isInitializing }) {
  if (user?.license === "free") {
    return (
      <>
        <p className="mt-text font-secondary text-detail text-primary-300">You need a paid license before you can buy products.</p>
        <Link to="/licenses?redirect=/checkout" className={PANEL_BUTTON}>Choose a License</Link>
      </>
    );
  }
  // While the sign-in is still being checked, checkout sorts out what's missing.
  const signedOut = !user && !isInitializing;
  return (
    <Link to={signedOut ? "/account?redirect=/checkout" : "/checkout"} className={PANEL_BUTTON}>
      Proceed to Checkout
    </Link>
  );
}

function ContinueShopping() {
  return (
    <Link to="/shop" className="mb-5 inline-flex items-center gap-1 py-1 font-secondary text-detail text-primary-600 hover:text-primary-900 transition">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
      Continue Shopping
    </Link>
  );
}

const SKELETON = "animate-pulse rounded motion-reduce:animate-none";

function CartSkeleton() {
  return (
    <div role="status" className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:gap-8">
      <span className="sr-only">Loading your cart</span>
      <div className="divide-y divide-primary-200 rounded-xl border border-primary-200 bg-white shadow-sm lg:col-span-2">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4 p-4 sm:gap-6 sm:p-6">
            <div className={`h-20 w-20 shrink-0 bg-primary-200 sm:h-28 sm:w-28 ${SKELETON}`} />
            <div className="flex-1 space-y-3">
              <div className={`h-4 w-1/2 bg-primary-200 ${SKELETON}`} />
              <div className={`h-3 w-20 bg-primary-100 ${SKELETON}`} />
            </div>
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

export default function Cart() {
  const { currency, deliveryMethods } = useSettings();
  const { items, subtotalFormatted, totalFormatted, totalQuantity, increment, decrement, removeItem, isLoading, loadFailed } = useCart();
  const isBrowser = useIsBrowser();
  const { user, isInitializing } = useAuth();

  // The saved cart is known only in the browser, and its products load after
  // that. Until then, don't say it's empty.
  if (!isBrowser || isLoading) {
    return (
      <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
        <ContinueShopping />
        <h1 className="font-primary text-title-page text-primary-900">Your Cart</h1>
        <CartSkeleton />
      </div>
    );
  }

  if (!items.length && loadFailed) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center sm:px-8">
        <h1 className="font-primary text-title-page text-primary-900">Your cart couldn't be loaded</h1>
        <p className="mt-text font-secondary text-primary-600">Nothing was removed from it. Please try again.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 rounded-lg bg-primary-900 px-8 py-3 font-secondary font-semibold text-white hover:bg-primary-800"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center sm:px-8">
        <div className="rounded-full bg-primary-200 p-6">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary-500">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
        </div>
        <h1 className="mt-8 font-primary text-title-page text-primary-900">Your cart is empty</h1>
        <p className="mt-text font-secondary text-primary-600">Browse our collection and add some products to your cart.</p>
        <Link
          to="/shop"
          className="mt-8 inline-block rounded-lg bg-primary-900 px-8 py-3 font-secondary font-semibold text-white hover:bg-primary-800"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
      <ContinueShopping />
      <h1 className="font-primary text-title-page text-primary-900">Your Cart ({totalQuantity})</h1>
      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:gap-8">
        <ul className="divide-y divide-primary-200 rounded-xl border border-primary-200 bg-white shadow-sm lg:col-span-2">
          {items.map((item) => (
            <CartItem
              key={item.productId}
              item={item}
              currency={currency}
              onIncrease={() => increment(item.productId)}
              onDecrease={() => decrement(item.productId)}
              onRemove={() => removeItem(item.productId)}
            />
          ))}
        </ul>
        <OrderSummary
          subtotal={subtotalFormatted}
          delivery={deliveryMethods.directDownload !== false ? "Instant download" : "By email"}
          total={totalFormatted}
          action={<NextStep user={user} isInitializing={isInitializing} />}
        />
      </div>
    </div>
  );
}
