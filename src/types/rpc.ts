import type { Contact, Quote } from '@/types/database';

/**
 * RPC return types for Supabase stored procedures.
 * Use these when casting RPC results instead of ad-hoc types.
 */

/** search_contacts_count(p_search, p_company_id, p_from_date, p_to_date) */
export type SearchContactsCountRpcResponse = number | null;

/** search_contacts_page(...) returns array of contact rows */
export type SearchContactsPageRpcResponse = Contact[];

/** search_quotes_count(p_search, p_from, p_to) */
export type SearchQuotesCountRpcResponse = number | null;

/** search_quotes_page(...) returns array of quote rows */
export type SearchQuotesPageRpcResponse = Quote[];

/** get_dashboard_stats() */
export interface GetDashboardStatsRpcResponse {
  companies: number;
  contacts: number;
  quotes: number;
  acceptedQuotes: number;
  totalRevenue: number;
  products: number;
  invoices: number;
  lostQuotes: number;
  pendingQuotes: number;
  draftQuotes: number;
  quotePipeline: {
    draft: number;
    sent: number;
    pending_approval: number;
    approved: number;
    won: number;
    lost: number;
    rejected: number;
  };
}
