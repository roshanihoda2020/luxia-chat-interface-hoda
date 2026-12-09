import { Wrench } from "lucide-react";
import { getConceptCatalog, isConceptToolUsable } from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { resolveEffectiveTools, TOOL_SCOPE_LABEL } from "./scope";

/**
 * Constellation Chat Inspector → Tools: what this specialist can use (its own Tools and inherited
 * ones). Read-only; managed in Constellation Settings → Tools. Shown only in the Tools Concept Demo,
 * since no published Tool is activated per Constellation yet.
 */
export function InspectorToolsSection({ constellationId, projectId }: { constellationId: string; projectId?: string | null }) {
  const concept = useToolsConcept();
  if (!concept) return null;
  const tools = resolveEffectiveTools({ projectId, constellationId }, concept.activation, getConceptCatalog(), (id) => isConceptToolUsable(concept, id));
  return (
    <section className="rounded-[14px] px-4 py-3.5" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} aria-labelledby="inspector-tools-heading" data-inspector-tools="">
      <h3 id="inspector-tools-heading" className="flex items-center gap-2 luxia-type-body-dense-strong" style={{ color: "rgba(255,255,255,0.92)" }}>
        <Wrench size={15} aria-hidden /> Tools <span className="rounded-full px-1.5 text-[10px] font-semibold uppercase" style={{ background: "rgba(198,177,245,0.2)", color: "rgba(198,177,245,0.95)" }}>Concept</span>
      </h3>
      {tools.length === 0 ? (
        <p className="mt-1.5 luxia-type-caption" style={{ color: "rgba(255,255,255,0.64)" }}>This Constellation has no Tools yet.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {tools.map(({ tool, source }) => (
            <li key={tool.id} className="flex min-w-0 items-baseline justify-between gap-2 luxia-type-caption" data-inspector-tool={tool.id}>
              <span className="min-w-0 truncate font-semibold" style={{ color: "rgba(255,255,255,0.9)" }}>{tool.name}</span>
              <span className="shrink-0" style={{ color: "rgba(255,255,255,0.6)" }}>{source === "constellation" ? "This Constellation" : TOOL_SCOPE_LABEL[source]}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 luxia-type-caption" style={{ color: "rgba(255,255,255,0.56)" }}>Managed in Constellation Settings → Tools.</p>
    </section>
  );
}
