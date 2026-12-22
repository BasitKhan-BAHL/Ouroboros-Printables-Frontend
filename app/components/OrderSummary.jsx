/**
 * The summary card on the cart and checkout pages. `children` is an optional
 * list of what's being bought, `delivery` an optional row, and `action` what to
 * do next, shown under the total.
 */
export default function OrderSummary({ headerLink, children, subtotal, delivery, total, action }) {
  const rows = [
    ["Subtotal", subtotal],
    delivery && ["Delivery", delivery],
    // Stripe works it out from the billing address, on its own page.
    ["Sales tax", "Shown before you pay"],
  ].filter(Boolean);

  return (
    <section aria-labelledby="summary-title" className="overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="summary-title" className="font-primary text-title-card text-primary-900">Order Summary</h2>
          {headerLink}
        </div>
        {children}
        <dl className={`space-y-text font-secondary text-detail ${children ? "border-t border-primary-200 pt-4" : "mt-4"}`}>
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-primary-600">{label}</dt>
              <dd className="text-right tabular-nums text-primary-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* The same dark panel as the receipt and the license card. */}
      <div className="bg-primary-900 px-5 py-4 text-white sm:px-6">
        <div className="flex items-baseline justify-between gap-4 font-primary text-title-card">
          <span>Total</span>
          <span className="tabular-nums">{total}</span>
        </div>
        {action}
      </div>
    </section>
  );
}
