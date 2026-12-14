/** Centered loading spinner with an optional label. */
export default function Loader({ label = 'Loading...', className = 'py-5' }) {
  return (
    <div className={`d-flex flex-column align-items-center justify-content-center ${className}`}>
      <div className="spinner-border text-veva" role="status" aria-hidden="true" />
      <span className="mt-2 text-muted small">{label}</span>
    </div>
  );
}
