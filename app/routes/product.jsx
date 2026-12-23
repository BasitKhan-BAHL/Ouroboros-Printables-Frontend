import { useEffect } from "react";
import { useParams } from "react-router";
import { Link, useNavigate } from "../navigation";
import { formatPrice, getCategory, getProduct } from "../catalog";
import { useSettings } from "../context/settings";
import { useCart } from "../context/cart";
import { useAuth } from "../context/auth";
import LoadFailed from "../components/LoadFailed";
import { loadInBrowser, loadOnServer, usePageData } from "../utils/pageData";
import { pageHeaders } from "../utils/cacheHeaders";

async function loadPage({ categoryId, productId }, options) {
  // The address already names the category, so ask for both at the same time.
  const [product, category] = await Promise.all([
    getProduct(productId, options),
    getCategory(categoryId, options).catch(() => null),
  ]);
  if (!product || category?._id === product.categoryId) return { product, category };
  return { product, category: await getCategory(product.categoryId, options) };
}

export const loader = ({ params }) => loadOnServer(() => loadPage(params));
export const clientLoader = ({ params }) => loadInBrowser(() => loadPage(params, { staleOk: true }));
export const headers = pageHeaders;

export function meta() {
  return [
    { title: "Product - Ouroboros Printables" },
    { name: "description", content: "Premium digital product." },
  ];
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-secondary-500">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-secondary-500">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

export default function Product() {
  const { currency, deliveryMethods } = useSettings();
  const { categoryId, productId } = useParams();
  const { page, failed, retry } = usePageData(() => loadPage({ categoryId, productId }));
  const { product, category } = page || {};
  const { addItem } = useCart();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  // The download button needs an up-to-date purchase history. It shows when that
  // arrives, without holding up the page.
  useEffect(() => {
    if (user) refreshUser().catch(() => {});
  }, [productId]);

  if (failed) {
    return (
      <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
        <LoadFailed title="This product couldn't be loaded" onRetry={retry} />
      </div>
    );
  }

  if (page && !product) {
    return <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8 text-center text-red-600">Product not found</div>;
  }

  return (
    <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
      <nav className="mb-8 font-secondary text-detail text-primary-500">
        <Link to="/" className="inline-block py-1 hover:text-primary-700">Home</Link>
        <span className="mx-2">&gt;</span>
        <Link to="/shop" className="inline-block py-1 hover:text-primary-700">Categories</Link>
        <span className="mx-2">&gt;</span>
        <Link to={product ? `/shop/category/${product.categoryId}` : '#'} className="inline-block py-1 hover:text-primary-700">{category?.title || 'Loading...'}</Link>
        <span className="mx-2">&gt;</span>
        <span className="text-primary-700">{product?.title || '...'}</span>
      </nav>
      {!page ? (
        // Skeleton Loaders
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl bg-white p-6 sm:p-12 shadow-sm border border-slate-100">
            <div className="aspect-square rounded-lg bg-slate-200 animate-pulse"></div>
          </div>
          <div>
            <div className="h-10 w-3/4 rounded bg-slate-200 animate-pulse"></div>
            <div className="mt-4 h-6 w-1/4 rounded bg-slate-200 animate-pulse"></div>
            <div className="mt-6 h-4 w-full rounded bg-slate-200 animate-pulse"></div>
            <div className="mt-text h-4 w-5/6 rounded bg-slate-200 animate-pulse"></div>
            <div className="mt-6 h-12 w-full rounded-lg bg-slate-200 animate-pulse"></div>
            <div className="mt-6 h-12 w-40 rounded-lg bg-slate-200 animate-pulse"></div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
               <div className="h-10 w-full rounded bg-slate-200 animate-pulse"></div>
               <div className="h-10 w-full rounded bg-slate-200 animate-pulse"></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl bg-secondary-100 p-6 sm:p-12 shadow-sm">
            <div className="aspect-square overflow-hidden rounded-lg bg-primary-100">
                <img
                  src={product?.image || category?.image || '/db-images/1.jpeg'}
                  alt={product.title}
                  fetchPriority="high"
                  className="h-full w-full object-cover"
                />
            </div>
          </div>
          <div>
            <h1 className="font-primary text-title-page text-primary-900">{product.title}</h1>
            <p className="mt-text font-primary text-price-main text-primary-900">{formatPrice(product.price, currency)}</p>
            <p className="mt-4 font-secondary text-primary-700">{product.description}</p>
            <div className="mt-6 rounded-lg bg-primary-100 px-4 py-3 font-secondary text-detail text-primary-700 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-primary-600">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              Instant PDF Download – Available immediately after purchase
            </div>
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => {
                  const pid = product._id || product.id;
                  if (!user) {
                    navigate(`/account?action=add_to_cart&productId=${pid}&redirect=${window.location.pathname}`);
                  } else if (!user.license) {
                    navigate(`/licenses?action=add_to_cart&productId=${pid}&redirect=${window.location.pathname}`);
                  } else {
                    addItem(pid);
                    navigate("/cart");
                  }
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-900 px-6 py-3 font-secondary font-semibold text-white hover:bg-primary-800"
              >
                <CartIcon />
                Add to Cart
              </button>

              {user?.purchasedProducts?.includes(product._id || product.id) && deliveryMethods?.directDownload !== false && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const token = window.localStorage.getItem("token");
                      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
                      const pid = product._id || product.id;
                      
                      const response = await fetch(`${apiUrl}/products/${pid}/download`, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      
                      if (!response.ok) {
                        const errorData = await response.json().catch(() => ({}));
                        if (response.status === 404 || errorData.message === "Product file not found.") {
                          alert("No file exists for this product yet. Please contact support.");
                          return;
                        }
                        throw new Error(errorData.message || "Download failed");
                      }
                      
                      const blob = await response.blob();
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = product.fileName || `${product.title}.pdf`;
                      document.body.appendChild(a);
                      a.click();
                      window.URL.revokeObjectURL(url);
                    } catch (err) {
                      alert("Failed to download file: " + err.message);
                    }
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-secondary-500 bg-white px-6 py-2.5 font-secondary font-semibold text-secondary-600 hover:bg-secondary-50 transition-all shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download Now
                </button>
              )}
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-100 text-secondary-500">
                  <CheckIcon />
                </div>
                <div>
                  <p className="font-secondary font-semibold text-primary-900">Instant Delivery</p>
                  <p className="font-secondary text-detail text-primary-600">Download immediately</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-100 text-secondary-500">
                  <LockIcon />
                </div>
                <div>
                  <p className="font-secondary font-semibold text-primary-900">Secure Payment</p>
                  <p className="font-secondary text-detail text-primary-600">Protected Checkout</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
