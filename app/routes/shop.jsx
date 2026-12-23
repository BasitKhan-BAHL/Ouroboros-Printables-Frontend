import { Link } from "../navigation";
import { getCategories } from "../catalog";
import ArrowRight from "../components/ArrowRight";
import LoadFailed from "../components/LoadFailed";
import { loadInBrowser, loadOnServer, usePageData } from "../utils/pageData";
import { pageHeaders } from "../utils/cacheHeaders";

const loadPage = async (_params, options) => ({ categories: await getCategories(options) });

export const loader = ({ params }) => loadOnServer(() => loadPage(params));
export const clientLoader = ({ params }) => loadInBrowser(() => loadPage(params, { staleOk: true }));
export const headers = pageHeaders;

export function meta() {
  return [
    { title: "All Categories - Ouroboros Printables" },
    { name: "description", content: "Browse our collection of premium digital products." },
  ];
}

// The first pictures are on screen at once, so they shouldn't wait.
const EAGER_IMAGES = 4;

export default function Shop() {
  const { page, failed, retry } = usePageData(() => loadPage());

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
      <div className="mb-10">
        <h1 className="font-primary text-title-page text-primary-900">All Categories</h1>
        <p className="mt-text font-secondary text-primary-600 max-sm:text-hero-body">Browse our collection of premium digital products</p>
      </div>
      {failed && <LoadFailed title="The categories couldn't be loaded" onRetry={retry} />}
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {!page && !failed ? (
          // Skeleton Loaders
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl bg-white p-6 shadow-md border border-slate-100">
              <div className="aspect-[4/3] rounded-lg bg-slate-200 animate-pulse"></div>
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-200 animate-pulse"></div>
              <div className="mt-text h-4 w-full rounded bg-slate-200 animate-pulse"></div>
              <div className="mt-text h-4 w-2/3 rounded bg-slate-200 animate-pulse"></div>
              <div className="mt-4 h-4 w-1/3 rounded bg-slate-200 animate-pulse"></div>
            </div>
          ))
        ) : (
          page?.categories.map((cat, i) => (
            <Link
              key={cat.id || cat._id || cat.slug}
              to={`/shop/category/${cat.id || cat._id || cat.slug}`}
              className="overflow-hidden rounded-xl bg-white p-6 shadow-md transition hover:shadow-lg"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-lg bg-primary-100">
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading={i < EAGER_IMAGES ? "eager" : "lazy"}
                  className="h-full w-full object-cover"
                />
              </div>
              <h2 className="mt-4 font-primary text-title-item text-primary-900">{cat.title}</h2>
              <p className="mt-text font-secondary text-detail text-primary-600">{cat.description}</p>
              <span className="mt-text inline-flex items-center gap-1 font-secondary text-detail font-semibold text-secondary-600">
                Browse collection
                <ArrowRight />
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
