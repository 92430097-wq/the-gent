/** Friendly message shown when a list has nothing to display. */
export default function EmptyState({ icon = 'bi-inbox', title, message, children }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} />
      <h4 className="mt-3">{title}</h4>
      {message && <p className="text-muted mb-3">{message}</p>}
      {children}
    </div>
  );
}
