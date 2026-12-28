// The graphs on the overview. The figures come from the server's
// utils/salesCharts.js, already added up per day and per month.
import { useId, useState } from "react";
import { formatPrice } from "../../catalog";
import { CARD, SECONDARY, TABLE } from "./ui";

const RANGES = {
  days: { name: "Last 30 days", unit: "day" },
  months: { name: "Last 12 months", unit: "month" },
};

// A color always means the same thing. The orange and blue also stay apart for
// color-blind readers, and both stand out enough on white.
const PRODUCTS = "bg-secondary-600";
const LICENSES = "bg-[#2563eb]";
const NEUTRAL = "bg-primary-800";

const REVENUE = [
  { key: "products", name: "Products", color: PRODUCTS },
  { key: "licenses", name: "Licenses", color: LICENSES },
];
const ORDERS = [{ key: "orders", name: "Orders", color: NEUTRAL }];
const CUSTOMERS = [{ key: "customers", name: "New customers", color: NEUTRAL }];

/** "2026-12-28" or "2026-12", as the server names them, in words. */
function periodText(period, options) {
  const date = new Date(`${period.length === 7 ? `${period}-01` : period}T12:00:00Z`);
  return date.toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
}
const longPeriod = (period) =>
  periodText(period, period.length === 7 ? { month: "long", year: "numeric" } : { weekday: "short", day: "numeric", month: "long" });
const shortPeriod = (period) =>
  periodText(period, period.length === 7 ? { month: "short" } : { day: "numeric", month: "short" });

/** Round numbers from 0 to just above `max`, about four steps. */
function axisTicks(max, wholeNumbers) {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  let step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough);
  if (wholeNumbers) step = Math.max(1, step);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

function tickText(value, ticks, symbol) {
  const largest = ticks[ticks.length - 1];
  if (largest >= 10000) return `${symbol}${value / 1000}K`;
  return `${symbol}${ticks[1] < 1 ? value.toFixed(2) : value.toLocaleString("en-GB")}`;
}

const sum = (points, key) => points.reduce((total, point) => total + point[key], 0);

