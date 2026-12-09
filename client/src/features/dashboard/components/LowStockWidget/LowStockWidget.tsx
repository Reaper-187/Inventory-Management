import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useLowStock } from "../../hooks/useLowStock";

export const LowStockWidget = () => {
  const { data, isPending, isError } = useLowStock();

  const remaining = data ? data.total - data.data.length : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Niedriger Bestand</CardTitle>
        <CardDescription>
          Artikel auf oder unter dem Mindestbestand
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Spinner />
        ) : isError ? (
          <p className="text-sm text-destructive">
            Daten konnten nicht geladen werden.
          </p>
        ) : data.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Alle Artikel liegen über dem Mindestbestand.
          </p>
        ) : (
          <>
            <ul className="space-y-3">
              {data.data.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {product.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {product.sku}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {product.currentStock === 0 && (
                      <Badge variant="destructive">Ausverkauft</Badge>
                    )}
                    <span className="text-sm font-semibold">
                      {product.currentStock} / {product.minStock}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {remaining > 0 && (
              <p className="mt-4 text-xs text-muted-foreground">
                und {remaining} weitere
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};
