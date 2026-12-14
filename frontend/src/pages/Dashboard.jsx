/**
 * Customer dashboard with two tabs:
 *  - Profile: edit name, email, phone and password
 *  - My orders: order history with status badges; pending orders can be cancelled
 * The active tab is kept in the URL (?tab=orders).
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ordersApi, usersApi } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import ProductImage from '../components/ProductImage';
import { ConfirmModal } from '../components/Modal';
import { formatDate, formatDateTime, formatPrice } from '../utils/format';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/;

// ======================= Profile tab =======================
function ProfileForm() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    currentPassword: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!EMAIL_REGEX.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    if (form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) next.phone = 'Please enter a valid phone number.';
    if (form.password && form.password.length < 6) next.password = 'New password must be at least 6 characters.';
    if (form.password && !form.currentPassword) next.currentPassword = 'Enter your current password to change it.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() };
      if (form.password) {
        payload.password = form.password;
        payload.currentPassword = form.currentPassword;
      }
      const data = await usersApi.updateMe(payload);
      updateUser(data.user);
      setForm((f) => ({ ...f, password: '', currentPassword: '' }));
      toast.success('Your profile has been updated.');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const input = (name, label, type = 'text', extra = {}) => (
    <div className="col-md-6">
      <label className="form-label" htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        className={`form-control ${errors[name] ? 'is-invalid' : ''}`}
        value={form[name]}
        onChange={handleChange}
        {...extra}
      />
      <div className="invalid-feedback">{errors[name]}</div>
    </div>
  );

  return (
    <div className="card">
      <div className="card-body p-4">
        <h2 className="h5 mb-1">Profile details</h2>
        <p className="text-muted small mb-4">Member since {formatDate(user.created_at)}</p>
        {serverError && <div className="alert alert-danger py-2"><i className="bi bi-exclamation-triangle me-2" />{serverError}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <div className="row g-3">
            {input('name', 'Full name')}
            {input('email', 'Email', 'email')}
            {input('phone', 'Phone', 'tel', { placeholder: '+961 70 123 456' })}
          </div>

          <h3 className="h6 mt-4 mb-3"><i className="bi bi-key me-2" />Change password <small className="text-muted fw-normal">(optional)</small></h3>
          <div className="row g-3">
            {input('currentPassword', 'Current password', 'password', { autoComplete: 'current-password' })}
            {input('password', 'New password', 'password', { autoComplete: 'new-password' })}
          </div>

          <button type="submit" className="btn btn-primary mt-4" disabled={saving}>
            {saving && <span className="spinner-border spinner-border-sm me-2" />}
            Save changes
          </button>
        </form>
      </div>
    </div>
  );
}

// ======================= Orders tab =======================
function MyOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toCancel, setToCancel] = useState(null); // order waiting for confirmation
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    ordersApi
      .mine()
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const confirmCancel = async () => {
    setCancelling(true);
    try {
      const { order } = await ordersApi.cancel(toCancel.id);
      setOrders((list) => list.map((o) => (o.id === order.id ? order : o)));
      toast.success(`Order #${order.id} has been cancelled.`);
      setToCancel(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Loader label="Loading your orders..." />;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (orders.length === 0) {
    return (
      <EmptyState icon="bi-receipt" title="No orders yet" message="When you place an order it will appear here.">
        <Link to="/shop" className="btn btn-primary">Start shopping</Link>
      </EmptyState>
    );
  }

  return (
    <>
      {orders.map((order) => (
        <div key={order.id} className="card mb-3">
          <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <strong>Order #{order.id}</strong>
              <span className="text-muted small ms-2">{formatDateTime(order.created_at)}</span>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <div className="card-body">
            {order.items.map((item) => (
              <div key={item.id} className="d-flex align-items-center gap-3 mb-2">
                <div className="table-thumb"><ProductImage src={item.image_url} alt={item.name} small /></div>
                <div className="flex-grow-1 small">
                  {item.product_id ? (
                    <Link to={`/product/${item.product_id}`} className="fw-semibold text-decoration-none">{item.name}</Link>
                  ) : (
                    <span className="fw-semibold">{item.name}</span>
                  )}
                  <div className="text-muted">{item.size && `Size ${item.size} · `}{item.quantity} × {formatPrice(item.unit_price)}</div>
                </div>
                <div className="small fw-semibold">{formatPrice(item.unit_price * item.quantity)}</div>
              </div>
            ))}
            <hr />
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="small text-muted">
                <i className="bi bi-geo-alt me-1" />{order.shipping_address}
              </div>
              <div className="d-flex align-items-center gap-3">
                <span className="fw-bold">Total: {formatPrice(order.total)}</span>
                {order.status === 'pending' && (
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setToCancel(order)}>
                    <i className="bi bi-x-circle me-1" />Cancel order
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}

      <ConfirmModal
        show={Boolean(toCancel)}
        title="Cancel order"
        message={toCancel && `Are you sure you want to cancel order #${toCancel.id}? This cannot be undone.`}
        confirmLabel="Yes, cancel order"
        busy={cancelling}
        onConfirm={confirmCancel}
        onClose={() => !cancelling && setToCancel(null)}
      />
    </>
  );
}

// ======================= Page =======================
export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'orders' ? 'orders' : 'profile';

  return (
    <div className="container py-5 page-fade">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h1 className="section-title mb-0">My account</h1>
        </div>
        <span className="text-muted">Hello, <strong>{user.name}</strong></span>
      </div>

      <ul className="nav nav-pills mb-4">
        <li className="nav-item">
          <button type="button" className={`nav-link ${tab === 'profile' ? 'active' : ''}`} onClick={() => setSearchParams({})}>
            <i className="bi bi-person me-1" />Profile
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${tab === 'orders' ? 'active' : ''}`} onClick={() => setSearchParams({ tab: 'orders' })}>
            <i className="bi bi-receipt me-1" />My orders
          </button>
        </li>
      </ul>

      {tab === 'profile' ? <ProfileForm /> : <MyOrders />}
    </div>
  );
}
