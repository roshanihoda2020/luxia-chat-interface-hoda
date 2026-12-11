import type { ReactNode } from "react";
import { ChevronRight, Database, FileSpreadsheet, FileText, Plus, Sheet } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { LuxiaArrowRightIcon } from "@/assets/icons";
import type { ProjectDashboardOutputType } from "@/app/features/project-overview/types";
import { DashboardOutputPreviewGraphic, outputTypeLabel } from "@/app/features/project-overview/DashboardOutputPreviews";
import { HT, useHomeTileSurface } from "./HomeTileSurface";
import { knowledgeKindOf, monogramOf, type HomeKnowledgeKind } from "./homeTileIdentity";

export { knowledgeKindOf, monogramOf };
export type { HomeKnowledgeKind };

/**
 * Home Tile visual primitives. A small shared vocabulary — identity marks,
 * one real-data distribution bar, output thumbnails and the inline open cue —
 * that the category tiles compose differently. Every colour comes from the
 * surface tokens (--home-tile-*, homeTileSurfaces.css), so each primitive
 * works on Featured, Soft and Default. Nothing here invents data.
 */

export const HOME_TILE_FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]";

/**
 * The one title scale for every tile family. Equivalent elements use the same step at the same tile
 * size, whatever the family (Chat, Project, Dashboard, Vidget, Galaxy, Tool, Constellation, Data Source):
 * - hero: the entity of a Large / Two-thirds Individual tile, and a one-item spotlight in a Two-thirds
 *   or Full width collection;
 * - lg: the entity of a Medium Individual tile, every collection lead card, a Large spotlight;
 * - md: the entity of a Small Individual tile, a Small collection's single card, and collection cards
 *   (stacked, tall, grid and compact cards);
 * - sm: list rows, including the compact rows of a Small collection.
 * A long name wraps to two lines (line-clamp-2, full text on hover) and the card's composition gives
 * way (illustration size, spacing) before the name ever steps down.
 */
export const HOME_TILE_TITLE_SCALE = {
  hero: { fontSize: 28, lineHeight: "34px", letterSpacing: "-0.02em" },
  lg: { fontSize: 20, lineHeight: "26px", letterSpacing: "-0.005em" },
  md: { fontSize: 17, lineHeight: "22px", letterSpacing: "-0.005em" },
  sm: { fontSize: 14, lineHeight: "19px", letterSpacing: "-0.005em" },
} as const;
export type HomeTileTitleStep = keyof typeof HOME_TILE_TITLE_SCALE;

