import type { ReactNode } from "react";
import { LuxiaArrowRightIcon } from "@/assets/icons";
import { Button } from "@/app/components/ui/button";

export function ProjectModuleEmptyState({
  title,
  description,
  action,
  compact = false,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "flex flex-col items-start gap-0.5 py-1" : "flex flex-1 flex-col items-start justify-center gap-2 py-4"}>
      <p className="luxia-type-body-dense-strong" style={{ color: "var(--luxia-text-primary)" }}>
        {title}
      </p>
      <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-muted)", maxWidth: compact ? undefined : 320 }}>
        {description}
      </p>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function ProjectOutlineButton({
  label,
  onClick,
  ariaLabel,
}: {
  label: string;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  if (!onClick) {
    return (
      <span
        className="luxia-button luxia-button--secondary luxia-button--compact pointer-events-none select-none"
        aria-hidden={false}
      >
        {label}
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="compact"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
    >
      {label}
    </Button>
  );
}

export function ProjectPreviewRow({
  icon,
  title,
  meta,
  onClick,
  ariaLabel,
  iconColor = "var(--luxia-purple-60)",
  actions,
  showChevron = true,
}: {
  icon: ReactNode;
  title: string;
  meta?: ReactNode;
  onClick?: () => void;
  ariaLabel: string;
  iconColor?: string;
  actions?: ReactNode;
  showChevron?: boolean;
}) {
  const interactive = Boolean(onClick);
  const rowClass =
    "group flex w-full min-w-0 items-center gap-3 rounded-[10px] px-2 py-2.5 text-left outline-none transition-colors";

  const identity = (
    <>
      <span className="inline-flex shrink-0" style={{ color: iconColor }} aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block truncate luxia-type-body-dense-strong"
          style={{ color: "var(--luxia-text-primary)" }}
        >
          {title}
        </span>
        {meta ? (
          <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            {meta}
          </span>
        ) : null}
      </span>
    </>
  );

  const chevron = showChevron ? (
    <LuxiaArrowRightIcon
      size={14}
      aria-hidden
      color="var(--luxia-text-muted)"
      className="opacity-70 transition-opacity group-hover:opacity-100"
    />
  ) : null;

  if (!interactive && !actions) {
    return <div className={rowClass}>{identity}</div>;
  }

  if (actions) {
    return (
      <div
        className={`${rowClass} hover:bg-[var(--luxia-opacity-brand-primary-04)]`}
      >
        {interactive ? (
          <button
            type="button"
            onClick={onClick}
            aria-label={ariaLabel}
            className="-mx-1 flex min-w-0 flex-1 items-center gap-3 rounded-[8px] px-1 py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
          >
            {identity}
            {chevron}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{identity}</div>
        )}
        <div
          className="flex shrink-0 items-center gap-1"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {actions}
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${rowClass} hover:bg-[var(--luxia-opacity-brand-primary-04)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]`}
    >
      {identity}
      {chevron}
    </button>
  );
}

export function ProjectMetaText({ children }: { children: ReactNode }) {
  return (
    <span className="luxia-type-caption" style={{ color: "var(--luxia-neutral-600, #475569)" }}>
      {children}
    </span>
  );
}
