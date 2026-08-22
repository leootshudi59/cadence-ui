"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useCadencersQuery, useCreateTripMutation } from "@/lib/api/queries";
import {
  createTripSchema,
  type CreateTripFormValues,
} from "@/lib/schemas/trip";

export function NewTripDialog() {
  const [open, setOpen] = useState(false);
  const travelersQuery = useCadencersQuery();
  const createTripMutation = useCreateTripMutation();

  const form = useForm<CreateTripFormValues>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      destination: "",
      startDate: "",
      endDate: "",
      travelerIds: [],
    },
  });

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      createTripMutation.reset();
    }
  }

  function onSubmit(values: CreateTripFormValues) {
    createTripMutation.mutate(values, {
      onSuccess: () => onOpenChange(false),
    });
  }

  const travelers = travelersQuery.data ?? [];
  // useWatch, not form.watch() — the latter is a plain method on useForm's
  // return value that the React Compiler can't safely memoize (it skips
  // memoizing this whole component when it sees one); useWatch is a proper
  // hook.
  const selectedTravelerIds = useWatch({
    control: form.control,
    name: "travelerIds",
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          // Taller than the button's own default size — this is the page's
          // one primary CTA, sized to match the search bar it sits next to
          // (trip-search-bar.tsx's h-11/h-12), not the compact form-control
          // height used everywhere else.
          <Button className="h-11 sm:h-12">
            <Plus />
            New trip
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New trip</DialogTitle>
          <DialogDescription>
            The destination&apos;s timezone is resolved automatically — never
            typed or guessed.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="destination"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Destination</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Tokyo, Japan" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="travelerIds"
              render={() => (
                <FormItem>
                  <FormLabel>Travelers</FormLabel>
                  {travelersQuery.isLoading ? (
                    <p className="text-sm text-muted-foreground">
                      Loading travelers…
                    </p>
                  ) : travelers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No travelers yet.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {travelers.map((traveler) => (
                        <label
                          key={traveler.id}
                          className="flex items-center gap-2 text-sm"
                        >
                          <Checkbox
                            checked={selectedTravelerIds.includes(traveler.id)}
                            onCheckedChange={(checked) => {
                              form.setValue(
                                "travelerIds",
                                checked
                                  ? [...selectedTravelerIds, traveler.id]
                                  : selectedTravelerIds.filter(
                                      (id) => id !== traveler.id,
                                    ),
                                { shouldValidate: true },
                              );
                            }}
                          />
                          {traveler.name}
                        </label>
                      ))}
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {createTripMutation.isError && (
              <p className="text-sm text-destructive">
                {createTripMutation.error.message}
              </p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={createTripMutation.isPending}>
                {createTripMutation.isPending ? "Creating…" : "Create trip"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
