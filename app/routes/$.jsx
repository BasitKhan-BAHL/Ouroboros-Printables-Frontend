import { Link } from "react-router";

export function meta() {
  return [
    { title: "Page Not Found – Ouroboros Printables" },
    { name: "description", content: "The page you are looking for does not exist." },
  ];
}

// In React Router v7 SSR, we return a 404 status explicitly
export function loader({ request }) {
  return new Response(null, {
    status: 404,
    statusText: "Not Found",
  });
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
      <h1 className="font-primary text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-primary-900 mb-4">
        Page Not Found
      </h1>
      <p className="font-secondary text-base md:text-lg text-primary-600 mb-8 max-w-md">
        We couldn't find the page you were looking for. It might have been removed, renamed, or did not exist in the first place.
      </p>
      <Link
        to="/"
        className="inline-block rounded-lg bg-primary-900 px-8 py-3 font-secondary font-medium text-white hover:bg-primary-800 transition shadow-sm"
      >
        Return to Home
      </Link>
    </div>
  );
}
