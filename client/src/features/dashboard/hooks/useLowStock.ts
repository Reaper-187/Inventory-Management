import { useQuery } from "@tanstack/react-query";
import { getLowStock } from "../api/dashboardApi";
import type { QueryDashboardLimit } from "../types/dashboard.api.types";

export const useLowStock = (query: QueryDashboardLimit = {}) =>
  useQuery({
    queryKey: ["dashboard", "low-stock", query],
    queryFn: () => getLowStock(query),
  });
