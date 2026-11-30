import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatsCardProps {
  title: string;
  value: number;
  format?: (value: number) => string;
  icon?: LucideIcon;
  previousValue?: number;
  previousLabel?: string;
  note?: string;
}

const percentFormatter = new Intl.NumberFormat("de-DE", {
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

const getChangePercent = (current: number, previous: number): number | null => {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
};

export const StatsCard = ({
  title,
  value,
  format = (v) => v.toLocaleString("de-DE"),
  icon: Icon,
  previousValue,
  previousLabel = "Vorperiode",
  note,
}: StatsCardProps) => {
  const hasComparison = previousValue !== undefined;
  const change = hasComparison ? getChangePercent(value, previousValue) : null;

  const TrendIcon =
    change === null || change === 0
      ? Minus
      : change > 0
        ? ArrowUpRight
        : ArrowDownRight;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{format(value)}</div>

        {hasComparison && (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <TrendIcon className="h-3 w-3" />
            {change !== null && (
              <span>{percentFormatter.format(change)} %</span>
            )}
            <span>
              ggü. {previousLabel} ({format(previousValue)})
            </span>
          </p>
        )}

        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  );
};
