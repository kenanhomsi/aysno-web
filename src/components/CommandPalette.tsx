"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Building2,
  Users,
  FileText,
  Package,
  Receipt,
  Search,
  Loader2,
  ArrowRight,
  Hash,
} from "lucide-react";
import {
  globalSearch,
  type SearchResult,
  type SearchResultCategory,
} from "@/services/globalSearch";
import { useCommandPalette } from "@/hooks/useCommandPalette";

/* ------------------------------------------------------------------ */
/*  Category metadata                                                 */
/* ------------------------------------------------------------------ */

const CATEGORY_META: Record<
  SearchResultCategory,
  { icon: typeof Building2; color: string; bg: string }
> = {
  companies: {
    icon: Building2,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-100 dark:bg-blue-500/20",
  },
  contacts: {
    icon: Users,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-100 dark:bg-emerald-500/20",
  },
  quotes: {
    icon: FileText,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-100 dark:bg-violet-500/20",
  },
  products: {
    icon: Package,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-100 dark:bg-amber-500/20",
  },
  invoices: {
    icon: Receipt,
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-100 dark:bg-rose-500/20",
  },
};

const CATEGORY_TRANSLATION: Record<SearchResultCategory, string> = {
  companies: "tabs.companies",
  contacts: "tabs.contacts",
  quotes: "tabs.quotes",
  products: "tabs.products",
  invoices: "tabs.invoices",
};

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function CommandPalette() {
  const { open, setOpen, toggle } = useCommandPalette();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  // Debounce ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ---- keyboard shortcut: Ctrl+K / Cmd+K ---- */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggle]);

  /* ---- search with debounce ---- */
  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await globalSearch(q);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleValueChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => doSearch(value), 300);
  };

  /* ---- navigate on select ---- */
  const handleSelect = (href: string) => {
    setOpen(false);
    setQuery("");
    setResults([]);
    router.push(href);
  };

  /* ---- reset when closed ---- */
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      // small delay so the animation finishes before clearing
      setTimeout(() => {
        setQuery("");
        setResults([]);
      }, 200);
    }
  };

  /* ---- group results by category ---- */
  const grouped = results.reduce<Record<SearchResultCategory, SearchResult[]>>(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<SearchResultCategory, SearchResult[]>
  );

  const categoryOrder: SearchResultCategory[] = [
    "companies",
    "contacts",
    "quotes",
    "products",
    "invoices",
  ];

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-200"
        onClick={() => handleOpenChange(false)}
      />

      {/* Dialog */}
      <div className="fixed left-1/2 top-[12%] z-50 w-full max-w-[560px] -translate-x-1/2 px-4 animate-in fade-in-0 slide-in-from-top-4 zoom-in-95 duration-200">
        <Command
          label={t("commandPalette.title")}
          shouldFilter={false}
          className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl shadow-black/20 dark:shadow-black/50"
        >
          {/* Input area */}
          <div className="flex items-center gap-3 border-b border-border/60 px-4">
            {loading ? (
              <Loader2 className="size-[18px] shrink-0 animate-spin text-primary" />
            ) : (
              <Search className="size-[18px] shrink-0 text-muted-foreground/70" />
            )}
            <Command.Input
              value={query}
              onValueChange={handleValueChange}
              placeholder={t("commandPalette.placeholder")}
              className="flex h-14 w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground/60"
              autoFocus
            />
            <button
              onClick={() => handleOpenChange(false)}
              className="shrink-0 rounded-md border border-border/60 bg-muted/60 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              ESC
            </button>
          </div>

          {/* Results list */}
          <Command.List className="max-h-[min(60vh,400px)] overflow-y-auto overscroll-contain scroll-smooth">
            {/* Empty state — no query */}
            {!query.trim() && !loading && (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-14">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
                  <Search className="size-5 text-primary" />
                </div>
                <p className="text-center text-sm text-muted-foreground">
                  {t("commandPalette.hint")}
                </p>
                {/* Quick-access category pills */}
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {categoryOrder.map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const Icon = meta.icon;
                    return (
                      <span
                        key={cat}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${meta.bg} ${meta.color}`}
                      >
                        <Icon className="size-3" />
                        {t(CATEGORY_TRANSLATION[cat])}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* No results state */}
            {!loading && query.trim() && results.length === 0 && (
              <Command.Empty className="flex flex-col items-center justify-center gap-3 px-6 py-14">
                <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                  <Search className="size-5 text-muted-foreground/50" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {t("commandPalette.noResults")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("commandPalette.tryDifferent")}
                  </p>
                </div>
              </Command.Empty>
            )}

            {/* Grouped results */}
            <div className="p-2">
              {categoryOrder.map((category) => {
                const items = grouped[category];
                if (!items || items.length === 0) return null;
                const meta = CATEGORY_META[category];
                const Icon = meta.icon;

                return (
                  <Command.Group
                    key={category}
                    heading={
                      <div className="flex items-center gap-2 px-2 pb-1.5 pt-3">
                        <div
                          className={`flex size-5 items-center justify-center rounded ${meta.bg}`}
                        >
                          <Icon className={`size-3 ${meta.color}`} />
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
                          {t(CATEGORY_TRANSLATION[category])}
                        </span>
                        <span className="text-[10px] text-muted-foreground/50">
                          {items.length}
                        </span>
                      </div>
                    }
                  >
                    {items.map((item) => (
                      <Command.Item
                        key={`${item.category}-${item.id}`}
                        value={`${item.category}-${item.id}`}
                        onSelect={() => handleSelect(item.href)}
                        className="group relative flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150 aria-selected:bg-primary/8 hover:bg-accent/60 data-[selected=true]:bg-primary/8"
                      >
                        {/* Icon */}
                        <div
                          className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${meta.bg} transition-transform duration-150 group-aria-selected:scale-110`}
                        >
                          <Icon className={`size-4 ${meta.color}`} />
                        </div>

                        {/* Content */}
                        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
                          <span className="truncate font-medium text-foreground">
                            {item.title}
                          </span>
                          {item.subtitle && (
                            <span className="truncate text-xs text-muted-foreground/70">
                              {item.subtitle}
                            </span>
                          )}
                        </div>

                        {/* Arrow indicator */}
                        <ArrowRight className="size-3.5 shrink-0 text-primary/60 opacity-0 transition-all duration-150 group-aria-selected:translate-x-0 group-aria-selected:opacity-100 -translate-x-1" />
                      </Command.Item>
                    ))}
                  </Command.Group>
                );
              })}
            </div>
          </Command.List>

          {/* Footer */}
          {(results.length > 0 || query.trim()) && (
            <div className="flex items-center justify-between border-t border-border/60 px-4 py-2.5">
              <span className="text-[11px] text-muted-foreground/60">
                {results.length > 0
                  ? t("commandPalette.resultsCount", {
                      count: results.length,
                    })
                  : ""}
              </span>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground/60">
                <span className="flex items-center gap-1.5">
                  <kbd className="flex size-5 items-center justify-center rounded border border-border/60 bg-muted/60 text-[10px] font-medium">
                    ↑
                  </kbd>
                  <kbd className="flex size-5 items-center justify-center rounded border border-border/60 bg-muted/60 text-[10px] font-medium">
                    ↓
                  </kbd>
                  <span>{t("commandPalette.navigate")}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="flex h-5 items-center justify-center rounded border border-border/60 bg-muted/60 px-1.5 text-[10px] font-medium">
                    ↵
                  </kbd>
                  <span>{t("commandPalette.open")}</span>
                </span>
              </div>
            </div>
          )}
        </Command>
      </div>
    </div>
  );
}
