import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { AGENT_ACCENTS, AGENT_CHARACTERS, type AgentAccent, type AgentCharacter, type ConceptTemplate } from "../behaviour";
import { conceptCatalogList, conceptProjectRole, constellationsOfProject, isConceptToolUsable, saveAgent, templateTools, updateAgent } from "../conceptActions";
import { getConceptBehaviour } from "../demoMode";
import { useToolsConcept, type AgentToolRef, type ConceptContextRef, type PersonalAgent } from "../conceptStore";
import { AGENT_ACCENT_LABEL, AGENT_CHARACTER_LABEL, AgentArt, AgentAvatar } from "./AgentArt";

const FIELD = "w-full rounded-[8px] border px-3 py-2 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";
const FIELD_STYLE = { borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" } as const;

interface Draft {
  name: string;
  description: string;
  character: AgentCharacter;
  accent: AgentAccent;
  instructions: string;
  tools: AgentToolRef[];
  contextKey: string;
  createdFrom: PersonalAgent["createdFrom"];
}

const BLANK: Draft = { name: "", description: "", character: "orbit", accent: "violet", instructions: "", tools: [], contextKey: "", createdFrom: "ask-luxia" };

function contextKeyOf(ref?: ConceptContextRef): string {
  return ref ? `${ref.kind}:${ref.projectId}:${ref.id}` : "";
}

/**
 * Edit personal Agent (Tools Concept Demo only). Saves reusable settings only — identity, look,
 * instructions, Tools with per-Tool guidance and an optional authorised context — never a
 * conversation, result or credential. Home tile size and appearance are not here: they belong to
 * Customize Home. Templates are a future concept and preview before anything is saved; Tools the
 * Organization can't use yet stay off with the reason (never enabled silently).
 */
export function AgentDialog({
  open,
  onClose,
  userId,
  agent,
  projects,
  onSaved,
  prefill,
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  /** Editing this Agent; omitted → create (with optional template). */
  agent?: PersonalAgent | null;
  /** Projects this user is a member of (authorised context choices). */
  projects: ReadonlyArray<{ id: string; name: string }>;
  onSaved?: (agentId: string) => void;
  /** Save as agent from a chat: starting values (Tools, instructions, context), never the conversation. */
  prefill?: { name: string; tools: AgentToolRef[]; instructions: string; context?: ConceptContextRef; createdFrom: PersonalAgent["createdFrom"] };
}) {
  const state = useToolsConcept();
  const [draft, setDraft] = useState<Draft>(BLANK);
  const [templateId, setTemplateId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const templates = getConceptBehaviour().templates;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTemplateId("");
    setDraft(agent ? {
      name: agent.name,
      description: agent.description,
      character: agent.character,
      accent: agent.accent,
      instructions: agent.instructions,
      tools: agent.tools.map((entry) => ({ ...entry })),
      contextKey: contextKeyOf(agent.contextRef),
      createdFrom: agent.createdFrom,
    } : prefill ? {
      ...BLANK,
      name: prefill.name,
      instructions: prefill.instructions,
      tools: prefill.tools.map((entry) => ({ ...entry })),
      contextKey: contextKeyOf(prefill.context),
      createdFrom: prefill.createdFrom,
    } : BLANK);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset each time it opens
  }, [open, agent]);

  const contextOptions = useMemo(() => projects
    .filter((project) => conceptProjectRole(userId, project.id))
    .flatMap((project) => [
      { key: `galaxy:${project.id}:${project.id}`, ref: { projectId: project.id, kind: "galaxy" as const, id: project.id, label: `${project.name} Galaxy` }, group: project.name },
      ...constellationsOfProject(project.id).map((entry) => ({ key: `constellation:${project.id}:${entry.id}`, ref: { projectId: project.id, kind: "constellation" as const, id: entry.id, label: entry.name }, group: project.name })),
    ]), [projects, userId]);

  if (!state) return null;
  const chatTools = conceptCatalogList().filter((tool) => tool.supportedScopes.includes("chat") && tool.kind !== "background");
  const template = templates.find((entry) => entry.id === templateId) ?? null;
  const templateCheck = template ? templateTools(state, template) : [];

  const applyTemplate = (next: ConceptTemplate | null) => {
    setTemplateId(next?.id ?? "");
    if (!next) { setDraft(BLANK); return; }
    const checked = templateTools(state, next);
    setDraft({
      name: next.name,
      description: next.purpose,
      character: next.character,
      accent: next.accent,
      instructions: next.instructions,
      // Only Tools this Organization can use now; the others are listed but stay off.
      tools: checked.filter((entry) => entry.available).map(({ toolId, guidance }) => ({ toolId, guidance })),
      contextKey: "",
      createdFrom: "template",
    });
  };

  const toggleTool = (toolId: string, on: boolean) => setDraft((current) => ({
    ...current,
    tools: on ? [...current.tools.filter((entry) => entry.toolId !== toolId), { toolId, guidance: "" }] : current.tools.filter((entry) => entry.toolId !== toolId),
  }));

  const save = () => {
    const name = draft.name.trim();
    if (!name) { setError("Give your Agent a name."); return; }
    const contextRef = contextOptions.find((entry) => entry.key === draft.contextKey)?.ref;
    const value = {
      name,
      description: draft.description.trim(),
      character: draft.character,
      accent: draft.accent,
      instructions: draft.instructions.trim(),
      tools: draft.tools.filter((entry) => isConceptToolUsable(state, entry.toolId) || agent?.tools.some((existing) => existing.toolId === entry.toolId)),
      contextRef,
    };
    if (agent) {
      updateAgent(agent.id, userId, value);
      onSaved?.(agent.id);
    } else {
      const id = saveAgent({ ...value, ownerUserId: userId, createdFrom: draft.createdFrom, starters: [] });
      onSaved?.(id);
    }
    onClose();
  };

  return (
    <LuxiaDialog
      open={open}
      onClose={onClose}
      title={agent ? "Edit Agent" : prefill ? "Save as agent" : "New Agent"}
      footer={<>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="button" variant="primary" onClick={save} data-agent-save="">{agent ? "Save changes" : "Save Agent"}</Button>
      </>}
    >
      <div className="flex flex-col gap-5 py-4" data-agent-dialog={agent ? "edit" : "create"}>
        {!agent && !prefill && templates.length ? (
          <fieldset className="flex flex-col gap-2" data-agent-templates="">
            <legend className="mb-1 flex items-center gap-2 luxia-type-label-small">
              Start from
              <span className="rounded-full px-1.5 luxia-type-caption" style={{ background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}>Future concept</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => applyTemplate(null)} aria-pressed={!templateId}
                className="rounded-full border px-3 py-1.5 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                style={{ borderColor: !templateId ? "var(--luxia-purple-50)" : "var(--luxia-border-default)" }}>Blank</button>
              {templates.map((entry) => (
                <button key={entry.id} type="button" onClick={() => applyTemplate(entry)} aria-pressed={templateId === entry.id}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                  style={{ borderColor: templateId === entry.id ? "var(--luxia-purple-50)" : "var(--luxia-border-default)" }} data-agent-template={entry.id}>
                  <AgentAvatar character={entry.character} accent={entry.accent} size={18} />{entry.name}
                </button>
              ))}
            </div>
            {template ? (
              <div className="rounded-[12px] border p-3 luxia-type-caption" style={{ borderColor: "var(--luxia-border-default)", color: "var(--luxia-text-secondary)" }} data-agent-template-preview={template.id}>
                <p><strong style={{ color: "var(--luxia-text-primary)" }}>Purpose:</strong> {template.purpose}</p>
                <p><strong style={{ color: "var(--luxia-text-primary)" }}>Needs:</strong> {template.requiredContext}</p>
                <p><strong style={{ color: "var(--luxia-text-primary)" }}>Setup:</strong> {template.configuration}</p>
                <ul className="mt-1">
                  {templateCheck.map((entry) => {
                    const tool = conceptCatalogList().find((item) => item.id === entry.toolId);
                    return <li key={entry.toolId}>{entry.available ? "✓" : "–"} {tool?.name ?? entry.toolId}{entry.available ? "" : ` — ${entry.reason} Left off.`}</li>;
                  })}
                </ul>
                <p className="mt-1">Limitations: a template only fills this form. Nothing is saved until you choose Save Agent, and no Project is created.</p>
              </div>
            ) : null}
          </fieldset>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
          <div className="flex min-w-0 flex-col gap-3">
            <div>
              <label htmlFor="agent-name" className="mb-1 block luxia-type-label-small">Name</label>
              <input id="agent-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={FIELD} style={FIELD_STYLE} maxLength={60} aria-invalid={Boolean(error)} />
              {error ? <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-error, #b42318)" }} role="alert">{error}</p> : null}
            </div>
            <div>
              <label htmlFor="agent-description" className="mb-1 block luxia-type-label-small">Short description</label>
              <input id="agent-description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={FIELD} style={FIELD_STYLE} maxLength={120} />
            </div>
          </div>
          <div className="flex items-center justify-center rounded-[14px]" style={{ background: "var(--luxia-opacity-brand-secondary-08)" }} aria-label="Preview">
            <AgentArt character={draft.character} accent={draft.accent} kind="personal" satellites={Math.min(3, draft.tools.length)} className="h-[110px] w-auto" />
          </div>
        </div>

        <fieldset>
          <legend className="mb-1.5 luxia-type-label-small">Illustration</legend>
          <div className="flex flex-wrap gap-2">
            {AGENT_CHARACTERS.map((character) => (
              <button key={character} type="button" onClick={() => setDraft({ ...draft, character })} aria-pressed={draft.character === character} aria-label={AGENT_CHARACTER_LABEL[character]}
                className="flex size-12 items-center justify-center rounded-[12px] border outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                style={{ borderColor: draft.character === character ? "var(--luxia-purple-50)" : "var(--luxia-border-default)", background: draft.character === character ? "var(--luxia-opacity-brand-secondary-08)" : "var(--luxia-surface)" }}
                data-agent-character={character}>
                <AgentAvatar character={character} accent={draft.accent} size={30} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 luxia-type-label-small">Accent</legend>
          <div className="flex flex-wrap gap-2">
            {AGENT_ACCENTS.map((accent) => (
              <button key={accent} type="button" onClick={() => setDraft({ ...draft, accent })} aria-pressed={draft.accent === accent}
                className="inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 luxia-type-caption outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
                style={{ borderColor: draft.accent === accent ? "var(--luxia-purple-50)" : "var(--luxia-border-default)" }} data-agent-accent={accent}>
                <AgentAvatar character={draft.character} accent={accent} size={18} />
                {AGENT_ACCENT_LABEL[accent]}
                {draft.accent === accent ? <Check size={12} aria-hidden /> : null}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="agent-instructions" className="mb-1 block luxia-type-label-small">Instructions</label>
          <textarea id="agent-instructions" rows={3} value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} className={FIELD} style={FIELD_STYLE} />
        </div>

        <fieldset data-agent-tools="">
          <legend className="mb-1.5 luxia-type-label-small">Tools</legend>
          <ul className="flex flex-col gap-2">
            {chatTools.map((tool) => {
              const usable = isConceptToolUsable(state, tool.id);
              const selected = draft.tools.find((entry) => entry.toolId === tool.id);
              return (
                <li key={tool.id} className="rounded-[10px] border px-3 py-2" style={{ borderColor: "var(--luxia-border-default)", opacity: usable ? 1 : 0.65 }}>
                  <label className="flex items-center gap-2 luxia-type-body-dense">
                    <input type="checkbox" checked={Boolean(selected)} disabled={!usable} onChange={(e) => toggleTool(tool.id, e.target.checked)} data-agent-tool={tool.id} />
                    <span className="min-w-0 flex-1"><strong>{tool.name}</strong> <span style={{ color: "var(--luxia-text-muted)" }}>· {usable ? tool.summary : "Not available to your Organization yet"}</span></span>
                  </label>
                  {selected ? (
                    <input aria-label={`When to use ${tool.name}`} placeholder="When to use it (optional)" value={selected.guidance}
                      onChange={(e) => setDraft({ ...draft, tools: draft.tools.map((entry) => (entry.toolId === tool.id ? { ...entry, guidance: e.target.value } : entry)) })}
                      className={`${FIELD} mt-2`} style={FIELD_STYLE} data-agent-tool-guidance={tool.id} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div>
          <label htmlFor="agent-context" className="mb-1 block luxia-type-label-small">Context</label>
          <select id="agent-context" value={draft.contextKey} onChange={(e) => setDraft({ ...draft, contextKey: e.target.value })} className={FIELD} style={FIELD_STYLE} data-agent-context="">
            <option value="">None — starts in Ask Luxia</option>
            {contextOptions.map((entry) => <option key={entry.key} value={entry.key}>{entry.group} · {entry.ref.label}</option>)}
          </select>
          <p className="mt-1 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Only Projects you are a member of. Access is checked again each time you start a chat.</p>
        </div>

        <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>
          Saves settings only, never conversations or results. Tile size and look on Home are set in Customize Home. Concept demo: saved in this browser only.
        </p>
      </div>
    </LuxiaDialog>
  );
}
