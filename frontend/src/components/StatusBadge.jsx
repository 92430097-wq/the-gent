/** Coloured badge for an order status (pending, processing, shipped, delivered, cancelled). */
const ICONS = {
  pending: 'bi-hourglass-split',
  processing: 'bi-gear',
  shipped: 'bi-truck',
  delivered: 'bi-check2-circle',
  cancelled: 'bi-x-circle',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`badge badge-status badge-${status}`}>
      <i className={`bi ${ICONS[status] || 'bi-circle'} me-1`} />
      {status}
    </span>
  );
}