/** Inline style for a tile title at a scale step (primary text colour; long words wrap). */
export function homeTileTitleStyle(step: HomeTileTitleStep) {
  return { ...HOME_TILE_TITLE_SCALE[step], color: HT.text, overflowWrap: "anywhere" as const };
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

// Identity marks

/** Square identity mark for a Project (its monogram). */
export function Monogram({ name, size = 32, className = "" }: { name: string; size?: number; className?: string }) {
  const mark = monogramOf(name);
  return (
    <span
      aria-hidden
      className={`luxia-home-monogram inline-flex shrink-0 items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        fontSize: size >= 40 ? 14 : size >= 28 ? 12 : 10,
        letterSpacing: mark.length > 2 ? "-0.02em" : "0.02em",
      }}
    >
      {mark}
    </span>
  );
}

export function KnowledgeIcon({ kind, size }: { kind: HomeKnowledgeKind; size: number }) {
  const props = { size, strokeWidth: 1.9, "aria-hidden": true } as const;
  if (kind === "pdf" || kind === "file") return <FileText {...props} />;
  if (kind === "csv") return <Sheet {...props} />;
  if (kind === "sheet") return <FileSpreadsheet {...props} />;
  return <Database {...props} />;
}

/** Rounded identity chip holding one icon (knowledge type, tool, item kind). */
export function GlyphChip({
  children,
  size = 32,
  tone = "default",
  className = "",
  title,
}: {
  children: ReactNode;
  size?: number;
  /** "strong" uses the surface's emphasised glyph colours (lead items, single-item tiles). */
  tone?: "default" | "strong";
  className?: string;
  title?: string;
}) {
  return (
    <span
      aria-hidden={title ? undefined : true}
      title={title}
      className={`luxia-home-glyph inline-flex shrink-0 items-center justify-center ${className}`}
      data-tone={tone}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
    >
      {children}
    </span>
  );
}

export function KnowledgeGlyph({ kind, size = 28, tone }: { kind: HomeKnowledgeKind; size?: number; tone?: "default" | "strong" }) {
  return (
    <GlyphChip size={size} tone={tone}>
      <KnowledgeIcon kind={kind} size={Math.round(size * 0.5)} />
    </GlyphChip>
  );
}

/**
 * Overlapping knowledge glyphs (e.g. the types of a Galaxy's Constellations),
 * one per item up to `max`, then "+N". Purely descriptive; the label carries
 * the same information for screen readers.
 */
export function KnowledgeStack({
  kinds,
  total,
  max = 3,
  size = 22,
  label,
  showMore = true,
}: {
  kinds: readonly HomeKnowledgeKind[];
  total: number;
  max?: number;
  size?: number;
  label: string;
  /** False when the caller already writes the total out. */
  showMore?: boolean;
}) {
  const shown = kinds.slice(0, max);
  const more = Math.max(0, total - shown.length);
  if (total === 0) return null;
  return (
    <span className="inline-flex shrink-0 items-center" role="img" aria-label={label} title={label}>
      {shown.map((kind, index) => (
        <span key={index} className="luxia-home-stack-item" style={{ marginLeft: index === 0 ? 0 : 3 }}>
          <KnowledgeGlyph kind={kind} size={size} />
        </span>
      ))}
      {more > 0 && showMore ? (
        <span className="ml-1.5 luxia-type-meta tabular-nums" style={{ color: HT.secondary }}>{`+${more}`}</span>
      ) : null}
    </span>
  );
}

// Numbers and distributions

/** A real count set as a quiet display figure with its label (never on its own as a tile's only content). */
export function TileStat({ value, label, size = "md" }: { value: number; label: string; size?: "sm" | "md" }) {
  return (
    <p className="flex min-w-0 items-baseline gap-1.5">
      <span className={`luxia-home-stat ${size === "sm" ? "luxia-home-stat-sm" : ""}`}>{value}</span>
      <span className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }}>{label}</span>
    </p>
  );
}

export interface MixSegment {
  key: string;
  label: string;
  count: number;
}

/**
 * How a real total splits by type (e.g. 10 Database · 9 PDF · 7 CSV).
 * Every segment is also written out with its count, so colour is never the
 * only cue. Only for distributions that help (not decoration).
 */
export function TypeMixBar({
  segments,
  label,
  legend = "full",
}: {
  segments: readonly MixSegment[];
  label: string;
  legend?: "full" | "none";
}) {
  const visible = segments.filter((segment) => segment.count > 0);
  const total = visible.reduce((sum, segment) => sum + segment.count, 0);
  if (total === 0) return null;
  const description = visible.map((segment) => `${segment.count} ${segment.label}`).join(" · ");
  return (
    <div className="min-w-0" role="img" aria-label={`${label}: ${description}`}>
      <div className="flex h-1.5 w-full min-w-0 gap-[3px] overflow-hidden rounded-full" aria-hidden>
        {visible.map((segment, index) => (
          <span
            key={segment.key}
            className="h-full rounded-full"
            style={{ flexGrow: segment.count, flexBasis: 0, background: `var(--home-tile-mix-${(index % 3) + 1})` }}
          />
        ))}
      </div>
      {legend === "full" ? (
        <ul className="mt-1.5 flex min-w-0 flex-wrap gap-x-3 gap-y-0.5" aria-hidden>
          {visible.map((segment, index) => (
            <li key={segment.key} className="inline-flex items-center gap-1.5 luxia-type-meta" style={{ color: HT.secondary }}>
              <span className="size-2 shrink-0 rounded-[3px]" style={{ background: `var(--home-tile-mix-${(index % 3) + 1})` }} />
              <span className="font-semibold tabular-nums" style={{ color: HT.text }}>{segment.count}</span>
              <span>{segment.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

// Saved outputs

/**
 * The existing symbolic output picture, sized for tiles. It shows the output's
 * type only — outputs carry no values, so it is never presented as data.
 */
export function OutputThumb({ type, height = 56, className = "" }: { type: ProjectDashboardOutputType; height?: number; className?: string }) {
  return (
    <span className={`luxia-home-output-thumb block min-w-0 ${className}`} style={{ ["--thumb-h" as string]: `${height}px` }} title={`${outputTypeLabel(type)} output`}>
      <DashboardOutputPreviewGraphic variant={type} />
    </span>
  );
}

// Actions

/** Inline text action ("View all", "Open") — the one link style every tile uses. */
export function OpenCue({
  label,
  onClick,
  ariaLabel,
  className = "",
}: {
  label: string;
  onClick: () => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`group/cue relative z-[1] inline-flex shrink-0 items-center gap-1 rounded-[6px] px-1 luxia-type-label-small hover:underline ${HOME_TILE_FOCUS_RING} ${className}`}
      style={{ color: HT.link }}
    >
      {label}
      <LuxiaArrowRightIcon size={12} color="currentColor" aria-hidden className="transition-transform duration-150 group-hover/cue:translate-x-0.5" />
    </button>
  );
}

/**
 * Optional internal creation action of a tile ("New Project", "Add Constellation", "New Chat",
 * "Create Vidget"), for tiles that stand for a family the page can create in. Tiles without it are
 * unchanged. Hierarchy, set by the tile from its own state:
 * - no items: it is the empty state's action (the primary way forward, beside the illustration);
 * - one or more items: a compact secondary action in the tile's own action area (the count line,
 *   beside "View all"), so it adds no height and never competes with Open / Continue.
 * Only pass it where the user may create that resource in that context. `data` marks it for
 * guidance (e.g. "data-core-ux-add-constellation") in every state.
 */
export interface HomeTileCreate {
  label: string;
  onClick: () => void;
  ariaLabel?: string;
  data?: string;
  /**
   * "primary": with no items, the empty state's action is the page's one primary next step (Luxia's
   * primary button); otherwise it keeps the quiet outlined form. The compact form is unchanged.
   */
  emphasis?: "primary";
}

/** The compact form of a tile's creation action: the tile link style with a leading plus. */
export function HomeTileCreateAction({ create, className = "" }: { create: HomeTileCreate; className?: string }) {
  return (
    <button
      type="button"
      onClick={create.onClick}
      aria-label={create.ariaLabel}
      className={`relative z-[1] inline-flex shrink-0 items-center gap-1 rounded-[6px] px-1 luxia-type-label-small hover:underline ${HOME_TILE_FOCUS_RING} ${className}`}
      style={{ color: HT.link }}
      data-home-tile-create=""
      {...(create.data ? { [create.data]: "" } : {})}
    >
      <Plus size={13} strokeWidth={2.2} aria-hidden />
      {create.label}
    </button>
  );
}

/** A tile's action area: the creation action (if any) before "View all" (if any). */
export function HomeTileActions({ create, children }: { create?: HomeTileCreate; children?: ReactNode }) {
  if (!create) return <>{children}</>;
  return (
    <span className="flex shrink-0 items-center gap-2">
      <HomeTileCreateAction create={create} />
      {children}
    </span>
  );
}

/**
 * A collection's own action (never an item's): "View all conversations", "View all projects", … or, where the
 * items live in several Projects and no cross-Project page exists, an honest "Browse Projects".
 * Shown whenever the collection has items, whatever their number (a one-item collection is still a
 * collection). `shortLabel` for Small tiles.
 */
export interface HomeTileViewAll {
  label: string;
  shortLabel?: string;
  ariaLabel?: string;
  onClick: () => void;
}

/** Under a trimmed list: how many items are not shown. */
export function MoreRow({
  hidden,
  text,
  className = "pt-1.5",
}: {
  hidden: number;
  text?: string;
  className?: string;
}) {
  if (hidden <= 0) return null;
  return (
    <div className={`mt-auto flex min-w-0 items-center justify-between gap-2 ${className}`} data-home-tile-more="">
      <span className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }}>{text ?? `+${hidden} more`}</span>
    </div>
  );
}

/**
 * The one "open" action of a Small tile ("Continue chat", "Open project", "Open Galaxy"): the
 * default button type (13/18 semibold), link-coloured, and a chevron, at the foot of the card.
 * - Without `onClick` it is the visible label of the card's stretched title link (decorative).
 * - With `onClick` it is a real button; `stretched` makes it cover the whole card (the card's only
 *   link), with the card's focus ring shown via `data-home-entity-link`.
 */
export function HomeTileSmallAction({ label, onClick, ariaLabel, stretched = false }: {
  label: string;
  onClick?: () => void;
  ariaLabel?: string;
  stretched?: boolean;
}) {
  const inner = (
    <>
      <span className="min-w-0 truncate">{label}</span>
      <ChevronRight size={16} strokeWidth={2} aria-hidden className="shrink-0 transition-transform duration-150 group-hover/tile:translate-x-0.5" />
    </>
  );
  const className = "flex w-full min-w-0 items-center justify-between gap-2 text-left luxia-type-button-default";
  const style = { color: HT.link };
  if (!onClick) {
    return <span aria-hidden className={`pointer-events-none ${className}`} style={style} data-home-small-action="">{inner}</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${className} rounded-[6px] ${stretched ? "outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']" : HOME_TILE_FOCUS_RING}`}
      style={style}
      data-home-small-action=""
      data-home-entity-link={stretched ? "" : undefined}
    >
      {inner}
    </button>
  );
}

/** Decorative arrow for whole-card links (Small item tiles). */
export function CardArrow() {
  return (
    <span
      aria-hidden
      className="luxia-home-card-arrow inline-flex size-6 shrink-0 items-center justify-center rounded-full transition-transform duration-150 group-hover/tile:translate-x-0.5"
    >
      <LuxiaArrowRightIcon size={12} color="currentColor" />
    </span>
  );
}

/** A collection's first line: what it is and how it's ordered, with its optional "View all", clear of the corner. */
export function TileSummaryRow({
  summary,
  clearance,
  action,
  create,
}: {
  summary: string;
  /** HOME_TILE_CORNER_CLEARANCE value for the tile's density. */
  clearance: string;
  action?: { label: string; ariaLabel?: string; onClick: () => void };
  /** Optional internal creation action (see HomeTileCreate). */
  create?: HomeTileCreate;
}) {
  return (
    <div className={`flex min-w-0 items-center justify-between gap-3 ${clearance}`}>
      <p className="min-w-0 truncate luxia-type-meta" style={{ color: HT.secondary }} title={summary}>{summary}</p>
      <HomeTileActions create={create}>
        {action ? <OpenCue label={action.label} ariaLabel={action.ariaLabel} onClick={action.onClick} /> : null}
      </HomeTileActions>
    </div>
  );
}

/** Group heading ("Databases", "Project name 01") in sentence case, the same step as the panel headings, with an optional count. */
export function GroupLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <p className="flex min-w-0 items-center justify-between gap-2">
      <span className="min-w-0 flex-1 truncate luxia-type-body-dense-strong" style={{ color: HT.text }}>{children}</span>
      {aside ? <span className="shrink-0 luxia-type-meta tabular-nums" style={{ color: HT.secondary }}>{aside}</span> : null}
    </p>
  );
}

