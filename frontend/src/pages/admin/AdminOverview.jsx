/** Admin overview: stats cards, simple bar charts, low-stock list and recent orders. */
import { useEffect, useState } from 'react';
import { adminApi } from '../../api/api';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatPrice } from '../../utils/format';

/** A very small bar chart built with CSS (no chart library needed). */
function BarChart({ data, format = (v) => v }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="bar-chart" role="img" aria-label={data.map((d) => `${d.label}: ${format(d.value)}`).join(', ')}>
      {data.map((d) => (
        <div className="bar-col" key={d.label} title={`${d.label}: ${format(d.value)}`}>
          <span className="bar-value">{format(d.value)}</span>
          <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="card stat-card h-100">
      <div className="card-body d-flex align-items-center gap-3">
        <div className="stat-icon"><i className={`bi ${icon}`} /></div>
        <div>
          <div className="text-muted small">{label}</div>
          <div className="stat-value">{value}</div>
        </div>
      </div>
    </div>
  );
}

/** Last 6 months as YYYY-MM keys, so months without sales still show as 0. */
const lastSixMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return months;
};

export default function AdminOverview({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.stats().then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!stats) return <Loader label="Loading statistics..." />;

  const statusData = Object.entries(stats.ordersByStatus).map(([label, value]) => ({ label, value }));
  const revenueByMonth = Object.fromEntries(stats.monthlyRevenue.map((m) => [m.month, m.revenue]));
  const revenueData = lastSixMonths().map((m) => ({ label: m.label, value: revenueByMonth[m.key] || 0 }));

  return (
    <>
      <h1 className="h3 section-title">Dashboard overview</h1>

      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3"><StatCard icon="bi-cash-stack" label="Revenue" value={formatPrice(stats.revenue)} /></div>
        <div className="col-6 col-xl-3"><StatCard icon="bi-receipt" label="Orders" value={stats.totalOrders} /></div>
        <div className="col-6 col-xl-3"><StatCard icon="bi-box-seam" label="Products" value={stats.totalProducts} /></div>
        <div className="col-6 col-xl-3"><StatCard icon="bi-people" label="Users" value={stats.totalUsers} /></div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h6 mb-0">Orders by status</h2>
              <BarChart data={statusData} />
            </div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h6 mb-0">Revenue, last 6 months</h2>
              <BarChart data={revenueData} format={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${Math.round(v)}`)} />
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong><i className="bi bi-exclamation-triangle me-2 text-accent" />Low stock (≤ {stats.lowStockThreshold})</strong>
              <button type="button" className="btn btn-sm btn-link" onClick={() => onNavigate('products')}>Manage</button>
            </div>
            <ul className="list-group list-group-flush">
              {stats.lowStockProducts.length === 0 && (
                <li className="list-group-item bg-transparent text-muted small">All products are well stocked.</li>
              )}
              {stats.lowStockProducts.map((p) => (
                <li key={p.id} className="list-group-item bg-transparent d-flex justify-content-between">
                  <span className="small">{p.name}</span>
                  <span className={`badge ${p.stock === 0 ? 'bg-danger' : 'bg-warning text-dark'}`}>
                    {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <strong><i className="bi bi-clock-history me-2" />Recent orders</strong>
              <button type="button" className="btn btn-sm btn-link" onClick={() => onNavigate('orders')}>View all</button>
            </div>
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr><th>#</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {stats.recentOrders.length === 0 && (
                    <tr><td colSpan="5" className="text-center text-muted small py-3">No orders yet.</td></tr>
                  )}
                  {stats.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.id}</td>
                      <td>{o.customer_name}</td>
                      <td className="small">{formatDate(o.created_at)}</td>
                      <td>{formatPrice(o.total)}</td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
