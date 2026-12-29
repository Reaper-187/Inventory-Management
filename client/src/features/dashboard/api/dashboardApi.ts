import { apiClient } from "@/components/shared/api/apiClient";
import type {
  QueryDashboardPeriod,
  QueryDashboardLimit,
  QueryDashboardRange,
} from "../types/dashboard.api.types";
import type {
  DashboardStats,
  TopProduct,
  CategoryExpense,
  LowStockResponse,
  RevenueChartPoint,
} from "../types/dashboard.api.types";

const DASHBOARD_API = "/api/dashboard";

export const getDashboardStats = async (
  query: QueryDashboardPeriod = {},
): Promise<DashboardStats> => {
  const response = await apiClient.get<DashboardStats>(
    `${DASHBOARD_API}/stats`,
    {
      params: query,
      withCredentials: true,
    },
  );
  return response.data;
};

export const getTopProducts = async (
  query: QueryDashboardPeriod = {},
): Promise<TopProduct[]> => {
  const response = await apiClient.get<TopProduct[]>(
    `${DASHBOARD_API}/top-products`,
    {
      params: query,
      withCredentials: true,
    },
  );
  return response.data;
};

export const getCategoryExpenses = async (
  query: QueryDashboardPeriod = {},
): Promise<CategoryExpense[]> => {
  const response = await apiClient.get<CategoryExpense[]>(
    `${DASHBOARD_API}/category-expenses`,
    { params: query, withCredentials: true },
  );
  return response.data;
};

export const getLowStock = async (
  query: QueryDashboardLimit = {},
): Promise<LowStockResponse> => {
  const response = await apiClient.get<LowStockResponse>(
    `${DASHBOARD_API}/low-stock`,
    {
      params: query,
      withCredentials: true,
    },
  );
  return response.data;
};

export const getRevenueChart = async (
  query: QueryDashboardRange,
): Promise<RevenueChartPoint[]> => {
  const response = await apiClient.get<RevenueChartPoint[]>(
    `${DASHBOARD_API}/revenue-chart`,
    { params: query, withCredentials: true },
  );
  return response.data;
};
