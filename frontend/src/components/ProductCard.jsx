/** One product in a grid: image, category, name, price and stock badge. */
import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import { formatPrice } from '../utils/format';

export default function ProductCard({ product }) {
  const outOfStock = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="card product-card h-100">
      <div className="product-img-wrap">
        <ProductImage src={product.image_url} alt={product.name} />
        {outOfStock && <span className="badge bg-danger position-absolute top-0 start-0 m-2">Sold out</span>}
        {lowStock && <span className="badge bg-warning text-dark position-absolute top-0 start-0 m-2">Only {product.stock} left</span>}
      </div>
      <div className="card-body d-flex flex-column">
        {product.category_name && (
          <small className="text-muted text-uppercase" style={{ letterSpacing: '0.08em', fontSize: '0.7rem' }}>
            {product.category_name}
          </small>
        )}
        <h3 className="card-title mt-1 mb-2">{product.name}</h3>
        <div className="mt-auto d-flex justify-content-between align-items-center">
          <span className="price">{formatPrice(product.price)}</span>
          <i className="bi bi-arrow-right-circle text-accent fs-5" />
        </div>
        <Link to={`/product/${product.id}`} className="stretched-link" aria-label={`View ${product.name}`} />
      </div>
    </div>
  );
}
