import { Link } from "../navigation";

export function Footer() {
  return (
    <footer className="border-t border-primary-200 bg-primary-50">
      <div className="mx-auto max-w-[90rem] px-6 py-12 sm:px-8">
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-10 lg:grid-cols-3">
          <div>
            <h3 className="font-primary text-title-item text-primary-900">Disclaimer</h3>
            <p className="mt-text font-secondary text-detail text-primary-600">
              All products are instantly downloadable upon purchase. See <Link to="/policies" className="underline hover:text-primary-900">purchase policies</Link> for details.
            </p>
          </div>
          <div>
            <h3 className="font-primary text-title-item text-primary-900">Shop</h3>
            <ul className="mt-[0.1875rem] font-secondary text-detail font-medium text-primary-700">
              <li><Link to="/shop" className="inline-block py-[0.1875rem] hover:text-primary-900">All Categories</Link></li>
              <li><Link to="/shop/category/literature" className="inline-block py-[0.1875rem] hover:text-primary-900">Literature</Link></li>
              <li><Link to="/shop/category/education" className="inline-block py-[0.1875rem] hover:text-primary-900">Education</Link></li>
              <li><Link to="/shop/category/organisation" className="inline-block py-[0.1875rem] hover:text-primary-900">Organisation</Link></li>
              <li><Link to="/shop/category/stationary" className="inline-block py-[0.1875rem] hover:text-primary-900">Stationary</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-primary text-title-item text-primary-900">Support</h3>
            <ul className="mt-[0.1875rem] font-secondary text-detail font-medium text-primary-700">
              <li><Link to="/about" className="inline-block py-[0.1875rem] hover:text-primary-900">Contact Us</Link></li>
              <li><Link to="/policies" className="inline-block py-[0.1875rem] hover:text-primary-900">Policies</Link></li>
              <li>
                <a href="mailto:support@ouroborosprintables.com" className="inline-block py-[0.1875rem] underline wrap-anywhere hover:text-primary-900">support@ouroborosprintables.com</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-primary-200 pt-6 text-center">
          <p className="font-secondary text-label font-normal text-primary-500">© 2026 Ouroboros Printables. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
