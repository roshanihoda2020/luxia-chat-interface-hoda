import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/app/components/ui/input";
import { getProjectNameById } from "@/app/features/project/data";
import { EntityIcon } from "./entityIdentity";
import { HS } from "./homeSurfaces";
import type { HomeProjectCard, HomeRecentWorkItem } from "./types";
import { searchWorkspace } from "@/app/features/search/workspaceSearch";

/** The workspace's unified search sources (the same lists and engine as the sidebar Search panel). */
export interface HomeUnifiedSearch {
  chats: Array<{ key: string; id: string; title: string; kind: "ask" | "constellation" | "galaxy"; projectId?: string; projectName?: string; detail?: string }>;
  projects: Array<{ id: string; name: string }>;
  constellations: Array<{ id: string; label: string; projectId: string; projectName?: string }>;
  onOpenAsk: (conversationId: string) => void;
  /** Opens the sidebar Search panel with this query. */
  onSeeAll: (query: string) => void;
}

export interface HomeSearchResult {
  id: string;
  label: string;
  kind: "project" | "chat" | "galaxy" | "constellation" | "ask" | "see-all";
  entityId: string;
  projectId: string;
  constellationId?: string;
  subtitle: string;
  color: string;
}

interface GlobalSearchProps {
  projects: HomeProjectCard[];
  recentWork: HomeRecentWorkItem[];
  constellations: Array<{
    id: string;
    label: string;
    projectId: string;
    type: "database" | "csv" | "pdf";
  }>;
  onSelect: (result: HomeSearchResult) => void;
  /** When present, results come from the shared workspace search (Chats, Projects, Constellations). */
  unified?: HomeUnifiedSearch;
}

const HOME_RESULT_LIMIT = 24;

