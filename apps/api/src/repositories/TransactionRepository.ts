import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { Transaction, TransactionFilters, PaginatedResult, TransactionCategory } from '@society-app/shared';
import { parsePagination, buildPaginationMeta } from '../utils/pagination';

interface TxnRow {
  id: string; society_id: string; created_by_user_id: string; category_id: string | null;
  type: string; amount: string; description: string; reference_number: string | null;
  transaction_date: string; deleted_at: string | null; created_at: string; updated_at: string;
  cat_name?: string; cat_type?: string;
  user_name?: string; user_email?: string;
}

function toTransaction(row: TxnRow): Transaction {
  return {
    id: row.id, societyId: row.society_id, createdByUserId: row.created_by_user_id,
    categoryId: row.category_id, type: row.type as Transaction['type'], amount: row.amount,
    description: row.description, referenceNumber: row.reference_number,
    transactionDate: row.transaction_date, deletedAt: row.deleted_at,
    createdAt: row.created_at, updatedAt: row.updated_at,
    ...(row.cat_name ? { category: { id: row.category_id!, societyId: row.society_id, name: row.cat_name, type: row.cat_type as TransactionCategory['type'], isActive: true, createdAt: '' } } : {}),
    ...(row.user_name ? { createdBy: { id: row.created_by_user_id, name: row.user_name, email: row.user_email! } } : {}),
  };
}

export class TransactionRepository {
  constructor(readonly db: IDbAdapter) {}

  async list(societyId: string, filters: TransactionFilters): Promise<PaginatedResult<Transaction>> {
    const { page, limit, offset } = parsePagination(filters);
    const conditions = ['t.society_id = $1', 't.deleted_at IS NULL'];
    const values: unknown[] = [societyId];
    let i = 2;

    if (filters.type) { conditions.push(`t.type = $${i++}`); values.push(filters.type); }
    if (filters.categoryId) { conditions.push(`t.category_id = $${i++}`); values.push(filters.categoryId); }
    if (filters.dateFrom) { conditions.push(`t.transaction_date >= $${i++}`); values.push(filters.dateFrom); }
    if (filters.dateTo) { conditions.push(`t.transaction_date <= $${i++}`); values.push(filters.dateTo); }
    if (filters.minAmount) { conditions.push(`t.amount >= $${i++}`); values.push(filters.minAmount); }
    if (filters.maxAmount) { conditions.push(`t.amount <= $${i++}`); values.push(filters.maxAmount); }
    if (filters.search) { conditions.push(`t.description ILIKE $${i++}`); values.push(`%${filters.search}%`); }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const [countRow, rows] = await Promise.all([
      this.db.queryOne<{ count: string }>(
        `SELECT COUNT(*) as count FROM transactions t ${where}`, values
      ),
      this.db.query<TxnRow>(
        `SELECT t.*, c.name as cat_name, c.type as cat_type,
                u.name as user_name, u.email as user_email
         FROM transactions t
         LEFT JOIN transaction_categories c ON c.id = t.category_id
         LEFT JOIN users u ON u.id = t.created_by_user_id
         ${where}
         ORDER BY t.transaction_date DESC, t.created_at DESC
         LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset]
      ),
    ]);

    return {
      data: rows.map(toTransaction),
      pagination: buildPaginationMeta(parseInt(countRow!.count, 10), page, limit),
    };
  }

  async findById(id: string, societyId: string): Promise<Transaction | null> {
    const row = await this.db.queryOne<TxnRow>(
      `SELECT t.*, c.name as cat_name, c.type as cat_type,
              u.name as user_name, u.email as user_email
       FROM transactions t
       LEFT JOIN transaction_categories c ON c.id = t.category_id
       LEFT JOIN users u ON u.id = t.created_by_user_id
       WHERE t.id = $1 AND t.society_id = $2 AND t.deleted_at IS NULL`,
      [id, societyId]
    );
    return row ? toTransaction(row) : null;
  }

  async create(data: {
    societyId: string; createdByUserId: string; categoryId?: string;
    type: string; amount: number; description: string;
    transactionDate: string; referenceNumber?: string;
  }, trx?: IDbAdapter): Promise<Transaction> {
    const db = trx ?? this.db;
    const row = await db.queryOne<TxnRow>(
      `INSERT INTO transactions
         (society_id, created_by_user_id, category_id, type, amount, description, transaction_date, reference_number)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [data.societyId, data.createdByUserId, data.categoryId ?? null, data.type,
       data.amount, data.description, data.transactionDate, data.referenceNumber ?? null]
    );
    return toTransaction(row!);
  }

  async update(id: string, societyId: string, data: {
    type?: string; amount?: number; description?: string;
    transactionDate?: string; categoryId?: string | null; referenceNumber?: string | null;
  }, trx?: IDbAdapter): Promise<Transaction | null> {
    const db = trx ?? this.db;
    const sets: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (data.type !== undefined) { sets.push(`type = $${i++}`); values.push(data.type); }
    if (data.amount !== undefined) { sets.push(`amount = $${i++}`); values.push(data.amount); }
    if (data.description !== undefined) { sets.push(`description = $${i++}`); values.push(data.description); }
    if (data.transactionDate !== undefined) { sets.push(`transaction_date = $${i++}`); values.push(data.transactionDate); }
    if ('categoryId' in data) { sets.push(`category_id = $${i++}`); values.push(data.categoryId ?? null); }
    if ('referenceNumber' in data) { sets.push(`reference_number = $${i++}`); values.push(data.referenceNumber ?? null); }
    if (!sets.length) return this.findById(id, societyId);

    values.push(id, societyId);
    const row = await db.queryOne<TxnRow>(
      `UPDATE transactions SET ${sets.join(', ')}, updated_at = NOW()
       WHERE id = $${i} AND society_id = $${i + 1} AND deleted_at IS NULL
       RETURNING *`,
      values
    );
    return row ? toTransaction(row) : null;
  }

  async softDelete(id: string, societyId: string, trx?: IDbAdapter): Promise<boolean> {
    const db = trx ?? this.db;
    const count = await db.execute(
      `UPDATE transactions SET deleted_at = NOW()
       WHERE id = $1 AND society_id = $2 AND deleted_at IS NULL`,
      [id, societyId]
    );
    return count > 0;
  }

  async sumByType(societyId: string, from: string, to: string): Promise<{ type: string; total: string }[]> {
    return this.db.query(
      `SELECT type, SUM(amount)::text as total
       FROM transactions
       WHERE society_id = $1 AND transaction_date BETWEEN $2 AND $3 AND deleted_at IS NULL
       GROUP BY type`,
      [societyId, from, to]
    );
  }

  async sumByCategory(societyId: string, from: string, to: string, type: string): Promise<{ category_name: string; total: string }[]> {
    return this.db.query(
      `SELECT COALESCE(c.name, 'Uncategorized') as category_name, SUM(t.amount)::text as total
       FROM transactions t
       LEFT JOIN transaction_categories c ON c.id = t.category_id
       WHERE t.society_id = $1 AND t.transaction_date BETWEEN $2 AND $3
         AND t.type = $4 AND t.deleted_at IS NULL
       GROUP BY c.name ORDER BY total DESC`,
      [societyId, from, to, type]
    );
  }
}
