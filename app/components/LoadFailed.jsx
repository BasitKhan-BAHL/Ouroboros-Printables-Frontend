/** Shown in place of content that couldn't be loaded. */
export default function LoadFailed({ title, onRetry }) {
  return (
    <div role="alert" className="mt-10 rounded-xl border border-primary-200 bg-white px-6 py-12 text-center shadow-sm">
      <p className="font-primary text-title-card text-primary-900">{title}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 rounded-lg bg-primary-900 px-8 py-3 font-secondary font-semibold text-white transition-colors hover:bg-primary-800"
      >
        Try again
      </button>
    </div>
  );
}
