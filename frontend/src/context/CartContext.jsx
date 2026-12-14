/**
 * Shopping cart, saved in localStorage so it survives page reloads.
 * A cart line is identified by product id + size (the same shirt in M and L
 * are two different lines).
 *
 * Prices stored here are only for display: the server recalculates the real
 * total from the database when the order is placed.
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'veva_cart';

const lineKey = (productId, size) => `${productId}-${size || ''}`;

const loadCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);

  // Save on every change.
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo(() => {
    /** Add a product (or increase its quantity), never above the available stock. */
    const addItem = (product, quantity = 1, size = '') => {
      const key = lineKey(product.id, size);
      setItems((current) => {
        const existing = current.find((i) => i.key === key);
        if (existing) {
          return current.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(i.quantity + quantity, product.stock), stock: product.stock } : i
          );
        }
        return [
          ...current,
          {
            key,
            productId: product.id,
            name: product.name,
            price: Number(product.price),
            image_url: product.image_url,
            stock: product.stock,
            size,
            quantity: Math.min(quantity, product.stock),
          },
        ];
      });
    };

    const updateQuantity = (key, quantity) => {
      setItems((current) =>
        current.map((i) =>
          i.key === key ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock || 99)) } : i
        )
      );
    };

    const removeItem = (key) => setItems((current) => current.filter((i) => i.key !== key));
    const clearCart = () => setItems([]);

    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    return { items, count, subtotal, addItem, updateQuantity, removeItem, clearCart };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
