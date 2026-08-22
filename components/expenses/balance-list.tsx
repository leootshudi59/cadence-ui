import { ArrowRight } from "lucide-react";
import type { Balance } from "@/lib/expenses";
import { BASE_CURRENCY } from "@/lib/expenses";
import type { Person } from "@/lib/api/types";

/** The simplified "who owes whom" settlement — lib/expenses.simplifyBalances already minimized the transfer count. */
export function BalanceList({
  balances,
  travelersById,
}: {
  balances: Balance[];
  travelersById: Map<string, Person>;
}) {
  if (balances.length === 0) {
    return (
      <p className="text-sm text-muted-foreground italic">
        Everyone is settled up.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {balances.map((balance, index) => (
        <div
          key={`${balance.fromTravelerId}-${balance.toTravelerId}-${index}`}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ring-border"
        >
          <span className="font-medium">
            {travelersById.get(balance.fromTravelerId)?.name ??
              balance.fromTravelerId}
          </span>
          <ArrowRight className="size-3.5 text-muted-foreground" />
          <span className="font-medium">
            {travelersById.get(balance.toTravelerId)?.name ??
              balance.toTravelerId}
          </span>
          <span className="ml-auto text-muted-foreground">
            {balance.amountBase.toFixed(2)} {BASE_CURRENCY}
          </span>
        </div>
      ))}
    </div>
  );
}
