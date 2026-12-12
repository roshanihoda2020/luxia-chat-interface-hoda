import { useState } from "react";
import { Share2, List, FileBarChart2, Trash2 } from "lucide-react";
import { LuxiaSettingsIcon } from "@/assets/icons";
import {
  LuxiaBreadcrumb,
  buildChatBreadcrumbItems,
  buildGalaxyBreadcrumbItems,
} from "@/app/components/LuxiaBreadcrumb";
import { LuxiaPageHeader, LuxiaPageHeaderShell, LUXIA_PAGE_HEADER_ACTION } from "@/app/components/LuxiaPageHeader";
import { LuxiaEntityOptionsMenu } from "@/app/components/LuxiaEntityOptionsMenu";
import { Button } from "@/app/components/ui/button";
import { LX } from "@/app/features/active-data-tables/tokens";
import type { Chat } from "./appSectionShared";
import {
  ShareDialog,
  ShareListDialog,
  GenerateReportDialog,
  DeleteChatDialog,
} from "./ChatDialogs";

export function PageHeader({
  chatLabel,
  chat,
  projectName,
  constellationLabel,
  constellationId,
  onNavigateHome,
  onOpenProject,
  onOpenConstellation,
  onRenameChat,
  onDeleteChat,
  onOpenGalaxySettings,
  onOpenConstellationSettings,
  tabs,
  leadingAction,
  leadingMenuItems = [],
  deleteLabel = "Delete Chat",
  settingsLabel,
  hideDelete = false,
  settingsInMenu = false,
}: {
  /** Phones: the Constellation Settings action lives in the ⋯ menu instead of its own row. */
  settingsInMenu?: boolean;
  /** Hide Delete when the existing delete rule does not allow it. */
  hideDelete?: boolean;
  /** Overrides the Settings button text (e.g. "View settings" for read-only roles). */
  settingsLabel?: string;
  /** Label of the delete action in the header menu. */
  deleteLabel?: string;
  chatLabel: string;
  chat: Chat;
  projectName: string;
  constellationLabel?: string;
  constellationId?: string;
  onNavigateHome: () => void;
  onOpenProject: (projectId: string) => void;
  onOpenConstellation?: (projectId: string, constellationId: string) => void;
  /** Returns an error message to show inline (invalid or duplicate name), else null. */
  onRenameChat: (name: string) => string | null | void;
  onDeleteChat: () => void;
  onOpenGalaxySettings?: () => void;
  onOpenConstellationSettings?: () => void;
  tabs?: React.ReactNode;
  /** Optional first header action (before Settings and ⋯), e.g. "Find chats". */
  leadingAction?: React.ReactNode;
  /** Optional extra first items in the ⋯ menu (used when the leading action moves there). */
  leadingMenuItems?: Array<{ id: string; label: string; icon: React.ReactNode; onSelect: () => void }>;
}) {
  const isGalaxy = chat.chatType === "galaxy";
  const isConstellation = chat.chatType === "constellation";
  const entityType = isGalaxy ? "Galaxy" : "Chat";
  const pageTypeLabel = isGalaxy ? "GALAXY" : "CHAT";
  const headerTitle = chatLabel;

  const crumbItems = isGalaxy
    ? buildGalaxyBreadcrumbItems({
      projectId: chat.projectId,
      projectName,
      galaxyId: chat.id,
      galaxyName: chatLabel,
    })
    : buildChatBreadcrumbItems({
      projectId: chat.projectId,
      projectName,
      constellationId: constellationId,
      constellationName: constellationLabel
        ?? (chat.constellationId ? "Constellation" : undefined),
      chatId: chat.id,
      chatLabel,
    });

  const [sharedUsers, setSharedUsers] = useState<string[]>([]);
  const [dialog, setDialog] = useState<"share" | "shareList" | "report" | "delete" | null>(null);

  const chatOptionsItems = [
    ...(settingsInMenu && isConstellation && onOpenConstellationSettings ? [{
      id: "settings",
      label: settingsLabel ?? "Constellation Settings",
      icon: <LuxiaSettingsIcon size={15} aria-hidden color="currentColor" />,
      onSelect: () => window.setTimeout(onOpenConstellationSettings, 0),
    }] : []),
    ...leadingMenuItems,
    {
      id: "share",
      label: "Share",
      icon: <Share2 size={15} strokeWidth={1.8} aria-hidden />,
      onSelect: () => setDialog("share"),
      separatorBefore: leadingMenuItems.length > 0,
    },
    {
      id: "share-list",
      label: "Share List",
      icon: <List size={15} strokeWidth={1.8} aria-hidden />,
      onSelect: () => setDialog("shareList"),
    },
    {
      id: "report",
      label: "Generate report",
      icon: <FileBarChart2 size={15} strokeWidth={1.8} aria-hidden />,
      onSelect: () => setDialog("report"),
    },
    ...(hideDelete ? [] : [{
      id: "delete",
      label: deleteLabel,
      icon: <Trash2 size={15} strokeWidth={1.8} aria-hidden />,
      onSelect: () => setDialog("delete"),
      destructive: true,
      separatorBefore: true,
    }]),

  ];

  return (
    <>
    <LuxiaPageHeaderShell
      trailing={tabs}
      style={isGalaxy ? {
        background: "#FAFAFC",
        borderBottom: "1px solid #E8EAF2",
      } : undefined}
    >
      <LuxiaPageHeader
        contentGap="none"
        pageTypeLabel={pageTypeLabel}
        title={headerTitle}
        titleStyle={{ color: LX.primary }}
        onRename={onRenameChat}
        renameLabel={`Rename ${headerTitle}`}
        primaryAction={leadingAction}
        breadcrumb={
          <LuxiaBreadcrumb
            items={crumbItems}
            tone="chat"
            handlers={{
              onHome: onNavigateHome,
              onProject: onOpenProject,
              onConstellation: onOpenConstellation,
            }}
          />
        }
        secondaryAction={
          isGalaxy && onOpenGalaxySettings ? (
            <Button
              type="button"
              {...LUXIA_PAGE_HEADER_ACTION.settings}
              onClick={onOpenGalaxySettings}
              aria-label={settingsLabel ? `${settingsLabel}: Galaxy` : "Galaxy Settings"}
            >
              <LuxiaSettingsIcon size={16} aria-hidden color="currentColor" />
              {settingsLabel ?? "Galaxy Settings"}
            </Button>
          ) : isConstellation && onOpenConstellationSettings && !settingsInMenu ? (
            <Button
              type="button"
              {...LUXIA_PAGE_HEADER_ACTION.settings}
              onClick={onOpenConstellationSettings}
              aria-label={settingsLabel ? `${settingsLabel}: Constellation` : "Constellation Settings"}
            >
              <LuxiaSettingsIcon size={16} aria-hidden color="currentColor" />
              {settingsLabel ?? "Constellation Settings"}
            </Button>
          ) : null
        }
        options={
          isGalaxy ? null : (
            <LuxiaEntityOptionsMenu
              entityType={entityType}
              entityLabel={chatLabel}
              ariaLabel="Chat options"
              triggerVariant={LUXIA_PAGE_HEADER_ACTION.menuTrigger}
              items={chatOptionsItems}
            />
          )
        }
      />
    </LuxiaPageHeaderShell>

      {!isGalaxy ? (
        <>
          <ShareDialog open={dialog === "share"} chatLabel={chatLabel} sharedUsers={sharedUsers} onClose={() => setDialog(null)} onShare={(ids) => setSharedUsers(ids)} />
          <ShareListDialog open={dialog === "shareList"} sharedUsers={sharedUsers} onClose={() => setDialog(null)} />
          <GenerateReportDialog open={dialog === "report"} onClose={() => setDialog(null)} />
          <DeleteChatDialog
            open={dialog === "delete"}
            entityName={chatLabel}
            entityType="Chat"
            onClose={() => setDialog(null)}
            onDelete={onDeleteChat}
          />
        </>
      ) : null}
    </>
  );
}
