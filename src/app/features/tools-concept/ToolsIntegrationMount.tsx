import { lazy, Suspense } from "react";
import { TOOLS_CONCEPT_DEMO_BUILD, useToolsConceptDemo } from "./demoMode";

/**
 * The only App-level entry of the Tools & Agents integration while it is in progress. Builds without
 * VITE_TOOLS_CONCEPT_DEMO=true drop the banner module entirely (the flag is a build-time constant),
 * so the approved baseline renders and bundles exactly as before.
 */
const ToolsIntegrationBanner = TOOLS_CONCEPT_DEMO_BUILD
  ? lazy(() => import("./ui/ToolsIntegrationBanner").then((module) => ({ default: module.ToolsIntegrationBanner })))
  : null;

export function ToolsIntegrationMount() {
  const on = useToolsConceptDemo();
  if (!ToolsIntegrationBanner || !on) return null;
  return (
    <Suspense fallback={null}>
      <ToolsIntegrationBanner />
    </Suspense>
  );
}
