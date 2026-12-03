import { LuxiaVignette, type LuxiaVignetteKind } from "@/app/features/home/LuxiaVignette";
import { LuxiaToolsGalleryIcon } from "@/assets/icons";
import type { LuxiaToolId } from "./types";

/**
 * The one illustration per Tool, shared by the Tools page cards and the Home tool tiles: the
 * Writing Assistant's approved document-editing scene and VerifAI's verification scene (a document's
 * passages linked to checklist requirements with their outcomes). A new Tool registers its scene here.
 */
const TOOL_SCENES: Record<LuxiaToolId, LuxiaVignetteKind> = {
  "writing-assistant": "write",
  verifai: "verify",
};

export function ToolIllustration({ toolId, className = "" }: { toolId: LuxiaToolId; className?: string }) {
  const scene = TOOL_SCENES[toolId] as LuxiaVignetteKind | undefined;
  if (scene) return <LuxiaVignette kind={scene} className={className} />;
  // A tool without its own scene yet: a quiet panel with the generic Tools mark (no invented art).
  return (
    <span className={`flex items-center justify-center rounded-[10px] ${className}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)", aspectRatio: "4 / 3" }} aria-hidden data-tool-illustration="generic">
      <LuxiaToolsGalleryIcon size={28} color="currentColor" />
    </span>
  );
}
