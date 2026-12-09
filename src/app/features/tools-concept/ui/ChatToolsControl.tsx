import { Plus, Wrench, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { TOOL_KIND_LABEL, TOOL_SCOPE_LABEL, type EffectiveTool, type ToolCapability, type ToolContext, type ToolScope } from "@/app/features/tools/scope";
import { setChatToolActive } from "../conceptActions";
import { useChatToolOptions } from "../useChatToolOptions";
import { ToolGlyph } from "./ToolGlyph";

const SOURCE_TITLE: Record<Exclude<ToolScope, "chat">, string> = {
  constellation: "From this Constellation",
  project: "From this Project",
  organization: "From your Organization",
};

function Row({ tool, meta, action }: { tool: ToolCapability; meta: string; action?: React.ReactNode }) {
  return (
    <li className="flex min-w-0 items-center gap-2.5 rounded-[10px] px-2 py-1.5" data-chat-tool-row={tool.id}>
      <ToolGlyph tool={tool} size={26} />
      <span className="min-w-0 flex-1">
        <span className="block truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>{tool.name}</span>
        <span className="block truncate luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{meta}</span>
      </span>
      {action}
    </li>
  );
}

function Group({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="py-1.5">
      <p className="px-2 pb-1 luxia-type-caption font-bold uppercase tracking-[0.06em]" style={{ color: "var(--luxia-text-muted)" }}>{title}</p>
      {hint ? <p className="px-2 pb-1 luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>{hint}</p> : null}
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

/**
 * The one Tools control of a chat (concept): a compact button in the composer row that opens what
 * this conversation can use — Tools added to this chat (removable), Tools it inherits (read-only,
 * with their source), Tools that can be added to this chat only, and Tools that need setup.
 * Luxia uses them when relevant; "@" still names one explicitly.
 */
export function ChatToolsControl({ context, compact = false }: { context: ToolContext; compact?: boolean }) {
  const options = useChatToolOptions(context);
  const chatKey = context.chatKey;
  const chatTools = options.effective.filter((entry) => entry.source === "chat");
  const inherited = (["constellation", "project", "organization"] as const)
    .map((scope) => ({ scope, tools: options.effective.filter((entry) => entry.source === scope) }))
    .filter((group) => group.tools.length > 0);
  const count = options.effective.length;
  const meta = (entry: EffectiveTool) => `${entry.tool.kind ? TOOL_KIND_LABEL[entry.tool.kind] : "Tool"} · ${entry.tool.summary}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Tools in this chat: ${count}`}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 luxia-type-label-small outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
          style={{ borderColor: "var(--luxia-opacity-brand-secondary-24)", color: "var(--luxia-purple-70)", background: "var(--luxia-surface)" }}
          data-chat-tools-control=""
        >
          <Wrench size={15} aria-hidden />
          <span className={compact ? "max-[389px]:sr-only" : ""}>Tools</span>
          {count > 0 ? (
            <span className="min-w-5 rounded-full px-1.5 text-center luxia-type-caption font-semibold" style={{ background: "var(--luxia-opacity-brand-secondary-12)" }}>{count}</span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" side="top" sideOffset={8} collisionPadding={12} className="w-[min(22rem,calc(100vw-24px))] p-0" data-chat-tools-panel="">
        <div className="border-b px-3.5 py-2.5" style={{ borderColor: "var(--luxia-border-default)" }}>
          <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>Tools in this chat</p>
          <p className="luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>Luxia uses them when relevant. Type @ to name one. Concept demo.</p>
        </div>
        <div className="max-h-[min(60vh,420px)] overflow-y-auto px-1.5 pb-1.5">
          {chatTools.length ? (
            <Group title="Added to this chat">
              {chatTools.map((entry) => (
                <Row
                  key={entry.tool.id}
                  tool={entry.tool}
                  meta={meta(entry)}
                  action={chatKey ? (
                    <button type="button" onClick={() => setChatToolActive(chatKey, entry.tool.id, false)} aria-label={`Remove ${entry.tool.name} from this chat`} className="flex size-8 shrink-0 items-center justify-center rounded-full outline-none hover:bg-[var(--luxia-opacity-brand-primary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" data-chat-tool-remove={entry.tool.id}>
                      <X size={14} aria-hidden />
                    </button>
                  ) : null}
                />
              ))}
            </Group>
          ) : null}
          {inherited.map((group) => (
            <Group key={group.scope} title={SOURCE_TITLE[group.scope]} hint={group.scope === "organization" ? undefined : undefined}>
              {group.tools.map((entry) => <Row key={entry.tool.id} tool={entry.tool} meta={`${TOOL_SCOPE_LABEL[group.scope]} · can't be removed here`} />)}
            </Group>
          ))}
          {options.addable.length && chatKey ? (
            <Group title="Add to this chat only">
              {options.addable.map((tool) => (
                <Row
                  key={tool.id}
                  tool={tool}
                  meta={tool.summary}
                  action={(
                    <button type="button" onClick={() => setChatToolActive(chatKey, tool.id, true)} aria-label={`Add ${tool.name} to this chat`} className="flex size-8 shrink-0 items-center justify-center rounded-full border outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]" style={{ borderColor: "var(--luxia-opacity-brand-secondary-32)", color: "var(--luxia-purple-60)" }} data-chat-tool-add={tool.id}>
                      <Plus size={14} aria-hidden />
                    </button>
                  )}
                />
              ))}
            </Group>
          ) : null}
          {options.blocked.length ? (
            <Group title="Not available yet">
              {options.blocked.map((entry) => <Row key={entry.tool.id} tool={entry.tool} meta={entry.reason} />)}
            </Group>
          ) : null}
          {count === 0 && !options.addable.length ? (
            <p className="px-2 py-3 luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>No Tools in this chat yet.</p>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
