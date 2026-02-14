import { createClient } from "@/lib/supabase/client";
import type { Invoice, Quote } from "@/types/database";

export interface InvoiceWithQuote extends Invoice {
  quote: Quote | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchInvoices(params: {
  offset: number;
  limit: number;
}): Promise<PaginatedResponse<InvoiceWithQuote>> {
  const supabase = createClient();
  const { data, count, error } = await supabase
    .from("invoice")
    .select("*, quote(*)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(params.offset, params.offset + params.limit - 1);

  return { data: (data as InvoiceWithQuote[]) ?? [], count, error };
}