/** Row button shared by list compositions. */
export const HOME_TILE_ROW =
  `flex w-full min-w-0 items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 text-left transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING}`;

/** Panel-card button shared by card compositions (background as a class so hover can replace it). */
export const HOME_TILE_PANEL_BUTTON =
  `flex w-full min-w-0 rounded-[10px] bg-[var(--home-tile-panel)] text-left transition-colors hover:bg-[var(--home-tile-panel-hover)] ${HOME_TILE_FOCUS_RING}`;

// Collection parts (rows, stacked cards, empty states, the outline action)

/** Full text as a tooltip only when it is actually cut off (truncated or line-clamped). */
export function homeTileTooltipIfCut(full: string) {
  return (event: { currentTarget: HTMLElement }) => {
    const el = event.currentTarget;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4) el.setAttribute("title", full);
    else el.removeAttribute("title");
  };
}

/**
 * The outlined tile action (an empty state's way forward, a collection's "Add …"): 36px, 13/18
 * semibold, link colour, with a trailing chevron, or a leading icon instead. `proxy` renders the same
 * look as the visible label of an enclosing control.
 */
export function HomeTileOutlineAction({ label, onClick, ariaLabel, leading, proxy = false, className = "", data, chevronStrokeWidth = 2.2 }: {
  label: string;
  /** Stroke of the trailing chevron (collection empty states have always used 2). */
  chevronStrokeWidth?: number;
  onClick?: () => void;
  ariaLabel?: string;
  leading?: ReactNode;
  proxy?: boolean;
  className?: string;
  /** A data attribute identifying the action, e.g. "data-home-collection-empty-action". */
  data?: string;
}) {
  const classes = `relative z-[1] inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold leading-[18px] transition-colors hover:bg-[var(--home-tile-row-hover)] ${HOME_TILE_FOCUS_RING} ${className}`;
  const style = { borderColor: HT.chipBorder, color: HT.link };
  const content = (
    <>
      {leading}
      {label}
      {leading ? null : <ChevronRight size={14} strokeWidth={chevronStrokeWidth} aria-hidden />}
    </>
  );
  if (proxy || !onClick) return <span aria-hidden className={classes} style={style}>{content}</span>;
  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={classes} style={style} {...(data ? { [data]: "" } : {})}>
      {content}
    </button>
  );
}

