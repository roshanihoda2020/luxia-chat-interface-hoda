/**
 * [connected-tabs experiment · final polish] Informational hover / focus preview for a chat tab.
 *
 * Built on the same Radix Tooltip primitive as the Luxia tooltip (components/ui/tooltip), with a light
 * elevated surface instead of the dark tooltip: no arrow, no interactive content. Rendered in a portal
 * (never clipped by the tab strip) with collision padding so it stays inside the viewport.
 *
 * Opens after ~500ms hover or on keyboard focus; closes on pointer leave, blur, click (selection) and
 * Escape. Moving between tabs within 300ms reuses the open state (no flicker). `suppressed` hides it,
 * e.g. while the strip is scrolling or the tab is being renamed.
 */
import type { ReactNode } from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";

export const CHAT_TAB_PREVIEW_DELAY = 500;

export type ChatTabPreviewDetails = {
  /** Full saved conversation name. */
  name: string;
  /** "Database Chat", "PDF Chat", "CSV Chat" or "Galaxy Chat". */
  kind: string;
  project: string | null;
  /** Only for Constellation chats (never shown for Galaxy). */
  constellation: string | null;
};

/** Wrap the tab strip once so neighbouring tabs share the hover delay (no flicker between tabs). */
export function ChatTabPreviewProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={CHAT_TAB_PREVIEW_DELAY} skipDelayDuration={300}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

export function ChatTabPreview({ details, suppressed, children }: {
  details: ChatTabPreviewDetails;
  suppressed?: boolean;
  /** The tab's select button (the trigger; receives the tooltip's aria-describedby). */
  children: ReactNode;
}) {
  return (
    <TooltipPrimitive.Root disableHoverableContent /* informational only: closes as soon as the pointer leaves the tab */>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          data-chat-tab-preview=""
          data-suppressed={suppressed ? "" : undefined}
          className="z-50 w-max max-w-[min(280px,calc(100vw-24px))] rounded-[var(--luxia-radius-8)] border px-3 py-2.5 animate-in fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none"
          style={{
            background: "var(--luxia-surface-floating, #ffffff)",
            borderColor: "var(--luxia-border-default)",
            boxShadow: "var(--luxia-shadow-md)",
            color: "var(--luxia-text-primary)",
            // Hidden (not force-closed) while suppressed: forcing `open` would leave the shared provider
            // in its skip-delay state, so later previews would appear without the hover delay.
            visibility: suppressed ? "hidden" : undefined,
          }}
        >
          <p className="luxia-type-body-dense-strong break-words" data-chat-tab-preview-name="">{details.name}</p>
          <p className="luxia-type-caption mt-0.5" style={{ color: "var(--luxia-text-secondary)" }} data-chat-tab-preview-kind="">{details.kind}</p>
          {details.project || details.constellation ? (
            <dl className="mt-2 grid gap-0.5 border-t pt-2 luxia-type-caption" style={{ borderColor: "var(--luxia-border-default)" }}>
              {details.project ? (
                <div className="flex gap-1.5"><dt style={{ color: "var(--luxia-text-secondary)" }}>Project</dt><dd className="min-w-0 truncate" data-chat-tab-preview-project="">{details.project}</dd></div>
              ) : null}
              {details.constellation ? (
                <div className="flex gap-1.5"><dt style={{ color: "var(--luxia-text-secondary)" }}>Constellation</dt><dd className="min-w-0 truncate" data-chat-tab-preview-constellation="">{details.constellation}</dd></div>
              ) : null}
            </dl>
          ) : null}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
