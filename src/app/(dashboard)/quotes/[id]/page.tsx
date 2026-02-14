"use client";

import { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CalendarClock,
  Clock,
  Download,
  FileText,
  Hash,
  MessageSquare,
  Pencil,
  Plus,
  ShieldCheck,
  StickyNote,
  Trash2,
  User,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useQuoteQuery, useQuoteItemsQuery } from "@/queries/quotes/queries";
import {
  useUpdateQuoteStatus,
  useUpdateCompanyState,
  useCreateQuoteItem,
  useUpdateQuoteItem,
  useDeleteQuoteItem,
} from "@/queries/quotes/mutations";
import { useCompanyQuery } from "@/queries/companies/queries";
import { useContactQuery } from "@/queries/contacts/queries";
import { useAllUsersQuery } from "@/queries/users/queries";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAllowedNextStatuses,
  QUOTE_STATUS,
  COMPANY_STATE,
  COMPANY_STATE_OPTIONS,
  type QuoteStatus,
  type CompanyState,
} from "@/constants/quoteStatus";
import { formatDateDisplay } from "@/utils/dateHelpers";
import { exportQuoteToPdf } from "@/utils/quotePdf";
import { QuoteItemFormDialog } from "@/components/quotes/QuoteItemFormDialog";
import type { QuoteItem } from "@/types/database";

/** Roles that count as "admin" for quote approval purposes */
const ADMIN_ROLES = ["super-admin", "admin", "manager"] as const;

function isAdminUser(role?: string, canApproveQuotes?: boolean): boolean {
  if (canApproveQuotes) return true;
  return ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number]);
}

/** Format a number with locale-aware separators */
function formatAmount(amount: number, currency: string): string {
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

/** Format a full timestamp (date + time) */
function formatTimestamp(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

// ---------------------------------------------------------------------------
// Detail row helper
// ---------------------------------------------------------------------------
function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="mt-0.5 text-sm">{children}</div>
      </div>
    </div>
  );
}

// ===========================================================================
// MAIN PAGE
// ===========================================================================