/**
 * The one empty state of collection tiles: the family's illustration, a neutral title, one sentence
 * and the existing action, if any. Stacked and centred, or `wide` with the illustration beside the text.
 */
export function HomeTileEmptyState({ art, artClassName, wide, title, body, action, dataAttribute = "data-home-collection-empty", actionData, actionChevronStrokeWidth, actionEmphasis, after }: {
  actionChevronStrokeWidth?: number;
  /** "primary": the action as Luxia's primary button (the page's one next step). */
  actionEmphasis?: "primary";
  /** Optional content under the action, inside the empty state (e.g. a guidance slot). */
  after?: ReactNode;
  art?: (className: string) => ReactNode;
  artClassName: string;
  wide: boolean;
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
  dataAttribute?: string;
  actionData?: string;
}) {
  const onDark = useHomeTileSurface() === "featured";
  return (
    <div className={`flex min-h-0 min-w-0 flex-1 items-center justify-center ${wide ? "gap-8" : "flex-col gap-3 text-center"}`} {...{ [dataAttribute]: "" }}>
      {art ? art(artClassName) : null}
      <div className={`flex min-w-0 flex-col ${wide ? "items-start" : "items-center"} gap-1.5`}>
        <p className="luxia-type-title-card" style={{ color: HT.text }}>{title}</p>
        <p className="max-w-[22rem] luxia-type-body-dense" style={{ color: HT.secondary }}>{body}</p>
        {action && actionEmphasis === "primary" ? (
          <Button type="button" variant="primary" size="compact" onClick={action.onClick} className={`relative z-[1] mt-1.5 gap-1.5 ${onDark ? "luxia-button--on-dark" : ""}`} {...(actionData ? { [actionData]: "" } : {})} data-home-empty-primary="">
            <Plus size={14} strokeWidth={2.2} aria-hidden />
            {action.label}
          </Button>
        ) : action ? <HomeTileOutlineAction label={action.label} onClick={action.onClick} className="mt-1.5" data={actionData} chevronStrokeWidth={actionChevronStrokeWidth} /> : null}
        {after}
      </div>
    </div>
  );
}

