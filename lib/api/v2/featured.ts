import type { FeatureAvailabilityResponse, InitializeEventFeatureResponse } from "@/lib/types/organizer";
import { toNaira } from "@/lib/api/v2/events";

export interface FeaturedAvailabilityV2 {
  pricePerDayKobo: number;
  days: { day: string; placesLeft: number }[];
}

export interface FeaturedBookingV2 {
  id: string;
  eventId: string;
  firstDay: string;
  days: number;
  amountKobo: number;
  currency: string;
  status: string;
  reference: string;
  authorizationUrl: string | null;
  holdExpiresAt: string;
  paidAt: string | null;
}

export const toAvailability = (result: FeaturedAvailabilityV2, days: number): FeatureAvailabilityResponse => ({
  availability: result.days.map((day) => ({ date: day.day, reserved: 0, remaining: day.placesLeft })),
  allAvailable: result.days.length === days && result.days.every((day) => day.placesLeft > 0),
  feePerDayNaira: toNaira(result.pricePerDayKobo),
  totalNaira: toNaira(result.pricePerDayKobo * days),
});

/** The booking holds the days while the host pays; its id is what verify takes. */
export const toFeatureCheckout = (booking: FeaturedBookingV2): InitializeEventFeatureResponse => {
  const dates = Array.from({ length: booking.days }, (_, i) => {
    const day = new Date(`${booking.firstDay}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() + i);
    return day.toISOString().slice(0, 10);
  });
  return {
    /* Pending with no page is a saved card Paystack hasn't answered for. */
    requiresPayment: booking.status === "pending",
    payment: booking.authorizationUrl
      ? { reference: booking.reference, authorizationUrl: booking.authorizationUrl, accessCode: "" }
      : null,
    paymentAttemptId: booking.id,
    dates,
    feePerDayNaira: toNaira(booking.amountKobo / Math.max(1, booking.days)),
    totalNaira: toNaira(booking.amountKobo),
    slotIds: [booking.id],
  };
};
