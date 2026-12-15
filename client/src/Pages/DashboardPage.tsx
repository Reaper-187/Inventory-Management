import { useState } from "react";
import {
  Euro,
  PackageMinus,
  PackageX,
  ShoppingCart,
  Wallet,
} from "lucide-react";
import type { DashboardPeriod } from "@/features/dashboard/types/dashboard.api.types";
import { useDashboardStats } from "@/features/dashboard/hooks/useDashboardStats";
import { PeriodToggle } from "../features/dashboard/index";
import { Spinner } from "@/components/ui/spinner";
import { StatsCard } from "../features/dashboard/index";
import { RevenueChart } from "@/features/dashboard/components/RevenueChart/RevenueChart";
import { TopProductsWidget } from "../features/dashboard/index";
import { CategoryExpensesWidget } from "../features/dashboard/index";
import { LowStockWidget } from "../features/dashboard/index";
import { RecentMovementsWidget } from "../features/dashboard/index";
import { formatCurrency } from "@/features/dashboard/utils/formtCurrency";

const PERIOD_TEXT: Record<
  DashboardPeriod,
  { previousLabel: string; note: string }
> = {
  week: { previousLabel: "Vorwoche", note: "Woche läuft noch" },
  month: { previousLabel: "Vormonat", note: "Monat läuft noch" },
};

export const DashboardPage = () => {
  const [period, setPeriod] = useState<DashboardPeriod>("week");
  const { data: stats, isPending, isError } = useDashboardStats({ period });

  const { previousLabel, note } = PERIOD_TEXT[period];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <PeriodToggle period={period} onChange={setPeriod} />
      </div>

      {isPending ? (
        <Spinner />
      ) : isError ? (
        <p className="text-sm text-destructive">
          Kennzahlen konnten nicht geladen werden.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatsCard
            title="Umsatz"
            value={stats.revenue.current}
            previousValue={stats.revenue.previous}
            previousLabel={previousLabel}
            note={note}
            format={formatCurrency}
            icon={Euro}
          />
          <StatsCard
            title="Ausgaben"
            value={stats.expenses.current}
            previousValue={stats.expenses.previous}
            previousLabel={previousLabel}
            note={note}
            format={formatCurrency}
            icon={Wallet}
          />
          <StatsCard
            title="Verkaufte Artikel"
            value={stats.unitsSold.current}
            previousValue={stats.unitsSold.previous}
            previousLabel={previousLabel}
            note={note}
            icon={ShoppingCart}
          />
          <StatsCard
            title="Niedriger Bestand"
            value={stats.lowStockCount}
            icon={PackageMinus}
          />
          <StatsCard
            title="Ausverkauft"
            value={stats.outOfStockCount}
            icon={PackageX}
          />
        </div>
      )}

      <RevenueChart />

      <div className="grid gap-6 lg:grid-cols-2">
        <TopProductsWidget period={period} />
        <CategoryExpensesWidget period={period} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LowStockWidget />
        <RecentMovementsWidget />
      </div>
    </div>
  );
};