/**
 * The empty state of a Small tile: the illustration (from 13.5rem of card width; the surface must be
 * an `@container`), the title, then the action as a link or, without one, the sentence.
 */
export function HomeTileEmptyStateSmall({ art, title, body, action, dataAttribute = "data-home-collection-empty", actionData }: {
  art?: (className: string) => ReactNode;
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
  dataAttribute?: string;
  actionData?: string;
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 items-center gap-3" {...{ [dataAttribute]: "" }}>
      {art ? <span className="hidden @min-[13.5rem]:block">{art("w-[52px]")}</span> : null}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-bold" style={{ fontSize: 14, lineHeight: "19px", color: HT.text }}>{title}</p>
        {action ? (
          <button
            type="button"
            onClick={action.onClick}
            className={`relative z-[1] mt-0.5 inline-flex items-center gap-1 rounded-[6px] text-[12px] font-semibold leading-4 ${HOME_TILE_FOCUS_RING}`}
            style={{ color: HT.link }}
            {...(actionData ? { [actionData]: "" } : {})}
          >
            {action.label}<ChevronRight size={12} strokeWidth={2} aria-hidden />
          </button>
        ) : (
          <p className="line-clamp-2 luxia-type-meta" style={{ color: HT.secondary }}>{body}</p>
        )}
      </div>
    </div>
  );
}

