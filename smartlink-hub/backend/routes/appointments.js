const express = require('express');
const { getDB } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/', (req, res) => {
  const { business_slug, customer_name, customer_phone, service_id, preferred_time, message } = req.body;
  if (!business_slug || !customer_name || !customer_phone || !preferred_time) {
    return res.status(400).json({ error: 'Business slug, customer name, phone, and preferred time are required' });
  }

  const db = getDB();
  const business = db.prepare('SELECT id FROM businesses WHERE slug = ?').get(business_slug);
  if (!business) return res.status(404).json({ error: 'Business not found' });

  db.prepare(
    'INSERT INTO appointments (business_id, customer_name, customer_phone, service_id, preferred_time, message, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(business.id, customer_name, customer_phone, service_id || null, preferred_time, message || '', 'PENDING');

  const existing = db.prepare('SELECT id FROM customers WHERE business_id = ? AND name = ? AND phone = ?').get(business.id, customer_name, customer_phone);
  if (existing) {
    db.prepare('UPDATE customers SET total_visits = total_visits + 1 WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO customers (business_id, name, phone, total_visits) VALUES (?, ?, ?, 1)').run(business.id, customer_name, customer_phone);
  }

  res.status(201).json({ message: 'Appointment request submitted successfully. Waiting for owner approval.' });
});

router.get('/business/:businessId', authenticate, (req, res) => {
  const db = getDB();
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.businessId, req.userId);
  if (!biz) return res.status(404).json({ error: 'Business not found' });

  const appointments = db.prepare(
    'SELECT a.*, s.name as service_name FROM appointments a LEFT JOIN services s ON a.service_id = s.id WHERE a.business_id = ? ORDER BY a.created_at DESC'
  ).all(req.params.businessId);

  res.json(appointments);
});

router.put('/:id/status', authenticate, (req, res) => {
  const { status } = req.body;
  if (!['PENDING', 'APPROVED', 'REJECTED', 'RESCHEDULED'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const db = getDB();
  const appointment = db.prepare(
    'SELECT a.* FROM appointments a JOIN businesses b ON a.business_id = b.id WHERE a.id = ? AND b.user_id = ?'
  ).get(req.params.id, req.userId);
  if (!appointment) return res.status(404).json({ error: 'Appointment not found' });

  db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ message: `Appointment ${status.toLowerCase()} successfully` });
});

module.exports = router;
