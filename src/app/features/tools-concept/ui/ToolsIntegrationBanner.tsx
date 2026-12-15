import { FlaskConical, RotateCcw, X } from "lucide-react";
import { exitToolsConceptDemo, TOOLS_CONCEPT_DEMO_PARAM } from "../demoMode";
import { resetConceptState } from "../conceptStore";

/**
 * Visible while the Tools & Agents integration gate is on: says that Tool behaviour is simulated in
 * this prototype, and offers Reset and Exit. A slim tab on the top edge, so page layout never changes.
 */
export function ToolsIntegrationBanner() {
  const exit = () => {
    exitToolsConceptDemo();
    // Drop the URL switch and reload, so nothing created while the gate was on reaches the normal product.
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete(TOOLS_CONCEPT_DEMO_PARAM);
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  };
  const button = "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70";
  return (
    <div
      role="region"
      aria-label="Tools and Agents integration in progress"
      data-tools-concept-banner=""
      className="fixed left-1/2 top-0 z-[70] flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 rounded-b-[12px] border border-t-0 py-0.5 pl-2.5 pr-1 shadow-[var(--luxia-shadow-md)]"
      style={{ background: "var(--luxia-brand-primary)", borderColor: "rgba(255,255,255,0.16)", color: "var(--luxia-text-inverse)" }}
    >
      <FlaskConical size={15} aria-hidden className="shrink-0" />
      <span className="min-w-0 truncate luxia-type-label-small">
        Tools &amp; Agents <span className="font-normal opacity-80 max-[899px]:hidden">· in progress · Tool actions are simulated</span>
      </span>
      <button type="button" onClick={resetConceptState} className={button} data-tools-concept-reset="">
        <RotateCcw size={13} aria-hidden />
        <span className="max-[599px]:sr-only">Reset</span>
      </button>
      <button type="button" onClick={exit} className={`${button} bg-white/15 hover:bg-white/25`} data-tools-concept-exit="">
        <X size={13} aria-hidden />
        <span className="max-[599px]:sr-only">Exit</span>
      </button>
    </div>
  );
}
