"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onGoToPage: (page: number) => void;
  pageSize?: number;
}

/**
 * Generate an array of page numbers to display.
 * Shows first, last, current, and neighbours; uses -1 for ellipsis gaps.
 */
function getPageNumbers(current: number, total: number): number[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages = new Set<number>();
  pages.add(1);
  pages.add(total);
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
    pages.add(i);
  }

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const result: number[] = [];

  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push(-1); // ellipsis
    }
    result.push(sorted[i]);
  }

  return result;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  hasNextPage,
  hasPreviousPage,
  onNext,
  onPrevious,
  onGoToPage,
  pageSize = 10,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm sm:flex-row sm:justify-between">
      <div className="text-sm text-muted-foreground">
        <span>
          Showing{" "}
          <span className="font-medium text-foreground">{start}</span>
          {" - "}
          <span className="font-medium text-foreground">{end}</span>
          {" of "}
          <span className="font-medium text-foreground">{totalItems}</span>
        </span>
      </div>

      <div className="flex items-center gap-1">
        {/* Previous */}
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          onClick={onPrevious}
          disabled={!hasPreviousPage}
        >
          <ChevronLeft className="size-4" />
        </Button>

        {/* Page numbers */}
        {pageNumbers.map((page, idx) =>
          page === -1 ? (
            <span
              key={`ellipsis-${idx}`}
              className="flex size-8 items-center justify-center text-sm text-muted-foreground"
            >
              ...
            </span>
          ) : (
            <Button
              key={page}
              variant={page === currentPage ? "default" : "outline"}
              size="icon"
              className="size-8 text-xs"
              onClick={() => onGoToPage(page)}
            >
              {page}
            </Button>
          )
        )}

        {/* Next */}
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          onClick={onNext}
          disabled={!hasNextPage}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
