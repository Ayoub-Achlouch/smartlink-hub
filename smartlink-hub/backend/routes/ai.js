const express = require('express');
const { getDB } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

let openai = null;
try {
  const OpenAI = require('openai');
  if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
} catch (e) {
  console.log('OpenAI not available, AI features disabled');
}

router.post('/generate-description', authenticate, async (req, res) => {
  const { business_name, industry } = req.body;
  if (!business_name || !industry) {
    return res.status(400).json({ error: 'Business name and industry are required' });
  }

  if (!openai) {
    return res.json({
      description: `${business_name} is a professional ${industry} business dedicated to providing high-quality services to our valued customers. We strive for excellence in everything we do.`
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a business description writer. Generate a professional, concise business description (2-3 sentences).' },
        { role: 'user', content: `Write a description for a ${industry} business called "${business_name}".` }
      ],
      max_tokens: 150
    });
    res.json({ description: completion.choices[0].message.content.trim() });
  } catch (err) {
    res.json({
      description: `${business_name} is a professional ${industry} business dedicated to providing high-quality services to our valued customers.`
    });
  }
});

router.post('/improve-text', authenticate, async (req, res) => {
  const { text, type } = req.body;
  if (!text) return res.status(400).json({ error: 'Text is required' });

  if (!openai) {
    return res.json({ improved: text });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: `You are a professional copywriter. Improve the following ${type || 'text'} to be more engaging and professional. Return only the improved text.` },
        { role: 'user', content: text }
      ],
      max_tokens: 150
    });
    res.json({ improved: completion.choices[0].message.content.trim() });
  } catch (err) {
    res.json({ improved: text });
  }
});

router.post('/suggest-pricing', authenticate, async (req, res) => {
  const { industry, item_name } = req.body;
  if (!industry || !item_name) return res.status(400).json({ error: 'Industry and item name are required' });

  if (!openai) {
    const prices = { doctor: 150, salon: 50, restaurant: 25, ecommerce: 40 };
    const base = prices[industry.toLowerCase()] || 30;
    return res.json({ suggested_price: base, currency: 'USD' });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are a pricing consultant. Suggest a reasonable price for the given item in the given industry. Respond with just a number.' },
        { role: 'user', content: `Suggest a price in USD for "${item_name}" in the ${industry} industry.` }
      ],
      max_tokens: 50
    });

    const price = parseFloat(completion.choices[0].message.content.trim()) || 30;
    res.json({ suggested_price: price, currency: 'USD' });
  } catch (err) {
    res.json({ suggested_price: 30, currency: 'USD' });
  }
});

router.post('/summarize-requests', authenticate, async (req, res) => {
  const { business_id } = req.body;
  if (!business_id) return res.status(400).json({ error: 'Business ID is required' });

  const db = getDB();
  const biz = db.prepare('SELECT * FROM businesses WHERE id = ? AND user_id = ?').get(business_id, req.userId);
  if (!biz) return res.status(404).json({ error: 'Business not found' });

  const pendingAppointments = db.prepare(
    'SELECT COUNT(*) as count FROM appointments WHERE business_id = ? AND status = ?'
  ).get(business_id, 'PENDING');

  const pendingOrders = db.prepare(
    'SELECT COUNT(*) as count FROM orders WHERE business_id = ? AND status = ?'
  ).get(business_id, 'PENDING');

  const totalCustomers = db.prepare(`
    SELECT COUNT(DISTINCT name || phone) as count FROM (
      SELECT customer_name as name, customer_phone as phone FROM appointments WHERE business_id = ?
      UNION ALL
      SELECT customer_name as name, customer_phone as phone FROM orders WHERE business_id = ?
    )
  `).get(business_id, business_id);

  if (!openai) {
    return res.json({
      summary: `You have ${pendingAppointments.count} pending appointment(s) and ${pendingOrders.count} pending order(s). Total customers: ${totalCustomers.count}.`
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'You are an assistant that summarizes business dashboard data concisely.' },
        { role: 'user', content: `Summarize: ${pendingAppointments.count} pending appointments, ${pendingOrders.count} pending orders, ${totalCustomers.count} total customers.` }
      ],
      max_tokens: 100
    });
    res.json({ summary: completion.choices[0].message.content.trim() });
  } catch (err) {
    res.json({
      summary: `You have ${pendingAppointments.count} pending appointment(s) and ${pendingOrders.count} pending order(s). Total customers: ${totalCustomers.count}.`
    });
  }
});

module.exports = router;
