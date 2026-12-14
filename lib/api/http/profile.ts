"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useAuth } from "@/components/auth/use-auth";
import type { components } from "@/lib/api/generated/schema";
import { userScopedKey } from "@/lib/session/query-keys";
import { apiClient } from "./client";
import { ApiError } from "./errors";
import { retryTransientOnly } from "./retry";
import { unwrap } from "./unwrap";

export type ProfileDto = components["schemas"]["GetProfileResponseDto_Output"];
export type TravelerDto =
  components["schemas"]["GetTravelerResponseDto_Output"];

/**
 * GET /profile answers 404 when the account has no profile yet. That is DATA
 * ("not created yet"), so it becomes `null`; every other failure (503, offline,
 * 401 after a failed refresh...) stays an error and must never be mistaken for
 * "no profile", which would send a working account to the setup screen.
 */
export async function fetchProfile(
  signal: AbortSignal,
): Promise<ProfileDto | null> {
  try {
    return await unwrap(apiClient.GET("/profile", { signal }));
  } catch (error) {
    if (error instanceof ApiError && error.kind === "not_found") return null;
    throw error;
  }
}

/** The travelers this account controls (its own, and any it created for others). */
export function fetchTravelers(signal: AbortSignal): Promise<TravelerDto[]> {
  return unwrap(apiClient.GET("/travelers", { signal }));
}

export function useProfileQuery() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "profile"),
    queryFn: ({ signal }) => fetchProfile(signal),
    enabled: status === "authenticated",
    retry: retryTransientOnly,
  });
}

export function useTravelersQuery() {
  const { status, user } = useAuth();
  return useQuery({
    queryKey: userScopedKey(user?.id, "travelers"),
    queryFn: ({ signal }) => fetchTravelers(signal),
    enabled: status === "authenticated",
    retry: retryTransientOnly,
  });
}

export type BootstrapState =
  | { status: "loading" }
  | { status: "error"; error: Error; retry: () => void }
  /** No profile, or no traveler linked to the account: setup is needed. */
  | {
      status: "incomplete";
      hasProfile: boolean;
    }
  | { status: "complete"; profile: ProfileDto; ownTraveler: TravelerDto };

/**
 * Does this account have what the real screens need: a profile (trips are
 * owned by it) AND its own traveler (the owner is added to a new trip as a
 * participant)? The traveler "linked to the account" (`accountId` = the
 * profile id) is the account's own; there is at most one.
 */
export function useBootstrap(): BootstrapState {
  const profileQuery = useProfileQuery();
  const travelersQuery = useTravelersQuery();

  const error = profileQuery.error ?? travelersQuery.error;
  if (error) {
    return {
      status: "error",
      error,
      retry: () => {
        void profileQuery.refetch();
        void travelersQuery.refetch();
      },
    };
  }
  if (profileQuery.data === undefined || travelersQuery.data === undefined) {
    return { status: "loading" };
  }

  const profile = profileQuery.data;
  if (profile === null) return { status: "incomplete", hasProfile: false };

  const ownTraveler = travelersQuery.data.find(
    (traveler) => traveler.accountId === profile.id,
  );
  if (ownTraveler === undefined) {
    return { status: "incomplete", hasProfile: true };
  }
  return { status: "complete", profile, ownTraveler };
}

export interface CompleteProfileInput {
  firstName: string;
  lastName: string;
  /** Required by the API only when the account has no profile yet. */
  displayName: string;
  /** False when a profile already exists: it is then NEVER written again. */
  createProfile: boolean;
}

async function ownTravelerExists(
  queryClient: QueryClient,
  userId: string,
): Promise<boolean> {
  const travelers = await queryClient.fetchQuery({
    queryKey: userScopedKey(userId, "travelers"),
    queryFn: ({ signal }) => fetchTravelers(signal),
    staleTime: 0,
  });
  return travelers.some((traveler) => traveler.accountId === userId);
}

/**
 * Creates what is missing, in order: the profile (PUT /profile, only when the
 * account has none, since PUT REPLACES) and then the account's own traveler
 * (POST /travelers, linked to the account). Only the fields the API requires
 * are sent; locale, home zone and currency keep the API's defaults.
 *
 * The two steps are separate calls, so a failure between them leaves a profile
 * without a traveler: the next attempt starts from there (the setup screen
 * then asks only for the names) instead of repeating the profile.
 */
export function useCompleteProfileMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: CompleteProfileInput): Promise<void> => {
      if (input.createProfile) {
        await unwrap(
          apiClient.PUT("/profile", {
            body: { displayName: input.displayName },
          }),
        );
      }
      try {
        await unwrap(
          apiClient.POST("/travelers", {
            body: {
              firstName: input.firstName,
              lastName: input.lastName,
              linkToAuthenticatedAccount: true,
            },
          }),
        );
      } catch (error) {
        // 409: the account is already linked to a traveler (a double submit,
        // or another tab got there first): that is the goal reached.
        const alreadyLinked =
          error instanceof ApiError &&
          error.kind === "conflict" &&
          user !== null &&
          (await ownTravelerExists(queryClient, user.id));
        if (!alreadyLinked) throw error;
      }
    },
    onSettled: async () => {
      // Whatever happened, what exists now is what the screens must see.
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: userScopedKey(user?.id, "profile"),
        }),
        queryClient.invalidateQueries({
          queryKey: userScopedKey(user?.id, "travelers"),
        }),
      ]);
    },
  });
}
