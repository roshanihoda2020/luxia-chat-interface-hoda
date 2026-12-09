import { Settings2, Users } from "lucide-react";
import { HT, HomeTileStatus, HomeTileSurface } from "@/app/features/home/homeBuilder/HomeTileSurface";
import { HomeTilePrimaryAction, HomeTileSmallAction } from "@/app/features/home/homeBuilder/homeTileVisuals";
import type { ResolvedAgent } from "../conceptActions";
import { REUSE_COPY } from "../copy";
import { AgentArt, AgentAvatar, AgentsClusterArt, type ArtStudy } from "./AgentArt";

/**
 * Chat shortcut Home Tiles (Tools Concept Demo only). Rendered by the real Home Builder, so size,
 * appearance, position, Undo and removal all come from Customize Home. A tile only references a saved
 * configuration or a Constellation; names and access are resolved at render time.
 *
 * Content is deliberately limited to identity, name, purpose, source and Start chat. Instructions
 * and Tool lists are configuration detail and live in the editor / Constellation Settings.
 */

const STATUS_COPY: Record<Exclude<ResolvedAgent["status"], "ready">, string> = {
  attention: "Needs attention",
  "no-access": "No access",
  archived: "Archived",
  deleted: "Deleted",
};

function sourceText(agent: ResolvedAgent) {
  return agent.kind === "personal" ? REUSE_COPY.sourcePersonal : REUSE_COPY.sourceConstellation(agent.sourceLabel);
}

function SourceLine({ agent }: { agent: ResolvedAgent }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 luxia-type-caption" style={{ color: HT.secondary }} data-shortcut-source="">
      {agent.kind === "constellation" ? <Users size={12} aria-hidden className="shrink-0" /> : null}
      <span className="truncate" title={sourceText(agent)}>{sourceText(agent)}</span>
    </span>
  );
}

const canStart = (agent: ResolvedAgent) => agent.status === "ready" || agent.status === "attention";

