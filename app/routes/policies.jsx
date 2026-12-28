import { useState } from "react";
import { formatPrice, getLicenses } from "../catalog";
import { useSettings } from "../context/settings";
import { periodName } from "../utils/licenseRules";
import { loadInBrowser, loadOnServer, usePageData } from "../utils/pageData";
import { pageHeaders } from "../utils/cacheHeaders";

const loadPage = async (_params, options) => ({ licenses: await getLicenses(options) });

export const loader = ({ params }) => loadOnServer(() => loadPage(params));
export const clientLoader = ({ params }) => loadInBrowser(() => loadPage(params, { staleOk: true }));
export const headers = pageHeaders;

export function meta() {
  return [
    { title: "Policies & Updates - Ouroboros Printables" },
    { name: "description", content: "Important information about our policies and recent updates." },
  ];
}

const linkClass = "underline hover:text-primary-900";

// The shop moves from Lemon Squeezy to Stripe when its Stripe keys are set on the
// server, which then reports "stripe" here. Remove the Lemon Squeezy text after that.
const useStripe = () => useSettings().settings.payment_provider === "stripe";

function PaymentPrivacy() {
  if (!useStripe()) {
    return <p>For Lemon Squeezy's privacy practices, please refer to their official documentation as our payment processor.</p>;
  }
  return (
    <p>
      Stripe processes our payments. For its privacy practices, please refer to the{" "}
      <a href="https://stripe.com/privacy" className={linkClass}>Stripe Privacy Policy</a>.
    </p>
  );
}

function PaymentProvider() {
  const isStripe = useStripe();
  return (
    <div>
      <h4 className="font-primary text-title-item font-medium text-primary-900 max-sm:text-hero-body mb-text">
        {isStripe ? "About Stripe" : "About Lemon Squeezy"}
      </h4>
      <p>
        {isStripe
          ? "Our products are sold through Link, a Stripe company, which acts as our authorized reseller and payment processor. They handle secure transactions, tax collection, and compliance. The charge appears on your statement as LINK.COM."
          : "Lemon Squeezy acts as our authorized reseller and payment processor. They handle secure transactions, tax collection, and compliance."}
      </p>
    </div>
  );
}

function PaymentRefunds() {
  if (!useStripe()) return null;
  return (
    <p className="mt-text">
      In certain cases, Link can also refund a purchase within 60 days. You can ask{" "}
      <a href="https://support.link.com/topics/sold-through-link" className={linkClass}>Link support</a>. A refunded
      license or download stops working.
    </p>
  );
}

// The periods an admin can pick, as this page writes them.
const PERIOD_WORDS = {
  "1 month": "one (1) month",
  "3 months": "three (3) months",
  "6 months": "six (6) months",
  "1 year": "one (1) year",
};

/** What a license costs, as set in the admin. id is "commercial" or "enterprise". */
function LicensePrice({ licenses, id }) {
  const { settings, currency } = useSettings();
  const license = licenses.find((l) => l._id === id);
  // Until the server's settings are here, the currency is only a default. Those
  // settings always name the payment provider; the default ones don't.
  if (!license || !settings.payment_provider) return <li>The price is shown when you buy it (subject to change).</li>;
  return <li>Pricing starts from {formatPrice(license.price, currency)} (subject to change).</li>;
}

/** How long licenses last, as set in the admin. */
function LicenseDuration({ licenses }) {
  const periods = licenses.map((license) => PERIOD_WORDS[periodName(license)]);
  // Still true while the licenses are loading, or if they can't be loaded.
  let text = "Each license is valid from purchase for the period shown when you buy it.";
  if (new Set(periods).size === 1) {
    text = `All licenses are valid for ${periods[0]} from purchase.`;
  } else if (periods.length > 1) {
    text = licenses.map((license, i) => `The ${license.title} is valid for ${periods[i]} from purchase.`).join(" ");
  }
  return <p><span className="font-bold">License Duration:</span> {text} Continued use requires renewal.</p>;
}

