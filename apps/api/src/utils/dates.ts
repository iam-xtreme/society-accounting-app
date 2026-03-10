export function getCurrentPeriod(
  period: string,
  dateFrom?: string,
  dateTo?: string
): { from: string; to: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (period) {
    case 'current_month':
      return {
        from: new Date(y, m, 1).toISOString().split('T')[0],
        to: new Date(y, m + 1, 0).toISOString().split('T')[0],
      };
    case 'last_month':
      return {
        from: new Date(y, m - 1, 1).toISOString().split('T')[0],
        to: new Date(y, m, 0).toISOString().split('T')[0],
      };
    case 'current_quarter': {
      const q = Math.floor(m / 3);
      return {
        from: new Date(y, q * 3, 1).toISOString().split('T')[0],
        to: new Date(y, q * 3 + 3, 0).toISOString().split('T')[0],
      };
    }
    case 'current_year':
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    case 'custom':
      if (!dateFrom || !dateTo) throw new Error('dateFrom and dateTo required for custom period');
      return { from: dateFrom, to: dateTo };
    default:
      return {
        from: new Date(y, m, 1).toISOString().split('T')[0],
        to: new Date(y, m + 1, 0).toISOString().split('T')[0],
      };
  }
}
