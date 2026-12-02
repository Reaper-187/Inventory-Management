import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useCategoryExpenses } from "../../hooks/useCategoryExpenses";
import type { DashboardPeriod } from "../../types/dashboard.api.types";
import { Spinner } from "@/components/ui/spinner";
import { formatCurrency } from "../../utils/formtCurrency";

interface CategoryExpensesWidgetProps {
  period: DashboardPeriod;
}

export const CategoryExpensesWidget = ({
  period,
}: CategoryExpensesWidgetProps) => {
  const { data, isPending, isError } = useCategoryExpenses({ period });

  // Balken relativ zur höchsten Kategorie
  const maxExpenses = data
    ? Math.max(...data.map((category) => category.expenses), 0)
    : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ausgaben nach Kategorie</CardTitle>
        <CardDescription>
          {period === "week" ? "Aktuelle Woche" : "Aktueller Monat"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Spinner />
        ) : isError ? (
          <p className="text-sm text-destructive">
            Daten konnten nicht geladen werden.
          </p>
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Keine Einkäufe mit Einkaufspreis in diesem Zeitraum.
          </p>
        ) : (
          <ul className="space-y-4">
            {data.map((category) => (
              <li key={category.categoryId} className="space-y-1">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="truncate font-medium">{category.name}</span>
                  <span className="font-semibold">
                    {formatCurrency(category.expenses)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-primary"
                    style={{
                      width: `${maxExpenses > 0 ? (category.expenses / maxExpenses) * 100 : 0}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
