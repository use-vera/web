import { backendData } from "@/lib/api/backend";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { fetchEventPage } from "@/lib/api/v2/event-page";
import { toOrganizer } from "@/lib/api/v2/events";
import type { ReviewV2 } from "@/lib/api/v2/types";
import type { EventRatingsResponse } from "@/lib/types/organizer";
import { NextRequest } from "next/server";

/** What attendees said, newest first (up to 50), with the event's average. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 20));

  try {
    const [page, reviews] = await Promise.all([
      fetchEventPage(eventId),
      backendData<{ items: ReviewV2[] }>("get", `/events/${encodeURIComponent(eventId)}/reviews`, {
        params: { limit },
      }),
    ]);
    const items = reviews.items.map((review, index) => ({
      _id: `${eventId}-${review.person?.id ?? "someone"}-${index}`,
      eventId,
      userId: review.person ? toOrganizer(review.person) : "",
      rating: review.rating,
      review: review.review,
      createdAt: review.updatedAt,
    }));
    const response: EventRatingsResponse = {
      items,
      page: 1,
      limit,
      totalItems: page.ratings.count,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
      averageRating: page.ratings.average,
      ratingsCount: page.ratings.count,
      myRating: null,
    };
    return ok(response);
  } catch (error) {
    return forwardBackendError(error);
  }
}
