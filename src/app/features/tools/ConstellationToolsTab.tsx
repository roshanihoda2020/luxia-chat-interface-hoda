import { Wrench } from "lucide-react";
import { Switch } from "@/app/components/ui/switch";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import { getConceptCatalog, setConstellationToolActive } from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { getConceptTools } from "@/app/features/tools-concept/demoMode";
import { TOOL_SCOPE_LABEL, type ToolCapability, type ToolScope } from "./scope";

function ListBlock({ title, children, empty }: { title: string; children: React.ReactNode[]; empty: string }) {
  return (
    <div className="rounded-[12px] border" style={{ borderColor: "var(--luxia-border-default)" }}>
      <p className="border-b px-4 py-2.5 luxia-type-label-small" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}>{title}</p>
      {children.length === 0
        ? <p className="px-4 py-3 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{empty}</p>
        : <ul className="divide-y divide-[var(--luxia-border-default)]">{children}</ul>}
    </div>
  );
}

function ToolRow({ tool, note, control }: { tool: ToolCapability; note: string; control?: React.ReactNode }) {
  return (
    <li className="flex min-w-0 items-center gap-3 px-4 py-3" data-constellation-tool={tool.id}>
      <Wrench size={15} aria-hidden style={{ color: "var(--luxia-purple-60)" }} />
      <span className="min-w-0 flex-1">
        <span className="block luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{tool.name}</span>
        <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{note}</span>
      </span>
      {control}
    </li>
  );
}

/**
 * Constellation Settings → Tools: the Tools this specialist has. Activation is stored on the
 * Constellation (all its conversations use it; other Constellations don't inherit it). Inherited
 * Organization and Project Tools are shown read-only. Management uses the existing configure rule
 * (Owner/Manager) as a concept proposal.
 */
export function ConstellationToolsTab({ constellationId, projectId, canManage }: { constellationId: string; projectId: string; canManage: boolean }) {
  const concept = useToolsConcept();

  if (!concept) {
    return (
      <div className="max-w-2xl space-y-3" data-constellation-tools="">
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          No Tools are turned on for this Constellation. Tools that work at Constellation level will appear here once your Organization makes them available; they then become part of this Constellation's setup and are used in all of its conversations.
        </p>
      </div>
    );
  }

  const catalog = getConceptCatalog();
  const inherited: Array<{ tool: ToolCapability; source: ToolScope }> = [
    ...concept.activation.organization.map((id) => ({ id, source: "organization" as const })),
    ...(concept.activation.project[projectId] ?? []).map((id) => ({ id, source: "project" as const })),
  ]
    .filter((entry, index, all) => all.findIndex((other) => other.id === entry.id) === index)
    .map((entry) => ({ tool: catalog.get(entry.id), source: entry.source }))
    .filter((entry): entry is { tool: ToolCapability; source: "organization" | "project" } => Boolean(entry.tool) && concept.readiness[entry.tool!.id] !== "needs-configuration");
  const inheritedIds = new Set(inherited.map((entry) => entry.tool.id));
  const eligible = getConceptTools().filter((tool) => tool.supportedScopes.includes("constellation"));
  const active = new Set(concept.activation.constellation[constellationId] ?? []);

  return (
    <div className="max-w-2xl space-y-4" data-constellation-tools="" data-constellation-tools-concept="">
      <div className="flex items-center gap-2">
        <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
          Tools turned on here become part of this Constellation: every conversation with it can use them, and Helios uses them through this Constellation in Galaxy.
        </p>
        <ConceptDemoChip />
      </div>
      {!canManage ? <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Only Project Owners and Managers can change this (proposed rule).</p> : null}

      <ListBlock title="On for this Constellation" empty="No Tools are turned on for this Constellation yet.">
        {eligible.map((tool) => {
          const acquired = concept.acquisition[tool.id] === "acquired";
          const ready = concept.readiness[tool.id] !== "needs-configuration";
          const usable = acquired && ready;
          return (
            <ToolRow
              key={tool.id}
              tool={tool}
              note={!acquired ? "Not available in your Organization" : !ready ? "Needs configuration by an Admin" : tool.summary}
              control={(
                <Switch
                  checked={active.has(tool.id) && usable}
                  disabled={!canManage || !usable}
                  onCheckedChange={(on) => setConstellationToolActive(constellationId, tool.id, on)}
                  aria-label={`${tool.name} for this Constellation`}
                  data-constellation-tool-toggle={tool.id}
                />
              )}
            />
          );
        })}
      </ListBlock>

      <ListBlock title="Inherited" empty="Nothing is inherited from the Organization or the Project.">
        {inherited.filter((entry) => !active.has(entry.tool.id) || inheritedIds.has(entry.tool.id)).map((entry) => (
          <ToolRow key={entry.tool.id} tool={entry.tool} note={`From the ${TOOL_SCOPE_LABEL[entry.source]} · managed there`} />
        ))}
      </ListBlock>
    </div>
  );
}
