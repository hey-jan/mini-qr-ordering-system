const express = require('express');
const router = express.Router();
const db = require('../db');
const crypto = require('crypto');
const { authMiddleware } = require('../utils/auth');

// @route   POST /api/orders
// @desc    Submit a new customer order (calculates totals and saves atomically)
// @access  Public
router.post('/', async (req, res) => {
  const { table_number, customer_name, payment_method, notes, items } = req.body;

  // 1. Basic validation
  if (!table_number || isNaN(table_number) || table_number <= 0) {
    return res.status(400).json({ error: 'Valid table number is required.' });
  }
  if (!customer_name || typeof customer_name !== 'string' || customer_name.trim() === '') {
    return res.status(400).json({ error: 'Customer name is required.' });
  }
  if (!payment_method || typeof payment_method !== 'string') {
    return res.status(400).json({ error: 'Payment method is required.' });
  }
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  // Get a connection for the transaction
  const conn = await db.getConnection();

  try {
    // 2. Start transaction
    await conn.beginTransaction();

    let totalAmount = 0;
    const validatedItems = [];

    // 3. Validate products & calculate totals server-side (prevents client tampering)
    for (const item of items) {
      const { product_id, quantity } = item;
      if (!product_id || !quantity || isNaN(quantity) || quantity <= 0) {
        throw new Error('Invalid product ID or quantity in order items.');
      }

      // Fetch product details
      const [products] = await conn.query(
        'SELECT price, is_available FROM products WHERE id = ?',
        [product_id]
      );

      if (products.length === 0) {
        throw new Error(`Product with ID ${product_id} not found.`);
      }

      const product = products[0];
      if (!product.is_available) {
        throw new Error(`Product ID ${product_id} is currently unavailable.`);
      }

      const itemPrice = parseFloat(product.price);
      const itemTotal = itemPrice * parseInt(quantity, 10);
      totalAmount += itemTotal;

      validatedItems.push({
        product_id,
        quantity: parseInt(quantity, 10),
        price: itemPrice
      });
    }

    // 4. Generate order ID (UUID)
    const orderId = crypto.randomUUID();

    // 5. Insert order
    await conn.query(
      'INSERT INTO orders (id, table_number, customer_name, total_amount, payment_method, payment_status, order_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        orderId,
        parseInt(table_number, 10),
        customer_name.trim(),
        totalAmount,
        payment_method.toLowerCase(),
        'pending', // Initial status is always pending
        'pending', // Initial status is always pending
        notes ? notes.trim() : null
      ]
    );

    // 6. Insert order items
    for (const item of validatedItems) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, item.price]
      );
    }

    // 7. Commit transaction
    await conn.commit();
    
    res.status(201).json({
      message: 'Order placed successfully.',
      order_id: orderId,
      total_amount: totalAmount
    });

  } catch (error) {
    // Rollback transaction on error
    await conn.rollback();
    console.error('[API Create Order Error]:', error.message);
    res.status(400).json({ error: error.message || 'Failed to submit the order.' });
  } finally {
    // Release the connection back to the pool
    conn.release();
  }
});

// @route   GET /api/orders
// @desc    Get all orders with items (for Admin dashboard)
// @access  Private (Requires Authentication)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const queryStr = `
      SELECT 
        o.id AS order_id, o.table_number, o.customer_name, o.total_amount, 
        o.payment_method, o.payment_status, o.order_status, o.notes, o.created_at,
        oi.id AS item_id, oi.product_id, oi.quantity, oi.price AS item_price,
        p.name AS product_name
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      ORDER BY o.created_at DESC
    `;

    const [rows] = await db.query(queryStr);

    // Group items by order
    const ordersMap = {};
    rows.forEach(row => {
      if (!ordersMap[row.order_id]) {
        ordersMap[row.order_id] = {
          id: row.order_id,
          table_number: row.table_number,
          customer_name: row.customer_name,
          total_amount: parseFloat(row.total_amount),
          payment_method: row.payment_method,
          payment_status: row.payment_status,
          order_status: row.order_status,
          notes: row.notes,
          created_at: row.created_at,
          items: []
        };
      }

      if (row.item_id) {
        ordersMap[row.order_id].items.push({
          id: row.item_id,
          product_id: row.product_id,
          product_name: row.product_name,
          quantity: row.quantity,
          price: parseFloat(row.item_price)
        });
      }
    });

    res.json(Object.values(ordersMap));
  } catch (error) {
    console.error('[API Fetch Orders Error]:', error.message);
    res.status(500).json({ error: 'Failed to retrieve orders.' });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order or payment status
// @access  Private (Requires Authentication)
router.put('/:id/status', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { order_status, payment_status } = req.body;

  // Validate inputs
  const allowedOrderStatuses = ['pending', 'preparing', 'completed', 'cancelled'];
  const allowedPaymentStatuses = ['pending', 'paid', 'failed'];

  const updates = [];
  const queryParams = [];

  if (order_status) {
    if (!allowedOrderStatuses.includes(order_status)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }
    updates.push('order_status = ?');
    queryParams.push(order_status);
  }

  if (payment_status) {
    if (!allowedPaymentStatuses.includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment status.' });
    }
    updates.push('payment_status = ?');
    queryParams.push(payment_status);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No valid status field provided to update.' });
  }

  queryParams.push(id);

  try {
    const [result] = await db.query(
      `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`,
      queryParams
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    res.json({ message: 'Order status updated successfully.' });
  } catch (error) {
    console.error('[API Update Order Status Error]:', error.message);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

module.exports = router;
