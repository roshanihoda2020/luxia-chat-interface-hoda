import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/app/components/ui/sheet";
import { scopeSummary, type ToolCapability } from "./scope";
import type { LuxiaToolInteraction } from "./types";

const INTERACTION_LABEL: Record<LuxiaToolInteraction, string> = {
  workspace: "Its own workspace",
  embedded: "Inside a conversation",
  background: "In the background",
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
 * Tool details: what it does, where it works, its operational scope, how it is used and whether it
 * needs configuration. Only facts the Tool's definition states; nothing is inferred.
 */
export function ToolDetailDrawer({
  tool,
  onOpenChange,
  status,
  actions,
  activationHint,
}: {
  tool: ToolCapability | null;
  onOpenChange: (open: boolean) => void;
  /** Organization availability line (concept Tools). */
  status?: ReactNode;
  actions?: ReactNode;
  /** Where this Tool is turned on (concept Tools). */
  activationHint?: ReactNode;
}) {
  return (
    <Sheet open={Boolean(tool)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex h-full w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-[26rem]" data-tool-detail={tool?.id}>
        {tool ? (
          <>
            <SheetHeader className="border-b px-5 py-4" style={{ borderColor: "var(--luxia-border-default)" }}>
              <SheetTitle className="luxia-type-title-card">{tool.name}</SheetTitle>
              <SheetDescription className="luxia-type-body-dense">{tool.summary}</SheetDescription>
              {status ? <div className="pt-1">{status}</div> : null}
            </SheetHeader>
            <dl className="px-5 pb-4">
              <Row label="What it can do">
                <ul className="flex flex-wrap gap-1.5">
                  {tool.capabilities.map((capability) => (
                    <li key={capability} className="rounded-[6px] px-2 py-0.5 luxia-type-caption" style={{ background: "var(--luxia-neutral-100)", color: "var(--luxia-text-secondary)" }}>{capability}</li>
                  ))}
                </ul>
              </Row>
              <Row label="Where it works">
                <ul className="flex list-disc flex-col gap-0.5 pl-4">
                  {tool.whereItWorks.map((place) => <li key={place}>{place}</li>)}
                </ul>
                {tool.availabilityNote ? <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{tool.availabilityNote}</p> : null}
              </Row>
              <Row label="Scope">{scopeSummary(tool)}</Row>
              <Row label="How it's used">{tool.interactionModes.map((mode) => INTERACTION_LABEL[mode]).join(" · ")}</Row>
              <Row label="Configuration">{tool.requiresConfiguration ? "Needs configuration before it can run" : "No configuration needed"}</Row>
              {tool.usageGuidance ? <Row label="When Luxia uses it">{tool.usageGuidance}</Row> : null}
              {activationHint ? <Row label="Where to turn it on">{activationHint}</Row> : null}
            </dl>
            {actions ? <div className="mt-auto flex flex-wrap gap-2 border-t px-5 py-4" style={{ borderColor: "var(--luxia-border-default)" }}>{actions}</div> : null}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
