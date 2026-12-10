import {
  LuxiaChatIcon,
  LuxiaConstellationIcon,
  LuxiaDashboardIcon,
  LuxiaDatasourceIcon,
  LuxiaGalaxyIcon,
  LuxiaVirtualAssistantIcon,
  LuxiaArrowRightIcon,
} from "@/assets/icons";
import { Users } from "lucide-react";
import type { ProjectActivityItem, ProjectActivityType } from "./types";

function activityIcon(type: ProjectActivityType) {
  switch (type) {
    case "chat":
      return <LuxiaChatIcon size={17} aria-hidden color="var(--luxia-purple-50)" />;
    case "constellation":
      return <LuxiaConstellationIcon size={17} aria-hidden color="var(--luxia-purple-50)" />;
    case "source":
      return <LuxiaDatasourceIcon size={17} aria-hidden color="var(--luxia-blue-60)" />;
    case "dashboard":
    case "output":
      return <LuxiaDashboardIcon size={17} aria-hidden color="var(--luxia-blue-70)" />;
    case "virtual-assistant":
    case "widget":
      return <LuxiaVirtualAssistantIcon size={17} aria-hidden color="var(--luxia-blue-70)" />;
    case "instruction":
      return <LuxiaGalaxyIcon size={17} aria-hidden color="var(--luxia-purple-50)" />;
    case "member":
      return <Users size={17} strokeWidth={1.75} aria-hidden color="var(--luxia-neutral-500, #64748B)" />;
    default:
      return <LuxiaGalaxyIcon size={17} aria-hidden color="var(--luxia-purple-50)" />;
  }
}

function activityIconShell(type: ProjectActivityType) {
  const bg =
    type === "source" || type === "dashboard" || type === "output" || type === "widget" || type === "virtual-assistant"
      ? "var(--luxia-blue-10)"
      : type === "member"
        ? "var(--luxia-neutral-100, #F1F5F9)"
        : "var(--luxia-opacity-brand-primary-08)";

  return (
    <span
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]"
      style={{ background: bg }}
      aria-hidden
    >
      {activityIcon(type)}
    </span>
  );
}

function ActivityRow({
  item,
  canNavigate,
  onOpenActivity,
  showChevron = true,
}: {
  item: ProjectActivityItem;
  canNavigate: boolean;
  onOpenActivity: (item: ProjectActivityItem) => void;
  showChevron?: boolean;
}) {
  const content = (
    <>
      {activityIconShell(item.type)}
      <span className="min-w-0 flex-1">
        <span
          className="block luxia-type-body-dense-strong"
          style={{ color: "var(--luxia-text-primary)" }}
        >
          {item.primary}
        </span>
        {item.secondary ? (
          <span
            className="mt-0.5 block luxia-type-caption"
            style={{ color: "var(--luxia-neutral-600, #475569)" }}
          >
            {item.secondary}
          </span>
        ) : null}
      </span>
      <span
        className={
          showChevron && canNavigate
            ? "flex w-[6.75rem] shrink-0 items-center justify-end gap-1.5 self-center"
            : "w-[5.5rem] shrink-0 text-right"
        }
      >
        <span
          className="luxia-type-caption tabular-nums"
          style={{ color: "var(--luxia-neutral-500, #64748B)" }}
        >
          {item.timestamp}
        </span>
        {showChevron && canNavigate ? (
          <LuxiaArrowRightIcon
            size={14}
            aria-hidden
            color="var(--luxia-neutral-500, #64748B)"
            className="opacity-70 transition-opacity group-hover:opacity-100"
          />
        ) : null}
      </span>
    </>
  );

  if (!canNavigate) {
    return (
      <div className="flex w-full min-w-0 items-center gap-2.5 px-0.5 py-2">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpenActivity(item)}
      aria-label={`Open ${item.primary}`}
      className="group flex w-full min-w-0 items-center gap-2.5 px-0.5 py-2 text-left outline-none transition-colors hover:bg-[var(--luxia-opacity-brand-primary-04)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
    >
      {content}
    </button>
  );
}

export { ActivityRow };
