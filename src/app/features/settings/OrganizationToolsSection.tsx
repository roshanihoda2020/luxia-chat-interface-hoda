import { Wrench } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Switch } from "@/app/components/ui/switch";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import { LuxiaToolIcon } from "@/app/features/tools/ToolIcon";
import { canAcquireTools, PUBLISHED_TOOL_CAPABILITIES, scopeSummary, TOOL_SCOPE_LABEL, type ToolScope } from "@/app/features/tools/scope";
import type { LuxiaToolId } from "@/app/features/tools/types";
import { releaseConceptTool, simulateSetupCompleted, setOrganizationToolActive } from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { getConceptTools } from "@/app/features/tools-concept/demoMode";
import { ConceptStatusChip } from "@/app/features/tools-concept/ui/ConceptToolStatus";
import { SettingsDialogSectionHeader, SettingsDialogSurface } from "./SettingsDialogBlocks";

const WHERE_TO_ACTIVATE: Record<Exclude<ToolScope, "organization">, string> = {
  project: "Turned on per Project, in Galaxy Settings → Helios & Tools",
  constellation: "Turned on per Constellation, in Constellation Settings → Tools",
  chat: "Added by people to a single conversation",
};

/**
 * Organization Settings → Tools: the management surface for the Organization's Tools (the Tools
 * catalog stays the discovery surface). Published Tools are listed with verified facts only;
 * acquisition and activation are demonstrated in the Tools Concept Demo. Only Organization Admins
 * manage; everyone else sees the same information read-only.
 */
export function OrganizationToolsSection({ userId, onOpenTools }: { userId: string; onOpenTools?: () => void }) {
  const concept = useToolsConcept();
  const admin = canAcquireTools(userId);

  return (
    <>
      <SettingsDialogSectionHeader
        compact
        title="Tools"
        description="Tools your Organization can use, where they work and where they are turned on."
        action={onOpenTools ? (
          <Button type="button" variant="outline" size="compact" onClick={onOpenTools}>Browse Tools</Button>
        ) : undefined}
      />
      <SettingsDialogSurface className="max-w-[44rem] overflow-hidden" >
        <ul className="divide-y divide-[var(--luxia-border-default)]" aria-label="Organization Tools" data-org-tools="">
          {PUBLISHED_TOOL_CAPABILITIES.map((tool) => (
            <li key={tool.id} className="flex min-w-0 items-start gap-3 px-4 py-3.5" data-org-tool={tool.id}>
              <span aria-hidden className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}>
                <LuxiaToolIcon toolId={tool.id as LuxiaToolId} size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{tool.name}</p>
                <p className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                  {tool.availabilityNote ?? "Available to everyone in the Organization."} {tool.supportedScopes.length ? `Scope: ${scopeSummary(tool)}.` : "Scope not confirmed yet."}
                </p>
              </div>
              <span className="shrink-0 rounded-full px-2 py-0.5 luxia-type-caption" style={{ background: "var(--luxia-success-10, #ecfdf5)", color: "var(--luxia-success-70, #047857)" }}>Available</span>
            </li>
          ))}
        </ul>
      </SettingsDialogSurface>
      {!admin ? (
        <p className="mt-2 max-w-[44rem] luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Only Organization Admins manage Tools.</p>
      ) : null}

      {concept ? (
        <div className="mt-6 max-w-[44rem]" data-org-tools-concept="">
          <div className="mb-2 flex items-center gap-2">
            <p className="luxia-type-body-dense-strong">Concept tools</p>
            <ConceptDemoChip />
          </div>
          <SettingsDialogSurface className="overflow-hidden">
            <ul className="divide-y divide-[var(--luxia-border-default)]">
              {getConceptTools().map((tool) => {
                const acquired = concept.acquisition[tool.id] === "acquired";
                const needsConfiguration = concept.readiness[tool.id] === "needs-configuration";
                const orgScope = tool.supportedScopes.includes("organization");
                const orgActive = concept.activation.organization.includes(tool.id);
                return (
                  <li key={tool.id} className="flex min-w-0 flex-col gap-2 px-4 py-3.5" data-org-concept-tool={tool.id}>
                    <div className="flex min-w-0 items-center gap-2">
                      <Wrench size={15} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
                      <span className="luxia-type-body-dense-strong">{tool.name}</span>
                      <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{tool.supportedScopes.map((scope) => TOOL_SCOPE_LABEL[scope]).join(" · ")}</span>
                      <span className="ml-auto"><ConceptStatusChip state={concept} toolId={tool.id} /></span>
                    </div>
                    {acquired ? (
                      <div className="flex min-w-0 flex-col gap-2 pl-6">
                        {needsConfiguration ? (
                          <p className="flex flex-wrap items-center gap-2 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                            Needs configuration in the Luxia Admin Panel before anyone can use it.
                            {admin ? <Button type="button" variant="outline" size="compact" onClick={() => simulateSetupCompleted(tool.id)} data-org-tool-mark-ready={tool.id}>Simulate: Luxia completed setup</Button> : null}
                          </p>
                        ) : null}
                        {orgScope ? (
                          <label className="flex items-center justify-between gap-3 luxia-type-body-dense">
                            <span>
                              On for the whole Organization
                              <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Every conversation in the Organization can use it.</span>
                            </span>
                            <Switch checked={orgActive} disabled={!admin || needsConfiguration} onCheckedChange={(on) => setOrganizationToolActive(tool.id, on)} aria-label={`${tool.name} on for the whole Organization`} data-org-tool-active={tool.id} />
                          </label>
                        ) : (
                          <p className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                            {tool.supportedScopes.filter((scope): scope is Exclude<ToolScope, "organization"> => scope !== "organization").map((scope) => WHERE_TO_ACTIVATE[scope]).join(". ")}.
                          </p>
                        )}
                        {admin ? (
                          <div>
                            <Button type="button" variant="destructiveGhost" size="compact" onClick={() => releaseConceptTool(tool.id)} data-org-tool-remove={tool.id}>Remove from Organization</Button>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <p className="pl-6 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Not available yet. {admin ? "Make it available from the Tools catalog." : "An Admin can make it available."}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </SettingsDialogSurface>
        </div>
      ) : null}
    </>
  );
}
