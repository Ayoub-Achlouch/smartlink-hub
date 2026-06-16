const bcrypt = require('bcryptjs');
const { initDB, getDB } = require('./db');

async function seed() {
  await initDB();
  const db = getDB();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@example.com');
  if (!existing) {
    const hashed = bcrypt.hashSync('demo1234', 10);
    const userResult = db.prepare(
      'INSERT INTO users (email, password, name, preferred_language) VALUES (?, ?, ?, ?)'
    ).run('demo@example.com', hashed, 'Demo Business', 'en');

    const userId = userResult.lastInsertRowid;

    const bizResult = db.prepare(
      `INSERT INTO businesses (user_id, name, slug, industry, description, working_hours, images, currency, preferred_language)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(userId, 'Elite Medical Center', 'elite-medical-center', 'Doctor',
      'A premium healthcare facility offering specialized medical consultations and treatments.',
      '{"monday":"09:00-17:00","tuesday":"09:00-17:00","wednesday":"09:00-17:00","thursday":"09:00-17:00","friday":"09:00-13:00","saturday":"closed","sunday":"closed"}',
      '[]', 'USD', 'en');

    const bizId = bizResult.lastInsertRowid;

    db.prepare(
      'INSERT INTO services (business_id, name, description, price, duration) VALUES (?, ?, ?, ?, ?)'
    ).run(bizId, 'General Consultation', 'Comprehensive medical checkup and consultation', 150, 30);

    db.prepare(
      'INSERT INTO services (business_id, name, description, price, duration) VALUES (?, ?, ?, ?, ?)'
    ).run(bizId, 'Specialist Consultation', 'In-depth consultation with a specialist doctor', 250, 45);

    db.prepare(
      'INSERT INTO services (business_id, name, description, price, duration) VALUES (?, ?, ?, ?, ?)'
    ).run(bizId, 'Lab Test Package', 'Complete blood work and basic lab tests', 200, 60);

    db.prepare(
      'INSERT INTO products (business_id, name, description, price, image, stock) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(bizId, 'Vitamin D Supplement', 'High-quality vitamin D3 2000 IU', 25.99, '', 100);

    db.prepare(
      'INSERT INTO products (business_id, name, description, price, image, stock) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(bizId, 'First Aid Kit', 'Complete home first aid kit', 45.50, '', 50);

    console.log('Demo data created successfully!');
    console.log('Email: demo@example.com');
    console.log('Password: demo1234');
  } else {
    console.log('Demo user already exists. Skipping seed.');
  }
}

seed().catch(console.error);
