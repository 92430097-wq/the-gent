/** Shopping cart: change quantities, remove items, see the subtotal and go to checkout. */
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import ProductImage from '../components/ProductImage';
import EmptyState from '../components/EmptyState';
import { formatPrice } from '../utils/format';

const SHIPPING_FREE_FROM = 150;
const SHIPPING_NOTE =`Free delivery on orders over ${formatPrice(SHIPPING_FREE_FROM)}`;

export default function Cart() {
  const { items, subtotal, count, updateQuantity, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="container py-5 page-fade">
        <h1 className="section-title">Your cart</h1>
        <EmptyState icon="bi-bag" title="Your cart is empty" message="Looks like you haven't added anything yet.">
          <Link to="/shop" className="btn btn-primary">Start shopping</Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container py-5 page-fade">
      <h1 className="section-title">Your cart <small className="text-muted fs-6">({count} items)</small></h1>

      <div className="row g-4">
        {/* ---------- Items ---------- */}
        <div className="col-lg-8">
          <div className="card">
            <ul className="list-group list-group-flush">
              {items.map((item) => (
                <li key={item.key} className="list-group-item py-3 bg-transparent">
                  <div className="d-flex gap-3 align-items-center">
                    <Link to={`/product/${item.productId}`} className="table-thumb" style={{ width: 80, height: 96 }}>
                      <ProductImage src={item.image_url} alt={item.name} small />
                    </Link>
                    <div className="flex-grow-1">
                      <Link to={`/product/${item.productId}`} className="fw-semibold text-decoration-none">{item.name}</Link>
                      <div className="small text-muted">
                        {item.size && <>Size: {item.size} &middot; </>}
                        {formatPrice(item.price)} each
                      </div>
                      <div className="d-flex align-items-center gap-2 mt-2">
                        <div className="input-group input-group-sm" style={{ width: 120 }}>
                          <button className="btn btn-outline-dark" type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">
                            <i className="bi bi-dash" />
                          </button>
                          <input type="text" className="form-control text-center" value={item.quantity} readOnly aria-label="Quantity" />
                          <button className="btn btn-outline-dark" type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} disabled={item.quantity >= item.stock} aria-label="Increase quantity">
                            <i className="bi bi-plus" />
                          </button>
                        </div>
                        <button type="button" className="btn btn-sm btn-link text-danger" onClick={() => removeItem(item.key)}>
                          <i className="bi bi-trash" /> <span className="d-none d-sm-inline">Remove</span>
                        </button>
                      </div>
                    </div>
                    <div className="fw-semibold text-end">{formatPrice(item.price * item.quantity)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="d-flex justify-content-between mt-3">
            <Link to="/shop" className="btn btn-outline-dark"><i className="bi bi-arrow-left me-1" />Continue shopping</Link>
            <button type="button" className="btn btn-outline-danger" onClick={clearCart}>Clear cart</button>
          </div>
        </div>

        {/* ---------- Summary ---------- */}
        <div className="col-lg-4">
          <div className="card card-beige">
            <div className="card-body">
              <h2 className="h5 mb-3">Order summary</h2>
              <div className="d-flex justify-content-between mb-2">
                <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between mb-2 text-muted small">
                <span>Shipping</span><span>Calculated at delivery</span>
              </div>
              <hr />
              <div className="d-flex justify-content-between fw-bold fs-5 mb-3">
                <span>Total</span><span>{formatPrice(subtotal)}</span>
              </div>
              <Link to="/checkout" className="btn btn-primary w-100 btn-lg">
                Checkout <i className="bi bi-lock ms-1" />
              </Link>
              <p className="small text-muted mt-3 mb-0"><i className="bi bi-truck me-1" />{SHIPPING_NOTE}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
