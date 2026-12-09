import { useState } from "react";
import { Check, House } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LUXIA_PAGE_HEADER_ACTION } from "@/app/components/LuxiaPageHeader";
import { luxiaToast } from "@/app/features/shared/luxiaToast";
import { addShortcutToConceptHome, isShortcutOnConceptHome } from "../conceptHome";
import { REUSE_COPY } from "../copy";

/**
 * "Add to Home" for a Constellation (Tools Concept Demo only). A Constellation is already reusable:
 * this only adds a Home shortcut that starts a fresh chat with it. No copy, no new entity.
 * Arranging and styling the shortcut stays in Customize Home. Writes the concept Home layout only.
 */
export function useConstellationHomeShortcut(userId: string, projectId: string, constellationId: string) {
  const ref = { kind: "constellation" as const, projectId, constellationId };
  const [onHome, setOnHome] = useState(() => isShortcutOnConceptHome(userId, ref));
  const add = () => {
    if (onHome) return;
    const added = addShortcutToConceptHome(userId, ref);
    setOnHome(true);
    if (added) luxiaToast.success({ title: "Added to Home", description: "Arrange or restyle it in Customize Home." });
  };
  return { onHome, add };
}

export function ConstellationAddToHomeButton({ userId, projectId, constellationId }: { userId: string; projectId: string; constellationId: string }) {
  const { onHome, add } = useConstellationHomeShortcut(userId, projectId, constellationId);
  return (
    <Button type="button" {...LUXIA_PAGE_HEADER_ACTION.secondary} onClick={add} disabled={onHome} data-constellation-add-home={onHome ? "on-home" : "add"}>
      {onHome ? <Check size={15} aria-hidden /> : <House size={15} aria-hidden />}
      {onHome ? REUSE_COPY.onHome : REUSE_COPY.addToHome}
    </Button>
  );
}
