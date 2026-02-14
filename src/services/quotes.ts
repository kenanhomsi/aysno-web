import { createClient } from "@/lib/supabase/client";
import { dateToStartOfDay, dateToEndOfDay } from "@/utils/dateHelpers";
import type { Quote, QuoteItem } from "@/types/database";
import type { PaginationParams, QueryFilters } from "@/types/api";
import type { QuoteStatus, CompanyState } from "@/constants/quoteStatus";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchQuotes(
  params: PaginationParams & { filters?: QueryFilters }
): Promise<PaginatedResponse<Quote>> {
  const supabase = createClient();
  let query = supabase.from("quote").select("*", { count: "exact" });

  const search = params.filters?.search?.trim();
  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  const from = dateToStartOfDay(params.filters?.fromDate);
  if (from) {
    query = query.gte("quote_date", from);
  }

  const to = dateToEndOfDay(params.filters?.toDate);
  if (to) {
    query = query.lte("quote_date", to);
  }

  query = query
    .order("created_at", { ascending: false })
    .range(params.offset, params.offset + params.limit - 1);

  const { data, count, error } = await query;
  return { data: data ?? [], count, error };
}

export async function fetchQuote(id: string): Promise<Quote> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("quote")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function createQuote(
  quote: Omit<Quote, "id" | "created_at" | "updated_at">
): Promise<Quote> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("quote")
    .insert(quote)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateQuote(
  id: string,
  updates: Partial<Omit<Quote, "id" | "created_at">>
): Promise<Quote> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("quote")
    .update(updates)
    .eq("id", id)
    .select();

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error(
      "Update failed — you may not have permission to update this quote."
    );
  }
  return data[0];
}

export async function deleteQuote(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("quote").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchQuoteItems(quoteId: string): Promise<QuoteItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("quote_item")
    .select("*")
    .eq("quote_id", quoteId);

  if (error) throw error;
  return data ?? [];
}

export async function createQuoteItem(
  item: Omit<QuoteItem, "id">
): Promise<QuoteItem> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("quote_item")
    .insert(item)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateQuoteItem(
  id: string,
  updates: Partial<Omit<QuoteItem, "id">>
): Promise<QuoteItem> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("quote_item")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteQuoteItem(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("quote_item").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Update quote internal status (State 1).
 * Optionally records review metadata (reviewed_by, reviewed_at, review_comment).
 * Reuses updateQuote under the hood.
 */
export async function updateQuoteStatus(
  id: string,
  status: QuoteStatus,
  reviewMeta?: {
    reviewed_by?: string;
    review_comment?: string;
    note?: string;
  }
): Promise<Quote> {
  const updates: Partial<Omit<Quote, "id" | "created_at">> = { status };

  if (reviewMeta?.reviewed_by) {
    updates.reviewed_by = reviewMeta.reviewed_by;
    updates.reviewed_at = new Date().toISOString();
  }
  if (reviewMeta?.review_comment !== undefined) {
    updates.review_comment = reviewMeta.review_comment;
  }
  if (reviewMeta?.note !== undefined) {
    updates.note = reviewMeta.note;
  }

  return updateQuote(id, updates);
}

/**
 * Update quote company state (State 2).
 * When company_state = 'approved', the database trigger automatically creates
 * an invoice row (same trigger the mobile app uses for status = 'approved').
 */
export async function updateCompanyState(
  id: string,
  companyState: CompanyState
): Promise<Quote> {
  return updateQuote(id, { company_state: companyState });
}
