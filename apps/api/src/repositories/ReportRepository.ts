import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { Report, ReportType } from '@society-app/shared';

type ReportRow = {
  id: string; society_id: string; generated_by_user_id: string; type: ReportType;
  period_start: string; period_end: string; drive_file_id: string; drive_web_view_link: string;
  filters_json: Record<string, unknown>; created_at: string;
};

function toReport(row: ReportRow): Report {
  return {
    id: row.id, societyId: row.society_id, generatedByUserId: row.generated_by_user_id,
    type: row.type, periodStart: row.period_start, periodEnd: row.period_end,
    driveFileId: row.drive_file_id, driveWebViewLink: row.drive_web_view_link,
    filtersJson: row.filters_json ?? {}, createdAt: row.created_at,
  };
}

export class ReportRepository {
  constructor(private db: IDbAdapter) {}

  async create(data: {
    societyId: string; generatedByUserId: string; type: ReportType;
    periodStart: string; periodEnd: string; driveFileId: string; driveWebViewLink: string;
    filtersJson?: Record<string, unknown>;
  }): Promise<Report> {
    const row = await this.db.queryOne<ReportRow>(
      `INSERT INTO reports (society_id, generated_by_user_id, type, period_start, period_end, drive_file_id, drive_web_view_link, filters_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [data.societyId, data.generatedByUserId, data.type, data.periodStart, data.periodEnd, data.driveFileId, data.driveWebViewLink, JSON.stringify(data.filtersJson ?? {})]
    );
    return toReport(row!);
  }

  async list(societyId: string, opts: { page?: number; limit?: number } = {}): Promise<{ data: Report[]; total: number }> {
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(100, Math.max(1, opts.limit ?? 25));
    const offset = (page - 1) * limit;

    const [countRow, rows] = await Promise.all([
      this.db.queryOne<{ count: string }>('SELECT COUNT(*) as count FROM reports WHERE society_id = $1', [societyId]),
      this.db.query<ReportRow>(
        'SELECT * FROM reports WHERE society_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
        [societyId, limit, offset]
      ),
    ]);
    return { data: rows.map(toReport), total: parseInt(countRow!.count, 10) };
  }

  async findById(id: string, societyId: string): Promise<Report | null> {
    const row = await this.db.queryOne<ReportRow>(
      'SELECT * FROM reports WHERE id = $1 AND society_id = $2', [id, societyId]
    );
    return row ? toReport(row) : null;
  }
}
