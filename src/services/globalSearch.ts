import { createClient } from "@/lib/supabase/client";
import type { Company, Contact, Quote, Product } from "@/types/database";

export type SearchResultCategory =
  | "companies"
  | "contacts"
  | "quotes"
  | "products"
  | "invoices";

export interface SearchResult {
  id: string;
  category: SearchResultCategory;
  title: string;
  subtitle: string | null;
  href: string;
}

const LIMIT = 5; // max results per category

export async function globalSearch(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  const supabase = createClient();

  const [companies, contacts, quotes, products, invoices] =
    await Promise.allSettled([
      // Companies — search by name
      supabase
        .from("company")
        .select("id, name, industry, city")
        .ilike("name", `%${q}%`)
        .order("name")
        .limit(LIMIT),

      // Contacts — search by first_name, last_name, email
      supabase
        .from("contact")
        .select("id, first_name, last_name, email, job_title")
        .or(
          `first_name.ilike.%${q}%,last_name.ilike.%${q}%,email.ilike.%${q}%`
        )
        .order("first_name")
        .limit(LIMIT),

      // Quotes — search by name
      supabase
        .from("quote")
        .select("id, name, total_amount, currency, status")
        .ilike("name", `%${q}%`)
        .order("created_at", { ascending: false })
        .limit(LIMIT),

      // Products — search by name or sku
      supabase
        .from("product")
        .select("id, name, sku, base_price, currency")
        .or(`name.ilike.%${q}%,sku.ilike.%${q}%`)
        .order("name")
        .limit(LIMIT),

      // Invoices — search via quote name (join)
      supabase
        .from("invoice")
        .select(
          "id, quote_id, created_at, quote:quote_id(name, total_amount, currency)"
        )
        .order("created_at", { ascending: false })
        .limit(LIMIT),
    ]);

  const results: SearchResult[] = [];

  // Companies → navigate to /companies?open=id
  if (companies.status === "fulfilled" && companies.value.data) {
    for (const c of companies.value.data as Company[]) {
      results.push({
        id: c.id,
        category: "companies",
        title: c.name,
        subtitle: [c.industry, c.city].filter(Boolean).join(" · ") || null,
        href: `/companies?open=${c.id}`,
      });
    }
  }

  // Contacts → navigate to /contacts?open=id
  if (contacts.status === "fulfilled" && contacts.value.data) {
    for (const c of contacts.value.data as Contact[]) {
      results.push({
        id: c.id,
        category: "contacts",
        title: [c.first_name, c.last_name].filter(Boolean).join(" "),
        subtitle: c.email || c.job_title || null,
        href: `/contacts?open=${c.id}`,
      });
    }
  }

  // Quotes → navigate to /quotes?open=id (detail page)
  if (quotes.status === "fulfilled" && quotes.value.data) {
    for (const qt of quotes.value.data as Quote[]) {
      results.push({
        id: qt.id,
        category: "quotes",
        title: qt.name ?? `Quote`,
        subtitle: `${qt.total_amount} ${qt.currency} · ${qt.status}`,
        href: `/quotes/${qt.id}`,
      });
    }
  }

  // Products → navigate to /products?open=id
  if (products.status === "fulfilled" && products.value.data) {
    for (const p of products.value.data as Product[]) {
      results.push({
        id: p.id,
        category: "products",
        title: p.name,
        subtitle:
          [
            p.sku,
            p.base_price != null ? `${p.base_price} ${p.currency}` : null,
          ]
            .filter(Boolean)
            .join(" · ") || null,
        href: `/products?open=${p.id}`,
      });
    }
  }

  // Invoices → navigate to /invoices (no detail view)
  if (invoices.status === "fulfilled" && invoices.value.data) {
    for (const inv of invoices.value.data as any[]) {
      const quote = inv.quote;
      if (!quote) continue;
      const quoteName: string = quote.name ?? "";
      if (!quoteName.toLowerCase().includes(q.toLowerCase())) continue;
      results.push({
        id: inv.id,
        category: "invoices",
        title: quoteName || `Invoice`,
        subtitle:
          quote.total_amount != null
            ? `${quote.total_amount} ${quote.currency ?? "USD"}`
            : null,
        href: `/invoices`,
      });
    }
  }

  return results;
}
