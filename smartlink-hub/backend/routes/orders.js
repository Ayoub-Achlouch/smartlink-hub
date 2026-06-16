const express = require('express');
const { getDB } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/', (req, res) => {
  const { business_slug, customer_name, customer_phone, product_id, quantity } = req.body;
  if (!business_slug || !customer_name || !customer_phone || !product_id) {
    return res.status(400).json({ error: 'Business slug, customer name, phone, and product are required' });
  }

  const db = getDB();
  const business = db.prepare('SELECT id FROM businesses WHERE slug = ?').get(business_slug);
  if (!business) return res.status(404).json({ error: 'Business not found' });

  const product = db.prepare('SELECT * FROM products WHERE id = ? AND business_id = ?').get(product_id, business.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const qty = quantity || 1;
  const total = product.price * qty;

  db.prepare(
    'INSERT INTO orders (business_id, customer_name, customer_phone, product_id, quantity, total, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(business.id, customer_name, customer_phone, product_id, qty, total, 'PENDING');

  const existing = db.prepare('SELECT id FROM customers WHERE business_id = ? AND name = ? AND phone = ?').get(business.id, customer_name, customer_phone);
  if (existing) {
    db.prepare('UPDATE customers SET total_visits = total_visits + 1 WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO customers (business_id, name, phone, total_visits) VALUES (?, ?, ?, 1)').run(business.id, customer_name, customer_phone);
  }

  res.status(201).json({ message: 'Order submitted successfully. Waiting for owner confirmation.' });
});

router.get('/business/:businessId', authenticate, (req, res) => {
  const db = getDB();
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.businessId, req.userId);
  if (!biz) return res.status(404).json({ error: 'Business not found' });

  const orders = db.prepare(
    'SELECT o.*, p.name as product_name, p.price as unit_price FROM orders o LEFT JOIN products p ON o.product_id = p.id WHERE o.business_id = ? ORDER BY o.created_at DESC'
  ).all(req.params.businessId);

  res.json(orders);
});

router.put('/:id/status', authenticate, (req, res) => {
  const { status } = req.body;
  if (!['PENDING', 'CONFIRMED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const db = getDB();
  const order = db.prepare(
    'SELECT o.* FROM orders o JOIN businesses b ON o.business_id = b.id WHERE o.id = ? AND b.user_id = ?'
  ).get(req.params.id, req.userId);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ message: `Order ${status.toLowerCase()} successfully` });
});

module.exports = router;
