import type { ReactNode } from "react";
import { ENABLE_CONNECTED_WORKSPACE_TABS } from "./connectedWorkspaceTabs";

/**
 * DESIGN EXPERIMENT (connected workspace tabs): one column owns the tab strip and the conversation
 * workspace, so both share exactly the same left and right edges and the Inspector (a sibling) can
 * never sit under a tab. With the experiment off it renders its children unchanged (original layout;
 * the tab strip then stays in the page header).
 */
export function ConnectedWorkspaceColumn({ tabBar, marginLeft, children }: {
  tabBar: ReactNode;
  marginLeft: string;
  children: ReactNode;
}) {
  if (!ENABLE_CONNECTED_WORKSPACE_TABS) return <>{children}</>;
  return (
    <div className="lx-cws-col flex min-h-0 min-w-0 flex-1 flex-col" style={{ marginLeft }} data-chat-workspace-column="">
      {tabBar}
      {children}
    </div>
  );
}