interface HomeTileItemProps {
  leading: ReactNode;
  title: string;
  /** The item's one destination: its stretched name. Without it the item is information only. */
  onOpen?: () => void;
  ariaLabel: string;
  meta?: ReactNode;
  aside?: ReactNode;
  /** A separate control layered above the item's link (e.g. a settings button). */
  control?: ReactNode;
}

const ITEM_FOCUS = "has-[[data-home-entity-link]:focus-visible]:ring-2 has-[[data-home-entity-link]:focus-visible]:ring-[var(--luxia-border-focus)]";

function ItemName({ title, onOpen, ariaLabel, step }: { title: string; onOpen?: () => void; ariaLabel: string; step: HomeTileTitleStep }) {
  const text = <span className="block truncate" onPointerEnter={homeTileTooltipIfCut(title)}>{title}</span>;
  if (!onOpen) return <span className="block max-w-full min-w-0 font-bold" style={homeTileTitleStyle(step)}>{text}</span>;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={ariaLabel}
      className="block max-w-full min-w-0 text-left font-bold outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']"
      style={homeTileTitleStyle(step)}
      data-home-entity-link=""
    >
      {text}
    </button>
  );
}

function ItemChevron({ size }: { size: number }) {
  return (
    <span aria-hidden className="pointer-events-none inline-flex shrink-0" style={{ color: HT.link }}>
      <ChevronRight size={size} strokeWidth={2.2} className="transition-transform duration-150 group-hover/item:translate-x-0.5" />
    </span>
  );
}

