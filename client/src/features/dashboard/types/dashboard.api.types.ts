import { z } from "zod";

export const DateRangeSchema = z.object({
  start: z.string(),
  end: z.string(),
});
export type DateRange = z.infer<typeof DateRangeSchema>;

export const PeriodComparisonSchema = z.object({
  current: z.number(),
  previous: z.number(),
});
export type PeriodComparison = z.infer<typeof PeriodComparisonSchema>;

export const DashboardStatsSchema = z.object({
  currentRange: DateRangeSchema,
  previousRange: DateRangeSchema,
  revenue: PeriodComparisonSchema,
  expenses: PeriodComparisonSchema,
  unitsSold: PeriodComparisonSchema,
  lowStockCount: z.number(),
  outOfStockCount: z.number(),
});
export type DashboardStats = z.infer<typeof DashboardStatsSchema>;

export const TopProductSchema = z.object({
  productId: z.string(),
  name: z.string(),
  sku: z.string(),
  archivedAt: z.string().nullable(),
  unitsSold: z.number(),
});
export const TopProductsSchema = z.array(TopProductSchema);
export type TopProduct = z.infer<typeof TopProductSchema>;

export const CategoryExpenseSchema = z.object({
  categoryId: z.string(),
  name: z.string(),
  expenses: z.number(),
});
export const CategoryExpensesSchema = z.array(CategoryExpenseSchema);
export type CategoryExpense = z.infer<typeof CategoryExpenseSchema>;

export const LowStockItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  sku: z.string(),
  currentStock: z.number(),
  minStock: z.number(),
});
export const LowStockResponseSchema = z.object({
  data: z.array(LowStockItemSchema),
  total: z.number(),
});
export type LowStockItem = z.infer<typeof LowStockItemSchema>;
export type LowStockResponse = z.infer<typeof LowStockResponseSchema>;

export const RevenueChartPointSchema = z.object({
  date: z.string(),
  revenue: z.number(),
});
export const RevenueChartSchema = z.array(RevenueChartPointSchema);
export type RevenueChartPoint = z.infer<typeof RevenueChartPointSchema>;

export const DashboardPeriodSchema = z.enum(["week", "month"]);
export type DashboardPeriod = z.infer<typeof DashboardPeriodSchema>;

export const QueryDashboardPeriodSchema = z.object({
  period: DashboardPeriodSchema.default("week"),
});
export type QueryDashboardPeriod = z.input<typeof QueryDashboardPeriodSchema>;

export const QueryDashboardLimitSchema = z.object({
  limit: z.number().int().min(1).max(50).default(10),
});
export type QueryDashboardLimit = z.input<typeof QueryDashboardLimitSchema>;

export const QueryDashboardRangeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
});
export type QueryDashboardRange = z.infer<typeof QueryDashboardRangeSchema>;

export const QueryMovementSchema = z.object({
  page: z.number().min(1).optional(),
  limit: z.number().min(1).optional(),
});
export type QueryMovement = z.infer<typeof QueryMovementSchema>;