const policies = [
  {
    id: "privacy",
    title: "Privacy Policy",
    open: false,
    content: (
      <div className="space-y-3 font-secondary text-primary-800">
        <p>We collect necessary information such as name, email, and billing details to process orders. We do not sell your data to third parties for marketing.</p>
        <p>We use cookies to maintain functionality and analyze site usage. You have the right to access, correct, or delete your personal data by contacting support.</p>
        <PaymentPrivacy />
      </div>
    ),
  },
  {
    id: "licensing",
    title: "Licensing & Usage",
    open: true,
    content: (
      <div className="space-y-3 font-secondary text-primary-800">
        <p className="font-semibold text-primary-900">Get started by creating an account and purchasing a license. Our model supports your business growth:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>All products are sold as digital PDF files.</li>
          <li>Commercial use is permitted for physical (hardcopy) products only.</li>
          <li>You are free to print and sell the designs under your own brand.</li>
          <li>You may set your own pricing for the final physical products.</li>
        </ul>
        <p className="rounded-lg bg-amber-50 p-3 italic text-amber-800 border border-amber-100">
          Please note that resale or distribution of the digital files in their original or modified form is not permitted.
        </p>
      </div>
    ),
  },
  {
    id: "terms",
    title: "Licensing Terms",
    open: false,
    content: (licenses) => (
      <div className="space-y-4 font-secondary text-primary-800">
        <div>
          <h4 className="font-primary text-title-item font-medium text-primary-900 max-sm:text-hero-body mb-text">1. Commercial Use License</h4>
          <ul className="list-disc pl-5 space-y-1">
            <li>Permits printing and selling physical items to end customers (retail).</li>
            <li>You may add your own business name or logo to the printed product.</li>
            <LicensePrice licenses={licenses} id="commercial" />
          </ul>
        </div>
        <div>
          <h4 className="font-primary text-title-item font-medium text-primary-900 max-sm:text-hero-body mb-text">2. Extended Commercial Use License</h4>
          <ul className="list-disc pl-5 space-y-1">
            <li>Permits selling physical items to both business and non-business customers.</li>
            <li>You may add your own business name or logo to the printed product.</li>
            <LicensePrice licenses={licenses} id="enterprise" />
          </ul>
        </div>
        <div className="border-t border-primary-100 pt-4">
          <LicenseDuration licenses={licenses} />
          <p className="mt-text italic">Licenses are non-transferable and all rights not expressly granted remain reserved by Ouroboros.</p>
        </div>
      </div>
    ),
  },
  {
    id: "disclaimer",
    title: "Disclaimer & Terms of Use",
    open: false,
    content: (
      <div className="space-y-3 font-secondary text-primary-800">
        <p>All finished designs are the intellectual property of Ouroboros and protected by copyright. Unauthorized reproduction or digital resale is strictly prohibited.</p>
        <p>All products are test-printed, but results may vary based on your equipment. Our products are intended for <span className="font-bold">paper products only</span>.</p>
        <p className="font-bold text-primary-900 underline">Ouroboros does not use AI-generated content in its designs.</p>
        <p>If you experience quality issues, contact us with your order number, proof of payment, and photos of the printed issue. We will respond within 1-2 business days.</p>
      </div>
    ),
  },
  {
    id: "purchases",
    title: "Purchases & Refund Policy",
    open: false,
    content: (
      <div className="space-y-3 font-secondary text-primary-800">
        <PaymentProvider />
        <div>
          <h4 className="font-primary text-title-item font-medium text-primary-900 max-sm:text-hero-body mb-text">Refunds</h4>
          <p>Due to the nature of digital products, all sales are generally final. Refunds may be granted only if a file contains a persistent technical fault that cannot be resolved by our support team.</p>
          <PaymentRefunds />
        </div>
        <p className="italic">Files are available for download immediately after successful payment.</p>
      </div>
    ),
  },
  {
    id: "copyright",
    title: "Copyright & License Notice",
    open: false,
    content: (
      <div className="space-y-3 font-secondary text-primary-800">
        <p>Digital files remain the property of Ouroboros. You are granted a limited, non-exclusive, non-transferable license for the period you bought.</p>
        <h4 className="font-primary text-title-item font-medium text-primary-900 max-sm:text-hero-body">Prohibited Actions:</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li>Reselling, sharing, or sublicensing the digital file.</li>
          <li>Uploading to marketplaces or cloud storage.</li>
          <li>Removing copyright notices or watermarks.</li>
          <li>Allowing others to extract the digital file from your product.</li>
        </ul>
        <p className="bg-red-50 p-2 text-detail text-red-700 border border-red-100 rounded">Violations may result in immediate revocation of rights and legal action.</p>
      </div>
    ),
  },
];

function ChevronDown() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function ChevronUp() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  );
}

export default function Policies() {
  const [openId, setOpenId] = useState("privacy");
  const licenses = usePageData(() => loadPage()).page?.licenses ?? [];

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:px-8">
      <h1 className="text-center font-primary text-policy-title text-primary-900">Policies & Updates</h1>
      <p className="mt-text text-center font-secondary text-primary-600 max-sm:text-hero-body">
        Important information about our policies and recent updates
      </p>
      <div className="mt-10 space-y-3">
        {policies.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-primary-200 bg-white shadow-sm"
            >
              <button
                type="button"
                onClick={() => setOpenId((current) => (current === item.id ? null : item.id))}
                className="flex w-full items-center justify-between px-4 sm:px-6 py-4 text-left font-primary text-policy-heading text-primary-900 transition-colors hover:bg-primary-100 active:bg-primary-200"
              >
                <span>{item.title}</span>
                <span className="text-primary-600">{isOpen ? <ChevronUp /> : <ChevronDown />}</span>
              </button>
              {isOpen && (
                <div className="border-t border-primary-100 px-4 py-4 text-detail leading-snug sm:px-6">
                  {typeof item.content === "function" ? item.content(licenses) : item.content}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-center font-secondary text-detail text-primary-500">Last updated: December 2024</p>
      <p className="mt-text text-center font-secondary text-detail text-primary-600">
        Questions? Contact us at{" "}
        <a href="mailto:support@ouroborosprintables.com" className="underline hover:text-primary-900">support@ouroborosprintables.com</a>
      </p>
    </div>
  );
}
