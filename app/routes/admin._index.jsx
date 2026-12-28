import { useEffect, useState } from "react";
import { Link } from "../navigation";
import { getStats, formatPrice } from "../catalog";
import { CARD, EmptyState, LoadError, PageHeader, PRIMARY, SECONDARY, TABLE, TD, TH } from "../components/admin/ui";
import Icon from "../components/admin/Icon";
import SalesCharts from "../components/admin/SalesCharts";
import { useSettings } from "../context/settings";

const LINK = "text-primary-600 underline underline-offset-4 hover:text-primary-900";

function Figure({ label, value, children }) {
  return (
    <div className="bg-white p-4 sm:p-5">
      <dt className="text-detail text-primary-600">{label}</dt>
      <dd>
        <p className="mt-1 font-primary text-title-section tabular-nums text-primary-900">{value}</p>
        <p className="mt-1 text-label font-normal text-primary-600">{children}</p>
      </dd>
    </div>
  );
}

const STATUS = {
  paid: ["Paid", "bg-green-100 text-green-800"],
  pending: ["Payment pending", "bg-blue-100 text-blue-800"],
  failed: ["Failed", "bg-red-100 text-red-800"],
  refunded: ["Refunded", "bg-primary-100 text-primary-700"],
};

function Status({ status }) {
  const [label, colors] = STATUS[status] || [status, STATUS.refunded[1]];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-badge tracking-normal whitespace-nowrap ${colors}`}>{label}</span>;
}

const shortDate = (date) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const itemNames = (items) => items.map(({ title, quantity }) => (quantity > 1 ? `${title} × ${quantity}` : title)).join(", ");

function RecentOrders({ orders, currency }) {
  return (
    <section aria-labelledby="recent-orders" className={`${CARD} overflow-hidden`}>
      <h2 id="recent-orders" className="px-4 py-4 font-primary text-title-item text-primary-900 sm:px-5">Recent orders</h2>
      {orders.length === 0 ? (
        <div className="border-t border-primary-200">
          <EmptyState icon="products" title="No orders yet">New orders show up here once a customer has paid.</EmptyState>
        </div>
      ) : (
        <table className={`${TABLE} border-t border-primary-200`}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Order</th>
              <th scope="col" className={`${TH} hidden sm:table-cell`}>Customer</th>
              <th scope="col" className={`${TH} hidden sm:table-cell`}>Status</th>
              <th scope="col" className={`${TH} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-100">
            {orders.map((order) => (
              <tr key={order._id}>
                <td className={TD}>
                  <p className="line-clamp-2 font-medium wrap-anywhere">{itemNames(order.items)}</p>
                  <p className="mt-0.5 text-label font-normal text-primary-600">
                    {shortDate(order.createdAt)} <span className="ml-1 whitespace-nowrap">#{order._id.slice(-8).toUpperCase()}</span>
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-primary-700 sm:hidden">
                    <Status status={order.paymentStatus} />
                    <span className="wrap-anywhere">{order.customerName}</span>
                  </p>
                </td>
                <td className={`${TD} hidden text-primary-700 wrap-anywhere sm:table-cell`}>{order.customerName}</td>
                <td className={`${TD} hidden sm:table-cell`}><Status status={order.paymentStatus} /></td>
                <td className={`${TD} text-right font-medium tabular-nums`}>{formatPrice(order.total, order.currencySymbol || currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function ShopSummary() {
  const { settings, currency, deliveryMethods } = useSettings();
  const { banner, payment_provider: provider } = settings;
  const onScreens = [banner?.showDesktop && "computers", banner?.showMobile && "phones"].filter(Boolean);
  const rows = [
    ["Currency", currency],
    provider && ["Payments", provider === "stripe" ? "Stripe" : "Lemon Squeezy"],
    ["Delivery", [deliveryMethods.directDownload && "Download", deliveryMethods.email && "Email"].filter(Boolean).join(" and ")],
    banner && ["Banner", onScreens.length ? `On ${onScreens.join(" and ")}` : "Hidden"],
  ].filter(Boolean);

  return (
    <section aria-labelledby="shop-summary" className={CARD}>
      <div className="flex items-baseline justify-between gap-4 px-4 pt-4 pb-3 sm:px-5">
        <h2 id="shop-summary" className="font-primary text-title-item text-primary-900">Shop settings</h2>
        <Link to="/admin/settings" className={`font-secondary text-detail ${LINK}`}>Edit</Link>
      </div>
      <dl className="divide-y divide-primary-100 px-4 pb-2 font-secondary text-detail sm:px-5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-primary-600">{label}</dt>
            <dd className="text-right font-medium text-primary-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function OverviewSkeleton() {
  return (
    <div role="status" className="animate-pulse space-y-6 motion-reduce:animate-none">
      <span className="sr-only">Loading</span>
      <div className="h-32 rounded-xl bg-primary-200" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-80 rounded-xl bg-primary-200 lg:col-span-2" />
        <div className="h-80 rounded-xl bg-primary-200" />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="h-80 rounded-xl bg-primary-200 xl:col-span-2" />
        <div className="h-52 rounded-xl bg-primary-200" />
      </div>
    </div>
  );
}

export default function AdminOverview() {
  const { currency } = useSettings();
  const [stats, setStats] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  const loadStats = async () => {
    setHasFailed(false);
    try {
      setStats(await getStats());
    } catch (err) {
      console.error(err);
      setHasFailed(true);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  let content = <OverviewSkeleton />;
  if (hasFailed) {
    content = <LoadError onRetry={loadStats}>The shop's figures couldn't be loaded.</LoadError>;
  } else if (stats) {
    content = (
      <div className="space-y-6">
        {/* The gaps show the color behind them, which draws the lines between the figures. */}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-primary-200 bg-primary-200 font-secondary shadow-sm lg:grid-cols-4">
          <Figure label="Revenue" value={formatPrice(stats.revenue, currency)}>From products, without tax</Figure>
          <Figure label="Orders" value={stats.orders}>Without unpaid checkouts</Figure>
          <Figure label="Products" value={stats.products}><Link to="/admin/products" className={LINK}>Manage products</Link></Figure>
          <Figure label="Categories" value={stats.categories}><Link to="/admin/categories" className={LINK}>Manage categories</Link></Figure>
        </dl>
        {/* These two are missing only while the server is a version behind the website. */}
        {stats.charts && <SalesCharts charts={stats.charts} currency={currency} />}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          {stats.recentOrders && (
            <div className="xl:col-span-2"><RecentOrders orders={stats.recentOrders} currency={currency} /></div>
          )}
          <ShopSummary />
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Overview" description="Sales, recent orders and the shop's settings at a glance.">
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/categories?add=1" className={SECONDARY}>Add category</Link>
          <Link to="/admin/products?add=1" className={PRIMARY}><Icon name="plus" size={16} />Add product</Link>
        </div>
      </PageHeader>
      {content}
    </>
  );
}
