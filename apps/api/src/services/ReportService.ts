import PDFDocument from 'pdfkit';
import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { GoogleDriveAdapter } from '../adapters/storage/GoogleDriveAdapter';
import { ReportRepository } from '../repositories/ReportRepository';
import { SocietyRepository } from '../repositories/SocietyRepository';
import { errors } from '../utils/errors';
import type { Report, ReportType } from '@society-app/shared';

export class ReportService {
  private reportRepo: ReportRepository;
  private societyRepo: SocietyRepository;

  constructor(private db: IDbAdapter, private storage: GoogleDriveAdapter) {
    this.reportRepo = new ReportRepository(db);
    this.societyRepo = new SocietyRepository(db);
  }

  async generate(opts: {
    societyId: string;
    type: ReportType;
    periodStart: string;
    periodEnd: string;
    generatedByUserId: string;
  }): Promise<Report> {
    const society = await this.societyRepo.findById(opts.societyId);
    if (!society) throw errors.notFound('Society', opts.societyId);
    if (!society.googleDriveRootFolderId) throw errors.driveNotLinked(opts.societyId);

    // Fetch transaction data for the period
    const rows = await this.db.query<any>(
      `SELECT t.type, t.amount, t.description, t.transaction_date, t.reference_number, c.name as category
       FROM transactions t
       LEFT JOIN transaction_categories c ON c.id = t.category_id
       WHERE t.society_id = $1 AND t.transaction_date BETWEEN $2 AND $3 AND t.deleted_at IS NULL
       ORDER BY t.transaction_date, t.type`,
      [opts.societyId, opts.periodStart, opts.periodEnd]
    );

    // Generate PDF
    const buffer = await this.buildPdf(opts.type, society.name, opts.periodStart, opts.periodEnd, rows);

    // Upload to Drive
    const year = opts.periodStart.split('-')[0];
    const reportsFolder = await this.storage.ensureReportFolder(opts.societyId, society.googleDriveRootFolderId, year);

    const typeLabel = opts.type.replace(/_/g, '-');
    const fileName = `${typeLabel}-${opts.periodStart}-to-${opts.periodEnd}.pdf`;

    const uploadResult = await this.storage.uploadFile({
      societyId: opts.societyId,
      fileName,
      mimeType: 'application/pdf',
      buffer,
      parentFolderId: reportsFolder,
    });

    return this.reportRepo.create({
      societyId: opts.societyId,
      generatedByUserId: opts.generatedByUserId,
      type: opts.type,
      periodStart: opts.periodStart,
      periodEnd: opts.periodEnd,
      driveFileId: uploadResult.fileId,
      driveWebViewLink: uploadResult.webViewLink,
      filtersJson: {},
    });
  }

  private buildPdf(type: ReportType, societyName: string, from: string, to: string, rows: any[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const title = type === 'income_statement' ? 'Income Statement'
        : type === 'balance_sheet' ? 'Balance Sheet' : 'Cash Flow Statement';

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text(societyName, { align: 'center' });
      doc.fontSize(14).font('Helvetica').text(title, { align: 'center' });
      doc.fontSize(10).text(`Period: ${from} to ${to}`, { align: 'center' });
      doc.text(`Generated: ${new Date().toISOString().split('T')[0]}`, { align: 'center' });
      doc.moveDown(2);

      // Totals
      let totalIncome = 0, totalExpenses = 0;
      const incomeRows: any[] = [], expenseRows: any[] = [];
      for (const r of rows) {
        if (r.type === 'income') { totalIncome += parseFloat(r.amount); incomeRows.push(r); }
        else if (r.type === 'expense') { totalExpenses += parseFloat(r.amount); expenseRows.push(r); }
      }

      const fmt = (n: number) => `INR ${n.toFixed(2)}`;
      const col = (label: string, value: string, x1 = 50, x2 = 450) => {
        const y = doc.y;
        doc.text(label, x1, y, { width: x2 - x1 });
        doc.text(value, x2, y, { width: 100, align: 'right' });
        doc.moveDown(0.3);
      };

      // Income section
      doc.fontSize(12).font('Helvetica-Bold').text('Income');
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.fontSize(9).font('Helvetica');
      doc.moveDown(0.3);
      for (const r of incomeRows) col(`${r.transaction_date}  ${r.description}${r.category ? ` (${r.category})` : ''}`, fmt(parseFloat(r.amount)));
      doc.font('Helvetica-Bold');
      col('Total Income', fmt(totalIncome));
      doc.moveDown(1);

      // Expense section
      doc.fontSize(12).text('Expenses');
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.fontSize(9).font('Helvetica');
      doc.moveDown(0.3);
      for (const r of expenseRows) col(`${r.transaction_date}  ${r.description}${r.category ? ` (${r.category})` : ''}`, fmt(parseFloat(r.amount)));
      doc.font('Helvetica-Bold');
      col('Total Expenses', fmt(totalExpenses));
      doc.moveDown(1);

      // Net
      doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(2).stroke();
      doc.moveDown(0.5);
      doc.fontSize(12).font('Helvetica-Bold');
      col('Net Balance', fmt(totalIncome - totalExpenses));
      doc.end();
    });
  }

  async list(societyId: string, opts?: { page?: number; limit?: number }): Promise<{ data: Report[]; total: number }> {
    return this.reportRepo.list(societyId, opts);
  }

  async getById(id: string, societyId: string): Promise<Report> {
    const report = await this.reportRepo.findById(id, societyId);
    if (!report) throw errors.notFound('Report', id);
    return report;
  }
}
