import type { FastifyPluginAsync } from 'fastify';
import { TransactionRepository } from '../repositories/TransactionRepository';
import { getCurrentPeriod } from '../utils/dates';

const dashboardRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Params: { societyId: string };
    Querystring: { period?: string; dateFrom?: string; dateTo?: string };
  }>(
    '/',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'member', 'auditor'])] },
    async (request, reply) => {
      const { societyId } = request.params;
      const { period = 'current_month', dateFrom, dateTo } = request.query;
      const { from, to } = getCurrentPeriod(period, dateFrom, dateTo);

      const repo = new TransactionRepository(fastify.db);

      const [totals, incomeByCategory, expenseByCategory, recentResult] = await Promise.all([
        repo.sumByType(societyId, from, to),
        repo.sumByCategory(societyId, from, to, 'income'),
        repo.sumByCategory(societyId, from, to, 'expense'),
        repo.list(societyId, { dateFrom: from, dateTo: to, limit: 5, page: 1 }),
      ]);

      const totalIncome = totals.find((t) => t.type === 'income')?.total ?? '0.00';
      const totalExpenses = totals.find((t) => t.type === 'expense')?.total ?? '0.00';
      const netBalance = (parseFloat(totalIncome) - parseFloat(totalExpenses)).toFixed(2);

      return reply.send({
        success: true,
        data: {
          period: { start: from, end: to },
          totalIncome,
          totalExpenses,
          netBalance,
          transactionCount: recentResult.pagination.total,
          incomeByCategory: incomeByCategory.map((r) => ({ categoryName: r.category_name, total: r.total })),
          expenseByCategory: expenseByCategory.map((r) => ({ categoryName: r.category_name, total: r.total })),
          recentTransactions: recentResult.data,
        },
      });
    }
  );
};

export default dashboardRoutes;
