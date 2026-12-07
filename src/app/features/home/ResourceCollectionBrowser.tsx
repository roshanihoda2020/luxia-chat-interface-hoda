import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/app/components/ui/button";
import {
  BROWSER_PAGE_SIZE,
  BrowserFilterDropdown,
  BrowserPagination,
  BrowserShell,
  CollectionFilterBar,
  FilteredEmptyState,
  ResultsCount,
} from "./browserShared";
import { HS } from "./homeSurfaces";

/**
 * One resource in a cross-Project collection view (All Galaxies, All Dashboards, All Vidgets):
 * only data the caller already filtered to this user's access.
 */
export interface ResourceCollectionItem {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  /** Existing metadata for the row (e.g. "5 Constellations", "8 saved outputs"). */
  meta?: string;
  /** Last activity, for sorting; `updatedLabel` is its display form. */
  updatedAt: number;
  updatedLabel?: string;
  leading: ReactNode;
  /** "Open Galaxy", "Open dashboard", "Open Vidget". */
  actionLabel: string;
  onOpen: () => void;
}

type SortMode = "updated" | "updated-oldest" | "name-asc" | "name-desc";

/**
 * A Home collection's "View all" page across the user's Projects, in the All Conversations pattern:
 * header and breadcrumb back to Home, search, a Project filter (All Projects by default), sorting,
 * the count, and rows that open each resource directly. An aggregation only: no management here.
 */
export function ResourceCollectionBrowser({
  title,
  archiveId,
  description,
  noun,
  items,
  onBack,
  onOpenProject,
  empty,
}: {
  title: string;
  archiveId: string;
  description: string;
  /** Singular and plural, for counts and labels ("Dashboard", "Dashboards"). */
  noun: { one: string; many: string };
  items: readonly ResourceCollectionItem[];
  onBack: () => void;
  onOpenProject?: (projectId: string) => void;
  /** Shown when the user has none of these at all. */
  empty: { title: string; description: string };
}) {
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [sortMode, setSortMode] = useState<SortMode>("updated");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [query, projectFilter, sortMode]);

  const projectOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of items) seen.set(item.projectId, item.projectName);
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1], undefined, { numeric: true }));
  }, [items]);
  // A Project that no longer has any of these (or lost access) falls back to All Projects.
  const activeProject = projectFilter !== "all" && projectOptions.some(([id]) => id === projectFilter) ? projectFilter : "all";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => activeProject === "all" || item.projectId === activeProject)
      .filter((item) => !q || item.name.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => {
        if (sortMode === "name-asc") return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
        if (sortMode === "name-desc") return b.name.localeCompare(a.name, undefined, { numeric: true, sensitivity: "base" });
        if (sortMode === "updated-oldest") return a.updatedAt - b.updatedAt || a.name.localeCompare(b.name);
        return b.updatedAt - a.updatedAt || a.name.localeCompare(b.name);
      });
  }, [items, activeProject, query, sortMode]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / BROWSER_PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = filtered.slice((safePage - 1) * BROWSER_PAGE_SIZE, safePage * BROWSER_PAGE_SIZE);
  const hasActiveFilters = Boolean(query.trim()) || activeProject !== "all" || sortMode !== "updated";
  const clearFilters = () => {
    setQuery("");
    setProjectFilter("all");
    setSortMode("updated");
  };

  return (
    <BrowserShell
      title={title}
      pageTypeLabel={title.toUpperCase()}
      archiveId={archiveId}
      description={description}
      onBack={onBack}
      searchLabel={`Search ${noun.many}`}
      searchPlaceholder={`Search ${noun.many} by name`}
      searchValue={query}
      onSearchChange={setQuery}
      controlsSpacing="compact"
      filters={(
        <CollectionFilterBar
          trailing={(
            <>
              {hasActiveFilters ? (
                <Button type="button" variant="tertiary" size="compact" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
              <ResultsCount>
                {filtered.length} {filtered.length === 1 ? noun.one : noun.many}
              </ResultsCount>
            </>
          )}
        >
          <BrowserFilterDropdown
            label="Project"
            ariaLabel="Filter by Project"
            value={activeProject}
            onValueChange={setProjectFilter}
            dataAttr="project"
            options={[{ value: "all", label: "All Projects" }, ...projectOptions.map(([value, label]) => ({ value, label }))]}
          />
          <BrowserFilterDropdown
            label="Sort"
            ariaLabel={`Sort ${noun.many}`}
            value={sortMode}
            onValueChange={(value) => setSortMode(value as SortMode)}
            dataAttr="sort"
            options={[
              { value: "updated", label: "Recently updated" },
              { value: "updated-oldest", label: "Oldest updated" },
              { value: "name-asc", label: "Name A–Z" },
              { value: "name-desc", label: "Name Z–A" },
            ]}
          />
        </CollectionFilterBar>
      )}
      footer={pageCount > 1 ? <BrowserPagination page={safePage} totalPages={pageCount} onPageChange={setPage} /> : null}
    >
      {items.length === 0 ? (
        <FilteredEmptyState title={empty.title} description={empty.description} />
      ) : pageItems.length === 0 ? (
        <FilteredEmptyState title={`No matching ${noun.many}`} onClear={clearFilters} />
      ) : (
        <div
          role="list"
          aria-label={title}
          className="overflow-hidden rounded-[var(--luxia-radius-12)] border bg-white"
          style={{ borderColor: "var(--luxia-border-default)" }}
          data-resource-collection={archiveId}
        >
          {pageItems.map((item) => (
            <div
              key={`${item.projectId}:${item.id}`}
              role="listitem"
              className="flex min-w-0 flex-wrap items-center gap-3 border-b px-4 py-3 last:border-b-0 max-sm:gap-y-2"
              style={{ borderColor: "var(--luxia-border-default)" }}
              data-resource-row={item.id}
            >
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-[10px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}>
                {item.leading}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate luxia-type-body-dense-strong" style={{ color: HS.workCardTitle }} title={item.name}>{item.name}</p>
                <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
                  {onOpenProject ? (
                    <button
                      type="button"
                      onClick={() => onOpenProject(item.projectId)}
                      className="min-w-0 truncate rounded-[4px] underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                      style={{ color: "var(--luxia-purple-60)" }}
                      aria-label={`Open Project ${item.projectName}`}
                    >
                      {item.projectName}
                    </button>
                  ) : (
                    <span className="min-w-0 truncate">{item.projectName}</span>
                  )}
                  {item.meta ? <><span aria-hidden>·</span><span className="shrink-0">{item.meta}</span></> : null}
                  {item.updatedLabel ? <><span aria-hidden className="max-md:hidden">·</span><span className="shrink-0 max-md:hidden">{item.updatedLabel}</span></> : null}
                </p>
              </div>
              <Button type="button" variant="primary" size="compact" onClick={item.onOpen} aria-label={`${item.actionLabel} ${item.name} in ${item.projectName}`}>
                {item.actionLabel}
              </Button>
            </div>
          ))}
        </div>
      )}
    </BrowserShell>
  );
}
