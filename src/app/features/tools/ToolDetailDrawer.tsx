import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/app/components/ui/sheet";
import { scopeSummary, TOOL_EFFECT_LABEL, TOOL_KIND_LABEL, TOOL_ORIGIN_LABEL, type ToolCapability } from "./scope";
import type { LuxiaToolInteraction } from "./types";

const INTERACTION_LABEL: Record<LuxiaToolInteraction, string> = {
  workspace: "Its own workspace",
  embedded: "Inside a conversation",
  background: "In the background",
};

const CONNECTION_LABEL: Record<NonNullable<ToolCapability["connection"]>, string> = {
  none: "No connection needed",
  "luxia-managed": "Connection managed by Luxia",
  "needs-connection": "Needs a connection that Luxia sets up for your Organization",
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t py-3" style={{ borderColor: "var(--luxia-border-default)" }}>
      <dt className="mb-1 luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>{label}</dt>
      <dd className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>{children}</dd>
    </div>
  );
}

/**
 * Tool details — the one details view (Tools Concept Demo): opened from the Catalog, Organization
 * Settings, Galaxy Settings, Constellation Settings and the Capsule. Shows only facts the Tool's
 * definition states (what it can do and the effect of each operation, where it works, scope, how it
 * is used, connection); nothing is inferred. Illustrative operations and proposed scopes are labelled.
 */
export function ToolDetailDrawer({
  tool,
  onOpenChange,
  status,
  actions,
  activationHint,
  source,
}: {
  tool: ToolCapability | null;
  onOpenChange: (open: boolean) => void;
  /** Organization availability line (concept Tools). */
  status?: ReactNode;
  actions?: ReactNode;
  /** Where this Tool is turned on (concept Tools). */
  activationHint?: ReactNode;
  /** Where it comes from in the current context ("From the Project"). */
  source?: ReactNode;
}) {
  const facets = tool ? [tool.kind ? TOOL_KIND_LABEL[tool.kind] : null, tool.originKind ? TOOL_ORIGIN_LABEL[tool.originKind] : null].filter(Boolean) : [];
  return (
    <Sheet open={Boolean(tool)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex h-full w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-[26rem]" data-tool-detail={tool?.id}>
        {tool ? (
          <>
            <SheetHeader className="border-b px-5 py-4" style={{ borderColor: "var(--luxia-border-default)" }}>
              <SheetTitle className="luxia-type-title-card">{tool.name}</SheetTitle>
              <SheetDescription className="luxia-type-body-dense">{tool.summary}</SheetDescription>
              {facets.length || status ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {status}
                  {facets.map((facet) => (
                    <span key={facet} className="rounded-full px-2 py-0.5 luxia-type-caption" style={{ background: "var(--luxia-neutral-100)", color: "var(--luxia-text-secondary)" }}>{facet}</span>
                  ))}
                </div>
              ) : null}
            </SheetHeader>
            <dl className="px-5 pb-4">
              {source ? <Row label="In this context">{source}</Row> : null}
              {tool.operations?.length ? (
                <Row label="What it can do">
                  <ul className="flex flex-col gap-1.5" data-tool-detail-operations="">
                    {tool.operations.map((operation) => (
                      <li key={operation.id} className={`flex items-baseline justify-between gap-3 ${operation.parent ? "pl-3" : ""}`}>
                        <span className="min-w-0">
                          <span className="luxia-type-body-dense">{operation.label}</span>
                          {operation.illustrative ? <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}> · illustrative</span> : null}
                        </span>
                        <span className="shrink-0 luxia-type-caption" style={{ color: operation.consequential ? "var(--luxia-warning-90, #92400e)" : "var(--luxia-text-muted)" }}>
                          {TOOL_EFFECT_LABEL[operation.effect]}{operation.consequential ? " · asks first" : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Row>
              ) : (
                <Row label="What it can do">
                  <ul className="flex flex-wrap gap-1.5">
                    {tool.capabilities.map((capability) => (
                      <li key={capability} className="rounded-[6px] px-2 py-0.5 luxia-type-caption" style={{ background: "var(--luxia-neutral-100)", color: "var(--luxia-text-secondary)" }}>{capability}</li>
                    ))}
                  </ul>
                </Row>
              )}
              {tool.whenUseful ? <Row label="When it's useful">{tool.whenUseful}</Row> : null}
              <Row label="Where it works">
                <ul className="flex list-disc flex-col gap-0.5 pl-4">
                  {tool.whereItWorks.map((place) => <li key={place}>{place}</li>)}
                </ul>
                {tool.availabilityNote ? <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{tool.availabilityNote}</p> : null}
              </Row>
              <Row label="Scope">
                {scopeSummary(tool)}
                {tool.scopeStatus === "proposed" ? <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Proposed for this concept, not a confirmed contract.</span> : null}
              </Row>
              <Row label="How it's used">{tool.interactionModes.map((mode) => INTERACTION_LABEL[mode]).join(" · ")}</Row>
              <Row label="Configuration">
                {tool.connection ? CONNECTION_LABEL[tool.connection] : tool.requiresConfiguration ? "Needs configuration before it can run" : "No configuration needed"}
              </Row>
              {tool.usageGuidance ? <Row label="When Luxia uses it">{tool.usageGuidance}</Row> : null}
              {activationHint ? <Row label="Where to turn it on">{activationHint}</Row> : null}
              {tool.limitations?.length ? (
                <Row label="Limitations">
                  <ul className="flex list-disc flex-col gap-0.5 pl-4">{tool.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
                </Row>
              ) : null}
              {tool.evidence ? <Row label="Example based on">{tool.evidence}</Row> : null}
            </dl>
            {actions ? <div className="mt-auto flex flex-wrap gap-2 border-t px-5 py-4" style={{ borderColor: "var(--luxia-border-default)" }}>{actions}</div> : null}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
