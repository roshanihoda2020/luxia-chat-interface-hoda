import { useEffect } from "react";
import { FlaskConical, RotateCcw, X } from "lucide-react";
import { exitToolsConceptDemo, TOOLS_CONCEPT_DEMO_PARAM, useToolsConceptDemo } from "../demoMode";
import { resetConceptState } from "../conceptStore";
import { resumeConceptRuns } from "../conceptEngine";

/**
 * Always visible while the Tools Concept Demo is on: says what it is, and offers Reset and Exit.
 * Floats at the bottom centre so it never changes page layout.
 */
export function ToolsConceptBanner() {
  const on = useToolsConceptDemo();
  useEffect(() => {
    if (on) resumeConceptRuns();
  }, [on]);
  if (!on) return null;

  const exit = () => {
    exitToolsConceptDemo();
    // Drop the URL switch too, so a reload stays in the normal product.
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete(TOOLS_CONCEPT_DEMO_PARAM);
      window.history.replaceState(window.history.state, "", url);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      role="region"
      aria-label="Tools concept demo"
      data-tools-concept-banner=""
      className="fixed bottom-4 left-1/2 z-[70] flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2 rounded-full border py-1.5 pl-3 pr-1.5 shadow-[var(--luxia-shadow-md)]"
      style={{ background: "var(--luxia-brand-primary)", borderColor: "rgba(255,255,255,0.16)", color: "var(--luxia-text-inverse)" }}
    >
      <FlaskConical size={15} aria-hidden className="shrink-0" />
      <span className="min-w-0 truncate luxia-type-label-small">
        Tools concept demo <span className="font-normal opacity-80">· simulated, saved in this browser only</span>
      </span>
      <button
        type="button"
        onClick={resetConceptState}
        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70"
        data-tools-concept-reset=""
      >
        <RotateCcw size={13} aria-hidden />
        Reset demo
      </button>
      <button
        type="button"
        onClick={exit}
        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70"
        data-tools-concept-exit=""
      >
        <X size={13} aria-hidden />
        Exit concept
      </button>
    </div>
  );
}
