// Form parts used by both the shop and the admin.
import { useId } from "react";

/** A label, one field and an optional hint. children gets the ids to put on the field. */
export function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div className="font-secondary text-detail">
      <label htmlFor={id} className="mb-text block font-medium text-primary-900">{label}</label>
      {children({ id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && <p id={`${id}-hint`} className="mt-text text-label font-normal text-primary-600">{hint}</p>}
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-secondary text-detail text-red-700">{children}</p>;
}
