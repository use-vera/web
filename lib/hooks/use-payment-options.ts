import { paymentMethodService } from "@/lib/services/payment-method.service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const PAYMENT_OPTIONS_KEY = ["payments", "options"] as const;

export const usePaymentOptions = (enabled = true) =>
  useQuery({
    queryKey: PAYMENT_OPTIONS_KEY,
    queryFn: paymentMethodService.getOptions,
    enabled,
  });

export const useRemoveCard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cardId: string) => paymentMethodService.removeCard(cardId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: PAYMENT_OPTIONS_KEY }),
  });
};
