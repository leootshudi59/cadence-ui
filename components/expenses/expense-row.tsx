import { formatDate, fromLocal } from "@/lib/time";
import type { Expense, Person } from "@/lib/api/types";

export function ExpenseRow({
  expense,
  travelersById,
  ianaZone,
}: {
  expense: Expense;
  travelersById: Map<string, Person>;
  /** The trip's own zone — an expense's date is anchored to the place it happened, same as a booking. */
  ianaZone: string;
}) {
  const date = fromLocal({ local: `${expense.date}T00:00:00`, ianaZone });
  const payerName = travelersById.get(expense.payerId)?.name ?? expense.payerId;

  return (
    <div className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5 ring-1 ring-border">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{expense.description}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(date)} · Paid by {payerName}
          </p>
        </div>
        <div className="text-right text-sm">
          {expense.amount !== undefined ? (
            <>
              <p className="font-medium">
                {expense.amount} {expense.currency}
              </p>
              {expense.amountBase !== undefined && (
                <p className="text-xs text-muted-foreground">
                  ≈ {expense.amountBase.toFixed(2)} EUR
                </p>
              )}
            </>
          ) : (
            <p className="text-xs text-muted-foreground italic">
              No price recorded
            </p>
          )}
        </div>
      </div>

      {expense.shares.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Split:{" "}
          {expense.shares
            .map((share) => {
              const name =
                travelersById.get(share.travelerId)?.name ?? share.travelerId;
              return `${name} ${share.amount} ${expense.currency}`;
            })
            .join(", ")}
        </p>
      )}
    </div>
  );
}
