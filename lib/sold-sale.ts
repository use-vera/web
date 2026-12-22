import axios from "axios";

/** The sale of a ticket you listed, told once it isn't yours any more. */
export interface SoldSale {
  eventId: string;
  eventName: string;
  buyerName: string;
  amountKobo: number;
}

/** The sale behind an error, when a ticket is gone because it sold. */
export const soldSaleOf = (error: unknown): SoldSale | null => {
  if (!axios.isAxiosError<{ code?: string; details?: Partial<SoldSale> | null }>(error)) return null;
  const body = error.response?.data;
  if (body?.code !== "TICKET_SOLD") return null;
  return {
    eventId: body.details?.eventId ?? "",
    eventName: body.details?.eventName ?? "",
    buyerName: body.details?.buyerName ?? "",
    amountKobo: body.details?.amountKobo ?? 0,
  };
};
