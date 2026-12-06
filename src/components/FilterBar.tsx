"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";
import type { FilterOptions } from "@/lib/types";
import { STATUSES } from "@/lib/categories";

export function FilterBar({
  options,
  basePath,
  showFranchise = true,
  showCategoryFilter = false,
  categories,
}: {
  options: FilterOptions;
  basePath: string;
  showFranchise?: boolean;
  showCategoryFilter?: boolean;
  categories?: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const firstRender = useRef(true);

  const activeCount = ["genre", "creator", "yearFrom", "yearTo", "status", "minRating", "owned", "fav", "franchise", "category"].filter(
    (key) => searchParams.get(key),
  ).length;

  function apply(next: URLSearchParams) {
    const queryString = next.toString();
    router.push(queryString ? `${basePath}?${queryString}` : basePath, { scroll: false });
  }

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    apply(next);
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const current = searchParams.get("q") ?? "";
      if (current === query) return;
      const next = new URLSearchParams(searchParams.toString());
      if (query) next.set("q", query);
      else next.delete("q");
      apply(next);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function clearAll() {
    const next = new URLSearchParams();
    const view = searchParams.get("view");
    const sort = searchParams.get("sort");
    if (view) next.set("view", view);
    if (sort) next.set("sort", sort);
    setQuery("");
    apply(next);
  }

  return (
    <>
      <div className="toolbar">
        <div className="search-form" style={{ maxWidth: 300 }}>
          <span className="search-icon">
            <Icon name="search" size={14} />
          </span>
          <input
            className="search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search within this library…"
            aria-label="Search within this library"
          />
        </div>
        <button
          type="button"
          className={`btn btn-sm ${open || activeCount ? "btn-secondary" : "btn-ghost"}`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <Icon name="filter" size={14} />
          Filters
          {activeCount ? (
            <span className="badge badge-purple" style={{ padding: "0 6px", height: 18 }}>
              {activeCount}
            </span>
          ) : null}
        </button>
        <div className="toolbar-spacer" />
        <label className="sr-only" htmlFor="sort">
          Sort library
        </label>
        <select
          id="sort"
          className="select"
          value={searchParams.get("sort") ?? "added"}
          onChange={(event) => setParam("sort", event.target.value === "added" ? "" : event.target.value)}
        >
          <option value="added">Recently added</option>
          <option value="updated">Recently updated</option>
          <option value="title">Title A–Z</option>
          <option value="rating">Highest rated</option>
          <option value="release">Newest release</option>
          <option value="oldest">Oldest release</option>
        </select>
        <ViewToggle />
        {activeCount ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>
            Clear
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="filter-panel">
          {showCategoryFilter && categories ? (
            <div className="filter-field">
              <label htmlFor="f-category">Category</label>
              <select
                id="f-category"
                className="select"
                value={searchParams.get("category") ?? ""}
                onChange={(e) => setParam("category", e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="filter-field">
            <label htmlFor="f-genre">Genre</label>
            <select
              id="f-genre"
              className="select"
              value={searchParams.get("genre") ?? ""}
              onChange={(e) => setParam("genre", e.target.value)}
            >
              <option value="">Any genre</option>
              {options.genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="f-creator">Creator</label>
            <select
              id="f-creator"
              className="select"
              value={searchParams.get("creator") ?? ""}
              onChange={(e) => setParam("creator", e.target.value)}
            >
              <option value="">Anyone</option>
              {options.creators.map((creator) => (
                <option key={creator} value={creator}>
                  {creator}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="f-year">Release year</label>
            <div style={{ display: "flex", gap: 6 }}>
              <select
                id="f-year"
                className="select"
                value={searchParams.get("yearFrom") ?? ""}
                onChange={(e) => setParam("yearFrom", e.target.value)}
                aria-label="From year"
              >
                <option value="">From</option>
                {options.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <select
                className="select"
                value={searchParams.get("yearTo") ?? ""}
                onChange={(e) => setParam("yearTo", e.target.value)}
                aria-label="To year"
              >
                <option value="">To</option>
                {options.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="filter-field">
            <label htmlFor="f-status">Status</label>
            <select
              id="f-status"
              className="select"
              value={searchParams.get("status") ?? ""}
              onChange={(e) => setParam("status", e.target.value)}
            >
              <option value="">Any status</option>
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="f-rating">Minimum rating</label>
            <select
              id="f-rating"
              className="select"
              value={searchParams.get("minRating") ?? ""}
              onChange={(e) => setParam("minRating", e.target.value)}
            >
              <option value="">Any rating</option>
              {[6, 7, 8, 9, 10].map((value) => (
                <option key={value} value={value}>
                  {value}+
                </option>
              ))}
            </select>
          </div>
          {showFranchise && options.franchises.length ? (
            <div className="filter-field">
              <label htmlFor="f-franchise">Franchise</label>
              <select
                id="f-franchise"
                className="select"
                value={searchParams.get("franchise") ?? ""}
                onChange={(e) => setParam("franchise", e.target.value)}
              >
                <option value="">Any universe</option>
                {options.franchises.map((franchise) => (
                  <option key={franchise.id} value={franchise.id}>
                    {franchise.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="filter-field">
            <label>Ownership</label>
            <label className="checkbox-row" style={{ height: 34 }}>
              <input
                type="checkbox"
                checked={searchParams.get("owned") === "1"}
                onChange={(e) => setParam("owned", e.target.checked ? "1" : "")}
              />
              Owned only
            </label>
          </div>
          <div className="filter-field">
            <label>Favorites</label>
            <label className="checkbox-row" style={{ height: 34 }}>
              <input
                type="checkbox"
                checked={searchParams.get("fav") === "1"}
                onChange={(e) => setParam("fav", e.target.checked ? "1" : "")}
              />
              Favorites only
            </label>
          </div>
        </div>
      ) : null}
    </>
  );
}

function ViewToggle() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "list" ? "list" : "grid";

  function set(viewValue: "grid" | "list") {
    const next = new URLSearchParams(searchParams.toString());
    if (viewValue === "grid") next.delete("view");
    else next.set("view", "list");
    const qs = next.toString();
    router.replace(qs ? `${window.location.pathname}?${qs}` : window.location.pathname, { scroll: false });
  }

  return (
    <div className="seg" role="group" aria-label="Layout">
      <button type="button" className={view === "grid" ? "active" : ""} onClick={() => set("grid")} aria-pressed={view === "grid"}>
        <Icon name="gridView" size={13} /> Grid
      </button>
      <button type="button" className={view === "list" ? "active" : ""} onClick={() => set("list")} aria-pressed={view === "list"}>
        <Icon name="list" size={13} /> List
      </button>
    </div>
  );
}
