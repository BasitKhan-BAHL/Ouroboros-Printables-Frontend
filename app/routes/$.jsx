import { data } from "react-router";
import { Link } from "../navigation";

export function meta() {
  return [
    { title: "Page Not Found – Ouroboros Printables" },
    { name: "description", content: "The page you are looking for does not exist." },
  ];
}

// Render the page below with a 404 status, so search engines don't index it.
export function loader() {
  return data(null, { status: 404 });
}

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6 md:px-8">
      <div className="rounded-full bg-primary-100 p-6 mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary-500">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <h1 className="font-primary text-title-page text-primary-900 mb-text">
        Page Not Found
      </h1>
      <p className="font-secondary text-primary-600 mb-8 max-w-md">
        We couldn't find the page you were looking for. It might have been removed, renamed, or did not exist in the first place.
      </p>
      <Link
        to="/"
        className="inline-block rounded-lg bg-primary-900 px-8 py-3 font-secondary font-semibold text-white hover:bg-primary-800 transition shadow-sm"
      >
        Return to Home
      </Link>
    </div>
  );
}
