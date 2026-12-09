import { useMemo, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { canActivateAt, getConceptCatalog, setConstellationGuidance, setConstellationToolActive } from "../conceptActions";
import { useToolsConcept } from "../conceptStore";

/**
 * Update the shared Constellation from a chat (Tools Concept Demo only; people who may configure the
 * Constellation). Three choices are kept apart: keep changes in this chat (Cancel), save a private
 * configuration (elsewhere), or update the shared Constellation here — after an impact preview and an
 * explicit confirmation. Only Tool activation and per-Tool guidance (concept state) are applied.
 * Shared instructions are never changed from here: they stay in Constellation Settings → Instruction.
 */
export function UpdateSharedConstellationDialog({ open, onClose, chatKey, constellationId, constellationLabel, onOpenInstructionSettings }: {
  open: boolean;
  onClose: () => void;
  chatKey: string;
  constellationId: string;
  constellationLabel: string;
  onOpenInstructionSettings?: () => void;
}) {
  const state = useToolsConcept();
  const [done, setDone] = useState(false);
  const preview = useMemo(() => {
    if (!state) return null;
    const catalog = getConceptCatalog();
    const chatTools = state.activation.chat[chatKey] ?? [];
    const already = new Set(state.activation.constellation[constellationId] ?? []);
    const guidance = state.chatToolGuidance[chatKey] ?? {};
    const rows = chatTools.map((toolId) => ({
      toolId,
      name: catalog.get(toolId)?.name ?? toolId,
      eligible: canActivateAt(toolId, "constellation"),
      alreadyOn: already.has(toolId),
      guidance: guidance[toolId]?.trim() ?? "",
    }));
    return {
      turnOn: rows.filter((row) => row.eligible && !row.alreadyOn),
      guidanceOnly: rows.filter((row) => row.eligible && row.alreadyOn && row.guidance),
      notEligible: rows.filter((row) => !row.eligible),
      instructions: state.chatInstructions[chatKey]?.trim() ?? "",
    };
  }, [state, chatKey, constellationId]);
  if (!preview) return null;
  const changes = preview.turnOn.length + preview.turnOn.filter((row) => row.guidance).length + preview.guidanceOnly.length;

  const apply = () => {
    preview.turnOn.forEach((row) => {
      setConstellationToolActive(constellationId, row.toolId, true);
      if (row.guidance) setConstellationGuidance(constellationId, row.toolId, row.guidance);
    });
    preview.guidanceOnly.forEach((row) => setConstellationGuidance(constellationId, row.toolId, row.guidance));
    setDone(true);
  };
  const close = () => { setDone(false); onClose(); };

  return (
    <LuxiaDialog
      open={open}
      onClose={close}
      title="Update the shared Constellation"
      footer={done ? (
        <Button type="button" variant="primary" onClick={close}>Done</Button>
      ) : (
        <>
          <Button type="button" variant="secondary" onClick={close}>Keep in this chat</Button>
          <Button type="button" variant="primary" disabled={changes === 0} onClick={apply} data-update-shared-confirm="">Update {constellationLabel}</Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4 py-4" data-update-shared-dialog="">
        {done ? (
          <p className="luxia-type-body-dense" role="status" style={{ color: "var(--luxia-text-primary)" }}>
            {constellationLabel} now has these Tools on in this concept demo (saved in this browser only). How changes reach people already chatting with it is an open engineering question.
          </p>
        ) : (
          <>
            <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }} data-proposal-label="">Proposed concept · not a confirmed product feature</p>
            <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
              This would change the shared Constellation for everyone who can use it. Nothing changes until you confirm.
            </p>
            <section>
              <h3 className="luxia-type-label-small" style={{ color: "var(--luxia-text-primary)" }}>Tools to turn on for {constellationLabel}</h3>
              {preview.turnOn.length ? (
                <ul className="mt-1.5 flex flex-col gap-1" data-update-shared-turn-on="">
                  {preview.turnOn.map((row) => (
                    <li key={row.toolId} className="luxia-type-body-dense" style={{ color: "var(--luxia-text-primary)" }}>
                      {row.name}{row.guidance ? <span style={{ color: "var(--luxia-text-secondary)" }}> · with guidance: “{row.guidance}”</span> : null}
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>None. The Tools of this chat are already on for the Constellation.</p>}
            </section>
            {preview.guidanceOnly.length ? (
              <section>
                <h3 className="luxia-type-label-small" style={{ color: "var(--luxia-text-primary)" }}>Guidance to update</h3>
                <ul className="mt-1.5 flex flex-col gap-1">
                  {preview.guidanceOnly.map((row) => <li key={row.toolId} className="luxia-type-body-dense">{row.name}: “{row.guidance}”</li>)}
                </ul>
              </section>
            ) : null}
            {preview.notEligible.length ? (
              <section>
                <h3 className="luxia-type-label-small" style={{ color: "var(--luxia-text-primary)" }}>Stay in this chat only</h3>
                <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                  {preview.notEligible.map((row) => row.name).join(", ")} can't be turned on for a Constellation.
                </p>
              </section>
            ) : null}
            <section>
              <h3 className="luxia-type-label-small" style={{ color: "var(--luxia-text-primary)" }}>Chat instructions</h3>
              <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                {preview.instructions
                  ? "Not copied. The Constellation's shared instructions are edited only in its settings."
                  : "This chat has no instructions."}
                {preview.instructions && onOpenInstructionSettings ? (
                  <> <button type="button" onClick={() => { close(); onOpenInstructionSettings(); }} className="underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ color: "var(--luxia-purple-60)" }}>Open Instruction settings</button></>
                ) : null}
              </p>
            </section>
          </>
        )}
      </div>
    </LuxiaDialog>
  );
}
