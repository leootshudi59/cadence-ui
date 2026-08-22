import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CurrencyTotal } from "@/lib/expenses";
import { BASE_CURRENCY } from "@/lib/expenses";

/** Two totals side by side: what was actually paid (possibly several currencies) vs. one comparable BASE_CURRENCY figure. */
export function ExpenseTotals({
  byCurrency,
  totalBase,
}: {
  byCurrency: CurrencyTotal[];
  totalBase: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">
            Paid, as recorded
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {byCurrency.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">
              Nothing recorded yet.
            </p>
          ) : (
            byCurrency.map(({ currency, amount }) => (
              <p key={currency} className="text-lg font-semibold">
                {amount.toLocaleString()} {currency}
              </p>
            ))
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">
            Total in {BASE_CURRENCY}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-semibold">
            {totalBase.toLocaleString(undefined, { maximumFractionDigits: 2 })}{" "}
            {BASE_CURRENCY}
          </p>
          <p className="text-xs text-muted-foreground">
            Using each expense&apos;s own fxRate, frozen at its date — never
            today&apos;s rate.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
