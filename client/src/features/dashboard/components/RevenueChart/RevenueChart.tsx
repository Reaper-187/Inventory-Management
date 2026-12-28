import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { de } from "react-day-picker/locale";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button"; // Pfade bitte anpassen
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useRevenueChart } from "../../hooks/useRevenueChart";
import { Spinner } from "@/components/ui/spinner";
import { formatCurrency } from "../../utils/formtCurrency";

const chartConfig = {
  revenue: {
    label: "Umsatz",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

// Lokales Datum als yyyy-MM-dd (toISOString würde auf UTC springen)
const toInputValue = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDefaultRange = (): DateRange => {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 6);
  return { from, to };
};

const formatDate = (date: Date): string => date.toLocaleDateString("de-DE");

const formatRangeLabel = (range: DateRange | undefined): string => {
  if (!range?.from) return "Zeitraum wählen";
  if (!range.to) return formatDate(range.from);
  return `${formatDate(range.from)} – ${formatDate(range.to)}`;
};

// "2026-12-11" -> "11.12." bzw. "11.12.2026" ohne Date-Parsing (keine Zeitzonen-Effekte)
const formatTick = (value: string): string => {
  const [, month, day] = value.split("-");
  return `${day}.${month}.`;
};
const formatLabel = (value: string): string => {
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
};

export const RevenueChart = () => {
  const [range, setRange] = useState<DateRange | undefined>(getDefaultRange);

  // Erst wenn Start und Ende gewählt sind, geht eine Anfrage raus
  const isValidRange = Boolean(range?.from && range?.to);
  const query =
    range?.from && range?.to
      ? { from: toInputValue(range.from), to: toInputValue(range.to) }
      : { from: "", to: "" };

  const { data, isPending, isError } = useRevenueChart(query);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Umsatzverlauf</CardTitle>
        <CardDescription>Tagesumsatz im gewählten Zeitraum</CardDescription>
        <div className="pt-2">
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  className="justify-start font-normal"
                />
              }
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {formatRangeLabel(range)}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                numberOfMonths={2}
                defaultMonth={range?.from}
                selected={range}
                onSelect={setRange}
                locale={de}
                disabled={{ after: new Date() }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </CardHeader>
      <CardContent>
        {!isValidRange ? (
          <p className="text-sm text-muted-foreground">
            Bitte Start- und Enddatum wählen.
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
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(label) =>
                      typeof label === "string" ? formatLabel(label) : label
                    }
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                }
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
