import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/app/components/ui/button";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import { ToolDetailDrawer } from "@/app/features/tools/ToolDetailDrawer";
import { canAcquireTools, TOOL_KIND_LABEL, TOOL_ORIGIN_LABEL, type ToolCapability } from "@/app/features/tools/scope";
import { acquireConceptTool, conceptAvailability, conceptCatalogList, requestConceptTool } from "../conceptActions";
import { useToolsConcept } from "../conceptStore";
import { ToolGlyph } from "./ToolGlyph";
import { ACTIVATION_PLACE, AvailabilityBadge } from "./ToolManagement";

type KindFilter = "all" | "chat" | "workspace" | "background";
type AvailabilityFilter = "all" | "in-org" | "not-added";

const KIND_FILTERS: ReadonlyArray<[KindFilter, string]> = [["all", "All"], ["chat", "Used in chats"], ["workspace", "Workspaces"], ["background", "Background"]];
const AVAILABILITY_FILTERS: ReadonlyArray<[AvailabilityFilter, string]> = [["all", "Any availability"], ["in-org", "In your Organization"], ["not-added", "Not added yet"]];

function matchesKind(tool: ToolCapability, filter: KindFilter) {
  if (filter === "all") return true;
  if (filter === "workspace") return tool.kind === "workspace";
  if (filter === "background") return tool.kind === "background";
  return tool.kind === "interactive" || tool.kind === "automatic";
}

/**
 * The Tools Catalog, Tools Concept Demo: one card system for every listed Tool (published and
 * concept), with filters, availability and one contextual action. Details open the shared
 * ToolDetailDrawer. Customer-specific Tools are never listed. Discovery only: management happens in
 * Organization Settings → Tools.
 */
export function ConceptToolsCatalog({ userId, onOpenWorkspace }: { userId: string; onOpenWorkspace?: (toolId: string) => boolean }) {
  const state = useToolsConcept();
  const [detail, setDetail] = useState<ToolCapability | null>(null);
  const [kind, setKind] = useState<KindFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>("all");
  if (!state) return null;
  const admin = canAcquireTools(userId);
  const listed = conceptCatalogList().filter((tool) => tool.catalog !== "restricted");
  const shown = listed.filter((tool) => {
    const availability = conceptAvailability(state, tool);
    if (availabilityFilter === "in-org" && availability === "not-added") return false;
    if (availabilityFilter === "not-added" && availability !== "not-added") return false;
    return matchesKind(tool, kind);
  });

  const primaryAction = (tool: ToolCapability) => {
    const availability = conceptAvailability(state, tool);
    if (availability === "not-added") {
      return admin
        ? <Button type="button" variant="primary" size="compact" onClick={() => { acquireConceptTool(tool.id); toast.success(`${tool.name} is now in your Organization (concept)`); }} data-concept-acquire={tool.id}>Make available</Button>
        : <Button type="button" variant="secondary" size="compact" onClick={() => { requestConceptTool(tool.id); toast("Request recorded for your Admin (proposed flow; no notification is sent)"); }} data-concept-request={tool.id}>Request</Button>;
    }
    if (availability === "requested") {
      return admin
        ? <Button type="button" variant="primary" size="compact" onClick={() => acquireConceptTool(tool.id)} data-concept-acquire={tool.id}>Make available</Button>
        : <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Requested</span>;
    }
    if (tool.kind === "workspace" && onOpenWorkspace) {
      return <Button type="button" variant="primary" size="compact" onClick={() => onOpenWorkspace(tool.id)} data-concept-open={tool.id}>Open {tool.name}</Button>;
    }
    return null;
  };

  return (
    <section className="max-w-[68rem]" aria-label="Tools" data-concept-tools-catalog="">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div role="group" aria-label="Filter by how the Tool works" className="flex flex-wrap gap-1.5">
          {KIND_FILTERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}
              className="rounded-full border px-3 py-1 luxia-type-label-small outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
              style={kind === id
                ? { background: "var(--luxia-purple-60)", borderColor: "var(--luxia-purple-60)", color: "var(--luxia-text-inverse)" }
                : { background: "var(--luxia-surface)", borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}
              data-catalog-filter={id}>
              {label}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
          <span className="sr-only">Availability</span>
          <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value as AvailabilityFilter)}
            className="rounded-[8px] border px-2.5 py-1.5 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} data-catalog-availability="">
            {AVAILABILITY_FILTERS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <ConceptDemoChip />
      </div>

      {shown.length === 0 ? (
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>No Tools match these filters.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" data-catalog-grid="">
          {shown.map((tool) => (
            <li key={tool.id} className="flex min-w-0 flex-col gap-3 rounded-[14px] border p-4" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} data-concept-tool-card={tool.id}>
              <div className="flex min-w-0 items-start gap-3">
                <ToolGlyph tool={tool} size={40} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate luxia-type-title-panel" title={tool.name}>{tool.name}</h3>
                  <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
                    {[tool.kind ? TOOL_KIND_LABEL[tool.kind] : null, tool.originKind ? TOOL_ORIGIN_LABEL[tool.originKind] : null].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <p className="line-clamp-2 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{tool.summary}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                <AvailabilityBadge state={state} tool={tool} />
                <span className="ml-auto flex items-center gap-1.5">
                  <Button type="button" variant="ghost" size="compact" onClick={() => setDetail(tool)} data-concept-tool-details={tool.id}>Details</Button>
                  {primaryAction(tool)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ToolDetailDrawer
        tool={detail}
        onOpenChange={(open) => { if (!open) setDetail(null); }}
        status={detail ? <AvailabilityBadge state={state} tool={detail} /> : null}
        activationHint={detail ? detail.supportedScopes.map((scope) => ACTIVATION_PLACE[scope]).join("; ") : null}
        actions={detail ? primaryAction(detail) : null}
      />
    </section>
  );
}