export function AgentHomeTile({
  agent,
  density,
  onStart,
  onManage,
  study,
}: {
  agent: ResolvedAgent;
  density: "small" | "medium" | "large";
  /** Illustration study (review screen only); omitted = the provisional default. */
  study?: ArtStudy;
  onStart: () => void;
  /** Edit configuration / Constellation settings (only for users who may). */
  onManage?: () => void;
}) {
  const ready = canStart(agent);
  const label = `${REUSE_COPY.chatShortcut}: ${agent.name}`;
  const status = agent.status !== "ready" ? <HomeTileStatus>{STATUS_COPY[agent.status]}</HomeTileStatus> : null;
  const manageLabel = agent.kind === "personal" ? REUSE_COPY.editConfiguration : "Constellation settings";
  const manage = onManage && agent.canManage ? (
    <button type="button" onClick={onManage} className="inline-flex size-8 shrink-0 items-center justify-center rounded-full outline-none hover:bg-[var(--home-tile-chip-bg)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
      aria-label={`${manageLabel}: ${agent.name}`} title={manageLabel} data-agent-tile-manage="">
      <Settings2 size={15} style={{ color: HT.icon }} aria-hidden />
    </button>
  ) : null;
  const startLabel = REUSE_COPY.startChatWith(agent.name);

  if (density === "small") {
    return (
      <HomeTileSurface density="small" label={label}>
        <div className="flex h-full min-w-0 items-center gap-3" data-agent-tile="small" data-agent-key={agent.key}>
          <AgentAvatar character={agent.character} accent={agent.accent} kind={agent.kind} seed={agent.key} study={study} size={52} />
          <span className="flex min-w-0 flex-1 flex-col justify-between gap-1 self-stretch">
            <span className="min-w-0">
              <span className="block truncate font-bold" style={{ color: HT.title, fontSize: 16, lineHeight: "22px" }} title={agent.name}>{agent.name}</span>
              <SourceLine agent={agent} />
            </span>
            {ready ? <HomeTileSmallAction label={REUSE_COPY.startChat} onClick={onStart} ariaLabel={startLabel} /> : <span className="luxia-type-caption" style={{ color: HT.muted }}>{agent.reason}</span>}
          </span>
        </div>
      </HomeTileSurface>
    );
  }

  return (
    <HomeTileSurface density={density} label={label}>
      <div className={`flex h-full min-h-0 min-w-0 overflow-hidden ${density === "large" ? "flex-row gap-5" : "flex-col gap-3"}`} data-agent-tile={density} data-agent-key={agent.key} data-agent-kind={agent.kind}>
        <div className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-[14px] ${density === "large" ? "w-[40%] self-stretch" : "h-[84px]"}`}
          style={{ background: HT.panel }} aria-hidden>
          <AgentArt character={agent.character} accent={agent.accent} kind={agent.kind} satellites={Math.min(3, agent.tools.length)} seed={agent.key} study={study} className={density === "large" ? "h-auto w-[92%] max-h-full" : "h-full w-auto"} />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-bold" style={{ color: HT.title, fontSize: density === "large" ? 22 : 18, lineHeight: density === "large" ? "28px" : "24px" }} title={agent.name}>{agent.name}</span>
              <SourceLine agent={agent} />
            </span>
            {status}
            {manage}
          </div>
          {agent.description ? <p className="line-clamp-2 luxia-type-body-dense" style={{ color: HT.secondary }} title={agent.description} data-shortcut-purpose="">{agent.description}</p> : null}
          <div className="mt-auto pt-1">
            {ready
              ? <HomeTilePrimaryAction label={REUSE_COPY.startChat} onClick={onStart} ariaLabel={startLabel} emphasis="primary" data="data-agent-start" />
              : <p className="luxia-type-caption" style={{ color: HT.muted }}>{agent.reason}</p>}
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}

export function AgentsCollectionHomeTile({
  agents,
  density,
  onStart,
  onViewAll,
  study,
}: {
  agents: readonly ResolvedAgent[];
  density: "medium" | "large" | "wide";
  study?: ArtStudy;
  onStart: (agent: ResolvedAgent) => void;
  onViewAll: () => void;
}) {
  const rows = density === "wide" ? 6 : 3;
  const shown = agents.slice(0, rows);
  const personal = agents.filter((agent) => agent.kind === "personal").length;
  return (
    <HomeTileSurface density={density === "wide" ? "large" : density} label={REUSE_COPY.chatShortcuts}>
      <div className={`flex h-full min-h-0 min-w-0 overflow-hidden ${density === "wide" ? "flex-row gap-5" : "flex-col gap-3"}`} data-agents-collection={density}>
        {density !== "medium" ? (
          <div className={`flex shrink-0 items-center gap-3 overflow-hidden rounded-[14px] px-3 py-2 ${density === "wide" ? "w-[30%] flex-col justify-center" : ""}`} style={{ background: HT.panel }}>
            <AgentsClusterArt className={`aspect-[140/104] shrink-0 ${density === "wide" ? "w-full max-w-[170px]" : "w-[104px]"}`} study={study} agents={shown.slice(0, 3).map((agent) => ({ character: agent.character, accent: agent.accent, kind: agent.kind, seed: agent.key }))} />
            <p className="mt-1 luxia-type-caption" style={{ color: HT.secondary }}>{personal} saved · {agents.length - personal} Constellation{agents.length - personal === 1 ? "" : "s"}</p>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          {shown.length === 0 ? (
            <p className="luxia-type-body-dense" style={{ color: HT.secondary }}>{REUSE_COPY.chatShortcutHint}</p>
          ) : (
            <ul className={`grid min-w-0 gap-0.5 ${density === "wide" ? "grid-cols-2" : ""}`}>
              {shown.map((agent) => (
                <li key={agent.key} className="flex min-w-0 items-center gap-2.5 rounded-[10px] px-1.5 py-1.5" data-agents-collection-row={agent.key}>
                  <AgentAvatar character={agent.character} accent={agent.accent} kind={agent.kind} seed={agent.key} study={study} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold luxia-type-body-dense" style={{ color: HT.title }} title={agent.name}>{agent.name}</span>
                    <SourceLine agent={agent} />
                  </span>
                  {canStart(agent) ? (
                    <button type="button" onClick={() => onStart(agent)} className="shrink-0 rounded-full border px-2.5 py-1 luxia-type-caption font-semibold outline-none hover:bg-[var(--home-tile-chip-bg)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                      style={{ borderColor: HT.chipBorder, color: HT.link }} aria-label={REUSE_COPY.startChatWith(agent.name)} data-agents-collection-start={agent.key}>
                      {REUSE_COPY.startChat}
                    </button>
                  ) : <HomeTileStatus>{STATUS_COPY[agent.status as Exclude<ResolvedAgent["status"], "ready">]}</HomeTileStatus>}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto pt-2">
            <HomeTileSmallAction label={REUSE_COPY.viewAll(agents.length)} onClick={onViewAll} ariaLabel={`${REUSE_COPY.chatShortcuts}: ${REUSE_COPY.viewAll(agents.length)}`} />
          </div>
        </div>
      </div>
    </HomeTileSurface>
  );
}