export default function QuoteDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { t } = useTranslation();
  const { appUser } = useAuth();

  // Core quote data
  const { data: quote, isLoading } = useQuoteQuery(id);
  const { data: quoteItems = [], isLoading: itemsLoading } =
    useQuoteItemsQuery(id);

  // Resolve related entities
  const { data: company } = useCompanyQuery(quote?.company_id ?? null, !!quote?.company_id);
  const { data: contact } = useContactQuery(quote?.contact_id ?? null, !!quote?.contact_id);
  const { data: users } = useAllUsersQuery();

  const usersMap = useMemo(() => {
    const map = new Map<string, string>();
    users?.forEach((u) => map.set(u.id, u.full_name));
    return map;
  }, [users]);

  // Mutations
  const updateStatus = useUpdateQuoteStatus();
  const updateCompanyState = useUpdateCompanyState();
  const createItemMutation = useCreateQuoteItem();
  const updateItemMutation = useUpdateQuoteItem();
  const deleteItemMutation = useDeleteQuoteItem();

  const [reviewComment, setReviewComment] = useState("");
  const [adminNote, setAdminNote] = useState("");

  // Quote item dialog state
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<QuoteItem | null>(null);

  const isAdmin = isAdminUser(appUser?.role, appUser?.can_approve_quotes);
  const currentStatus = (quote?.status ?? "draft") as QuoteStatus;
  const currentCompanyState = (quote?.company_state ?? "none") as CompanyState;
  const allowedStatuses = getAllowedNextStatuses(currentStatus, isAdmin);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const resolveUserName = (userId: string | null) => {
    if (!userId) return "—";
    return usersMap.get(userId) ?? userId.slice(0, 8) + "…";
  };

  const contactName = contact
    ? [contact.first_name, contact.last_name].filter(Boolean).join(" ")
    : null;

  const handleExportPdf = async () => {
    if (!quote) return;
    await exportQuoteToPdf({
      quote,
      exportedByName: appUser?.full_name ?? appUser?.id ?? "—",
      t,
    });
  };

  // ── Status handlers ─────────────────────────────────────────────────────

  const handleStatusChange = (newStatus: string) => {
    if (!quote || !appUser) return;

    const reviewMeta: {
      reviewed_by?: string;
      review_comment?: string;
      note?: string;
    } = {};

    if (
      isAdmin &&

      [
        QUOTE_STATUS.APPROVED,
        QUOTE_STATUS.REJECTED,
        QUOTE_STATUS.CHANGES_REQUESTED,
      ].includes(newStatus as typeof QUOTE_STATUS.APPROVED | typeof QUOTE_STATUS.REJECTED | typeof QUOTE_STATUS.CHANGES_REQUESTED)
    ) {
      reviewMeta.reviewed_by = appUser.id;
      if (reviewComment.trim()) {
        reviewMeta.review_comment = reviewComment.trim();
      }
      if (
        newStatus === QUOTE_STATUS.CHANGES_REQUESTED &&
        adminNote.trim()
      ) {
        reviewMeta.note = adminNote.trim();
      }
    }

    updateStatus.mutate(
      {
        id: quote.id,
        status: newStatus as QuoteStatus,
        reviewMeta:
          Object.keys(reviewMeta).length > 0 ? reviewMeta : undefined,
      },
      {
        onSuccess: () => {
          setReviewComment("");
          setAdminNote("");
        },
      }
    );
  };

  const handleCompanyStateChange = (newState: string) => {
    if (!quote) return;

    updateCompanyState.mutate({
      id: quote.id,
      companyState: newState as CompanyState,
    });
  };

  // ── Item handlers ───────────────────────────────────────────────────────

  const handleOpenAddItem = () => {
    setEditingItem(null);
    setItemDialogOpen(true);
  };

  const handleOpenEditItem = (item: QuoteItem) => {
    setEditingItem(item);
    setItemDialogOpen(true);
  };

  const handleDeleteItem = (item: QuoteItem) => {
    const confirmed = window.confirm(
      t("quotes.itemForm.deleteConfirm", "Are you sure you want to remove this item?")
    );
    if (!confirmed) return;
    deleteItemMutation.mutate({ id: item.id, quoteId: id });
  };

  const handleItemSubmit = (data: Omit<QuoteItem, "id">) => {
    if (editingItem) {
      updateItemMutation.mutate(
        { id: editingItem.id, quoteId: id, updates: data },
        { onSuccess: () => setItemDialogOpen(false) }
      );
    } else {
      createItemMutation.mutate(data, {
        onSuccess: () => setItemDialogOpen(false),
      });
    }
  };

  // ── Loading / Not found ─────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="text-sm">{t("common.loading")}</span>
        </div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <FileText className="size-12 text-muted-foreground/50" />
        <div>
          <h2 className="text-lg font-semibold">Quote not found</h2>
          <p className="text-sm text-muted-foreground">
            The quote you are looking for does not exist or has been deleted.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/quotes">{t("quotes.title")}</Link>
        </Button>
      </div>
    );
  }

  // Computed values
  const isExpired =
    quote.expiry_date && new Date(quote.expiry_date) < new Date();

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <TooltipProvider>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        {/* ── Page Header ─────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="icon" className="size-9">
              <Link href="/quotes">
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-xl font-bold leading-tight">
                {quote.name ?? `Quote ${quote.id.slice(0, 8)}…`}
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground font-mono">
                {quote.id}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={quote.status} />
            <StatusBadge
              status={quote.company_state ?? "none"}
              namespace="quotes.companyState"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportPdf}
              className="ml-2"
            >
              <Download className="mr-1.5 size-3.5" />
              {t("quotes.exportPdf")}
            </Button>
          </div>
        </div>

        {/* ── Main content grid ───────────────────────────────────────── */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* LEFT: Quote Details (2 cols) */}
          <div className="space-y-6 lg:col-span-2">
            {/* Quote Overview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {t("quotes.title")} — {t("common.details") || "Details"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                  <DetailRow icon={Building2} label={t("quotes.table.company") || "Company"}>
                    {company ? (
                      <Link
                        href={`/companies/${quote.company_id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {company.name}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">
                        {quote.company_id.slice(0, 8)}…
                      </span>
                    )}
                  </DetailRow>

                  <DetailRow icon={User} label={t("contacts.title") || "Contact"}>
                    {contactName ? (
                      <span className="font-medium">{contactName}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                    {contact?.email && (
                      <p className="text-xs text-muted-foreground">
                        {contact.email}
                      </p>
                    )}
                  </DetailRow>

                  <DetailRow icon={Calendar} label={t("quotes.table.quoteDate") || "Quote Date"}>
                    {formatDateDisplay(quote.quote_date)}
                  </DetailRow>

                  <DetailRow
                    icon={CalendarClock}
                    label={t("quotes.table.expiryDate") || "Expiry Date"}
                  >
                    <span className={isExpired ? "text-destructive font-medium" : ""}>
                      {quote.expiry_date
                        ? formatDateDisplay(quote.expiry_date)
                        : "—"}
                      {isExpired && (
                        <Badge
                          variant="destructive"
                          className="ml-2 text-[10px] px-1.5 py-0"
                        >
                          Expired
                        </Badge>
                      )}
                    </span>
                  </DetailRow>

                  <DetailRow icon={UserCheck} label={t("quotes.pdfCreatedBy") || "Created By"}>
                    {resolveUserName(quote.created_by)}
                  </DetailRow>

                  <DetailRow icon={Hash} label="Currency">
                    {quote.currency}
                  </DetailRow>
                </div>

                <Separator className="my-4" />

                {/* Timestamps */}
                <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                  <DetailRow icon={Clock} label={t("common.createdAt") || "Created At"}>
                    {formatTimestamp(quote.created_at)}
                  </DetailRow>
                  <DetailRow icon={Clock} label={t("common.updatedAt") || "Updated At"}>
                    {formatTimestamp(quote.updated_at)}
                  </DetailRow>
                </div>

                {/* Conditional fields */}
                {(quote.review_comment || quote.note || quote.lost_reason) && (
                  <>
                    <Separator className="my-4" />
                    <div className="space-y-1">
                      {quote.review_comment && (
                        <DetailRow
                          icon={MessageSquare}
                          label={t("quotes.reviewComment") || "Review Comment"}
                        >
                          <p className="whitespace-pre-wrap rounded-md bg-muted/50 px-3 py-2 text-sm">
                            {quote.review_comment}
                          </p>
                        </DetailRow>
                      )}

                      {quote.note && (
                        <DetailRow
                          icon={StickyNote}
                          label={t("quotes.adminNote") || "Admin Note"}
                        >
                          <p className="whitespace-pre-wrap rounded-md bg-amber-500/5 border border-amber-500/10 px-3 py-2 text-sm">
                            {quote.note}
                          </p>
                        </DetailRow>
                      )}

                      {quote.lost_reason && (
                        <DetailRow
                          icon={XCircle}
                          label={t("quotes.lostReason") || "Lost Reason"}
                        >
                          <p className="whitespace-pre-wrap rounded-md bg-destructive/5 border border-destructive/10 px-3 py-2 text-sm text-destructive">
                            {quote.lost_reason}
                          </p>
                        </DetailRow>
                      )}
                    </div>
                  </>
                )}

                {/* Review metadata */}
                {quote.reviewed_by && (
                  <>
                    <Separator className="my-4" />
                    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                      <DetailRow
                        icon={ShieldCheck}
                        label={t("quotes.reviewedBy") || "Reviewed By"}
                      >
                        {resolveUserName(quote.reviewed_by)}
                      </DetailRow>
                      <DetailRow
                        icon={Clock}
                        label={t("quotes.reviewedAt") || "Reviewed At"}
                      >
                        {formatTimestamp(quote.reviewed_at)}
                      </DetailRow>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* ── Quote Items Table ──────────────────────────────────── */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">
                      {t("quotes.items") || "Items"}
                    </CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      {quoteItems.length}{" "}
                      {quoteItems.length === 1 ? "item" : "items"}
                    </Badge>
                  </div>
                  <Button size="sm" onClick={handleOpenAddItem}>
                    <Plus className="mr-1.5 size-3.5" />
                    {t("quotes.itemForm.addButton", "Add Item")}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-0 pb-0">
                {itemsLoading ? (
                  <div className="flex justify-center py-8 text-sm text-muted-foreground">
                    {t("common.loading")}
                  </div>
                ) : quoteItems.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-muted-foreground">
                    <FileText className="size-8 opacity-40" />
                    <p className="text-sm">
                      {t("quotes.noItems") || "No items in this quote"}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleOpenAddItem}
                    >
                      <Plus className="mr-1.5 size-3.5" />
                      {t("quotes.itemForm.addButton", "Add Item")}
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[40%]">
                          {t("quotes.itemDescription") || "Description"}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("quotes.itemQty") || "Qty"}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("quotes.itemUnitPrice") || "Unit Price"}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("quotes.itemDiscount") || "Discount"}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("quotes.itemTotal") || "Line Total"}
                        </TableHead>
                        <TableHead className="w-[80px]" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {quoteItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            {item.description || "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.quantity}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.unit_price.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.discount_percent > 0 ? (
                              <Badge
                                variant="secondary"
                                className="text-[10px] px-1.5 py-0"
                              >
                                {item.discount_percent}%
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {item.line_total.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-7"
                                    onClick={() => handleOpenEditItem(item)}
                                  >
                                    <Pencil className="size-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {t("common.edit", "Edit")}
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 text-destructive hover:text-destructive"
                                    onClick={() => handleDeleteItem(item)}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {t("common.delete", "Delete")}
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                {/* Total row */}
                {quoteItems.length > 0 && (
                  <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-3">
                    <span className="text-sm font-semibold">
                      {t("quotes.table.total") || "Total"}
                    </span>
                    <span className="text-lg font-bold">
                      {formatAmount(quote.total_amount, quote.currency)}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: Sidebar cards (1 col) */}
          <div className="space-y-6">
            {/* ── Total Summary Card ────────────────────────────────── */}
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-6">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("quotes.table.total") || "Total Amount"}
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {formatAmount(quote.total_amount, quote.currency)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <StatusBadge status={quote.status} />
                  <StatusBadge
                    status={quote.company_state ?? "none"}
                    namespace="quotes.companyState"
                  />
                </div>
              </CardContent>
            </Card>

            {/* ── Internal Status ───────────────────────────────────── */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">
                  {t("quotes.statusSection")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {t("quotes.modal.status")}:
                  </span>
                  <StatusBadge status={quote.status} />
                </div>

                {allowedStatuses.length > 0 ? (
                  <div className="space-y-3">
                    <Select
                      onValueChange={handleStatusChange}
                      disabled={updateStatus.isPending}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={t("quotes.changeStatus")}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {allowedStatuses.map((s) => (
                          <SelectItem key={s} value={s}>
                            {t(`quotes.status.${s}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {isAdmin && (
                      <div className="space-y-2">
                        <textarea
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder={
                            t("quotes.reviewCommentPlaceholder") ||
                            "Add a comment (optional)…"
                          }
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                        />
                        <textarea
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder={
                            t("quotes.adminNotePlaceholder") ||
                            "Instructions for the user…"
                          }
                          value={adminNote}
                          onChange={(e) => setAdminNote(e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {t("quotes.noTransitions")}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* ── Company Decision (admin only, after internal approval) */}
            {isAdmin && currentStatus === QUOTE_STATUS.APPROVED && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">
                    {t("quotes.companyStateSection")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {t("quotes.companyStateSection")}:
                    </span>
                    <StatusBadge
                      status={currentCompanyState}
                      namespace="quotes.companyState"
                    />
                  </div>

                  {currentCompanyState !== COMPANY_STATE.APPROVED ? (
                    <Select
                      onValueChange={handleCompanyStateChange}
                      disabled={updateCompanyState.isPending}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={t("quotes.changeCompanyState")}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPANY_STATE_OPTIONS.filter(
                          (s) => s !== currentCompanyState
                        ).map((s) => (
                          <SelectItem key={s} value={s}>
                            {t(`quotes.companyState.${s}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="rounded-md bg-success/10 px-3 py-2">
                      <p className="text-sm font-medium text-success">
                        {t("quotes.invoiceCreated")}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* ── Quote Item Form Dialog ─────────────────────────────────── */}
      <QuoteItemFormDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        quoteId={id}
        editItem={editingItem}
        onSubmit={handleItemSubmit}
        isSubmitting={
          createItemMutation.isPending || updateItemMutation.isPending
        }
      />
    </TooltipProvider>
  );
}
