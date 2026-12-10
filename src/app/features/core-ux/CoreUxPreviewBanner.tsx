import { Eye } from "lucide-react";
import { setCoreUxPreview, useCoreUxPreview } from "./previewMode";

/**
 * Slim tab on the top edge, shown only while the Simplified Core UX preview is on.
 * "Show original" switches this tab back to the unchanged Luxia experience.
 */
export function CoreUxPreviewBanner() {
  const on = useCoreUxPreview();
  if (!on) return null;
  return (
    <div
      data-core-ux-banner
      role="status"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center"
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-b-xl bg-[var(--luxia-brand-primary,#2B1A4E)] px-3.5 py-1 text-[12px] text-white shadow-md">
        <span className="flex items-center gap-1.5 font-medium">
          <Eye className="size-3.5" aria-hidden />
          Simplified Core UX · preview
        </span>
        <button
          type="button"
          data-core-ux-show-original
          onClick={() => setCoreUxPreview(false)}
          className="rounded-md px-2 py-0.5 font-medium text-white/90 underline-offset-2 hover:bg-white/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          Show original
        </button>
      </div>
    </div>
  );
}
