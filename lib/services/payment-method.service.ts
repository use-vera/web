import clientHttp from "@/lib/api/client-http";
import type { PaymentOptionsApi } from "@/lib/types/payments";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const paymentMethodService = {
  getOptions: async (): Promise<PaymentOptionsApi> =>
    (await clientHttp.get<ApiEnvelope<PaymentOptionsApi>>("/payments/options")).data.data,

  removeCard: async (cardId: string): Promise<void> => {
    await clientHttp.delete(`/payments/cards/${cardId}`);
  },
};
