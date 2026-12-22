/** The main button on the dark panel. */
export const PANEL_BUTTON =
  "mt-4 block w-full rounded-lg bg-white px-6 py-3 text-center font-secondary font-semibold text-primary-900 transition-colors hover:bg-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60";

/**
 * The summary card on the cart, checkout and licenses pages. `children` is an
 * optional list of what's being bought, `rows` the [label, value] lines above
 * the total, and `action` what to do next, shown under the total.
 */
export default function OrderSummary({ headerLink, children, rows, total, action }) {
  // Stripe works the tax out from the billing address, on its own page.
  const allRows = [...rows, ["Sales tax", "Shown before you pay"]];

  return (
    <section aria-labelledby="summary-title" className="overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="summary-title" className="font-primary text-title-card text-primary-900">Order Summary</h2>
          {headerLink}
        </div>
        {children}
        <dl className={`space-y-text font-secondary text-detail ${children ? "border-t border-primary-200 pt-4" : "mt-4"}`}>
          {allRows.map(([label, value]) => (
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
