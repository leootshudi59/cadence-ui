"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  acceptConnectionRequest,
  acceptTripInvitation,
  assignTicketHolder,
  cancelConnectionRequest,
  cancelTripInvitation,
  createBooking,
  createTravelerProfile,
  createTrip,
  declineConnectionRequest,
  declineTripInvitation,
  fetchBookingsByTrip,
  fetchCadencers,
  fetchConnectionRequests,
  fetchDocuments,
  fetchExpensesByTrip,
  fetchReviewQueue,
  fetchTicketsByBooking,
  fetchTravelerProfiles,
  fetchTripById,
  fetchTripInvitations,
  fetchTrips,
  rejectReviewItem,
  resolveReviewItem,
  searchPersonByHandle,
  sendTripInvitation,
  submitBookingImport,
  updateTravelerProfile,
  sendConnectionRequest,
  uploadTicket,
} from "./client";
import type { CreateBookingInput, UploadTicketInput } from "./types";

// Query keys follow app/providers.tsx's convention: a readonly array
// starting with the resource domain, so invalidation stays scoped.

export function useTripsQuery() {
  return useQuery({ queryKey: ["trips"], queryFn: fetchTrips });
}

export function useTripQuery(tripId: string) {
  return useQuery({
    queryKey: ["trips", tripId],
    queryFn: () => fetchTripById(tripId),
  });
}

export function useTripBookingsQuery(tripId: string) {
  return useQuery({
    queryKey: ["trips", tripId, "bookings"],
    queryFn: () => fetchBookingsByTrip(tripId),
  });
}

export function useCadencersQuery() {
  return useQuery({ queryKey: ["cadencers"], queryFn: fetchCadencers });
}

export function useTravelerProfilesQuery() {
  return useQuery({
    queryKey: ["travelers", "profiles"],
    queryFn: fetchTravelerProfiles,
  });
}

export function useDocumentsQuery() {
  return useQuery({ queryKey: ["documents"], queryFn: fetchDocuments });
}

export function useExpensesQuery(tripId: string) {
  return useQuery({
    queryKey: ["trips", tripId, "expenses"],
    queryFn: () => fetchExpensesByTrip(tripId),
  });
}

// --- Mutations (step 17) ----------------------------------------------

export function useCreateTripMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTrip,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
  });
}

export function useCreateBookingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBooking,
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({
        queryKey: ["trips", booking.tripId, "bookings"],
      });
    },
  });
}

export function useImportBookingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submitBookingImport,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({
        queryKey: ["trips", result.rawIngestion.tripId, "bookings"],
      });
      void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
    },
  });
}

export function useReviewQueueQuery() {
  return useQuery({ queryKey: ["review-queue"], queryFn: fetchReviewQueue });
}

export function useResolveReviewItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: CreateBookingInput }) =>
      resolveReviewItem(id, fields),
    onSuccess: (booking) => {
      void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
      void queryClient.invalidateQueries({
        queryKey: ["trips", booking.tripId, "bookings"],
      });
    },
  });
}

export function useRejectReviewItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rejectReviewItem,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
    },
  });
}

// --- Traveler profile mutations ----------------------------------------
//
// Both invalidate ["travelers", "profiles"] — the same key
// useTravelerProfilesQuery reads — so the group-aggregate card on
// /travelers refetches and its MIN/MAX/ANY values move immediately after a
// save, without a page reload.

export function useCreateTravelerProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTravelerProfile,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["travelers", "profiles"],
      });
    },
  });
}

export function useUpdateTravelerProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateTravelerProfile,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["travelers", "profiles"],
      });
    },
  });
}

// --- Cadencer connections (step 20) -------------------------------------

/** Not a stable cache entry — an on-demand lookup triggered by a search button, so it's a mutation, not a query. */
export function useSearchPersonByHandleMutation() {
  return useMutation({ mutationFn: searchPersonByHandle });
}

export function useConnectionRequestsQuery() {
  return useQuery({
    queryKey: ["connection-requests"],
    queryFn: fetchConnectionRequests,
  });
}

export function useSendConnectionRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendConnectionRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["connection-requests"] });
    },
  });
}

export function useCancelConnectionRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelConnectionRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["connection-requests"] });
    },
  });
}

/** On accept, the sender joins my Cadencers list — invalidates both caches so the /cadencers grid updates live, no reload. */
export function useAcceptConnectionRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acceptConnectionRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["connection-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["cadencers"] });
    },
  });
}

export function useDeclineConnectionRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: declineConnectionRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["connection-requests"] });
    },
  });
}

// --- Tickets (step 22) --------------------------------------------------

export function useTicketsByBookingQuery(bookingId: string) {
  return useQuery({
    queryKey: ["bookings", bookingId, "tickets"],
    queryFn: () => fetchTicketsByBooking(bookingId),
  });
}

export function useUploadTicketMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UploadTicketInput) => uploadTicket(input),
    onSuccess: (ticket) => {
      void queryClient.invalidateQueries({
        queryKey: ["bookings", ticket.bookingId, "tickets"],
      });
    },
  });
}

export function useAssignTicketHolderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, holderId }: { id: string; holderId: string }) =>
      assignTicketHolder(id, holderId),
    onSuccess: (ticket) => {
      void queryClient.invalidateQueries({
        queryKey: ["bookings", ticket.bookingId, "tickets"],
      });
    },
  });
}

// --- Trip invitations (step 22) -----------------------------------------

export function useTripInvitationsQuery() {
  return useQuery({
    queryKey: ["trip-invitations"],
    queryFn: fetchTripInvitations,
  });
}

export function useSendTripInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      tripId,
      toPersonId,
    }: {
      tripId: string;
      toPersonId: string;
    }) => sendTripInvitation(tripId, toPersonId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["trip-invitations"] });
    },
  });
}

export function useCancelTripInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelTripInvitation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["trip-invitations"] });
    },
  });
}

/** Accepting is the ONLY way a trip gains a traveler — invalidates the trip itself too, so its travelerIds refetch live. */
export function useAcceptTripInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acceptTripInvitation,
    onSuccess: (trip) => {
      void queryClient.invalidateQueries({ queryKey: ["trip-invitations"] });
      void queryClient.invalidateQueries({ queryKey: ["trips", trip.id] });
      void queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
  });
}

export function useDeclineTripInvitationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: declineTripInvitation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["trip-invitations"] });
    },
  });
}
