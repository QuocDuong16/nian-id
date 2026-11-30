"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "./action-form";
import { AdminIcon } from "./icons";

type FilterDefinition = {
  name: string;
  label: string;
  options: Array<{ label: string; value: string }>;
};

export function ListFilters({
  searchPlaceholder = "Search…",
  filters = [],
}: {
  searchPlaceholder?: string;
  filters?: FilterDefinition[];
}) {
  const queryParam = useSearchParams().get("q") ?? "";
  return (
    <ListFilterControls
      key={queryParam}
      initialQuery={queryParam}
      searchPlaceholder={searchPlaceholder}
      filters={filters}
    />
  );
}

function ListFilterControls({
  initialQuery,
  searchPlaceholder,
  filters,
}: {
  initialQuery: string;
  searchPlaceholder: string;
  filters: FilterDefinition[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQuery);
  const [pending, startTransition] = useTransition();

  const replace = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "all") params.delete(key);
        else params.set(key, value);
      }
      params.delete("page");
      const search = params.toString();
      startTransition(() =>
        router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false }),
      );
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    if (query === queryParam) return;
    const timeout = window.setTimeout(() => replace({ q: query }), 300);
    return () => window.clearTimeout(timeout);
  }, [query, queryParam, replace]);

  const hasFilters = queryParam || filters.some((filter) => searchParams.has(filter.name));

  return (
    <div className="admin-list-toolbar" aria-busy={pending}>
      <label className="admin-search-field">
        <span className="admin-sr-only">Search</span>
        <AdminIcon name="search" />
        <input
          type="search"
          value={query}
          placeholder={searchPlaceholder}
          onChange={(event) => setQuery(event.target.value)}
        />
        {pending ? <span className="admin-spinner" aria-label="Updating results" /> : null}
      </label>
      {filters.map((filter) => (
        <label className="admin-filter-select" key={filter.name}>
          <span>{filter.label}</span>
          <span className="admin-select-wrap">
            <select
              value={searchParams.get(filter.name) ?? "all"}
              onChange={(event) => replace({ [filter.name]: event.target.value })}
            >
              {filter.options.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span aria-hidden="true" className="admin-select-chevron">
              <AdminIcon name="chevron" />
            </span>
          </span>
        </label>
      ))}
      {hasFilters ? (
        <Button
          type="button"
          variant="ghost"
          icon="close"
          onClick={() => {
            setQuery("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
        >
          Clear
        </Button>
      ) : null}
    </div>
  );
}

export function Pagination({ page, pages }: { page: number; pages: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (pages <= 1) return null;

  function href(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage <= 1) params.delete("page");
    else params.set("page", String(nextPage));
    const search = params.toString();
    return search ? `${pathname}?${search}` : pathname;
  }

  return (
    <nav className="admin-pagination" aria-label="Pagination">
      {page <= 1 ? (
        <span className="is-disabled" aria-disabled="true">
          Previous
        </span>
      ) : (
        <Link href={href(page - 1)}>Previous</Link>
      )}
      <span>
        Page <strong>{page}</strong> of {pages}
      </span>
      {page >= pages ? (
        <span className="is-disabled" aria-disabled="true">
          Next
        </span>
      ) : (
        <Link href={href(page + 1)}>Next</Link>
      )}
    </nav>
  );
}
