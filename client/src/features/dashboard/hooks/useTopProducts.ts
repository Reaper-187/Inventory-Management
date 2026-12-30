import { useQuery } from "@tanstack/react-query";
import { getTopProducts } from "../api/dashboardApi";
import type { QueryDashboardPeriod } from "../types/dashboard.api.types";

export const useTopProducts = (query: QueryDashboardPeriod = {}) =>
  useQuery({
    queryKey: ["dashboard", "top-products", query],
    queryFn: () => getTopProducts(query),
  });
