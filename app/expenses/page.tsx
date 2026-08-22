"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCadencersQuery,
  useExpensesQuery,
  useTripsQuery,
} from "@/lib/api/queries";
import {
  simplifyBalances,
  totalBaseCurrency,
  totalsByCurrency,
} from "@/lib/expenses";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { TripPicker } from "@/components/common/trip-picker";
import { ExpenseRow } from "@/components/expenses/expense-row";
import { ExpenseTotals } from "@/components/expenses/expense-totals";
import { BalanceList } from "@/components/expenses/balance-list";

export default function ExpensesPage() {
  const tripsQuery = useTripsQuery();
  const travelersQuery = useCadencersQuery();
  const [selectedTripId, setSelectedTripId] = useState<string | undefined>(
    undefined,
  );
  const trips = tripsQuery.data ?? [];
  const selectedTrip =
    trips.find((trip) => trip.id === selectedTripId) ??
    (selectedTripId ? undefined : trips[0]);

  const expensesQuery = useExpensesQuery(selectedTrip?.id ?? "");

  const isLoading =
    tripsQuery.isLoading ||
    travelersQuery.isLoading ||
    (!!selectedTrip && expensesQuery.isLoading);
  const error =
    tripsQuery.error ??
    travelersQuery.error ??
    (selectedTrip ? expensesQuery.error : null);

  function retry() {
    void tripsQuery.refetch();
    void travelersQuery.refetch();
    void expensesQuery.refetch();
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 py-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-6">
        <ErrorState message={error.message} onRetry={retry} />
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          icon={Wallet}
          title="No trips yet"
          description="Once a trip exists, its expenses will show up here."
        />
      </div>
    );
  }

  const travelers = travelersQuery.data ?? [];
  const travelersById = new Map(
    travelers.map((traveler) => [traveler.id, traveler]),
  );
  const expenses = expensesQuery.data ?? [];

  return (
    <div className="flex flex-col gap-6 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Expenses</h1>
        <TripPicker
          trips={trips}
          selectedTripId={selectedTrip?.id}
          onSelect={setSelectedTripId}
        />
      </div>

      {!selectedTrip ? (
        <p className="text-sm text-muted-foreground">
          Select a trip to see its expenses.
        </p>
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No expenses recorded"
          description={`Nothing has been logged for ${selectedTrip.name} yet.`}
        />
      ) : (
        <>
          <ExpenseTotals
            byCurrency={totalsByCurrency(expenses)}
            totalBase={totalBaseCurrency(expenses)}
          />

          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">
              All expenses
            </h2>
            <div className="flex flex-col gap-2">
              {expenses.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  travelersById={travelersById}
                  ianaZone={selectedTrip.ianaZone}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">
              Balance
            </h2>
            <BalanceList
              balances={simplifyBalances(expenses, selectedTrip.travelerIds)}
              travelersById={travelersById}
            />
          </div>
        </>
      )}
    </div>
  );
}
