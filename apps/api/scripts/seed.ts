#!/usr/bin/env node
/**
 * Dev seed script — creates one user per persona and a test society.
 *
 * Credentials (all users share the same password for simplicity):
 *   Password: Test@1234
 *
 *   app-admin@local.test      → App Administrator (no society)
 *   society-admin@local.test  → Society Admin of "Sunshine Heights"
 *   member@local.test         → Member of "Sunshine Heights"
 *   auditor@local.test        → Auditor of "Sunshine Heights"
 *
 * Usage: yarn workspace api db:seed
 */
import bcrypt from 'bcryptjs';
import { PostgresAdapter } from '../src/adapters/db/PostgresAdapter';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL environment variable is required');
  process.exit(1);
}

const PASSWORD = 'Test@1234';
const SOCIETY_NAME = 'Sunshine Heights';

const USERS = [
  { email: 'app-admin@local.test',     name: 'App Admin (Local)',     isAppAdmin: true,  role: null },
  { email: 'society-admin@local.test', name: 'Society Admin (Local)', isAppAdmin: false, role: 'society_admin' },
  { email: 'member@local.test',        name: 'Member (Local)',        isAppAdmin: false, role: 'member' },
  { email: 'auditor@local.test',       name: 'Auditor (Local)',       isAppAdmin: false, role: 'auditor' },
] as const;

async function seed() {
  const db = new PostgresAdapter(DATABASE_URL!);

  try {
    const hash = await bcrypt.hash(PASSWORD, 10);

    // Upsert each user
    const userIds: Record<string, string> = {};
    for (const u of USERS) {
      const existing = await db.queryOne<{ id: string }>(
        'SELECT id FROM users WHERE email = $1', [u.email]
      );
      if (existing) {
        await db.execute(
          'UPDATE users SET password_hash = $1, name = $2, is_app_admin = $3 WHERE id = $4',
          [hash, u.name, u.isAppAdmin, existing.id]
        );
        userIds[u.email] = existing.id;
        console.log(`  updated: ${u.email}`);
      } else {
        const row = await db.queryOne<{ id: string }>(
          `INSERT INTO users (google_id, email, name, is_app_admin, password_hash)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [`local_${u.email}`, u.email, u.name, u.isAppAdmin, hash]
        );
        userIds[u.email] = row!.id;
        console.log(`  created: ${u.email}`);
      }
    }

    // Upsert test society
    let societyId: string;
    const existingSociety = await db.queryOne<{ id: string }>(
      'SELECT id FROM societies WHERE name = $1', [SOCIETY_NAME]
    );
    if (existingSociety) {
      societyId = existingSociety.id;
      console.log(`  society exists: ${SOCIETY_NAME} (${societyId})`);
    } else {
      const row = await db.queryOne<{ id: string }>(
        `INSERT INTO societies (name, registration_number, address)
         VALUES ($1, $2, $3) RETURNING id`,
        [SOCIETY_NAME, 'REG-LOCAL-001', '123 Test Lane, Dev City']
      );
      societyId = row!.id;
      console.log(`  created society: ${SOCIETY_NAME} (${societyId})`);
    }

    // Assign society roles
    for (const u of USERS) {
      if (!u.role) continue;
      await db.execute(
        `INSERT INTO user_society_roles (user_id, society_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, society_id) DO UPDATE SET role = EXCLUDED.role`,
        [userIds[u.email], societyId, u.role]
      );
      console.log(`  role assigned: ${u.email} → ${u.role}`);
    }

    // Seed some transaction categories
    const categories = [
      { name: 'Maintenance Fee',    type: 'income' },
      { name: 'Parking Fee',        type: 'income' },
      { name: 'Club House Booking', type: 'income' },
      { name: 'Repairs & Maintenance', type: 'expense' },
      { name: 'Security',           type: 'expense' },
      { name: 'Utilities',          type: 'expense' },
      { name: 'Cleaning',           type: 'expense' },
      { name: 'Admin & Legal',      type: 'expense' },
    ] as const;

    for (const cat of categories) {
      await db.execute(
        `INSERT INTO transaction_categories (society_id, name, type)
         VALUES ($1, $2, $3)
         ON CONFLICT (society_id, name) DO NOTHING`,
        [societyId, cat.name, cat.type]
      );
    }
    console.log(`  seeded ${categories.length} transaction categories`);

    console.log(`
✓ Seed complete!

Test credentials (password: ${PASSWORD}):
  app-admin@local.test      → App Administrator
  society-admin@local.test  → Society Admin  (${SOCIETY_NAME})
  member@local.test         → Member         (${SOCIETY_NAME})
  auditor@local.test        → Auditor        (${SOCIETY_NAME})
`);
  } finally {
    await db.close();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
