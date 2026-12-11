import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { useRevenueChart } from "../../hooks/useRevenueChart";
import { Spinner } from "@/components/ui/spinner";
import { formatCurrency } from "../../utils/formtCurrency";

const chartConfig = {
  revenue: {
    label: "Umsatz",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const toInputValue = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDefaultRange = () => {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 6);
  return { from: toInputValue(from), to: toInputValue(to) };
};

const formatTick = (value: string): string => {
  const [, month, day] = value.split("-");
  return `${day}.${month}.`;
};
const formatLabel = (value: string): string => {
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
};

export const RevenueChart = () => {
  const [range, setRange] = useState(getDefaultRange);

  const isValidRange = Boolean(
    range.from && range.to && range.from <= range.to,
  );

  const { data, isPending, isError } = useRevenueChart(
    isValidRange ? range : { from: "", to: "" },
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Umsatzverlauf</CardTitle>
        <CardDescription>Tagesumsatz im gewählten Zeitraum</CardDescription>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Input
            type="date"
            className="w-auto"
            value={range.from}
            max={range.to || undefined}
            onChange={(e) =>
              setRange((prev) => ({ ...prev, from: e.target.value }))
            }
          />
          <span className="text-sm text-muted-foreground">bis</span>
          <Input
            type="date"
            className="w-auto"
            value={range.to}
            min={range.from || undefined}
            onChange={(e) =>
              setRange((prev) => ({ ...prev, to: e.target.value }))
            }
          />
        </div>
      </CardHeader>
      <CardContent>
        {!isValidRange ? (
          <p className="text-sm text-muted-foreground">
            Bitte einen gültigen Zeitraum wählen (Start vor oder gleich Ende).
          </p>
        ) : isPending ? (
          <Spinner />
        ) : isError ? (
          <p className="text-sm text-destructive">
            Daten konnten nicht geladen werden.
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <LineChart data={data} margin={{ left: 12, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={formatTick}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={64}
                tickFormatter={(value: number) => formatCurrency(value)}
              />
              <ChartTooltipContent
                labelFormatter={(label) =>
                  typeof label === "string" ? formatLabel(label) : label
                }
                formatter={(value) => formatCurrency(Number(value))}
              />
              <Line
                dataKey="revenue"
                type="monotone"
                stroke="var(--color-revenue)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};
