/**
 * Orders.
 *  - Customers: create an order from their cart, list their own orders,
 *    view one of their orders, cancel a pending order.
 *  - Admins: list all orders and change their status.
 */
import { matchedData } from 'express-validator';
import { query, withTransaction } from '../db/pool.js';
import ApiError from '../utils/ApiError.js';
import { notifyOrderCreated, notifyOrderStatusChanged } from '../services/notificationService.js';

/** Load the line items of several orders at once and attach them as order.items. */
const attachItems = async (orders) => {
  if (orders.length === 0) return orders;

  const { rows: items } = await query(
    `SELECT oi.id, oi.order_id, oi.product_id, oi.product_name AS name, oi.quantity,
            oi.unit_price, oi.size, p.image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ANY($1)
     ORDER BY oi.id`,
    [orders.map((o) => o.id)]
  );

  return orders.map((order) => ({
    ...order,
    items: items.filter((item) => item.order_id === order.id),
  }));
};

/** Put the quantities of an order back into stock (used when an order is cancelled). */
const restoreStock = async (client, orderId) => {
  await client.query(
    `UPDATE products p
     SET stock = p.stock + oi.quantity, updated_at = NOW()
     FROM order_items oi
     WHERE oi.order_id = $1 AND oi.product_id = p.id`,
    [orderId]
  );
};

/**
 * POST /api/orders
 * Everything happens inside ONE transaction:
 *   1. lock the product rows (SELECT ... FOR UPDATE) so two customers cannot
 *      buy the last item at the same time
 *   2. check that every product exists, the size is valid and enough stock is left
 *   3. compute the total from database prices (never from the client)
 *   4. decrease stock, insert the order and its items
 * If anything fails, ROLLBACK undoes all of it.
 */
export const createOrder = async (req, res) => {
  const { items, shipping_address: shippingAddress, phone } = req.body;

  const order = await withTransaction(async (client) => {
    // ---- 1. Lock the products (ORDER BY id avoids deadlocks between orders) ----
    const productIds = [...new Set(items.map((i) => i.product_id))];
    const { rows: products } = await client.query(
      `SELECT id, name, price, stock, sizes
       FROM products
       WHERE id = ANY($1)
       ORDER BY id
       FOR UPDATE`,
      [productIds]
    );
    const productsById = new Map(products.map((p) => [p.id, p]));

    // ---- 2. Validate each line and add up the quantity per product ----
    const requestedPerProduct = new Map();
    const lines = items.map((item) => {
      const product = productsById.get(item.product_id);
      if (!product) {
        throw ApiError.badRequest(`Product #${item.product_id} no longer exists.`);
      }

      const availableSizes = product.sizes ? product.sizes.split(',') : [];
      const size = item.size || null;
      if (availableSizes.length > 0 && !availableSizes.includes(size)) {
        throw ApiError.badRequest(
          `Please choose a valid size for "${product.name}" (${availableSizes.join(', ')}).`
        );
      }

      requestedPerProduct.set(
        product.id,
        (requestedPerProduct.get(product.id) || 0) + item.quantity
      );

      return {
        product_id: product.id,
        name: product.name,
        quantity: item.quantity,
        unit_price: product.price, // price comes from the database
        size: availableSizes.length > 0 ? size : null,
      };
    });

    for (const [productId, quantity] of requestedPerProduct) {
      const product = productsById.get(productId);
      if (product.stock < quantity) {
        throw ApiError.badRequest(
          product.stock === 0
            ? `"${product.name}" is out of stock.`
            : `Only ${product.stock} left of "${product.name}".`
        );
      }
    }

    // ---- 3. Server-side total (rounded to cents) ----
    const total =
      Math.round(lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0) * 100) / 100;

    // ---- 4. Decrease stock, create the order and its items ----
    for (const [productId, quantity] of requestedPerProduct) {
      await client.query(
        'UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE id = $2',
        [quantity, productId]
      );
    }

    const { rows } = await client.query(
      `INSERT INTO orders (user_id, total, shipping_address, phone)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, total, shippingAddress, phone]
    );
    const newOrder = rows[0];

    for (const line of lines) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, size)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [newOrder.id, line.product_id, line.name, line.quantity, line.unit_price, line.size]
      );
    }

    return { ...newOrder, items: lines };
  });

  notifyOrderCreated(req.user, order, order.items);

  const [fullOrder] = await attachItems([order]);
  res.status(201).json({ order: fullOrder });
};

/** GET /api/orders/my (the logged-in user's own orders) */
export const listMyOrders = async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC, id DESC',
    [req.user.id]
  );
  res.json({ orders: await attachItems(rows) });
};

/** GET /api/orders/:id (owner or admin only) */
export const getOrder = async (req, res) => {
  const { rows } = await query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id
     WHERE o.id = $1`,
    [req.params.id]
  );
  const order = rows[0];

  // A customer asking for someone else's order gets 404 (not 403), so they
  // cannot even learn that the order id exists.
  if (!order || (req.user.role !== 'admin' && order.user_id !== req.user.id)) {
    throw ApiError.notFound('Order not found.');
  }

  const [withItems] = await attachItems([order]);
  res.json({ order: withItems });
};

/** PATCH /api/orders/:id/cancel (owner; only while the order is still pending) */
export const cancelMyOrder = async (req, res) => {
  const order = await withTransaction(async (client) => {
    // Lock the order row so it cannot be cancelled twice at the same time.
    const { rows } = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [
      req.params.id,
    ]);
    const found = rows[0];

    if (!found || found.user_id !== req.user.id) throw ApiError.notFound('Order not found.');
    if (found.status !== 'pending') {
      throw ApiError.badRequest(`Only pending orders can be cancelled (this one is ${found.status}).`);
    }

    await restoreStock(client, found.id);
    const updated = await client.query(
      "UPDATE orders SET status = 'cancelled' WHERE id = $1 RETURNING *",
      [found.id]
    );
    return updated.rows[0];
  });

  notifyOrderStatusChanged(req.user, order);

  const [withItems] = await attachItems([order]);
  res.json({ order: withItems, message: 'Order cancelled.' });
};

