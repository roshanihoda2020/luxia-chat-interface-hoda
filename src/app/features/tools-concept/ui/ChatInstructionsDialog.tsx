import { useEffect, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { setChatInstructions } from "../conceptActions";
import { getConceptState } from "../conceptStore";

/** Chat instructions (Tools Concept Demo only): guidance for this chat only, never the shared Constellation. */
export function ChatInstructionsDialog({ open, onClose, chatKey }: { open: boolean; onClose: () => void; chatKey: string }) {
  const [value, setValue] = useState("");
  useEffect(() => {
    if (open) setValue(getConceptState()?.chatInstructions[chatKey] ?? "");
  }, [open, chatKey]);
  return (
    <LuxiaDialog
      open={open}
      onClose={onClose}
      title="Chat instructions"
      footer={<>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="button" variant="primary" onClick={() => { setChatInstructions(chatKey, value.trim()); onClose(); }} data-chat-instructions-save="">Save</Button>
      </>}
    >
      <div className="flex flex-col gap-2 py-4" data-chat-instructions-dialog="">
        <label htmlFor="chat-instructions" className="luxia-type-label-small">How Luxia should work in this chat</label>
        <textarea id="chat-instructions" rows={4} value={value} onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-[8px] border px-3 py-2 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
          style={{ borderColor: "var(--luxia-border-default)" }} placeholder="For example: answer in short bullet points and always cite the year." />
        <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Applies to this chat only. The Constellation's own instructions are unchanged. Concept demo.</p>
      </div>
    </LuxiaDialog>
  );
}
