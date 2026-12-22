import { useState, useEffect } from "react";
import { Link } from "react-router";
import { getCategories } from "../catalog";
import ArrowRight from "../components/ArrowRight";

export function meta() {
  return [
    { title: "All Categories – Ouroboros Printables" },
    { name: "description", content: "Browse our collection of premium digital products." },
  ];
}

export default function Shop() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
      <div className="mb-10">
        <h1 className="font-primary text-title-page text-primary-900 max-sm:text-title-section">All Categories</h1>
        <p className="mt-text font-secondary text-primary-600 max-sm:text-hero-body">Browse our collection of premium digital products</p>
      </div>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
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
          categories.map((cat) => (
            <Link
              key={cat.id || cat._id || cat.slug}
              to={`/shop/category/${cat.id || cat._id || cat.slug}`}
              className="overflow-hidden rounded-xl bg-white p-6 shadow-md transition hover:shadow-lg"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-lg bg-primary-100">
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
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