/** A stacked panel card (2–3 items sharing a tile's height): glyph, name, a context line, an aside and a chevron. */
export function HomeTileStackCard({ leading, title, onOpen, ariaLabel, meta, aside, control, data }: HomeTileItemProps & { data?: string }) {
  return (
    <div
      className={`group/item relative flex h-full w-full min-w-0 items-center gap-3 rounded-[14px] bg-[var(--home-tile-panel)] px-3.5 py-2.5 transition-colors ${onOpen ? "hover:bg-[var(--home-tile-panel-hover)]" : ""} ${ITEM_FOCUS}`}
      {...(data ? { [data]: "stack" } : {})}
    >
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <ItemName title={title} onOpen={onOpen} ariaLabel={ariaLabel} step="md" />
        {meta ? <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 luxia-type-meta" style={{ color: HT.secondary }}>{meta}</span> : null}
      </span>
      {aside ? <span className="shrink-0 text-right tabular-nums luxia-type-meta" style={{ color: HT.secondary }}>{aside}</span> : null}
      {control}
      {onOpen ? <ItemChevron size={16} /> : null}
    </div>
  );
}

// Stage

/**
 * The family illustration on a tinted stage across the top of a Medium Individual card, bleeding to
 * the card's edges (the Tool tile's stage, for every family). The stage takes the card's free height
 * (between `min` and `max`), so the card has no dead band: identity, details and the action keep
 * their natural spacing below it and the action stays on the shared footer line.
 */
export function HomeTileStage({ children, min = 96, max = 168, placement = "top", inset = "tile", className = "" }: {
  children: ReactNode;
  min?: number;
  max?: number;
  /** "top": across the top, taking the free height. "start": a full-height inset panel at the card's start (Large / Two-thirds). */
  placement?: "top" | "start";
  /** "tile": bleeds to a tile's 20px padding. "card": bleeds to a nested lead card's 14px padding. */
  inset?: "tile" | "card";
  className?: string;
}) {
  // A start stage is an inset panel inside the tile padding (it shares the content's top and bottom
  // lines); a top stage bleeds to the card's edges above a divider.
  const bleed = placement === "start"
    ? "self-stretch"
    : inset === "card" ? "-mx-3.5 -mt-3.5 border-b" : "-mx-5 -mt-5 border-b";
  const radius = inset === "card" || placement === "start" ? "14px" : "var(--home-tile-radius, 16px)";
  // Start stages and lead-card stages keep a slim inset so the illustration can fill them.
  const pad = placement === "start" ? "px-3 py-3" : inset === "card" ? "px-4 py-1.5" : "px-6 py-3";
  return (
    <div
      aria-hidden
      className={`${bleed} flex min-w-0 items-center justify-center ${pad} ${placement === "top" ? "flex-[1_1_0px]" : "shrink-0"} ${className}`}
      style={{
        ...(placement === "top" ? { minHeight: min, maxHeight: max } : {}),
        borderColor: HT.divider,
        borderRadius: placement === "start" ? radius : `${radius} ${radius} 0 0`,
        background: "radial-gradient(70% 90% at 50% 55%, var(--luxia-opacity-brand-secondary-12) 0%, transparent 70%), var(--home-tile-panel)",
        containerType: "size",
      }}
      data-home-tile-stage=""
    >
      {children}
    </div>
  );
}

/** Class for an illustration inside HomeTileStage: as tall as the stage allows, never wider than it. */
export const HOME_TILE_STAGE_ART = "h-[min(100cqh,132px)] w-auto max-w-full";
/** For a full-height stage at a card's start: the illustration scales with the stage's width. */
export const HOME_TILE_START_STAGE_ART = "h-auto w-[86%] max-w-[240px]";
/** The same, for the smaller stage of a collection lead card. */
export const HOME_TILE_LEAD_STAGE_ART = "h-[min(100cqh,104px)] w-auto max-w-full";

// Primary action

/**
 * Footer rule for every primary action on Home tiles (Continue chat, Open project, Open dashboard),
 * measured from the OUTER tile: the button's bottom edge sits 34px above the tile's bottom edge — the
 * tile's 20px padding plus this 14px footer inset. A featured or spotlight card nested in a
 * collection tile already ends 20px above the tile and has 14px of its own bottom padding, so the
 * same 34px holds there too: equal-height neighbours put their primary buttons on one baseline.
 */
export const HOME_TILE_CTA_FOOTER = "pb-3.5";

/**
 * A collection whose content box is narrower than this (a Large / Two-thirds / Full width tile on the
 * stacked phone Home) uses its Medium composition, which is designed for that width.
 */
export const NARROW_COLLECTION_PX = 380;

/** True when a collection of this size is too narrow for its own composition (Two-thirds and Full width need more room than Large). */
export function isNarrowCollection(density: string, contentWidth: number): boolean {
  if (density === "small" || density === "medium" || contentWidth <= 0) return false;
  return contentWidth < (density === "two-thirds" || density === "wide" ? 460 : NARROW_COLLECTION_PX);
}

/**
 * The one main action of a Home tile card (Continue chat, Open project, Open dashboard) in every
 * family and size: the existing Luxia button, full width, 40px, 14px semibold, 12px radius and a
 * 16px chevron, whatever its emphasis.
 *
 * `emphasis` is declared by the composition, never derived from interactivity:
 * - "primary" when the tile represents one item (an Individual tile) or the card is the destination;
 * - "secondary" on a collection's lead card, whose job is to browse.
 * On Featured surfaces the same emphasis uses Luxia's on-dark button classes.
 *
 * `proxy`: on cards whose stretched title is already the card's one link (collection lead and
 * spotlight cards), the action is that link's visible label: the same button classes on a
 * non-interactive element, so there is never a control nested in a control. Its hover follows the
 * card (homeTileSurfaces.css). Otherwise it is a real Button.
 */
export function HomeTilePrimaryAction({ label, onClick, ariaLabel, proxy = false, data, emphasis }: {
  label: string;
  onClick?: () => void;
  ariaLabel?: string;
  proxy?: boolean;
  /** A data attribute identifying the action for tests, e.g. "data-home-project-open". */
  data?: string;
  emphasis: "primary" | "secondary";
}) {
  const onDark = useHomeTileSurface() === "featured";
  const className = `luxia-home-primary-cta w-full min-w-0 justify-center${onDark ? " luxia-button--on-dark" : ""}`;
  const content = (
    <>
      {label}
      <ChevronRight size={16} strokeWidth={2.2} aria-hidden />
    </>
  );
  const dataProps = data ? { [data]: "" } : {};
  if (proxy || !onClick) {
    return (
      <span aria-hidden className={`luxia-button luxia-button--${emphasis} pointer-events-none ${className}`} data-home-cta-proxy="" data-home-cta-variant={emphasis} {...dataProps}>
        {content}
      </span>
    );
  }
  return (
    <Button type="button" variant={emphasis} onClick={onClick} aria-label={ariaLabel} className={`relative z-[1] ${className}`} data-home-cta-variant={emphasis} {...dataProps}>
      {content}
    </Button>
  );
}
