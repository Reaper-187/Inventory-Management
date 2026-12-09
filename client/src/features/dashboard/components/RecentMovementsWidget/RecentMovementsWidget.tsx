import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MovementHistoryTable } from "@/features/stock-movement";
import type { QueryMovement } from "../../types/dashboard.api.types";

const RECENT_MOVEMENTS_QUERY: QueryMovement = {
  page: 1,
  limit: 5,
};

export const RecentMovementsWidget = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Letzte Bewegungen</CardTitle>
        <CardDescription>
          Die zuletzt gebuchten Bestandsänderungen
        </CardDescription>
      </CardHeader>
      <CardContent>
        <MovementHistoryTable
          query={RECENT_MOVEMENTS_QUERY}
          page={1}
          onPageChange={() => {}}
          variant="embedded"
        />
      </CardContent>
    </Card>
  );
};
