import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";

/**
 * Ask Luxia: icon-only delete controls. Subtle red at rest (3.4:1 on the surface), a stronger red
 * with a very light red background on hover and keyboard focus.
 */
export const LUXIA_AI_DELETE_ICON_TONE =
  "text-[var(--luxia-error)] hover:bg-[var(--luxia-opacity-error-08)] hover:text-[var(--luxia-error-70)] focus-visible:bg-[var(--luxia-opacity-error-08)] focus-visible:text-[var(--luxia-error-70)]";

/**
 * Rename an Ask Luxia conversation from Home: same title, field and limits as the workspace's
 * rename dialog (the workspace keeps its own copy untouched). The caller applies the store rename.
 */
export function LuxiaAiRenameDialog({ open, value, onChange, onCancel, onConfirm, title = "Rename conversation", error, autoFocus = false }: {
  /** The sidebar rename puts the caret in the field at once (Home keeps its existing behaviour). */
  autoFocus?: boolean;
  /** The same dialog renames other resources from the sidebar ("Rename Project", "Rename chat"). */
  title?: string;
  /** A rule the new name breaks (e.g. a duplicate chat name), shown under the field. */
  error?: string | null;
  open: boolean;
  value: string;
  onChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <LuxiaDialog
      open={open}
      onClose={onCancel}
      size="compact"
      title={title}
      footer={<>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="button" variant="primary" onClick={onConfirm} disabled={!value.trim()} data-luxia-ai-rename-confirm="">Rename</Button>
      </>}
    >
      <label className="block py-4">
        <span className="mb-1.5 block luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>Name</span>
        <input
          value={value}
          maxLength={120}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); onConfirm(); } }}
          className="h-10 w-full rounded-[10px] border px-3 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
          style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-primary)" }}
          data-luxia-ai-rename-input=""
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
        />
        {error ? <span role="alert" className="mt-1.5 block luxia-type-caption" style={{ color: "var(--luxia-error-70, #B42318)" }}>{error}</span> : null}
      </label>
    </LuxiaDialog>
  );
}

/**
 * The one confirmation for deleting Ask Luxia conversations (workspace and Home). `count` (Home bulk
 * delete) asks once for several. Cancel comes first, so it is the button that gets focus when the
 * dialog opens: Enter on open never deletes; Tab to Delete, then Enter or Space confirms; Escape cancels.
 */
export function LuxiaAiDeleteDialog({ conversation, count, onCancel, onConfirm }: {
  conversation: { title: string } | null;
  /** Bulk: how many conversations will be deleted (shown in the title). */
  count?: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const bulk = typeof count === "number";
  return (
    <LuxiaDialog
      open={bulk ? count > 0 : Boolean(conversation)}
      onClose={onCancel}
      size="compact"
      role="alertdialog"
      title={bulk ? `Delete ${count} ${count === 1 ? "conversation" : "conversations"}?` : "Delete this conversation?"}
      footer={<>
        <Button type="button" variant="secondary" onClick={onCancel} data-luxia-ai-delete-cancel="">Cancel</Button>
        <Button type="button" variant="destructive" onClick={onConfirm} data-luxia-ai-delete-confirm="">Delete</Button>
      </>}
    >
      <p className="py-4 luxia-type-body-small" style={{ color: "var(--luxia-text-secondary)" }}>
        {bulk
          ? <>The selected Ask Luxia conversations will be removed. This action can&rsquo;t be undone.</>
          : <>&ldquo;{conversation?.title}&rdquo; will be removed from your Ask Luxia conversations. This can&rsquo;t be undone.</>}
      </p>
    </LuxiaDialog>
  );
}
