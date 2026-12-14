import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DashboardPeriodSchema,
  type DashboardPeriod,
} from "../../types/dashboard.api.types";

interface PeriodToggleProps {
  period: DashboardPeriod;
  onChange: (period: DashboardPeriod) => void;
}

export const PeriodToggle = ({ period, onChange }: PeriodToggleProps) => {
  return (
    <ToggleGroup
      aria-label="Zeitraum"
      variant="outline"
      value={[period]}
      onValueChange={(value) => {
        const parsed = DashboardPeriodSchema.safeParse(value[0]);
        if (parsed.success) onChange(parsed.data);
      }}
    >
      <ToggleGroupItem value="week">Woche</ToggleGroupItem>
      <ToggleGroupItem value="month">Monat</ToggleGroupItem>
    </ToggleGroup>
  );
};