export function GlobalSearch({
  projects,
  recentWork,
  constellations,
  onSelect,
  unified,
}: GlobalSearchProps) {
  const [compactPlaceholder, setCompactPlaceholder] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 519px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 519px)");
    const update = () => setCompactPlaceholder(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    if (unified) {
      const found = searchWorkspace(query, unified);
      // One list, best name matches first across Chats, Projects and Constellations (the shared engine's order).
      const list: HomeSearchResult[] = found.flat.map((hit): HomeSearchResult => {
        if (hit.group === "projects") {
          return { id: `project-${hit.item.id}`, label: hit.item.name, kind: "project", entityId: hit.item.id, projectId: hit.item.id, subtitle: "PROJECT", color: HS.accentProject };
        }
        if (hit.group === "constellations") {
          const con = hit.item;
          return { id: `con-${con.id}`, label: con.label, kind: "constellation", entityId: con.id, projectId: con.projectId, constellationId: con.id, subtitle: `CONSTELLATION · ${con.projectName ?? ""}`, color: HS.sourceDatabaseSoft };
        }
        const chat = hit.item;
        return {
          id: chat.key,
          label: chat.title,
          kind: chat.kind === "ask" ? "ask" : chat.kind === "galaxy" ? "galaxy" : "chat",
          entityId: chat.id,
          projectId: chat.projectId ?? "",
          subtitle: chat.kind === "ask" ? "CHAT · ASK LUXIA" : `${chat.kind === "galaxy" ? "GALAXY CHAT" : "CHAT"} · ${chat.projectName ?? ""}`,
          color: chat.kind === "galaxy" ? HS.accentGalaxy : HS.accentChat,
        };
      });
      const shown = list.slice(0, HOME_RESULT_LIMIT);
      // Always one step to the full, grouped list in the sidebar Search panel.
      if (list.length > 0) shown.push({ id: "see-all", label: `See all results (${list.length})`, kind: "see-all", entityId: "", projectId: "", subtitle: "Opens Search", color: HS.accentProject });
      return shown;
    }

    const matches: HomeSearchResult[] = [];

    projects.forEach((project) => {
      const haystack = [
        project.name,
        project.description ?? "",
        "project",
      ].join(" ").toLowerCase();
      if (haystack.includes(q)) {
        matches.push({
          id: `project-${project.id}`,
          label: project.name,
          kind: "project",
          entityId: project.id,
          projectId: project.id,
          subtitle: "PROJECT",
          color: HS.accentProject,
        });
      }
    });

    recentWork.forEach((item) => {
      const entityKind = item.kind === "galaxySession" ? "galaxy" : "chat";
      const sourceToken = item.constellationSource === "database"
        ? "db database"
        : item.constellationSource === "csv"
          ? "csv"
          : item.constellationSource === "pdf"
            ? "pdf"
            : "";
      const haystack = [
        item.title,
        getProjectNameById(item.projectId, projects),
        item.constellationName ?? "",
        sourceToken,
        entityKind,
        entityKind === "galaxy" ? "galaxies" : "chats",
      ].join(" ").toLowerCase();

      if (haystack.includes(q)) {
        matches.push({
          id: `work-${item.id}`,
          label: item.title,
          kind: entityKind,
          entityId: item.kind === "galaxySession" ? item.conversationId : item.chatId,
          projectId: item.projectId,
          constellationId: item.constellationId,
          subtitle: item.kind === "galaxySession" ? "GALAXY" : "CHAT",
          color: item.kind === "galaxySession" ? HS.accentGalaxy : HS.accentChat,
        });
      }
    });

    constellations.forEach((con) => {
      const projectName = getProjectNameById(con.projectId, projects, "");
      const sourceToken = con.type === "pdf" ? "pdf" : "db database";
      const haystack = `${con.label} ${projectName} ${sourceToken} constellation`.toLowerCase();
      if (haystack.includes(q)) {
        matches.push({
          id: `con-${con.id}`,
          label: con.label,
          kind: "constellation",
          entityId: con.id,
          projectId: con.projectId,
          constellationId: con.id,
          subtitle: con.type === "pdf" ? "PDF · CONSTELLATION" : "DB · CONSTELLATION",
          color: con.type === "pdf" ? HS.sourcePdfSoft : HS.sourceDatabaseSoft,
        });
      }
    });

    return matches.slice(0, 24);
  }, [constellations, projects, query, recentWork, unified]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, results.length]);

  function selectResult(result: HomeSearchResult) {
    if (result.kind === "see-all" && unified) unified.onSeeAll(query.trim());
    else if (result.kind === "ask" && unified) unified.onOpenAsk(result.entityId);
    else onSelect(result);
    setQuery("");
    setOpen(false);
    setHighlightIndex(0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || !query.trim()) return;

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      return;
    }

    if (results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlightIndex((prev) => Math.min(prev + 1, results.length - 1));
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setHighlightIndex((prev) => Math.max(prev - 1, 0));
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const result = results[highlightIndex] ?? results[0];
      if (result) selectResult(result);
    }
  }

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-search-index="${highlightIndex}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [highlightIndex]);

  return (
    <div className="relative mb-7 w-full">
      {/* The focus ring lives on this wrapper: the app's global input:focus-visible rule (theme.css,
          !important) would cancel a ring on the input itself, and must stay as is for other pages. */}
      <div className="relative rounded-[12px] has-[input:focus-visible]:shadow-[0_0_0_2px_var(--luxia-border-focus),0_0_0_5px_var(--luxia-opacity-brand-secondary-16)]">
        <Search
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
          style={{ color: "var(--luxia-text-muted)" }}
          aria-hidden
        />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          // Phones get a shorter placeholder so it isn't cut; the accessible name stays complete.
          placeholder={unified ? (compactPlaceholder ? "Search chats and Projects" : "Search chats, Projects and Constellations") : compactPlaceholder ? "Search Projects, Chats and more" : "Search Projects, Galaxies, Chats, and Constellations"}
          aria-label={unified ? "Search chats, Projects and Constellations" : "Search Projects, Galaxies, Chats, and Constellations"}
          aria-autocomplete="list"
          aria-expanded={open && Boolean(query.trim())}
          aria-controls="luxia-home-search-results"
          // Focus stays in the input; the highlighted option is announced through aria-activedescendant.
          aria-activedescendant={open && query.trim() && results.length > 0 ? `luxia-home-search-option-${highlightIndex}` : undefined}
          role="combobox"
          // Border via classes; the visible keyboard-focus ring is drawn by the wrapper above.
          className="h-11 rounded-[12px] border-[var(--luxia-border-default)] pl-10 luxia-type-body-default"
          style={{ background: HS.searchBg }}
        />
      </div>

      {open && query.trim() ? (
        <div
          className="absolute z-20 mt-2 w-full overflow-hidden rounded-[12px] border shadow-md"
          style={{ background: HS.menuBg, borderColor: HS.menuBorder }}
        >
          {results.length === 0 ? (
            <p role="status" className="px-4 py-3 luxia-type-body-dense" style={{ color: "var(--luxia-text-muted)" }}>
              No results for &ldquo;{query.trim()}&rdquo;
            </p>
          ) : (
            <ul
              id="luxia-home-search-results"
              ref={listRef}
              role="listbox"
              // Not a Tab stop: browsers make a scrolling list focusable, and Tab would land in a list
              // that closes as the input loses focus, dropping focus to the page.
              tabIndex={-1}
              className="max-h-80 overflow-y-auto luxia-scrollbar luxia-scrollbar-light luxia-scrollbar-vertical"
            >
              {results.map((result, index) => {
                const entityType = result.kind === "project"
                  ? "project"
                  : result.kind === "galaxy"
                    ? "galaxy-conversation"
                    : "chat";
                const active = index === highlightIndex;

                return (
                  <li key={result.id} role="presentation" className={result.kind === "see-all" ? "sticky bottom-0 border-t" : undefined} style={result.kind === "see-all" ? { background: HS.menuBg, borderColor: HS.menuBorder } : undefined}>
                    <button
                      type="button"
                      id={`luxia-home-search-option-${index}`}
                      role="option"
                      aria-selected={active}
                      // Options are reached with the arrow keys from the input, not with Tab.
                      tabIndex={-1}
                      data-search-index={index}
                      data-home-search-result={result.kind}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--luxia-border-focus)]"
                      style={{
                        background: active ? "var(--luxia-opacity-brand-primary-04)" : undefined,
                        // The highlighted option carries the focus ring, as keyboard focus stays in the input.
                        boxShadow: active ? "inset 0 0 0 2px var(--luxia-border-focus)" : undefined,
                      }}
                      onMouseEnter={() => setHighlightIndex(index)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectResult(result)}
                    >
                      {result.kind === "see-all" ? (
                        <Search size={18} style={{ color: result.color }} aria-hidden />
                      ) : (
                        <EntityIcon
                          entityType={entityType}
                          size={18}
                          color={result.color}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <span
                          className="block truncate luxia-type-body-default-strong"
                          style={{
                            color: result.kind === "project"
                              ? HS.projectTitle
                              : "var(--luxia-text-primary)",
                          }}
                        >
                          {result.label}
                        </span>
                        <span className="block truncate luxia-type-body-dense" style={{ color: "var(--luxia-text-muted)" }}>
                          {result.subtitle}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
