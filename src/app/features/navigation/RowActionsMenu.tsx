/**
 * The sidebar's ⋯ menu for one resource row (Secondary Sidebar panels and the Primary Sidebar's Recent Activity),
 * and the rules for which actions a row offers. One menu, one rule set: a row offers only what this user may do
 * with that resource under the existing permission model, and Pin or Unpin by its current state.
 *
 * The trigger sits at the end of the row: hidden at rest on pointer devices (shown on hover, focus and while
 * open), always visible on touch (44 px). Items that open a dialog keep focus in the dialog when the menu closes.
 */
import { createContext, useContext, useRef } from "react";
import { MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/ui/dropdown-menu";
import type { SidebarWorkspace, WorkspaceChatKind } from "@/app/features/navigation/UnifiedSidebar";

/** True inside touch layouts (the phone drawer and its panels): the ⋯ stays visible with a 44 px target. */
export const RowTouchContext = createContext(false);

export type RowAction = { key: string; label: string; onSelect: () => void; destructive?: boolean; opensDialog?: boolean };
export type RowActions = { label: string; items: RowAction[] };

export function RowActionsMenu({ actions, groupClass = "group/prow", visible = false }: { actions: RowActions; groupClass?: string; /** The active row shows its ⋯ at rest (not only on hover or focus). */ visible?: boolean }) {
  const menuOpensDialog = useRef(false);
  const touch = useContext(RowTouchContext);
  const reveal = groupClass === "group/row"
    ? "group-hover/row:opacity-100 group-focus-within/row:opacity-100"
    : "group-hover/prow:opacity-100 group-focus-within/prow:opacity-100";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={actions.label}
          className={`absolute right-1 top-1/2 flex ${touch ? "h-11 w-11" : "h-7 w-7"} -translate-y-1/2 items-center justify-center rounded-[8px] ${visible || touch ? "opacity-100" : "opacity-0"} transition-opacity ${reveal} data-[state=open]:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:h-11 [@media(hover:none)]:w-11 [@media(hover:none)]:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#96dbfb]`}
          style={{ color: "rgba(255,255,255,0.85)" }}
          data-panel-row-actions=""
        >
          <MoreHorizontal size={16} strokeWidth={1.9} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="start" sideOffset={8} collisionPadding={8} className="min-w-[168px]" data-panel-row-menu=""
        onCloseAutoFocus={(event) => { if (menuOpensDialog.current) { event.preventDefault(); menuOpensDialog.current = false; } }}>
        {actions.items.map((item) => (
          <DropdownMenuItem key={item.key} variant={item.destructive ? "destructive" : undefined} onSelect={() => { menuOpensDialog.current = Boolean(item.opensDialog); item.onSelect(); }} data-panel-row-action={item.key}>
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Runs after the menu has closed (dialogs open cleanly, focus moves into them). */
const later = (fn: () => void) => () => window.setTimeout(fn, 0);

/** Chats (Project, Galaxy, Ask Luxia): Rename · Pin/Unpin · Delete. The Galaxy is never renamed or deleted here. */
export function conversationActions(workspace: SidebarWorkspace, item: { id: string; kind: WorkspaceChatKind; title: string; pinned: boolean }): RowActions {
  const ref = { id: item.id, kind: item.kind };
  return {
    label: `Actions for ${item.title}`,
    items: [
      ...(workspace.canRenameConversation(ref) ? [{ key: "rename", label: "Rename…", opensDialog: true, onSelect: later(() => workspace.onRenameConversation(ref)) }] : []),
      { key: item.pinned ? "unpin" : "pin", label: item.pinned ? "Unpin" : "Pin", onSelect: () => workspace.onTogglePinChat(ref) },
      ...(item.kind !== "galaxy" && workspace.canDeleteConversation(ref)
        ? [{ key: "delete", label: item.kind === "ask" ? "Delete conversation…" : "Delete chat…", destructive: true, opensDialog: true, onSelect: later(() => workspace.onDeleteConversation(ref)) }]
        : []),
    ],
  };
}

/** Projects: Rename (Owner/Manager) · Pin/Unpin · Archive (Owner/Manager) · Delete (Owner), by the user's Project role. */
export function projectRowActions(workspace: SidebarWorkspace, item: { id: string; label: string }): RowActions {
  const pinned = Boolean(workspace.pinnedProjectIds?.includes(item.id));
  const may = workspace.projectPermissions(item.id);
  return {
    label: `Actions for ${item.label}`,
    items: [
      ...(may.rename ? [{ key: "rename", label: "Rename…", opensDialog: true, onSelect: later(() => workspace.onRenameProject(item.id)) }] : []),
      { key: pinned ? "unpin" : "pin", label: pinned ? "Unpin" : "Pin", onSelect: () => workspace.onTogglePinProject(item.id) },
      ...(may.archive ? [{ key: "archive", label: "Archive…", opensDialog: true, onSelect: later(() => workspace.onArchiveProject(item.id)) }] : []),
      ...(may.delete ? [{ key: "delete", label: "Delete Project…", destructive: true, opensDialog: true, onSelect: later(() => workspace.onDeleteProject(item.id)) }] : []),
    ],
  };
}
