import { useQuery } from "@tanstack/react-query";
import { getDashboardStats } from "../api/dashboardApi";
import type { QueryDashboardPeriod } from "../types/dashboard.api.types";

export const useDashboardStats = (query: QueryDashboardPeriod = {}) =>
  useQuery({
    queryKey: ["dashboard", "stats", query],
    queryFn: () => getDashboardStats(query),
  });
