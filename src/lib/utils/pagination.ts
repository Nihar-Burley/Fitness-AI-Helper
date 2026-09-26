export type PaginationItem = number | "ellipsis-start" | "ellipsis-end";

/**
 * Compact page list for a phone-width pager: always the first and last page, the current page
 * with one neighbor either side, and an ellipsis for each gap - at most 7 items however many
 * pages there are (e.g. 1 … 4 5 6 … 17). A gap of a single page shows the page instead of "…".
 */
export function paginationItems(currentPage: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const page = Math.min(Math.max(1, currentPage), totalPages);
  // Near either end, widen the window so the list stays at a steady 7 items.
  const start = Math.max(2, Math.min(page - 1, totalPages - 4));
  const end = Math.min(totalPages - 1, Math.max(page + 1, 5));

  const items: PaginationItem[] = [1];
  if (start > 2) items.push("ellipsis-start");
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push("ellipsis-end");
  items.push(totalPages);
  return items;
}
