import { lazy, Suspense, useEffect, useState } from "react";
import { FlaskConical, Palette, RotateCcw, X } from "lucide-react";
import { exitToolsConceptDemo, TOOLS_CONCEPT_DEMO_PARAM, useToolsConceptDemo } from "../demoMode";
import { resetConceptState } from "../conceptStore";
import { resumeConceptRuns } from "../conceptEngine";

const IllustrationStudies = lazy(() => import("./IllustrationStudies").then((module) => ({ default: module.IllustrationStudies })));

/**
 * Always visible while the Tools Concept Demo is on: says what it is, and offers Reset and Exit.
 * A slim tab on the top edge so it never changes page layout. "Studies" opens the illustration review.
 */
export function ToolsConceptBanner() {
  const on = useToolsConceptDemo();
  const [studiesOpen, setStudiesOpen] = useState(false);
  useEffect(() => {
    if (on) resumeConceptRuns();
  }, [on]);
  if (!on) return null;

  const exit = () => {
    exitToolsConceptDemo();
    // Drop the URL switch and reload: chats, drafts and messages created during the demo live only in
    // this page's memory, so a full reload guarantees none of them reach the normal product.
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete(TOOLS_CONCEPT_DEMO_PARAM);
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  };

  return (
    <>
    <div
      role="region"
      aria-label="Tools concept demo"
      data-tools-concept-banner=""
      // Top centre, compact: never over the composer, its context row or page actions.
      className="fixed left-1/2 top-0 z-[70] flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 rounded-b-[12px] border border-t-0 py-0.5 pl-2.5 pr-1 shadow-[var(--luxia-shadow-md)]"
      style={{ background: "var(--luxia-brand-primary)", borderColor: "rgba(255,255,255,0.16)", color: "var(--luxia-text-inverse)" }}
    >
      <FlaskConical size={15} aria-hidden className="shrink-0" />
      <span className="min-w-0 truncate luxia-type-label-small">
        Tools concept demo <span className="font-normal opacity-80 max-[899px]:hidden">· simulated, saved in this browser only</span>
      </span>
      <button
        type="button"
        onClick={resetConceptState}
        className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70"
        data-tools-concept-reset=""
      >
        <RotateCcw size={13} aria-hidden />
        <span className="max-[599px]:sr-only">Reset demo</span>
      </button>
      <button
        type="button"
        onClick={() => setStudiesOpen(true)}
        className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70"
        data-tools-concept-studies=""
      >
        <Palette size={13} aria-hidden />
        <span className="max-[599px]:sr-only">Studies</span>
      </button>
      <button
        type="button"
        onClick={exit}
        className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70"
        data-tools-concept-exit=""
      >
        <X size={13} aria-hidden />
        <span className="max-[599px]:sr-only">Exit concept</span>
      </button>
    </div>
    {studiesOpen ? <Suspense fallback={null}><IllustrationStudies onClose={() => setStudiesOpen(false)} /></Suspense> : null}
    </>
  );
}
