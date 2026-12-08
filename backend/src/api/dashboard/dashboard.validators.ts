import { z } from 'zod';

export const dashboardSummaryQuerySchema = z.object({
  scope: z.enum(['global', 'mine']).optional().default('global'),
});

export type DashboardSummaryQuery = z.infer<typeof dashboardSummaryQuerySchema>;
