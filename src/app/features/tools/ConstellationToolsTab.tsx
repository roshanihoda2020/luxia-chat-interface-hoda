import { useState } from "react";
import { Info } from "lucide-react";
import { Switch } from "@/app/components/ui/switch";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import {
  conceptAvailability,
  conceptCatalogList,
  effectiveConceptTools,
  isConceptToolUsable,
  setConstellationGuidance,
  setConstellationToolActive,
} from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { ACTIVATION_PLACE, AvailabilityBadge, ToolGroup, ToolGuidanceField, ToolManagementRow } from "@/app/features/tools-concept/ui/ToolManagement";
import type { ToolCapability } from "./scope";
import { ToolDetailDrawer } from "./ToolDetailDrawer";

/**
 * Constellation Settings → Tools (Tools Concept Demo): the full management view of this
 * Constellation's Tools. The Capsule offers the same switches as a quick control (same store);
 * guidance ("when to use it here") is edited only here. Inherited Organization and Project Tools are
 * read-only. Management uses the existing Constellation configure rule (Owner / Manager).
 */
export function ConstellationToolsTab({ constellationId, projectId, canManage }: { constellationId: string; projectId: string; canManage: boolean }) {
  const concept = useToolsConcept();
  const [detail, setDetail] = useState<{ tool: ToolCapability; source: string } | null>(null);

  if (!concept) {
    return (
      <div className="max-w-2xl space-y-3" data-constellation-tools="">
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          No Tools are turned on for this Constellation. Tools that work at Constellation level will appear here once your Organization makes them available; they then become part of this Constellation's setup and are used in all of its conversations.
        </p>
      </div>
    );
  }

  const effective = effectiveConceptTools(concept, { projectId, constellationId });
  const own = effective.filter((entry) => entry.source === "constellation").map((entry) => entry.tool);
  const ownIds = new Set(own.map((tool) => tool.id));
  const inherited = effective.filter((entry) => entry.source !== "constellation");
  const inheritedIds = new Set(inherited.map((entry) => entry.tool.id));
  const scoped = conceptCatalogList().filter((tool) => tool.supportedScopes.includes("constellation") && tool.kind !== "background");
  const canTurnOn = scoped.filter((tool) => !ownIds.has(tool.id) && !inheritedIds.has(tool.id) && isConceptToolUsable(concept, tool.id));
  const notReady = scoped.filter((tool) => !ownIds.has(tool.id) && !isConceptToolUsable(concept, tool.id) && conceptAvailability(concept, tool) !== "not-added");
  const guidance = concept.constellationGuidance[constellationId] ?? {};

  const toggle = (tool: ToolCapability, on: boolean) => (
    <Switch checked={on} disabled={!canManage} onCheckedChange={(next) => setConstellationToolActive(constellationId, tool.id, next)}
      aria-label={`${tool.name} for this Constellation`} data-constellation-tool-toggle={tool.id} />
  );

  return (
    <div className="flex max-w-2xl flex-col gap-4" data-constellation-tools="" data-constellation-tools-concept="">
      <div className="flex items-start gap-2">
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          Tools turned on here become part of this Constellation: every conversation with it can use them, and Helios uses them through this Constellation in Galaxy.
        </p>
        <ConceptDemoChip />
      </div>
      {!canManage ? <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Only Project Owners and Managers change this Constellation's Tools.</p> : null}

      <ToolGroup title="On for this Constellation" hint="Add guidance to tell Luxia when to use a Tool in this Constellation." empty="No Tools are turned on for this Constellation yet." data="own">
        {own.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} line={tool.summary} onDetails={() => setDetail({ tool, source: "On for this Constellation" })} data={{ "data-constellation-tool": tool.id }}
            below={<ToolGuidanceField toolName={tool.name} value={guidance[tool.id] ?? ""} readOnly={!canManage} onSave={(text) => setConstellationGuidance(constellationId, tool.id, text)} placeholder="e.g. Confirm the product and quantity before creating an order." />}>
            {toggle(tool, true)}
          </ToolManagementRow>
        ))}
      </ToolGroup>

      <ToolGroup title={canManage ? "Can be turned on" : "Available for this Constellation"} data="available">
        {canTurnOn.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} line={tool.summary} onDetails={() => setDetail({ tool, source: "Not on for this Constellation" })} data={{ "data-constellation-tool": tool.id }}>
            {toggle(tool, false)}
          </ToolManagementRow>
        ))}
      </ToolGroup>

      <ToolGroup title="Inherited" hint="On for the whole Organization or this Project; managed there." data="inherited">
        {inherited.map((entry) => (
          <ToolManagementRow key={entry.tool.id} tool={entry.tool} line={entry.source === "project" ? "From the Project · Galaxy Settings" : "From the Organization · Organization Settings"}
            onDetails={() => setDetail({ tool: entry.tool, source: entry.source === "project" ? "Inherited from the Project · read-only here" : "Inherited from the Organization · read-only here" })} data={{ "data-constellation-inherited": entry.tool.id }} />
        ))}
      </ToolGroup>

      <ToolGroup title="Not ready yet" hint="An Organization Admin and Luxia complete setup first." data="not-ready">
        {notReady.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} muted badge={<AvailabilityBadge state={concept} tool={tool} />} onDetails={() => setDetail({ tool, source: "Not ready in your Organization" })} data={{ "data-constellation-tool": tool.id }} />
        ))}
      </ToolGroup>

      <p className="flex items-start gap-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
        <Info size={13} aria-hidden className="mt-0.5 shrink-0" />
        The Constellation's Capsule offers the same on/off switches for quick changes. Concept demo: saved in this browser only.
      </p>

      <ToolDetailDrawer
        tool={detail?.tool ?? null}
        onOpenChange={(open) => { if (!open) setDetail(null); }}
        status={detail ? <AvailabilityBadge state={concept} tool={detail.tool} /> : null}
        source={detail?.source}
        activationHint={detail ? detail.tool.supportedScopes.map((scope) => ACTIVATION_PLACE[scope]).join("; ") : null}
      />
    </div>
  );
}
