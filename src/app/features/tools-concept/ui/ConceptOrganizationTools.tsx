import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Switch } from "@/app/components/ui/switch";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { getProjectById } from "@/app/features/project/data";
import { ToolDetailDrawer } from "@/app/features/tools/ToolDetailDrawer";
import { scopeSummary, type ToolCapability } from "@/app/features/tools/scope";
import {
  acquireConceptTool,
  conceptAvailability,
  conceptCatalogList,
  constellationInfo,
  releaseConceptTool,
  removalImpact,
  requestConceptSetup,
  setBackgroundPaused,
  setOrganizationToolActive,
  simulateSetupCompleted,
} from "../conceptActions";
import type { ToolsConceptState } from "../conceptStore";
import { ACTIVATION_PLACE, AvailabilityBadge, ToolGroup, ToolManagementRow } from "./ToolManagement";

/**
 * Organization Settings → Tools, Tools Concept Demo: the Organization's management list.
 * Organization Admins act (make available, request setup, Organization-wide switch, pause a
 * background integration, remove with an impact preview). Everyone else sees the same list read-only.
 * Setup, connections and credentials stay in the internal Luxia Admin Panel: the demo only shows the
 * request and a labelled simulation of Luxia completing it. Impact counts come from this demo's state.
 */
export function ConceptOrganizationTools({ state, admin, onOpenCatalog }: { state: ToolsConceptState; admin: boolean; onOpenCatalog?: () => void }) {
  const [detail, setDetail] = useState<ToolCapability | null>(null);
  const [removing, setRemoving] = useState<ToolCapability | null>(null);
  const tools = conceptCatalogList();
  const availability = (tool: ToolCapability) => conceptAvailability(state, tool);

  const usage = (tool: ToolCapability) => {
    const impact = removalImpact(state, tool.id);
    const parts = [
      impact.organizationWide ? "On for the whole Organization" : null,
      impact.projects.length ? `${impact.projects.length} Project${impact.projects.length === 1 ? "" : "s"}` : null,
      impact.constellations.length ? `${impact.constellations.length} Constellation${impact.constellations.length === 1 ? "" : "s"}` : null,
    ].filter(Boolean);
    return parts.length ? `In use: ${parts.join(" · ")}` : `Not turned on anywhere yet · ${scopeSummary(tool)}`;
  };

  const inOrg = tools.filter((tool) => availability(tool) === "available" && tool.kind !== "background" && tool.catalog !== "restricted");
  const setup = tools.filter((tool) => ["needs-setup", "setup-requested"].includes(availability(tool)));
  const background = tools.filter((tool) => tool.kind === "background" && availability(tool) === "available");
  const restricted = tools.filter((tool) => tool.catalog === "restricted" && availability(tool) === "available");
  const requested = tools.filter((tool) => availability(tool) === "requested");
  const notAdded = tools.filter((tool) => availability(tool) === "not-added");

  const remove = (tool: ToolCapability) => admin && tool.concept
    ? <Button type="button" variant="ghost" size="compact" onClick={() => setRemoving(tool)} data-org-tool-remove={tool.id}>Remove…</Button>
    : null;

  const orgSwitch = (tool: ToolCapability) => tool.supportedScopes.includes("organization") && tool.concept ? (
    <label className="flex items-center gap-2 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
      Organization-wide
      <Switch checked={state.activation.organization.includes(tool.id)} disabled={!admin} onCheckedChange={(on) => setOrganizationToolActive(tool.id, on)} aria-label={`${tool.name} on for the whole Organization`} data-org-tool-active={tool.id} />
    </label>
  ) : null;

  const impact = removing ? removalImpact(state, removing.id) : null;
  const projectNames = impact?.projects.map((id) => getProjectById(id)?.name ?? id) ?? [];
  const constellationNames = impact?.constellations.map((id) => constellationInfo(id)?.name ?? id) ?? [];

  return (
    <div className="flex max-w-[48rem] flex-col gap-4" data-org-tools-management="">
      {!admin ? (
        <p className="flex items-start gap-1.5 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-org-tools-readonly="">
          <Info size={13} aria-hidden className="mt-0.5 shrink-0" /> Only Organization Admins manage Tools. You can see what your Organization has and where it is used.
        </p>
      ) : null}

      <ToolGroup title="In your Organization" hint="Ready to use where each Tool is turned on." data="in-org">
        {inOrg.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} line={tool.concept ? usage(tool) : tool.availabilityNote ?? "Available to everyone in the Organization."} badge={<AvailabilityBadge state={state} tool={tool} label="Ready" />}
            onDetails={() => setDetail(tool)} data={{ "data-org-tool": tool.id }}>
            {orgSwitch(tool)}
            {remove(tool)}
          </ToolManagementRow>
        ))}
      </ToolGroup>

      <ToolGroup title="Needs setup" hint="Luxia sets up the connection for your Organization in its Admin Panel. Nobody can use the Tool until then." data="setup">
        {setup.map((tool) => {
          const requestedSetup = availability(tool) === "setup-requested";
          return (
            <ToolManagementRow key={tool.id} tool={tool} line={requestedSetup ? "Setup requested from Luxia" : "Connection not set up yet"} badge={<AvailabilityBadge state={state} tool={tool} />}
              onDetails={() => setDetail(tool)} data={{ "data-org-tool": tool.id }}>
              {admin && !requestedSetup ? <Button type="button" variant="secondary" size="compact" onClick={() => requestConceptSetup(tool.id)} data-org-tool-request-setup={tool.id}>Request setup</Button> : null}
              {admin && requestedSetup ? <Button type="button" variant="ghost" size="compact" onClick={() => simulateSetupCompleted(tool.id)} data-org-tool-mark-ready={tool.id} title="Demo control: no real connection exists">Simulate: Luxia completed setup</Button> : null}
              {remove(tool)}
            </ToolManagementRow>
          );
        })}
      </ToolGroup>

      <ToolGroup title="Background integrations" hint="Run automatically for the Organization. They are never offered in chats." data="background">
        {background.map((tool) => {
          const paused = Boolean(state.backgroundPaused[tool.id]);
          return (
            <ToolManagementRow key={tool.id} tool={tool} line={paused ? "Paused" : "Running"} badge={<AvailabilityBadge state={state} tool={tool} label={paused ? "Paused" : "Running"} />}
              onDetails={() => setDetail(tool)} data={{ "data-org-tool": tool.id }}>
              {admin ? <Button type="button" variant="secondary" size="compact" onClick={() => setBackgroundPaused(tool.id, !paused)} data-org-tool-pause={tool.id}>{paused ? "Resume" : "Pause"}</Button> : null}
              {remove(tool)}
            </ToolManagementRow>
          );
        })}
      </ToolGroup>

      <ToolGroup title="Customer-specific" hint="Set up by Luxia for your Organization only. Not listed in the Tools Catalog." data="restricted">
        {restricted.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} line={usage(tool)} badge={<AvailabilityBadge state={state} tool={tool} label="Customer-specific" />}
            onDetails={() => setDetail(tool)} data={{ "data-org-tool": tool.id }}>
            {remove(tool)}
          </ToolManagementRow>
        ))}
      </ToolGroup>

      <ToolGroup title="Requested by members" hint={admin ? "Decide whether to make them available." : undefined} data="requested">
        {requested.map((tool) => (
          <ToolManagementRow key={tool.id} tool={tool} line={tool.summary} badge={<AvailabilityBadge state={state} tool={tool} />} onDetails={() => setDetail(tool)} data={{ "data-org-tool": tool.id }}>
            {admin ? <Button type="button" variant="primary" size="compact" onClick={() => acquireConceptTool(tool.id)} data-org-tool-acquire={tool.id}>Make available</Button> : null}
          </ToolManagementRow>
        ))}
      </ToolGroup>

      {notAdded.length ? (
        <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
          {notAdded.length} more Tool{notAdded.length === 1 ? "" : "s"} in the Catalog.{" "}
          {onOpenCatalog ? <button type="button" className="underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" onClick={onOpenCatalog}>Browse Tools</button> : null}
        </p>
      ) : null}

      <ToolDetailDrawer
        tool={detail}
        onOpenChange={(open) => { if (!open) setDetail(null); }}
        status={detail ? <AvailabilityBadge state={state} tool={detail} /> : null}
        source={detail?.concept ? usage(detail) : undefined}
        activationHint={detail ? detail.supportedScopes.map((scope) => ACTIVATION_PLACE[scope]).join("; ") : null}
      />

      <LuxiaDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.name ?? "Tool"} from the Organization?`}
        role="alertdialog"
        size="compact"
        footer={<>
          <Button type="button" variant="secondary" onClick={() => setRemoving(null)}>Cancel</Button>
          <Button type="button" variant="destructive" onClick={() => { if (removing) releaseConceptTool(removing.id); setRemoving(null); }} data-org-tool-remove-confirm="">Remove</Button>
        </>}
      >
        {impact ? (
          <div className="flex flex-col gap-3 py-4 luxia-type-body-dense" data-org-tool-impact="">
            <p>It will be turned off everywhere it is used:</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {impact.organizationWide ? <li>The whole Organization</li> : null}
              {projectNames.length ? <li>Projects: {projectNames.join(", ")}</li> : null}
              {constellationNames.length ? <li>Constellations: {constellationNames.join(", ")}</li> : null}
              {impact.chats ? <li>{impact.chats} conversation{impact.chats === 1 ? "" : "s"} that added it</li> : null}
              {impact.agents ? <li>{impact.agents} saved configuration{impact.agents === 1 ? "" : "s"} (they keep the reference and show it as unavailable)</li> : null}
              {!impact.organizationWide && !projectNames.length && !constellationNames.length && !impact.chats && !impact.agents ? <li>Nowhere yet</li> : null}
            </ul>
            <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
              Illustrative: counted from this demo. What happens to work already running is an open engineering question.
            </p>
          </div>
        ) : null}
      </LuxiaDialog>
    </div>
  );
}
