import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShoppingItem, WorkoutLog } from "../backend.d";
import { useActor } from "./useActor";

export function useGetTodayLogs(session: string) {
  const { actor, isFetching } = useActor();
  return useQuery<WorkoutLog[]>({
    queryKey: ["todayLogs", session],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTodayLogs(session);
    },
    enabled: !!actor && !isFetching && !!session,
  });
}

export function useLogWorkout(session: string) {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      exercise,
      minutes,
      calories,
    }: {
      exercise: string;
      minutes: number;
      calories: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      await actor.logWorkout(
        session,
        exercise,
        BigInt(minutes),
        BigInt(calories),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todayLogs", session] });
    },
  });
}

export function useIsSubscribed(session: string) {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isSubscribed", session],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isSubscribed(session);
    },
    enabled: !!actor && !isFetching && !!session,
    staleTime: 30_000,
  });
}

export function useCreateCheckoutSession() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      successUrl,
      cancelUrl,
    }: {
      successUrl: string;
      cancelUrl: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      const item: ShoppingItem = {
        productName: "FitPro Monthly Subscription",
        currency: "usd",
        quantity: BigInt(1),
        priceInCents: BigInt(499),
        productDescription:
          "Unlimited access to FitPro — BMI calculator, workout tracker, and daily goals.",
      };
      return actor.createCheckoutSession([item], successUrl, cancelUrl);
    },
  });
}

export function useStripeSessionStatus(sessionId: string | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["stripeStatus", sessionId],
    queryFn: async () => {
      if (!actor || !sessionId) return null;
      return actor.getStripeSessionStatus(sessionId);
    },
    enabled: !!actor && !isFetching && !!sessionId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 2000;
      if (data.__kind__ === "completed") return false;
      return 2000;
    },
  });
}
