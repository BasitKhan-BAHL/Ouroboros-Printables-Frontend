import { useParams } from "react-router";
import { Link } from "../navigation";
import { formatPrice, getCategory, getProducts } from "../catalog";
import { useSettings } from "../context/settings";
import LoadFailed from "../components/LoadFailed";
import { loadInBrowser, loadOnServer, usePageData } from "../utils/pageData";
import { pageHeaders } from "../utils/cacheHeaders";

async function loadPage({ categoryId }, options) {
  const [category, products] = await Promise.all([
    getCategory(categoryId, options),
    getProducts({ ...options, categoryId }),
  ]);
  return { category, products };
}

export const loader = ({ params }) => loadOnServer(() => loadPage(params));
export const clientLoader = ({ params }) => loadInBrowser(() => loadPage(params, { staleOk: true }));
export const headers = pageHeaders;

export function meta() {
  return [
    { title: "Category – Ouroboros Printables" },
    { name: "description", content: "Digital books and guides." },
  ];
}

// Shown in place of the product grid: an icon in a soft circle, a short
// message and a way on, matching the empty cart.
function CategoryMessage({ title, children }) {
  return (
    <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-primary-200 bg-white/60 px-6 py-16 text-center">
      <div className="rounded-full bg-primary-100 p-4 text-primary-500">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 22v-9" />
          <path d="M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.66 1.66 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z" />
          <path d="M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13" />
          <path d="M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.64 1.64 0 0 0 1.63 0z" />
        </svg>
      </div>
      <h2 className="mt-5 font-primary text-title-card text-primary-900">{title}</h2>
      <p className="mt-text max-w-sm font-secondary text-base text-primary-600">{children}</p>
      <Link
        to="/shop"
        className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-primary-900 px-5 py-2.5 font-secondary text-base font-semibold text-white transition hover:bg-primary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-900"
      >
        Browse all categories
        <span aria-hidden="true">&rarr;</span>
      </Link>
    </div>
  );
}

function ProductCard({ product, category, currency, isFirst }) {
  return (
    <Link
      to={`/shop/category/${category._id || category.slug}/${product._id || product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-md transition hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-900"
    >
      <div className="aspect-square overflow-hidden rounded-lg bg-primary-100">
        <img src={product.image || category.image} alt="" loading={isFirst ? "eager" : "lazy"} className="h-full w-full object-cover" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="line-clamp-2 font-primary text-title-item text-primary-900 wrap-anywhere">{product.title}</h2>
        {product.description && (
          <p className="mt-text line-clamp-2 font-secondary text-detail text-primary-600 wrap-anywhere">{product.description}</p>
        )}
        {/* At the bottom, so prices line up across a row of cards. */}
        <div className="mt-auto flex items-center justify-between gap-4 pt-5">
          <p className="font-secondary text-price tabular-nums text-primary-900">{formatPrice(product.price, currency)}</p>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-100 text-primary-900 transition-colors group-hover:bg-primary-900 group-hover:text-white" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function Category() {
  const { currency } = useSettings();
  const { categoryId } = useParams();
  const { page, failed, retry } = usePageData(() => loadPage({ categoryId }));
  const { category, products } = page || {};

  if (failed) {
    return (
      <div className="mx-auto max-w-[90rem] px-6 py-8 sm:px-8">
        <LoadFailed title="This category couldn't be loaded" onRetry={retry} />
      </div>
    );
  }

  if (page && !category) {
    return (
      <div className="mx-auto max-w-[90rem] px-6 py-8 sm:px-8">
        <CategoryMessage title="Category not found">
          This category may have been renamed or removed.
        </CategoryMessage>
      </div>
    );
  }

  const isEmpty = products?.length === 0;

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-8 sm:px-8">
      <nav className="mb-8 font-secondary text-detail text-primary-500">
        <Link to="/" className="inline-block py-1 hover:text-primary-700">Home</Link>
        <span className="mx-2">&gt;</span>
        <Link to="/shop" className="inline-block py-1 hover:text-primary-700">Categories</Link>
        <span className="mx-2">&gt;</span>
        <span className="text-primary-700">{category?.title || 'Loading...'}</span>
      </nav>
      <h1 className="font-primary text-title-page text-primary-900">{category?.title || '...'}</h1>
      <p className="mt-text font-secondary text-primary-600">
        {category?.description || '...'}
      </p>
      {isEmpty ? (
        <CategoryMessage title={`No products in ${category.title} yet`}>
          Check back soon, or explore the other categories in the meantime.
        </CategoryMessage>
      ) : (
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {!page ? (
            // Skeleton Loaders
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl bg-white shadow-md border border-slate-100">
                <div className="aspect-square bg-slate-200 animate-pulse"></div>
                <div className="p-5">
                  <div className="h-5 w-3/4 rounded bg-slate-200 animate-pulse"></div>
                  <div className="mt-3 h-4 w-full rounded bg-slate-200 animate-pulse"></div>
                  <div className="mt-6 h-6 w-1/3 rounded bg-slate-200 animate-pulse"></div>
                </div>
              </div>
            ))
          ) : (
            products.map((product, i) => (
              <ProductCard key={product._id || product.id} product={product} category={category} currency={currency} isFirst={i < 4} />
            ))
          )}
        </div>
      )}
    </div>
  );
}
