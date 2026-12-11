import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronRight, Plus, SquarePen, WandSparkles } from "lucide-react";
import { LuxiaChatIcon, LuxiaGalaxyIcon, LuxiaProjectsIcon } from "@/assets/icons";

/**
 * Simplified Core UX · workspace sidebar (preview variants c and e). Projects with their
 * conversations, and one list of recent conversations of every navigable type, inside the existing
 * left navigation. Sidebar finds and opens; Chat Tabs switch between open conversations.
 */
export type WorkspaceChatKind = "ask" | "galaxy" | "constellation";

export interface SidebarWorkspace {
  projects: {
    id: string;
    name: string;
    chats: { id: string; title: string; kind: Exclude<WorkspaceChatKind, "ask">; started: boolean }[];
  }[];
  recent: { key: string; id: string; title: string; kind: WorkspaceChatKind; projectName?: string }[];
  activeProjectId: string | null;
  activeChatId: string | null;
  activeAskId: string | null;
  canCreateProject: boolean;
  onOpenProject: (projectId: string) => void;
  onOpenChat: (chatId: string) => void;
  onOpenAsk: (conversationId: string) => void;
  onNewProject: () => void;
  onAllProjects: () => void;
  onNewChat: () => void;
  onAllChats: () => void;
}

const PROJECT_LIMIT = 6;
const PROJECT_CHAT_LIMIT = 5;
const RECENT_LIMIT = 8;
const STORAGE = "luxia-sidebar-workspace:v1:";

function useStoredToggle(key: string, initial: boolean): [boolean, (next: boolean) => void] {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE + key);
      return saved === null ? initial : saved === "1";
    } catch {
      return initial;
    }
  });
  return [value, (next) => {
    setValue(next);
    try { window.localStorage.setItem(STORAGE + key, next ? "1" : "0"); } catch { /* prototype only */ }
  }];
}

const ROW = "flex w-full min-w-0 items-center rounded-[10px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]";
const hover = {
  onMouseEnter: (event: React.MouseEvent<HTMLElement>) => { if (!event.currentTarget.dataset.active) event.currentTarget.style.background = "rgba(255,255,255,0.06)"; },
  onMouseLeave: (event: React.MouseEvent<HTMLElement>) => { if (!event.currentTarget.dataset.active) event.currentTarget.style.background = "transparent"; },
};

function KindIcon({ kind, active }: { kind: WorkspaceChatKind; active?: boolean }) {
  const color = active ? "white" : "rgba(255,255,255,0.5)";
  if (kind === "ask") return <WandSparkles size={14} strokeWidth={1.8} color={color} aria-hidden />;
  if (kind === "galaxy") return <LuxiaGalaxyIcon size={14} color={color} />;
  return <LuxiaChatIcon size={14} color={color} />;
}

function SectionHeader({ label, open, onToggle, controls, action }: { label: string; open: boolean; onToggle: () => void; controls: string; action?: ReactNode }) {
  return (
    <div className="mt-3 flex items-center gap-1 pl-3.5 pr-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={controls}
        className="flex min-w-0 flex-1 items-center gap-1 rounded-[6px] py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
      >
        <span className="luxia-type-overline-form truncate" style={{ color: "rgba(255,255,255,0.5)" }}>{label}</span>
        <ChevronRight size={12} aria-hidden style={{ color: "rgba(255,255,255,0.4)", transform: open ? "rotate(90deg)" : "none", transition: "transform 160ms ease" }} />
      </button>
      {action}
    </div>
  );
}

