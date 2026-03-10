#!/usr/bin/env node
/**
 * CLI script to create an App Administrator account.
 * Usage: yarn workspace api create-admin --email admin@example.com --name "Admin Name"
 */
import { PostgresAdapter } from '../src/adapters/db/PostgresAdapter';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL environment variable is required');
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  const emailIndex = args.indexOf('--email');
  const nameIndex = args.indexOf('--name');

  if (emailIndex === -1 || nameIndex === -1) {
    console.error('Usage: yarn workspace api create-admin --email <email> --name <name>');
    process.exit(1);
  }

  const email = args[emailIndex + 1];
  const name = args[nameIndex + 1];

  if (!email || !name) {
    console.error('Both --email and --name are required.');
    process.exit(1);
  }

  const db = new PostgresAdapter(DATABASE_URL!);

  try {
    const existing = await db.queryOne('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) {
      console.error(`Error: User with email '${email}' already exists.`);
      process.exit(1);
    }

    const user = await db.queryOne<{ id: string }>(
      `INSERT INTO users (google_id, email, name, is_app_admin)
       VALUES ($1, $2, $3, true)
       RETURNING id`,
      [`pending_${email}`, email, name]
    );

    console.log(`✓ App Administrator created:`);
    console.log(`  ID:    ${user!.id}`);
    console.log(`  Email: ${email}`);
    console.log(`  Name:  ${name}`);
    console.log(`\nThe user must sign in with Google using '${email}' to activate their account.`);
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error('Failed to create admin:', err.message);
  process.exit(1);
});
