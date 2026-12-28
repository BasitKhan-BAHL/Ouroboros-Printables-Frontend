import { Link } from "../navigation";

/** The small link above a page's title. */
export default function BackLink({ to, children, className = "mb-5" }) {
  return (
    <Link to={to} className={`btn inline-flex items-center gap-1 py-1 font-secondary text-detail text-primary-600 hover:text-primary-900 active:text-primary-900 ${className}`}>
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
      {children}
    </Link>
  );
}
