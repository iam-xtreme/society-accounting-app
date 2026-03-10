#!/usr/bin/env node
/**
 * Simple migration runner.
 * Usage: yarn workspace api db:migrate
 */
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { PostgresAdapter } from '../src/adapters/db/PostgresAdapter';

const MIGRATIONS_DIR = join(__dirname, '..', 'migrations');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL environment variable is required');
  process.exit(1);
}

async function ensureMigrationsTable(db: PostgresAdapter) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function getAppliedMigrations(db: PostgresAdapter): Promise<Set<string>> {
  const rows = await db.query<{ filename: string }>('SELECT filename FROM schema_migrations ORDER BY filename');
  return new Set(rows.map((r) => r.filename));
}

async function migrate() {
  const db = new PostgresAdapter(DATABASE_URL!);
  try {
    await ensureMigrationsTable(db);
    const applied = await getAppliedMigrations(db);
    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
    const pending = files.filter((f) => !applied.has(f));

    if (pending.length === 0) {
      console.log('No pending migrations.');
      return;
    }

    for (const file of pending) {
      console.log(`Applying: ${file}`);
      const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
      await db.transaction(async (trx) => {
        await trx.execute(sql);
        await trx.execute('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      });
      console.log(`✓ Applied: ${file}`);
    }

    console.log(`\n${pending.length} migration(s) applied.`);
  } finally {
    await db.close();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
