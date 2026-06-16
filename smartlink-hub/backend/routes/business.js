const express = require('express');
const { getDB } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

router.post('/', authenticate, (req, res) => {
  const { name, industry, description, working_hours, images, currency, preferred_language } = req.body;
  if (!name || !industry) {
    return res.status(400).json({ error: 'Business name and industry are required' });
  }

  const db = getDB();
  let slug = slugify(name);
  const existing = db.prepare('SELECT id FROM businesses WHERE slug = ?').get(slug);
  if (existing) {
    slug = slug + '-' + Date.now();
  }

  const result = db.prepare(
    `INSERT INTO businesses (user_id, name, slug, industry, description, working_hours, images, currency, preferred_language)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(req.userId, name, slug, industry, description || '', working_hours || '{}', images || '[]', currency || 'USD', preferred_language || 'en');

  const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(business);
});

router.get('/my', authenticate, (req, res) => {
  const db = getDB();
  const businesses = db.prepare('SELECT * FROM businesses WHERE user_id = ?').all(req.userId);
  res.json(businesses);
});

router.get('/:id', authenticate, (req, res) => {
  const db = getDB();
  const business = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!business) return res.status(404).json({ error: 'Business not found' });
  res.json(business);
});

router.put('/:id', authenticate, (req, res) => {
  const { name, industry, description, working_hours, images, currency, preferred_language } = req.body;
  const db = getDB();
  const existing = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ error: 'Business not found' });

  db.prepare(
    `UPDATE businesses SET name=?, industry=?, description=?, working_hours=?, images=?, currency=?, preferred_language=? WHERE id=?`
  ).run(
    name || existing.name,
    industry || existing.industry,
    description !== undefined ? description : existing.description,
    working_hours || existing.working_hours,
    images || existing.images,
    currency || existing.currency,
    preferred_language || existing.preferred_language,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM businesses WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', authenticate, (req, res) => {
  const db = getDB();
  const existing = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ error: 'Business not found' });
  db.prepare('DELETE FROM businesses WHERE id = ?').run(req.params.id);
  res.json({ message: 'Business deleted' });
});

router.get('/public/:slug', (req, res) => {
  const db = getDB();
  const business = db.prepare('SELECT * FROM businesses WHERE slug = ?').get(req.params.slug);
  if (!business) return res.status(404).json({ error: 'Business not found' });

  const services = db.prepare('SELECT * FROM services WHERE business_id = ?').all(business.id);
  const products = db.prepare('SELECT * FROM products WHERE business_id = ?').all(business.id);

  res.json({ business, services, products });
});

router.get('/:id/services', authenticate, (req, res) => {
  const db = getDB();
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!biz) return res.status(404).json({ error: 'Business not found' });
  const services = db.prepare('SELECT * FROM services WHERE business_id = ?').all(req.params.id);
  res.json(services);
});

router.get('/:id/products', authenticate, (req, res) => {
  const db = getDB();
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!biz) return res.status(404).json({ error: 'Business not found' });
  const products = db.prepare('SELECT * FROM products WHERE business_id = ?').all(req.params.id);
  res.json(products);
});

router.post('/:id/services', authenticate, (req, res) => {
  const { name, description, price, duration } = req.body;
  if (!name) return res.status(400).json({ error: 'Service name is required' });

  const db = getDB();
  const existing = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ error: 'Business not found' });

  const result = db.prepare(
    'INSERT INTO services (business_id, name, description, price, duration) VALUES (?, ?, ?, ?, ?)'
  ).run(req.params.id, name, description || '', price || 0, duration || 30);

  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(service);
});

router.put('/services/:id', authenticate, (req, res) => {
  const { name, description, price, duration } = req.body;
  const db = getDB();
  const service = db.prepare(
    'SELECT s.* FROM services s JOIN businesses b ON s.business_id = b.id WHERE s.id = ? AND b.user_id = ?'
  ).get(req.params.id, req.userId);
  if (!service) return res.status(404).json({ error: 'Service not found' });

  db.prepare('UPDATE services SET name=?, description=?, price=?, duration=? WHERE id=?').run(
    name || service.name,
    description !== undefined ? description : service.description,
    price !== undefined ? price : service.price,
    duration || service.duration,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/services/:id', authenticate, (req, res) => {
  const db = getDB();
  const service = db.prepare(
    'SELECT s.* FROM services s JOIN businesses b ON s.business_id = b.id WHERE s.id = ? AND b.user_id = ?'
  ).get(req.params.id, req.userId);
  if (!service) return res.status(404).json({ error: 'Service not found' });
  db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
  res.json({ message: 'Service deleted' });
});

router.post('/:id/products', authenticate, (req, res) => {
  const { name, description, price, image, stock } = req.body;
  if (!name) return res.status(400).json({ error: 'Product name is required' });

  const db = getDB();
  const existing = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!existing) return res.status(404).json({ error: 'Business not found' });

  const result = db.prepare(
    'INSERT INTO products (business_id, name, description, price, image, stock) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.params.id, name, description || '', price || 0, image || '', stock || 0);

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(product);
});

router.put('/products/:id', authenticate, (req, res) => {
  const { name, description, price, image, stock } = req.body;
  const db = getDB();
  const product = db.prepare(
    'SELECT p.* FROM products p JOIN businesses b ON p.business_id = b.id WHERE p.id = ? AND b.user_id = ?'
  ).get(req.params.id, req.userId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  db.prepare('UPDATE products SET name=?, description=?, price=?, image=?, stock=? WHERE id=?').run(
    name || product.name,
    description !== undefined ? description : product.description,
    price !== undefined ? price : product.price,
    image !== undefined ? image : product.image,
    stock !== undefined ? stock : product.stock,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/products/:id', authenticate, (req, res) => {
  const db = getDB();
  const product = db.prepare(
    'SELECT p.* FROM products p JOIN businesses b ON p.business_id = b.id WHERE p.id = ? AND b.user_id = ?'
  ).get(req.params.id, req.userId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ message: 'Product deleted' });
});

router.get('/customers/:businessId', authenticate, (req, res) => {
  const db = getDB();
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(req.params.businessId, req.userId);
  if (!biz) return res.status(404).json({ error: 'Business not found' });

  const customers = db.prepare(`
    SELECT name, phone, COUNT(*) as total_visits FROM (
      SELECT customer_name as name, customer_phone as phone FROM appointments WHERE business_id = ?
      UNION ALL
      SELECT customer_name as name, customer_phone as phone FROM orders WHERE business_id = ?
    ) GROUP BY name, phone ORDER BY total_visits DESC
  `).all(req.params.businessId, req.params.businessId);

  res.json(customers);
});

module.exports = router;
