import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTopProducts } from "../../hooks/useTopProducts";
import type { DashboardPeriod } from "../../types/dashboard.api.types";
import { Spinner } from "@/components/ui/spinner";

interface TopProductsWidgetProps {
  period: DashboardPeriod;
}

export const TopProductsWidget = ({ period }: TopProductsWidgetProps) => {
  const { data, isPending, isError } = useTopProducts({ period });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Meistverkaufte Produkte</CardTitle>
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
            Noch keine Verkäufe in diesem Zeitraum.
          </p>
        ) : (
          <ol className="space-y-3">
            {data.map((product, index) => (
              <li
                key={product.productId}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-5 text-sm text-muted-foreground">
                    {index + 1}.
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {product.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {product.sku}
                    </p>
                  </div>
                  {product.archivedAt && (
                    <Badge variant="secondary">Archiviert</Badge>
                  )}
                </div>
                <span className="text-sm font-semibold">
                  {product.unitsSold.toLocaleString("de-DE")} Stk.
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
};
