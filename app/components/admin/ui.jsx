// The parts every admin page is built from, so they all look and work the same.
import { useEffect, useId, useRef } from "react";
import Icon from "./Icon";

// ─── Buttons ─────────────────────────────────────────────────────────────────
const BUTTON =
  "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-1.5 font-secondary text-detail font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-900 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-12";
export const PRIMARY = `${BUTTON} bg-primary-900 text-white hover:bg-primary-700`;
export const SECONDARY = `${BUTTON} border border-primary-300 bg-white text-primary-900 hover:bg-primary-100`;
const DANGER = `${BUTTON} bg-red-600 text-white hover:bg-red-700`;

export function IconButton({ icon, label, danger = false, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-primary-600 transition-colors focus-visible:outline-2 focus-visible:outline-primary-900 pointer-coarse:h-12 pointer-coarse:w-12 ${danger ? "hover:bg-red-50 hover:text-red-700" : "hover:bg-primary-100 hover:text-primary-900"}`}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}

// ─── Page parts ──────────────────────────────────────────────────────────────
export const CARD = "rounded-xl border border-primary-200 bg-white shadow-sm";

export function PageHeader({ title, description, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="font-primary text-title-section text-primary-900">{title}</h1>
        <p className="mt-text font-secondary text-detail text-primary-600">{description}</p>
      </div>
      {children}
    </div>
  );
}

export function SearchBox({ value, onChange, label }) {
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <Icon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-primary-500" />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT} pl-9`} />
    </div>
  );
}

/** "3 products", or "1 of 3 products" while some are filtered out. one and many are the words. */
export function ListCount({ shown, total, one, many, className = "" }) {
  return (
    <p role="status" className={`shrink-0 font-secondary text-detail text-primary-600 ${className}`}>
      {shown === total ? "" : `${shown} of `}{total} {total === 1 ? one : many}
    </p>
  );
}

/** In place of a list with nothing in it. */
export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center font-secondary">
      <Icon name={icon} size={28} className="text-primary-400" />
      <p className="mt-3 text-title-item text-primary-900">{title}</p>
      <p className="mt-text max-w-sm text-detail text-primary-600">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadError({ children, onRetry }) {
  return (
    <div role="alert" className={`${CARD} flex flex-wrap items-center justify-between gap-4 p-5 font-secondary text-detail text-primary-900`}>
      <p>{children}</p>
      <button type="button" onClick={onRetry} className={SECONDARY}>Try again</button>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div role="status" className={`${CARD} divide-y divide-primary-100`}>
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-5 py-4 motion-reduce:animate-none">
          <div className="h-11 w-11 rounded-lg bg-primary-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded bg-primary-200" />
            <div className="h-3 w-1/2 rounded bg-primary-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Lists ───────────────────────────────────────────────────────────────────
export const TABLE = "w-full text-left font-secondary text-detail text-primary-900";
export const TH = "border-b border-primary-200 bg-primary-50 px-3 py-2.5 text-label whitespace-nowrap text-primary-600 first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5";
export const TD = "px-3 py-3 align-middle first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5";

// ─── Form fields ─────────────────────────────────────────────────────────────
export const INPUT =
  "block min-h-10 w-full rounded-lg border border-primary-300 bg-white px-3 py-1.5 font-secondary text-detail text-primary-900 transition-colors hover:border-primary-400 focus:border-primary-900 focus:ring-2 focus:ring-primary-200 focus:outline-none disabled:border-primary-200 disabled:bg-primary-100 disabled:text-primary-600 pointer-coarse:min-h-12";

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

export function TextField({ label, hint, rows, className = "", ...props }) {
  const Tag = rows ? "textarea" : "input";
  return (
    <Field label={label} hint={hint}>
      {(ids) => <Tag {...ids} rows={rows} className={`${INPUT} ${rows ? "leading-normal" : ""} ${className}`} {...props} />}
    </Field>
  );
}

export function Select({ className = "", children, ...props }) {
  return (
    <span className="relative block">
      <select className={`${INPUT} appearance-none pr-9 ${className}`} {...props}>{children}</select>
      <Icon name="chevronDown" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-primary-600" />
    </span>
  );
}

export function SelectField({ label, hint, children, ...props }) {
  return (
    <Field label={label} hint={hint}>
      {(ids) => <Select {...ids} {...props}>{children}</Select>}
    </Field>
  );
}

export function CheckboxField({ label, hint, ...props }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1 font-secondary text-detail">
      <input type="checkbox" className="mt-px h-5 w-5 shrink-0 accent-primary-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-900" {...props} />
      <span>
        <span className="block font-medium text-primary-900">{label}</span>
        {hint && <span className="mt-0.5 block text-label font-normal text-primary-600">{hint}</span>}
      </span>
    </label>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-secondary text-detail text-red-700">{children}</p>;
}

// ─── Pop-ups ─────────────────────────────────────────────────────────────────
/** The browser's own dialog: it keeps the keyboard inside, and Escape closes it. */
function Dialog({ title, onClose, busy, wide, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    // Start in the first field, not on the close button. Not on phones, where
    // that would open the keyboard over the form.
    if (window.matchMedia("(pointer: fine)").matches) {
      dialog.querySelector("form :is(input:not([type=file]), select, textarea):enabled")?.focus();
    }
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // A file picker that's closed without a choice sends this event too.
        if (e.target !== ref.current) return;
        e.preventDefault();
        if (!busy) onClose();
      }}
      className={`admin-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-xl bg-white text-primary-900 shadow-xl backdrop:bg-primary-900/50 ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-primary-200 py-3 pr-3 pl-5">
          <h2 id={titleId} className="min-w-0 font-primary text-title-item wrap-anywhere">{title}</h2>
          <IconButton icon="close" label="Close" onClick={onClose} disabled={busy} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function FormDialog({ title, onClose, onSubmit, submitLabel, busy, busyLabel = "Saving…", error, wide, children }) {
  return (
    <Dialog title={title} onClose={onClose} busy={busy} wide={wide}>
      <form onSubmit={onSubmit} className="flex min-h-0 flex-col">
        <div className="min-h-0 overflow-y-auto p-5">{children}</div>
        <div className="shrink-0 space-y-3 border-t border-primary-200 px-5 py-4">
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} disabled={busy} className={SECONDARY}>Cancel</button>
            <button type="submit" disabled={busy} className={PRIMARY}>{busy ? busyLabel : submitLabel}</button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

export function DeleteDialog({ title, onClose, onDelete, busy, error, children }) {
  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <div className="space-y-3 p-5 font-secondary text-detail text-primary-700">
        <p>{children}</p>
        <FormError>{error}</FormError>
      </div>
      <div className="flex justify-end gap-3 border-t border-primary-200 px-5 py-4">
        <button type="button" onClick={onClose} disabled={busy} className={SECONDARY}>Cancel</button>
        <button type="button" onClick={onDelete} disabled={busy} className={DANGER}>{busy ? "Deleting…" : "Delete"}</button>
      </div>
    </Dialog>
  );
}
