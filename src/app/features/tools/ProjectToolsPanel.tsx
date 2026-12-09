import { useState } from "react";
import { Info } from "lucide-react";
import { Switch } from "@/app/components/ui/switch";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import { conceptAvailability, conceptCatalogList, getConceptCatalog, isConceptToolUsable, setProjectToolActive } from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { ACTIVATION_PLACE, AvailabilityBadge, ToolGroup, ToolManagementRow } from "@/app/features/tools-concept/ui/ToolManagement";
import type { ToolCapability } from "./scope";
import { ToolDetailDrawer } from "./ToolDetailDrawer";

/**
 * Galaxy Settings → Helios & Tools (Tools Concept Demo): how Helios gets its Tools, in one hierarchy.
 * - Project Tools: turned on here, used directly by Helios and available in every chat of the Project.
 * - Organization-wide Tools: inherited, read-only (managed in Organization Settings).
 * - Constellation Tools: Helios delegates to the Constellation that has them (managed there).
 * Activation is stored once per Project (Galaxy is not a scope). Management uses the Galaxy Settings
 * Owner/Manager rule. Constellation execution (parallel / sequential) is chosen per conversation in
 * the Galaxy panel, as in the original product — not here.
 */
export function ProjectToolsPanel({
  projectId,
  constellations,
  canManage,
}: {
  projectId: string;
  constellations: ReadonlyArray<{ id: string; name: string }>;
  canManage: boolean;
}) {
  const concept = useToolsConcept();
  const [detail, setDetail] = useState<{ tool: ToolCapability; source: string } | null>(null);

  if (!concept) {
    return (
      <section className="min-w-0 rounded-[12px] border p-4" style={{ borderColor: "var(--luxia-border-default)" }} aria-labelledby="project-tools-heading" data-project-tools="">
        <h3 id="project-tools-heading" className="luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>PROJECT TOOLS</h3>
        <p className="mt-2 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          No Project Tools are turned on for this Project. Tools that work at Project level will appear here once your Organization makes them available; Helios can then use them directly, in every Chat of the Project.
        </p>
      </section>
    );
  }

  const catalog = getConceptCatalog();
  const active = new Set(concept.activation.project[projectId] ?? []);
  const orgWide = concept.activation.organization
    .map((id) => catalog.get(id))
    .filter((tool): tool is ToolCapability => Boolean(tool) && tool!.kind !== "background" && isConceptToolUsable(concept, tool!.id));
  const orgIds = new Set(orgWide.map((tool) => tool.id));
  const projectEligible = conceptCatalogList().filter((tool) => tool.supportedScopes.includes("project") && tool.kind !== "background" && !orgIds.has(tool.id)
    && conceptAvailability(concept, tool) !== "not-added" && tool.catalog !== "restricted");
  const delegated = constellations
    .map((entry) => ({ ...entry, tools: (concept.activation.constellation[entry.id] ?? []).map((id) => catalog.get(id)).filter((tool): tool is ToolCapability => Boolean(tool)) }))
    .filter((entry) => entry.tools.length > 0);

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="project-tools-heading" data-project-tools="" data-project-tools-concept="">
      <div className="flex items-center gap-2">
        <h3 id="project-tools-heading" className="luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>TOOLS HELIOS CAN USE</h3>
        <ConceptDemoChip />
      </div>
      {!canManage ? <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Only Project Owners and Managers change Project Tools.</p> : null}

      <ToolGroup title="Project Tools · used directly" hint="Available in every chat of this Project and to every member." empty="No Tool in your Organization works at Project level yet." data="project">
        {projectEligible.map((tool) => {
          const usable = isConceptToolUsable(concept, tool.id);
          return (
            <ToolManagementRow key={tool.id} tool={tool} muted={!usable} line={usable ? tool.summary : undefined}
              badge={usable ? undefined : <AvailabilityBadge state={concept} tool={tool} />}
              onDetails={() => setDetail({ tool, source: "Project Tool · Helios runs it directly" })} data={{ "data-project-tool": tool.id }}>
              <Switch checked={active.has(tool.id) && usable} disabled={!canManage || !usable} onCheckedChange={(on) => setProjectToolActive(projectId, tool.id, on)}
                aria-label={`${tool.name} for this Project`} data-project-tool-toggle={tool.id} />
            </ToolManagementRow>
          );
        })}
      </ToolGroup>

      <ToolGroup title="Organization-wide · inherited" hint="Managed in Organization Settings → Tools." data="organization">
        {orgWide.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} line="On for the whole Organization" onDetails={() => setDetail({ tool, source: "Organization-wide · inherited, read-only here" })} data={{ "data-project-inherited": tool.id }} />
        ))}
      </ToolGroup>

      <ToolGroup title="Through Constellations · delegated" hint="Helios involves the Constellation that has the Tool. Managed in each Constellation's settings." empty="No Constellation in this Project has its own Tools yet." data="delegated">
        {delegated.map((entry) => (
          <li key={entry.id} className="px-4 py-3" data-project-delegated={entry.id}>
            <p className="luxia-type-body-dense-strong">{entry.name}</p>
            <p className="mt-1 flex flex-wrap gap-1.5">
              {entry.tools.map((tool) => (
                <button key={tool.id} type="button" onClick={() => setDetail({ tool, source: `Constellation Tool of ${entry.name} · Helios delegates` })}
                  className="rounded-full border px-2 py-0.5 luxia-type-caption outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                  style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}>
                  {tool.name}
                </button>
              ))}
            </p>
          </li>
        ))}
      </ToolGroup>

      <p className="flex items-start gap-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-project-tools-execution-note="">
        <Info size={13} aria-hidden className="mt-0.5 shrink-0" />
        Whether Helios runs several Constellations at once or one by one is chosen per conversation, in the Galaxy panel under Routing.
      </p>

      <ToolDetailDrawer
        tool={detail?.tool ?? null}
        onOpenChange={(open) => { if (!open) setDetail(null); }}
        status={detail ? <AvailabilityBadge state={concept} tool={detail.tool} /> : null}
        source={detail?.source}
        activationHint={detail ? detail.tool.supportedScopes.map((scope) => ACTIVATION_PLACE[scope]).join("; ") : null}
      />
    </section>
  );
}
