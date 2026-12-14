import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HS } from "../homeSurfaces";
import { HOME_TILE_SECTION_HEADER } from "./grid";

export interface HomeTileSection {
  title: string;
  /** Shorter heading used when the full title doesn't fit; the full title stays its accessible name. */
  shortTitle?: string;
  subtitle?: string;
  /** Shorter subtitle used when the full one doesn't fit; the full one stays as its tooltip. */
  shortSubtitle?: string;
  icon: ReactNode;
  /** Defaults to the Home Projects section icon colour. */
  iconColor?: string;
  /**
   * An Individual tile's heading: its family label (20px icon, title-section, secondary ink) on the
   * same line as a neighbouring collection's title, one step below it. Collections and sections keep
   * the full heading.
   */
  individual?: boolean;
}

/** True when an element's text is wider than the element (single-line truncation). */
function overflows(element: HTMLElement | null): boolean {
  return Boolean(element && element.scrollWidth > element.clientWidth + 1);
}

/**
 * Outer section heading above a Home Tile, in a fixed-height band (so card tops in a row align):
 * - Collections and sections: icon box, heading-h4 title and an optional caption subtitle, at the top.
 * - Individual tiles: the family label (icon at 20px, title-section 16/22 semibold, secondary ink),
 *   centred on the collection title's line. A row of tiles then reads as one row of labels, and the
 *   label stays one step below a collection title and below the card's own entity title.
 * When the full title or subtitle doesn't fit the tile's width, its short version is shown instead
 * (measured, so it works at any width and font); on very narrow headings the icon gives its room
 * to the name. Full texts stay as accessible name and tooltip.
 */
export function HomeTileSectionHeader({
  section,
  id,
  compact = false,
  actions,
  fluid = false,
}: {
  section: HomeTileSection;
  id?: string;
  /**
   * The band height becomes a minimum, so larger text grows the heading instead of spilling onto the
   * tile below. Off on Home (its grid needs the exact band); on for system-composed pages.
   */
  fluid?: boolean;
  /** Always use the short title, if any (no measuring). */
  compact?: boolean;
  /** Optional controls at the heading's end (e.g. a section's overflow menu). */
  actions?: ReactNode;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const [short, setShort] = useState({ title: false, subtitle: false });
  const textKey = `${section.title}|${section.subtitle ?? ""}`;

  // Measure with the full texts; switch to the short ones only where the full ones overflow.
  useLayoutEffect(() => {
    const measure = () => {
      setShort({ title: false, subtitle: false });
    };
    measure();
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    let width = row.clientWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(row.clientWidth - width) < 1) return;
      width = row.clientWidth;
      measure();
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [textKey]);

  useLayoutEffect(() => {
    const title = !short.title && section.shortTitle && overflows(titleRef.current);
    const subtitle = !short.subtitle && section.shortSubtitle && overflows(subtitleRef.current);
    if (title || subtitle) setShort({ title: short.title || Boolean(title), subtitle: short.subtitle || Boolean(subtitle) });
  });

  const shownTitle = (compact || short.title) && section.shortTitle ? section.shortTitle : section.title;
  const shownSubtitle = short.subtitle && section.shortSubtitle ? section.shortSubtitle : section.subtitle;
  const individual = Boolean(section.individual);
  return (
    <div
      ref={rowRef}
      className={`luxia-home-tile-heading flex min-w-0 shrink-0 ${individual ? "items-start gap-2.5 pt-[3px]" : "items-start gap-3"}`}
      data-home-heading-kind={individual ? "individual" : undefined}
      style={{
        // Individual labels read the band height from CSS, so a single-column Home can let them hug their card.
        ...(individual ? { "--home-tile-heading-h": `${HOME_TILE_SECTION_HEADER.heightPx}px` } : fluid ? { minHeight: HOME_TILE_SECTION_HEADER.heightPx } : { height: HOME_TILE_SECTION_HEADER.heightPx }),
        marginBottom: HOME_TILE_SECTION_HEADER.gapPx,
      } as CSSProperties}
    >
      <span
        className={`luxia-home-tile-heading-icon flex shrink-0 items-center justify-center ${individual ? "mt-px h-5 w-5" : "mt-0.5 h-7 w-7"}`}
        style={{ color: section.iconColor ?? HS.sectionIconProjects }}
        aria-hidden
      >
        {section.icon}
      </span>
      <div className={actions ? "min-w-0 flex-1" : "min-w-0"}>
        <h2
          ref={titleRef}
          id={id}
          className={`${fluid ? "break-words" : "truncate"} ${individual ? "luxia-type-title-section" : "luxia-type-heading-h4"}`}
          style={individual ? { color: "var(--luxia-text-secondary)" } : { color: HS.sectionHeading, letterSpacing: "-0.02em" }}
          title={section.title}
          aria-label={shownTitle !== section.title ? section.title : undefined}
        >
          {shownTitle}
        </h2>
        {shownSubtitle && !individual ? (
          <p
            ref={subtitleRef}
            className={`mt-0.5 ${fluid ? "line-clamp-2" : "truncate"} luxia-type-caption`}
            style={{ color: "var(--luxia-text-secondary)" }}
            title={section.subtitle}
          >
            {shownSubtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="ml-auto shrink-0">{actions}</div> : null}
    </div>
  );
}
