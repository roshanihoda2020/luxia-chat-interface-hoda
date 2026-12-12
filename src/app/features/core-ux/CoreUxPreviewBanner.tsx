import { Eye } from "lucide-react";
import { coreUxVariant, setCoreUxPreview, setCoreUxVariant, useCoreUxPreview, type CoreUxVariant } from "./previewMode";

/**
 * Slim tab on the top edge, shown only while the Simplified Core UX preview is on.
 * "Show original" switches this tab back to the unchanged Luxia experience.
 */
export function CoreUxPreviewBanner({ demo, contentLeft = 0 }: {
  /** Where the page content starts (after the sidebar and an open panel), so the tab never covers them. */
  contentLeft?: number;
  /**
   * Design review: Restart First-Time Demo (a fresh, isolated first-time demo user) and, while one is
   * signed in, a way back to the user from before.
   */
  demo?: { onRestart: () => void; returnName: string | null; onReturn: () => void };
}) {
  const on = useCoreUxPreview();
  if (!on) return null;
  return (
    <div
      data-core-ux-banner
      role="status"
      className="pointer-events-none fixed right-0 top-0 z-[60] flex justify-center"
      style={{ left: contentLeft }}
    >
      <div className="pointer-events-auto flex max-w-[calc(100vw-72px)] items-center gap-1 whitespace-nowrap rounded-b-xl sm:max-w-none sm:gap-3 bg-[var(--luxia-brand-primary,#2B1A4E)] px-1.5 py-1 text-[11px] text-white shadow-md sm:px-3.5 sm:text-[12px]">
        <span className="flex items-center gap-1.5 font-medium">
          <Eye className="size-3.5" aria-hidden />
          {/* Phones: one short row, so the toolbar never covers the page's own controls. */}
          <span className="hidden sm:inline">Simplified Core UX · preview</span>
        </span>
        <button
          type="button"
          data-core-ux-show-original
          onClick={() => setCoreUxPreview(false)}
          className="rounded-md px-2 py-0.5 font-medium text-white/90 underline-offset-2 hover:bg-white/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <span className="hidden sm:inline">Show original</span>
          <span className="sm:hidden">Original</span>
        </button>
        <span aria-hidden className="hidden h-3.5 w-px bg-white/25 sm:block" />
        <label className="flex items-center gap-1 font-medium text-white/90">
          <span className="hidden sm:inline">Variant</span>
          <select
            data-core-ux-variant=""
            value={coreUxVariant()}
            onChange={(event) => setCoreUxVariant(event.target.value as CoreUxVariant)}
            aria-label="Comparison variant"
            className="rounded-md border border-white/25 bg-transparent px-1 py-0.5 text-[11px] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:text-[12px] [&>option]:text-[#2B1A4E]"
          >
            <option value="b">B · Current</option>
            <option value="c">C · Sidebar</option>
            <option value="d">D · Expert layout</option>
            <option value="e">E · Combined</option>
          </select>
        </label>
        {demo ? (
          <>
            <span aria-hidden className="hidden h-3.5 w-px bg-white/25 sm:block" />
            <button type="button" data-core-ux-restart-demo onClick={demo.onRestart} className="rounded-md px-2 py-0.5 font-medium text-white/90 underline-offset-2 hover:bg-white/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
              <span className="hidden sm:inline">Restart First-Time Demo</span>
              <span className="sm:hidden">Restart demo</span>
            </button>
            {demo.returnName ? (
              <button type="button" data-core-ux-return-user onClick={demo.onReturn} className="rounded-md px-2 py-0.5 font-medium text-white/90 underline-offset-2 hover:bg-white/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
                <span className="hidden sm:inline">{`Return to ${demo.returnName}`}</span>
                <span className="sm:hidden" aria-label={`Return to ${demo.returnName}`}>Exit demo</span>
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
