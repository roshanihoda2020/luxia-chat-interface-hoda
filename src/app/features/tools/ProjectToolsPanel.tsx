import { Wrench } from "lucide-react";
import { Switch } from "@/app/components/ui/switch";
import { ConceptDemoChip } from "@/app/features/explore/ExploreBadges";
import { getConceptCatalog, setProjectToolActive } from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { getConceptTools } from "@/app/features/tools-concept/demoMode";
import { TOOL_SCOPE_LABEL } from "./scope";

/**
 * Galaxy Settings → Helios & Tools: the one Project-level Tool surface. Project Tools are run
 * directly by Helios and are available in every Chat of the Project; Constellation Tools are
 * delegated through their Constellation. Activation is stored once, per Project (Galaxy is not a
 * scope). Management uses the Galaxy Settings Owner/Manager rule as a concept proposal.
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
  const projectEligible = getConceptTools().filter((tool) => tool.supportedScopes.includes("project"));
  const active = new Set(concept.activation.project[projectId] ?? []);
  const delegated = constellations
    .map((entry) => ({ ...entry, tools: (concept.activation.constellation[entry.id] ?? []).map((id) => catalog.get(id)).filter(Boolean) }))
    .filter((entry) => entry.tools.length > 0);

  return (
    <section className="min-w-0 space-y-4" aria-labelledby="project-tools-heading" data-project-tools="" data-project-tools-concept="">
      <div className="flex items-center gap-2">
        <h3 id="project-tools-heading" className="luxia-type-overline-form" style={{ color: "var(--luxia-text-muted)" }}>PROJECT TOOLS</h3>
        <ConceptDemoChip />
      </div>
      <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
        Turned on here, a Tool is available in every Chat of this Project and to every Project member. Helios runs it directly.
        {canManage ? "" : " Only Project Owners and Managers can change this (proposed rule)."}
      </p>

      <div className="rounded-[12px] border" style={{ borderColor: "var(--luxia-border-default)" }}>
        <p className="border-b px-4 py-2.5 luxia-type-label-small" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}>Used directly by Helios</p>
        <ul className="divide-y divide-[var(--luxia-border-default)]">
          {projectEligible.map((tool) => {
            const acquired = concept.acquisition[tool.id] === "acquired";
            const ready = concept.readiness[tool.id] !== "needs-configuration";
            const usable = acquired && ready;
            return (
              <li key={tool.id} className="flex min-w-0 items-center gap-3 px-4 py-3" data-project-tool={tool.id}>
                <Wrench size={15} aria-hidden style={{ color: usable ? "var(--luxia-purple-60)" : "var(--luxia-text-muted)" }} />
                <span className="min-w-0 flex-1">
                  <span className="block luxia-type-body-dense-strong" style={{ color: usable ? "var(--luxia-text-primary)" : "var(--luxia-text-muted)" }}>{tool.name}</span>
                  <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
                    {!acquired ? "Not available in your Organization" : !ready ? "Needs configuration by an Admin" : tool.summary}
                  </span>
                </span>
                <Switch
                  checked={active.has(tool.id) && usable}
                  disabled={!canManage || !usable}
                  onCheckedChange={(on) => setProjectToolActive(projectId, tool.id, on)}
                  aria-label={`${tool.name} for this Project`}
                  data-project-tool-toggle={tool.id}
                />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-[12px] border" style={{ borderColor: "var(--luxia-border-default)" }}>
        <p className="border-b px-4 py-2.5 luxia-type-label-small" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }}>Through Constellations (Helios delegates)</p>
        {delegated.length === 0 ? (
          <p className="px-4 py-3 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>No Constellation in this Project has its own Tools yet. They are turned on in Constellation Settings → Tools.</p>
        ) : (
          <ul className="divide-y divide-[var(--luxia-border-default)]">
            {delegated.map((entry) => (
              <li key={entry.id} className="px-4 py-3 luxia-type-body-dense" data-project-delegated={entry.id}>
                <span className="luxia-type-body-dense-strong">{entry.name}</span>
                <span style={{ color: "var(--luxia-text-secondary)" }}> · {entry.tools.map((tool) => tool!.name).join(", ")}</span>
                <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{TOOL_SCOPE_LABEL.constellation} Tools: run through this Constellation when Helios involves it.</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
