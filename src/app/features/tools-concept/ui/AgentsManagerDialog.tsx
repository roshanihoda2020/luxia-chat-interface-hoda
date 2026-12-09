import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { deleteAgent, type ResolvedAgent } from "../conceptActions";
import { useToolsConcept, type PersonalAgent } from "../conceptStore";
import { AgentAvatar } from "./AgentArt";
import { AgentDialog } from "./AgentDialog";

/**
 * All Agents (Tools Concept Demo only): the Agents collection's destination. Personal Agents can be
 * edited and deleted here; shared Constellation Agents are configured in their Constellation.
 * Add to Home adds an Agent tile through the real Home Builder.
 */
export function AgentsManagerDialog({
  open,
  onOpenChange,
  userId,
  agents,
  projects,
  isOnHome,
  onAddToHome,
  onStart,
  onConfigureConstellation,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  agents: readonly ResolvedAgent[];
  projects: ReadonlyArray<{ id: string; name: string }>;
  isOnHome: (agent: ResolvedAgent) => boolean;
  onAddToHome: (agent: ResolvedAgent) => void;
  onStart: (agent: ResolvedAgent) => void;
  onConfigureConstellation: (agent: ResolvedAgent) => void;
}) {
  const state = useToolsConcept();
  const [editing, setEditing] = useState<PersonalAgent | null | "new">(null);
  const [confirmDelete, setConfirmDelete] = useState<ResolvedAgent | null>(null);
  if (!state) return null;
  const personal = agents.filter((agent) => agent.kind === "personal");
  const shared = agents.filter((agent) => agent.kind === "constellation");
  const personalRecord = (agent: ResolvedAgent) => agent.ref.kind === "personal" ? state.agents.find((entry) => entry.id === (agent.ref as { agentId: string }).agentId) ?? null : null;

  const row = (agent: ResolvedAgent) => (
    <li key={agent.key} className="flex min-w-0 flex-wrap items-center gap-3 rounded-[12px] border px-3 py-2.5" style={{ borderColor: "var(--luxia-border-default)" }} data-agents-manager-row={agent.key}>
      <AgentAvatar character={agent.character} accent={agent.accent} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block truncate luxia-type-body-dense-strong" title={agent.name}>{agent.name}</span>
        <span className="block truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }} title={agent.description}>
          {agent.kind === "personal" ? "Personal" : `Shared · ${agent.sourceLabel}`}{agent.tools.length ? ` · ${agent.tools.map((tool) => tool.name).join(", ")}` : ""}
        </span>
        {agent.status !== "ready" && agent.reason ? <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{agent.reason}</span> : null}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        {agent.kind === "personal" ? (
          <>
            <Button type="button" variant="ghost" size="compact" onClick={() => setEditing(personalRecord(agent))} data-agents-manager-edit={agent.key}>Edit</Button>
            <Button type="button" variant="ghost" size="compact" onClick={() => setConfirmDelete(agent)} data-agents-manager-delete={agent.key}>Delete</Button>
          </>
        ) : agent.canManage ? (
          <Button type="button" variant="ghost" size="compact" onClick={() => onConfigureConstellation(agent)}>Configure Constellation</Button>
        ) : null}
        <Button type="button" variant="outline" size="compact" disabled={isOnHome(agent)} onClick={() => onAddToHome(agent)} data-agents-manager-add-home={agent.key}>
          {isOnHome(agent) ? "On Home" : "Add to Home"}
        </Button>
        <Button type="button" variant="primary" size="compact" disabled={agent.status === "no-access" || agent.status === "archived" || agent.status === "deleted"} onClick={() => onStart(agent)} data-agents-manager-start={agent.key}>Start new chat</Button>
      </span>
    </li>
  );

  return (
    <>
      <LuxiaDialog
        open={open && editing === null && confirmDelete === null}
        onClose={() => onOpenChange(false)}
        title="Agents"
        footer={<>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
          <Button type="button" variant="primary" onClick={() => setEditing("new")} data-agents-manager-new=""><Plus size={15} aria-hidden /> New Agent</Button>
        </>}
      >
        <div className="flex flex-col gap-4 py-4" data-agents-manager="">
          <section aria-labelledby="agents-personal">
            <h3 id="agents-personal" className="mb-2 luxia-type-label-small">Your Agents</h3>
            {personal.length ? <ul className="flex flex-col gap-2">{personal.map(row)}</ul> : <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>None yet. Create one, or save a chat as an Agent.</p>}
          </section>
          <section aria-labelledby="agents-shared">
            <h3 id="agents-shared" className="mb-2 flex items-center gap-1.5 luxia-type-label-small"><Users size={14} aria-hidden /> Shared Constellation Agents</h3>
            {shared.length ? <ul className="flex flex-col gap-2">{shared.map(row)}</ul> : <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>No shared Agents in your Projects.</p>}
          </section>
          <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Concept demo: Agents are saved in this browser only.</p>
        </div>
      </LuxiaDialog>

      <AgentDialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        userId={userId}
        agent={editing === "new" ? null : editing}
        projects={projects}
      />

      <LuxiaDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete Agent?"
        role="alertdialog"
        size="compact"
        footer={<>
          <Button type="button" variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
          <Button type="button" variant="destructive" data-agents-manager-delete-confirm="" onClick={() => {
            if (confirmDelete?.ref.kind === "personal") deleteAgent(confirmDelete.ref.agentId, userId);
            setConfirmDelete(null);
          }}>Delete Agent</Button>
        </>}
      >
        <p className="py-4 luxia-type-body-dense">
          {confirmDelete?.name} will be removed. Its Home tiles show it as deleted until you remove them. Chats you already had are kept.
        </p>
      </LuxiaDialog>
    </>
  );
}
