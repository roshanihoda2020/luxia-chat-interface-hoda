import { Button } from "@/app/components/ui/button";
import { LuxiaToolIcon } from "@/app/features/tools/ToolIcon";
import { canAcquireTools, PUBLISHED_TOOL_CAPABILITIES, scopeSummary } from "@/app/features/tools/scope";
import type { LuxiaToolId } from "@/app/features/tools/types";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { ConceptOrganizationTools } from "@/app/features/tools-concept/ui/ConceptOrganizationTools";
import { SettingsDialogSectionHeader, SettingsDialogSurface } from "./SettingsDialogBlocks";

/**
 * Organization Settings → Tools: the management surface for the Organization's Tools (the Tools
 * catalog stays the discovery surface). Published Tools are listed with verified facts only;
 * acquisition and activation are demonstrated in the Tools Concept Demo. Only Organization Admins
 * manage; everyone else sees the same information read-only.
 */
export function OrganizationToolsSection({ userId, onOpenTools }: { userId: string; onOpenTools?: () => void }) {
  const concept = useToolsConcept();
  const admin = canAcquireTools(userId);

  // [tools concept] The demo replaces the list with the Organization's management list.
  if (concept) {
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
        <ConceptOrganizationTools state={concept} admin={admin} onOpenCatalog={onOpenTools} />
      </>
    );
  }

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

    </>
  );
}
