"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  useCreateTravelerProfileMutation,
  useUpdateTravelerProfileMutation,
} from "@/lib/api/queries";
import type { Person, TravelerProfile } from "@/lib/api/types";
import {
  travelerProfileSchema,
  type TravelerProfileFormValues,
} from "@/lib/schemas/traveler-profile";
import { TagInput } from "./tag-input";

/**
 * Create-or-edit dialog for one Cadencer's constraint profile (PRODUCT.md
 * feature 3). Which mutation runs, and the trigger's own label/icon, is
 * decided purely by whether `profile` is defined — there's no separate
 * "new profile" entry point, since a profile always belongs to one specific,
 * already-known Cadencer. The profile record itself keeps the
 * `TravelerProfile`/`travelerId` naming from PRODUCT.md's `traveler_profiles`
 * table — see CADENCE.md step 20's naming decision.
 */
export function CadencerProfileDialog({
  person,
  profile,
}: {
  person: Person;
  profile: TravelerProfile | undefined;
}) {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateTravelerProfileMutation();
  const updateMutation = useUpdateTravelerProfileMutation();
  const mutation = profile ? updateMutation : createMutation;

  const form = useForm<TravelerProfileFormValues>({
    resolver: zodResolver(travelerProfileSchema),
    defaultValues: {
      maxWalkKmPerDay: profile?.maxWalkKmPerDay,
      wheelchair: profile?.wheelchair ?? false,
      earliestWakeTime: profile?.earliestWakeTime,
      afternoonBreakMinutes: profile?.afternoonBreakMinutes,
      dietary: profile?.dietary ?? [],
      allergies: profile?.allergies ?? [],
      childAge: profile?.childAge,
    },
  });

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      form.reset();
      mutation.reset();
    }
  }

  function onSubmit(values: TravelerProfileFormValues) {
    mutation.mutate(
      { travelerId: person.id, ...values },
      { onSuccess: () => onOpenChange(false) },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          profile ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${person.name}'s profile`}
            >
              <Pencil />
            </Button>
          ) : (
            <Button variant="outline" size="sm">
              <Plus />
              Add profile
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {profile
              ? `Edit ${person.name}'s profile`
              : `Add a profile for ${person.name}`}
          </DialogTitle>
          <DialogDescription>
            Every field below is optional. Leave one blank when there&apos;s no
            constraint to record — a mostly-empty profile is normal, not an
            error.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-muted-foreground">
                Mobility
              </h3>
              <FormField
                control={form.control}
                name="maxWalkKmPerDay"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max walking distance per day (km)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="0.5"
                        placeholder="No limit"
                        value={field.value ?? ""}
                        onChange={(event) =>
                          field.onChange(
                            event.target.value === ""
                              ? undefined
                              : Number(event.target.value),
                          )
                        }
                      />
                    </FormControl>
                    <FormDescription>
                      Blank means &quot;no walking limit&quot; — that&apos;s
                      different from entering 0 km.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="wheelchair"
                render={({ field }) => (
                  <FormItem className="flex-row items-center gap-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
                      />
                    </FormControl>
                    <FormLabel className="font-normal">
                      Wheelchair user — needs step-free access
                    </FormLabel>
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-muted-foreground">
                Rhythm
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="earliestWakeTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>No wake before</FormLabel>
                      <FormControl>
                        <Input
                          type="time"
                          value={field.value ?? ""}
                          onChange={(event) =>
                            field.onChange(
                              event.target.value === ""
                                ? undefined
                                : event.target.value,
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="afternoonBreakMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Afternoon break (minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="5"
                          placeholder="None needed"
                          value={field.value ?? ""}
                          onChange={(event) =>
                            field.onChange(
                              event.target.value === ""
                                ? undefined
                                : Number(event.target.value),
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="childAge"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Child age</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={17}
                        placeholder="Not a minor"
                        value={field.value ?? ""}
                        onChange={(event) =>
                          field.onChange(
                            event.target.value === ""
                              ? undefined
                              : Number(event.target.value),
                          )
                        }
                      />
                    </FormControl>
                    <FormDescription>
                      Filling this in switches on the nap-time rule check for
                      this Cadencer.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-muted-foreground">
                Food &amp; health
              </h3>
              <FormField
                control={form.control}
                name="dietary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dietary constraints</FormLabel>
                    <FormControl>
                      <TagInput
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="e.g. vegetarian — press Enter"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="allergies"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Allergies</FormLabel>
                    <FormControl>
                      <TagInput
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="e.g. peanuts — press Enter"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              Health and mobility data is a GDPR-sensitive category. In the real
              system this maps to separate tables with their own access
              policies, not the general trip data.
            </p>

            {mutation.isError && (
              <p className="text-sm text-destructive">
                {mutation.error.message}
              </p>
            )}

            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending
                  ? "Saving…"
                  : profile
                    ? "Save changes"
                    : "Create profile"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