/** GET /api/orders (admin): all orders, optional ?status= filter */
export const listAllOrders = async (req, res) => {
  const { status } = matchedData(req, { locations: ['query'] });
  const params = [];
  let where = '';
  if (status) {
    params.push(status);
    where = 'WHERE o.status = $1';
  }

  const { rows } = await query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id
     ${where}
     ORDER BY o.created_at DESC, o.id DESC`,
    params
  );
  res.json({ orders: await attachItems(rows) });
};

/**
 * PATCH /api/orders/:id/status (admin)
 * Cancelling an order puts its items back in stock. A cancelled order is final,
 * because re-opening it would need stock that may already be sold.
 */
export const updateOrderStatus = async (req, res) => {
  const { status } = req.body;

  const order = await withTransaction(async (client) => {
    const { rows } = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [
      req.params.id,
    ]);
    const found = rows[0];
    if (!found) throw ApiError.notFound('Order not found.');

    if (found.status === status) return found;
    if (found.status === 'cancelled') {
      throw ApiError.badRequest('This order was cancelled and can no longer be changed.');
    }

    if (status === 'cancelled') await restoreStock(client, found.id);

    const updated = await client.query('UPDATE orders SET status = $1 WHERE id = $2 RETURNING *', [
      status,
      found.id,
    ]);
    return { ...updated.rows[0], changed: true };
  });

  const { changed, ...cleanOrder } = order;
  if (changed) {
    // Notify the customer who owns the order (not the admin making the change).
    const { rows } = await query('SELECT id, name, email FROM users WHERE id = $1', [
      cleanOrder.user_id,
    ]);
    if (rows[0]) notifyOrderStatusChanged(rows[0], cleanOrder);
  }

  const [withItems] = await attachItems([cleanOrder]);
  res.json({ order: withItems });
};
