import { useQuery } from "@tanstack/react-query";
import { getRevenueChart } from "../api/dashboardApi";
import type { QueryDashboardRange } from "../types/dashboard.api.types";

export const useRevenueChart = (query: QueryDashboardRange) =>
  useQuery({
    queryKey: ["dashboard", "revenue-chart", query],
    queryFn: () => getRevenueChart(query),
    enabled: Boolean(query.from && query.to),
  });