/** The table version of a graph: the newest first, without the empty periods. */
function PeriodTable({ points, series, format, unit, what }) {
  const rows = points.filter((point) => series.some(({ key }) => point[key] > 0)).reverse();
  return (
    <>
      <table className={`${TABLE} mt-4 tabular-nums`}>
        <thead className="border-b border-primary-200 text-label text-primary-600">
          <tr>
            <th scope="col" className="py-2 pr-3 capitalize">{unit}</th>
            {series.map(({ key, name }) => <th key={key} scope="col" className="py-2 pl-3 text-right">{name}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-primary-100">
          {rows.map((point) => (
            <tr key={point.period}>
              <th scope="row" className="py-2 pr-3 font-normal text-primary-700">{longPeriod(point.period)}</th>
              {series.map(({ key }) => <td key={key} className="py-2 pl-3 text-right">{format(point[key])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length < points.length && (
        <p className="mt-3 text-label font-normal text-primary-600">
          {unit === "day" ? "Days" : "Months"} with no {what} are left out to keep this table short.
        </p>
      )}
    </>
  );
}

/** A column per day or month. With several series, their parts are stacked. */
function Columns({ title, points, series, format, symbol = "", wholeNumbers, unit }) {
  const [active, setActive] = useState(null); // which column is pointed at
  const totals = points.map((point) => series.reduce((total, { key }) => total + point[key], 0));
  const ticks = axisTicks(Math.max(...totals), wholeNumbers);
  const top = ticks[ticks.length - 1];
  const labels = ticks.map((tick) => tickText(tick, ticks, symbol));
  const last = points.length - 1;
  // Every week or every month, counted back from now. Phones show every other one.
  const labelEvery = unit === "day" ? 7 : 1;

  const pointAt = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const index = Math.floor(((e.clientX - box.left) / box.width) * points.length);
    setActive(Math.min(last, Math.max(0, index)));
  };
  const onKeyDown = (e) => {
    const moves = { ArrowLeft: (i) => i - 1, ArrowRight: (i) => i + 1, Home: () => 0, End: () => last };
    if (e.key === "Escape") setActive(null);
    if (!moves[e.key]) return;
    e.preventDefault();
    setActive((i) => Math.min(last, Math.max(0, i === null ? last : moves[e.key](i))));
  };

  // Moves along with the column, but never past the sides of the graph.
  const across = active === null ? 0 : ((active + 0.5) / points.length) * 100;

  return (
    <div className="mt-5 grid flex-1 grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(11rem,1fr)_auto] gap-x-2 text-label font-normal tabular-nums text-primary-600">
      <div aria-hidden="true" className="relative">
        {/* Unseen, it makes the column as wide as its widest number. */}
        <span className="invisible">{labels.reduce((a, b) => (b.length > a.length ? b : a))}</span>
        {ticks.map((tick, i) => (
          <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / top) * 100}%` }}>{labels[i]}</span>
        ))}
      </div>

      <div
        role="group"
        tabIndex={0}
        aria-label={`${title} per ${unit}. The left and right arrow keys read out each ${unit}.`}
        onPointerMove={pointAt}
        onPointerDown={pointAt}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        className="relative touch-pan-y rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-900"
      >
        {ticks.map((tick) => (
          <div key={tick} className={`absolute inset-x-0 h-px ${tick === 0 ? "bg-primary-300" : "bg-primary-200"}`} style={{ bottom: `${(tick / top) * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex">
          {points.map((point, i) => {
            const parts = series.filter(({ key }) => point[key] > 0);
            return (
              <div key={point.period} className={`flex h-full min-w-0 flex-1 flex-col-reverse items-center ${i === active ? "bg-primary-900/5" : ""}`}>
                {parts.map(({ key, color }, part) => (
                  <div
                    key={key}
                    className={`min-h-0.5 w-7/10 max-w-6 shrink-0 forced-color-adjust-none ${color} ${part === parts.length - 1 ? "rounded-t-sm" : ""} ${part > 0 ? "mb-0.5" : ""}`}
                    style={{ height: `calc(${(point[key] / top) * 100}% - ${part > 0 ? 2 : 0}px)` }}
                  />
                ))}
              </div>
            );
          })}
        </div>
        <div aria-live="polite">
          {active !== null && (
            <div
              className="pointer-events-none absolute z-10 rounded-lg border border-primary-200 bg-white px-3 py-2 whitespace-nowrap shadow-lg"
              style={{ left: `${across}%`, transform: `translateX(-${across}%)`, bottom: `calc(${(totals[active] / top) * 100}% + 0.5rem)` }}
            >
              <p>{longPeriod(points[active].period)}</p>
              {[...series].reverse().map(({ key, name, color }) => (
                <p key={key} className="mt-0.5 flex items-center gap-2">
                  {series.length > 1 && <span className={`h-[3px] w-3 rounded-full forced-color-adjust-none ${color}`} />}
                  <span className="font-semibold text-primary-900">{format(points[active][key])}</span>
                  {name.toLowerCase()}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      <div aria-hidden="true" className="relative col-start-2 mt-2 h-5">
        {points.map((point, i) =>
          (last - i) % labelEvery === 0 ? (
            <span
              key={point.period}
              className={`absolute whitespace-nowrap ${((last - i) / labelEvery) % 2 ? "max-sm:hidden" : ""}`}
              // Under the middle of its column, but the last date has no room for that.
              style={unit === "day" && i === last ? { right: 0 } : { left: `${((i + 0.5) / points.length) * 100}%`, transform: "translateX(-50%)" }}
            >
              {shortPeriod(point.period)}
            </span>
          ) : null
        )}
      </div>
    </div>
  );
}

function ChartCard({ title, total, note, empty, className = "", children }) {
  const titleId = useId();
  return (
    <figure aria-labelledby={titleId} className={`${CARD} flex min-w-0 flex-col p-4 font-secondary sm:p-5 ${className}`}>
      <figcaption>
        <h3 id={titleId} className="text-detail text-primary-600">{title}</h3>
        {total !== undefined && <p className="mt-1 font-primary text-title-section text-primary-900">{total}</p>}
        {note && <p className="mt-1 text-label font-normal text-primary-600">{note}</p>}
      </figcaption>
      {empty ? (
        <p className="flex min-h-32 flex-1 items-center justify-center text-center text-detail text-primary-600">{empty}</p>
      ) : (
        children
      )}
    </figure>
  );
}

function PeriodChart({ title, total, note, empty, className, asTable, series, ...chart }) {
  const Chart = asTable ? PeriodTable : Columns;
  return (
    <ChartCard title={title} total={total} note={note} empty={empty} className={className}>
      {/* The table has the names above its columns. */}
      {series.length > 1 && !asTable && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-label font-normal text-primary-600">
          {series.map(({ key, name, color }) => (
            <li key={key} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-xs forced-color-adjust-none ${color}`} />
              {name}
              <span className="font-medium text-primary-900">{chart.format(sum(chart.points, key))}</span>
            </li>
          ))}
        </ul>
      )}
      <Chart title={title} series={series} {...chart} />
    </ChartCard>
  );
}

/** Every bar has its name and number beside it, so this one needs no table. */
function BestSellers({ products, empty, className }) {
  const most = products[0]?.sold;
  return (
    <ChartCard title="Best sellers" note="Copies sold" empty={empty} className={className}>
      <ol className="mt-5 space-y-4">
        {products.map(({ title, sold }, i) => (
          <li key={i}>
            <p className="line-clamp-2 text-detail text-primary-900 wrap-anywhere">{title}</p>
            <div className="mt-1.5 flex items-center gap-2">
              {/* The number keeps its own room at the end of the longest bar. */}
              <div className={`h-3 rounded-r-sm forced-color-adjust-none ${PRODUCTS}`} style={{ width: `calc((100% - 3rem) * ${sold / most})` }} />
              <span className="text-detail font-medium tabular-nums text-primary-900">{sold}</span>
            </div>
          </li>
        ))}
      </ol>
    </ChartCard>
  );
}

function RangePicker({ value, onChange }) {
  return (
    <fieldset className="flex rounded-lg border border-primary-300 bg-white p-0.5">
      <legend className="sr-only">Period</legend>
      {Object.entries(RANGES).map(([range, { name }]) => (
        <label
          key={range}
          className="cursor-pointer rounded-md px-3 py-1.5 font-secondary text-detail font-medium text-primary-600 transition-colors hover:text-primary-900 has-checked:bg-primary-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-900 pointer-coarse:py-2.5"
        >
          <input type="radio" name="sales-period" value={range} checked={value === range} onChange={() => onChange(range)} className="sr-only" />
          {name}
        </label>
      ))}
    </fieldset>
  );
}

export default function SalesCharts({ charts, currency }) {
  const [range, setRange] = useState("days");
  const [asTable, setAsTable] = useState(false);
  const { points, bestSellers } = charts[range];
  const { name, unit } = RANGES[range];
  const money = (amount) => formatPrice(amount, currency);
  const nothing = (what) => `No ${what} in the ${name.toLowerCase()}.`;

  const revenue = sum(points, "products") + sum(points, "licenses");
  const orders = sum(points, "orders");
  const customers = sum(points, "customers");
  const shared = { points, unit, asTable };

  return (
    <section aria-labelledby="sales">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 id="sales" className="font-primary text-title-item text-primary-900">Sales</h2>
        <RangePicker value={range} onChange={setRange} />
        <button type="button" onClick={() => setAsTable((v) => !v)} className={`${SECONDARY} sm:ml-auto`}>
          {asTable ? "Show as graphs" : "Show as tables"}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-6">
        <PeriodChart
          {...shared}
          title="Revenue"
          total={money(revenue)}
          note="Products and licenses, without tax"
          what="sales"
          empty={revenue > 0 ? null : nothing("sales")}
          series={REVENUE}
          format={money}
          symbol={currency}
          className="lg:col-span-4"
        />
        <BestSellers products={bestSellers} empty={bestSellers.length ? null : nothing("products sold")} className="lg:col-span-2" />
        <PeriodChart
          {...shared}
          title="Orders"
          total={orders}
          what="orders"
          empty={orders ? null : nothing("orders")}
          series={ORDERS}
          format={String}
          wholeNumbers
          className="lg:col-span-3"
        />
        <PeriodChart
          {...shared}
          title="New customers"
          total={customers}
          what="new customers"
          empty={customers ? null : nothing("new customers")}
          series={CUSTOMERS}
          format={String}
          wholeNumbers
          className="lg:col-span-3"
        />
      </div>
    </section>
  );
}
