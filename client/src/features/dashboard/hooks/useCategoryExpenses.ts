import { useQuery } from "@tanstack/react-query";
import { getCategoryExpenses } from "../api/dashboardApi";
import type { QueryDashboardPeriod } from "../types/dashboard.api.types";

export const useCategoryExpenses = (query: QueryDashboardPeriod = {}) =>
  useQuery({
    queryKey: ["dashboard", "category-expenses", query],
    queryFn: () => getCategoryExpenses(query),
  });
