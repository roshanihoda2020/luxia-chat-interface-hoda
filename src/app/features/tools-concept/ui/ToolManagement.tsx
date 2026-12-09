import { useEffect, useState, type ReactNode } from "react";
import { NotebookPen } from "lucide-react";
import type { ToolCapability, ToolScope } from "@/app/features/tools/scope";
import { AVAILABILITY_LABEL, conceptAvailability, type ConceptAvailability } from "../conceptActions";
import type { ToolsConceptState } from "../conceptStore";
import { ToolGlyph } from "./ToolGlyph";

/**
 * Shared building blocks for every Tool management surface (Tools Concept Demo only): one
 * availability vocabulary, one row anatomy, one guidance field. Organization Settings, Galaxy
 * Settings, Constellation Settings, the Catalog and the Capsule all use these, and all open the one
 * ToolDetailDrawer.
 */

export const ACTIVATION_PLACE: Record<ToolScope, string> = {
  organization: "Organization Settings → Tools (Organization Admins)",
  project: "Galaxy Settings → Helios & Tools, in each Project",
  constellation: "Constellation Settings → Tools, on each Constellation",
  chat: "In a conversation, from Tools below the message bar",
};

const TONE: Record<ConceptAvailability, { background: string; color: string }> = {
  available: { background: "var(--luxia-success-10, #ecfdf5)", color: "var(--luxia-success-70, #047857)" },
  "not-added": { background: "var(--luxia-neutral-100)", color: "var(--luxia-text-secondary)" },
  requested: { background: "var(--luxia-warning-10, #fffbeb)", color: "var(--luxia-warning-90, #92400e)" },
  "needs-setup": { background: "var(--luxia-warning-10, #fffbeb)", color: "var(--luxia-warning-90, #92400e)" },
  "setup-requested": { background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-70)" },
  restricted: { background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-70)" },
};

export function AvailabilityBadge({ state, tool, label }: { state: ToolsConceptState; tool: ToolCapability; label?: string }) {
  const availability = conceptAvailability(state, tool);
  return (
    <span className="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 luxia-type-caption" style={TONE[availability]} data-tool-availability={availability}>
      {label ?? AVAILABILITY_LABEL[availability]}
    </span>
  );
}

/** One Tool row: glyph, name (opens details), one line of context, trailing controls. */
export function ToolManagementRow({
  tool,
  line,
  badge,
  onDetails,
  children,
  below,
  muted = false,
  data,
}: {
  tool: ToolCapability;
  line?: ReactNode;
  badge?: ReactNode;
  onDetails?: () => void;
  children?: ReactNode;
  below?: ReactNode;
  muted?: boolean;
  data?: Record<string, string>;
}) {
  return (
    <li className="flex min-w-0 flex-col gap-2 px-4 py-3" {...data}>
      <div className="flex min-w-0 items-center gap-3">
        <span style={{ opacity: muted ? 0.55 : 1 }}><ToolGlyph tool={tool} size={32} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            {onDetails ? (
              <button type="button" onClick={onDetails} className="min-w-0 truncate text-left luxia-type-body-dense-strong outline-none hover:underline focus-visible:underline" style={{ color: muted ? "var(--luxia-text-muted)" : "var(--luxia-text-primary)" }}
                aria-label={`${tool.name}: details`} data-tool-details={tool.id}>
                {tool.name}
              </button>
            ) : <span className="min-w-0 truncate luxia-type-body-dense-strong">{tool.name}</span>}
            {badge}
          </span>
          {line ? <span className="block luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{line}</span> : null}
        </span>
        {children ? <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">{children}</span> : null}
      </div>
      {below}
    </li>
  );
}

export function ToolGroup({ title, hint, children, empty, data }: { title: string; hint?: ReactNode; children: ReactNode[]; empty?: string; data?: string }) {
  if (children.length === 0 && !empty) return null;
  return (
    <section className="min-w-0 rounded-[12px] border" style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} data-tool-group={data ?? title}>
      <header className="border-b px-4 py-2.5" style={{ borderColor: "var(--luxia-border-default)" }}>
        <h4 className="luxia-type-label-small" style={{ color: "var(--luxia-text-secondary)" }}>{title}{children.length ? <span className="ml-1.5 tabular-nums" style={{ color: "var(--luxia-text-muted)" }}>{children.length}</span> : null}</h4>
        {hint ? <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{hint}</p> : null}
      </header>
      {children.length === 0
        ? <p className="px-4 py-3 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{empty}</p>
        : <ul className="divide-y divide-[var(--luxia-border-default)]">{children}</ul>}
    </section>
  );
}

/** "When to use it here" guidance for one Tool; saved on blur. Read-only for people who can't manage. */
export function ToolGuidanceField({ toolName, value, onSave, readOnly, placeholder }: { toolName: string; value: string; onSave: (text: string) => void; readOnly: boolean; placeholder: string }) {
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(Boolean(value));
  useEffect(() => setDraft(value), [value]);
  if (readOnly) {
    return value ? <p className="ml-11 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}><NotebookPen size={12} aria-hidden className="mr-1 inline" />{value}</p> : null;
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="ml-11 inline-flex w-fit items-center gap-1 luxia-type-caption outline-none hover:underline focus-visible:underline" style={{ color: "var(--luxia-text-link, var(--luxia-purple-60))" }} data-tool-guidance-add={toolName}>
        <NotebookPen size={12} aria-hidden /> Add guidance
      </button>
    );
  }
  return (
    <label className="ml-11 flex flex-col gap-1">
      <span className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>When to use {toolName} here <span style={{ color: "var(--luxia-text-muted)" }}>(optional)</span></span>
      <textarea
        rows={2}
        value={draft}
        maxLength={300}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => { if (draft.trim() !== value) onSave(draft.trim()); }}
        className="w-full rounded-[8px] border px-2.5 py-1.5 luxia-type-body-dense outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
        style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }}
        data-tool-guidance={toolName}
      />
    </label>
  );
}