function ChatRow({ title, kind, active, muted, meta, indent, onOpen }: { title: string; kind: WorkspaceChatKind; active: boolean; muted?: boolean; meta?: string; indent?: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={active ? "page" : undefined}
      aria-label={meta ? `${title}, ${meta === "Ask Luxia" ? "Ask Luxia" : `in ${meta}`}` : title}
      data-active={active ? "" : undefined}
      title={meta ? `${title} · ${meta}` : title}
      className={`${ROW} h-[32px] gap-2.5 ${indent ? "pl-9 pr-3" : "pl-3.5 pr-3"}`}
      style={{ background: active ? "rgba(255,255,255,0.12)" : "transparent" }}
      {...hover}
    >
      <span className="flex-shrink-0"><KindIcon kind={kind} active={active} /></span>
      <span className="min-w-0 flex-1 truncate luxia-type-body-dense" style={{ color: active ? "white" : muted ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.72)" }}>{title}</span>
      {meta ? <span aria-hidden className="max-w-[40%] flex-shrink-0 truncate luxia-type-caption" style={{ color: "rgba(255,255,255,0.6)" }}>{meta}</span> : null}
    </button>
  );
}

export function WorkspaceNav({ workspace, collapsed, onNavigate }: { workspace: SidebarWorkspace; collapsed: boolean; onNavigate?: () => void }) {
  const id = useId();
  const [projectsOpen, setProjectsOpen] = useStoredToggle("projects", true);
  const [recentOpenGlobal, setRecentOpenGlobal] = useStoredToggle("recent", true);
  // Inside a Project its own chats are already in the tree: Recent chats starts collapsed there.
  const [recentOpenInProject, setRecentOpenInProject] = useState(false);
  const recentOpen = workspace.activeProjectId ? recentOpenInProject : recentOpenGlobal;
  const setRecentOpen = workspace.activeProjectId ? setRecentOpenInProject : setRecentOpenGlobal;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(workspace.activeProjectId ? [workspace.activeProjectId] : []));
  // Opening a Project expands its row (the list order never changes while navigating).
  useEffect(() => {
    const projectId = workspace.activeProjectId;
    if (projectId) setExpanded((current) => (current.has(projectId) ? current : new Set([...current, projectId])));
  }, [workspace.activeProjectId]);
  const [moreProjects, setMoreProjects] = useState(false);
  const go = (run: () => void) => () => { run(); onNavigate?.(); };
  const toggleProject = (projectId: string) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(projectId)) next.delete(projectId); else next.add(projectId);
    return next;
  });

  if (collapsed) {
    // Narrow rail: the same three entry points as icons (tooltips via aria-label / title).
    const railButton = (label: string, icon: ReactNode, run: () => void, guide: string) => (
      <button type="button" onClick={go(run)} aria-label={label} title={label} data-guide={guide} className={`${ROW} h-[40px] justify-center`} {...hover}>
        {icon}
      </button>
    );
    return (
      <div className="mt-2 space-y-px" data-core-ux-workspace-nav="rail">
        {railButton("New chat", <SquarePen size={16} color="rgba(255,255,255,0.6)" aria-hidden />, workspace.onNewChat, "sidebar-new-chat")}
        {railButton("Projects", <LuxiaProjectsIcon size={16} color="rgba(255,255,255,0.55)" />, workspace.onAllProjects, "sidebar-projects")}
        {railButton("Recent chats", <LuxiaChatIcon size={16} color="rgba(255,255,255,0.55)" />, workspace.onAllChats, "sidebar-chats")}
      </div>
    );
  }

  // A stable order; the open Project is always among the rows shown.
  const ordered = workspace.projects;
  const firstRows = ordered.slice(0, PROJECT_LIMIT);
  const activeRow = ordered.find((project) => project.id === workspace.activeProjectId);
  const shownProjects = moreProjects ? ordered : activeRow && !firstRows.includes(activeRow) ? [...firstRows, activeRow] : firstRows;
  const recent = workspace.recent.slice(0, RECENT_LIMIT);

  return (
    <div className="mt-2" data-core-ux-workspace-nav="">
      <button
        type="button"
        onClick={go(workspace.onNewChat)}
        className={`${ROW} h-[40px] gap-3 px-3.5`}
        data-guide="sidebar-new-chat"
        {...hover}
      >
        <SquarePen size={16} color="rgba(255,255,255,0.7)" aria-hidden />
        <span className="flex-1 truncate luxia-type-nav-sidebar" style={{ color: "rgba(255,255,255,0.85)" }}>New chat</span>
      </button>

      <section aria-label="Projects" data-guide="sidebar-projects">
        <SectionHeader
          label="Projects"
          open={projectsOpen}
          onToggle={() => setProjectsOpen(!projectsOpen)}
          controls={`${id}-projects`}
          action={workspace.canCreateProject ? (
            <button
              type="button"
              onClick={go(workspace.onNewProject)}
              aria-label="New Project"
              title="New Project"
              className="inline-flex size-6 items-center justify-center rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
              style={{ color: "rgba(255,255,255,0.55)" }}
              data-sidebar-new-project=""
              {...hover}
            >
              <Plus size={14} aria-hidden />
            </button>
          ) : null}
        />
        {/* Always rendered (hidden when closed) so aria-controls points at a real element. */}
        <div id={`${id}-projects`} className="space-y-px" hidden={!projectsOpen}>
            {shownProjects.length === 0 ? (
              <p className="px-3.5 py-1.5 luxia-type-caption" style={{ color: "rgba(255,255,255,0.62)" }}>
                {workspace.canCreateProject ? "No Projects yet. Projects hold your knowledge and their chats." : "No Projects yet. You will see them here once you are invited."}
              </p>
            ) : null}
            {shownProjects.map((project) => {
              const open = expanded.has(project.id);
              const active = project.id === workspace.activeProjectId;
              const listId = `${id}-p-${project.id}`;
              // Chats created with the Project but never used are not listed as conversations here.
              const chats = project.chats.filter((chat) => chat.started);
              return (
                <div key={project.id} data-guide-project-id={project.id}>
                  <div className="flex min-w-0 items-center rounded-[10px]" style={{ background: active && !workspace.activeChatId ? "rgba(255,255,255,0.12)" : "transparent" }}>
                    <button
                      type="button"
                      onClick={() => toggleProject(project.id)}
                      aria-expanded={open}
                      aria-controls={listId}
                      aria-label={`${open ? "Hide" : "Show"} conversations in ${project.name}`}
                      title={`${open ? "Hide" : "Show"} conversations`}
                      className="ml-1 inline-flex size-7 flex-shrink-0 items-center justify-center rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(150,219,251,0.45)]"
                      {...hover}
                    >
                      <ChevronRight size={13} aria-hidden style={{ color: "rgba(255,255,255,0.45)", transform: open ? "rotate(90deg)" : "none", transition: "transform 160ms ease" }} />
                    </button>
                    <button
                      type="button"
                      onClick={go(() => workspace.onOpenProject(project.id))}
                      data-active={active ? "" : undefined}
                      title={`Open ${project.name}`}
                      className={`${ROW} h-[34px] gap-2 pr-3`}
                    >
                      <LuxiaProjectsIcon size={14} color={active ? "white" : "rgba(255,255,255,0.5)"} />
                      <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: active ? "white" : "rgba(255,255,255,0.78)" }}>{project.name}</span>
                    </button>
                  </div>
                  <div id={listId} className="space-y-px" hidden={!open}>
                      {chats.length === 0 ? (
                        <p className="py-1 pl-9 pr-3 luxia-type-caption" style={{ color: "rgba(255,255,255,0.62)" }}>No conversations started yet</p>
                      ) : null}
                      {chats.slice(0, PROJECT_CHAT_LIMIT).map((chat) => (
                        <ChatRow
                          key={chat.id}
                          title={chat.title}
                          kind={chat.kind}
                          active={chat.id === workspace.activeChatId}
                          muted={!chat.started}
                          indent
                          onOpen={go(() => workspace.onOpenChat(chat.id))}
                        />
                      ))}
                      {chats.length > PROJECT_CHAT_LIMIT ? (
                        <button type="button" onClick={go(() => workspace.onOpenProject(project.id))} className={`${ROW} h-[28px] pl-9 pr-3 luxia-type-caption`} style={{ color: "rgba(255,255,255,0.5)" }} {...hover}>
                          {`All ${chats.length} conversations in this Project`}
                        </button>
                      ) : null}
                    </div>
                </div>
              );
            })}
            {ordered.length > PROJECT_LIMIT && !moreProjects ? (
              <button type="button" onClick={() => setMoreProjects(true)} className={`${ROW} h-[28px] px-3.5 luxia-type-caption`} style={{ color: "rgba(255,255,255,0.62)" }} {...hover}>
                {`Show ${ordered.length - PROJECT_LIMIT} more`}
              </button>
            ) : null}
            {workspace.projects.length > 0 ? (
              <button type="button" onClick={go(workspace.onAllProjects)} className={`${ROW} h-[28px] px-3.5 luxia-type-caption`} style={{ color: "rgba(255,255,255,0.62)" }} data-sidebar-all-projects="" {...hover}>
                All Projects
              </button>
            ) : null}
        </div>
      </section>

      <section aria-label="Recent chats" data-guide="sidebar-chats">
        <SectionHeader label="Recent chats" open={recentOpen} onToggle={() => setRecentOpen(!recentOpen)} controls={`${id}-recent`} />
        <div id={`${id}-recent`} className="space-y-px" hidden={!recentOpen}>
            {recent.length === 0 ? (
              <p className="px-3.5 py-1.5 luxia-type-caption" style={{ color: "rgba(255,255,255,0.62)" }}>Ask Luxia chats and Project chats appear here.</p>
            ) : null}
            {recent.map((item) => (
              <ChatRow
                key={item.key}
                title={item.title}
                kind={item.kind}
                active={item.kind === "ask" ? item.id === workspace.activeAskId : item.id === workspace.activeChatId}
                meta={item.kind === "ask" ? "Ask Luxia" : item.projectName}
                onOpen={go(() => (item.kind === "ask" ? workspace.onOpenAsk(item.id) : workspace.onOpenChat(item.id)))}
              />
            ))}
            {workspace.recent.length > 0 ? (
              <button type="button" onClick={go(workspace.onAllChats)} className={`${ROW} h-[28px] px-3.5 luxia-type-caption`} style={{ color: "rgba(255,255,255,0.62)" }} data-sidebar-all-chats="" {...hover}>
                All conversations
              </button>
            ) : null}
        </div>
      </section>
    </div>
  );
}
