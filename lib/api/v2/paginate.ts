import type { PaginatedResponse } from "@/lib/types/event";

/** A whole list v2 returned at once, as one page of the web's paginated shape. */
export const onePage = <T>(items: T[]): PaginatedResponse<T> => ({
  items,
  page: 1,
  limit: Math.max(items.length, 1),
  totalItems: items.length,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
  nextCursor: null,
});
