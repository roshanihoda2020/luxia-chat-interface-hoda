import { useState } from "react";
import { Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/app/components/ui/button";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import { ToolDetailDrawer } from "@/app/features/tools/ToolDetailDrawer";
import { canAcquireTools, scopeSummary, type ToolCapability, type ToolScope } from "@/app/features/tools/scope";
import { acquireConceptTool, requestConceptTool } from "../conceptActions";
import { useToolsConcept } from "../conceptStore";
import { getConceptTools } from "../demoMode";
import { ConceptStatusChip } from "./ConceptToolStatus";

const ACTIVATION_PLACE: Record<ToolScope, string> = {
  organization: "Organization Settings → Tools (Admin)",
  project: "Galaxy Settings → Helios & Tools, in each Project",
  constellation: "Constellation Settings → Tools, on each Constellation",
  chat: "Added in a conversation, from its Tools bar",
};

/**
 * Concept Tools in the catalog: discover, understand the scope, and make a Tool available to the
 * Organization (Admin) or request it (proposed flow). Only rendered while the Tools Concept Demo is on.
 */
export function ConceptToolsCatalog({ userId }: { userId: string }) {
  const state = useToolsConcept();
  const [detail, setDetail] = useState<ToolCapability | null>(null);
  if (!state) return null;
  const admin = canAcquireTools(userId);

  const actionsFor = (tool: ToolCapability) => {
    const acquisition = state.acquisition[tool.id];
    if (acquisition === "acquired") return <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Manage in Organization Settings → Tools</span>;
    if (admin) {
      return (
        <Button type="button" variant="primary" size="compact" onClick={() => { acquireConceptTool(tool.id); toast.success(`${tool.name} is now available in your Organization (concept)`); }} data-concept-acquire={tool.id}>
          Make available
        </Button>
      );
    }
    return acquisition === "requested"
      ? <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Requested. An Admin decides (proposed flow).</span>
      : (
        <Button type="button" variant="secondary" size="compact" onClick={() => { requestConceptTool(tool.id); toast("Request recorded for your Admin (proposed flow; no notification is sent)"); }} data-concept-request={tool.id}>
          Request
        </Button>
      );
  };

  return (
    <section className="mt-10 max-w-[68rem]" aria-labelledby="concept-tools-heading" data-concept-tools-catalog="">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h2 id="concept-tools-heading" className="luxia-type-title-card" style={{ color: "var(--luxia-text-primary)" }}>Concept tools</h2>
        <ConceptDemoChip />
      </div>
      <p className="mb-4 max-w-[46rem] luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
        Neutral examples of the four scopes. {admin ? "As an Admin you can make them available to the Organization." : "Only an Admin can make a Tool available; you can request one."}
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {getConceptTools().map((tool) => (
          <li key={tool.id} className="flex min-w-0 flex-col gap-2 rounded-[12px] border p-4" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} data-concept-tool-card={tool.id}>
            <div className="flex min-w-0 items-center gap-2">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-[9px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-60)" }}>
                <Wrench size={15} />
              </span>
              <h3 className="min-w-0 truncate luxia-type-title-panel">{tool.name}</h3>
              <span className="ml-auto"><ConceptStatusChip state={state} toolId={tool.id} /></span>
            </div>
            <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{tool.summary}</p>
            <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Scope: {scopeSummary(tool)}{tool.requiresConfiguration ? " · Needs configuration" : ""}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              {actionsFor(tool)}
              <Button type="button" variant="ghost" size="compact" onClick={() => setDetail(tool)} data-concept-tool-details={tool.id}>Details</Button>
            </div>
          </li>
        ))}
      </ul>
      <ToolDetailDrawer
        tool={detail}
        onOpenChange={(open) => { if (!open) setDetail(null); }}
        status={detail ? <ConceptStatusChip state={state} toolId={detail.id} /> : null}
        activationHint={detail ? detail.supportedScopes.map((scope) => ACTIVATION_PLACE[scope]).join("; ") : null}
        actions={detail ? actionsFor(detail) : null}
      />
    </section>
  );
}
