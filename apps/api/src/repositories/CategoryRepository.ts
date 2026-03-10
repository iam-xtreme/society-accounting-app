import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { TransactionCategory } from '@society-app/shared';

interface CategoryRow {
  id: string;
  society_id: string;
  name: string;
  type: string;
  is_active: boolean;
  created_at: string;
}

function toCategory(row: CategoryRow): TransactionCategory {
  return {
    id: row.id,
    societyId: row.society_id,
    name: row.name,
    type: row.type as TransactionCategory['type'],
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export class CategoryRepository {
  constructor(private db: IDbAdapter) {}

  async list(
    societyId: string,
    opts: { sortBy?: 'name' | 'type' | 'created_at'; sortOrder?: 'asc' | 'desc' } = {}
  ): Promise<TransactionCategory[]> {
    const col = (['name', 'type', 'created_at'] as const).includes(opts.sortBy as any) ? opts.sortBy! : 'type';
    const dir = opts.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const rows = await this.db.query<CategoryRow>(
      `SELECT * FROM transaction_categories WHERE society_id = $1 AND is_active = true ORDER BY ${col} ${dir}, name ASC`,
      [societyId]
    );
    return rows.map(toCategory);
  }

  async create(societyId: string, data: { name: string; type: 'income' | 'expense' }): Promise<TransactionCategory> {
    const row = await this.db.queryOne<CategoryRow>(
      `INSERT INTO transaction_categories (society_id, name, type)
       VALUES ($1, $2, $3)
       ON CONFLICT (society_id, name) DO UPDATE SET is_active = true, type = EXCLUDED.type
       RETURNING *`,
      [societyId, data.name, data.type]
    );
    return toCategory(row!);
  }

  async update(id: string, societyId: string, data: { name?: string; type?: string }): Promise<TransactionCategory | null> {
    const sets: string[] = [];
    const values: unknown[] = [];
    let i = 1;
    if (data.name) { sets.push(`name = $${i++}`); values.push(data.name); }
    if (data.type) { sets.push(`type = $${i++}`); values.push(data.type); }
    if (!sets.length) return null;
    values.push(id, societyId);
    const row = await this.db.queryOne<CategoryRow>(
      `UPDATE transaction_categories SET ${sets.join(', ')} WHERE id = $${i} AND society_id = $${i + 1} RETURNING *`,
      values
    );
    return row ? toCategory(row) : null;
  }

  async softDelete(id: string, societyId: string): Promise<void> {
    await this.db.execute(
      `UPDATE transaction_categories SET is_active = false WHERE id = $1 AND society_id = $2`,
      [id, societyId]
    );
  }
}
