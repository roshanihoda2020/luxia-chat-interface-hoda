import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LayoutGrid, ListChecks, Search } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import {
  LuxiaPageContext,
  LuxiaPageHeader,
  LUXIA_PAGE_HEADER_ACTION,
} from "@/app/components/LuxiaPageHeader";

interface HomeHeaderProps {
  /** The signed-in user's display name, from application data. */
  userName?: string;
  /** Omitted when the user may not create Projects. */
  onNewProject?: () => void;
  onCustomize: () => void;
  /** Customize mode is on: the Customize toolbar takes the header's place (`customizeBar`). */
  customizing: boolean;
  /**
   * The Customize toolbar, rendered in the header's place while customizing. Gets the normal header's
   * footprint (px from its top to the next section) and the header's top padding, so the toolbar
   * sits where the header was and nothing below moves.
   */
  customizeBar?: (placement: { footprint: number | null; topGap: number }) => ReactNode;
  /** First time this user opens Home: welcome them and say what Luxia is for. */
  firstVisit?: boolean;
  /** While setup is unfinished: jumps to the Get started checklist. */
  getStarted?: { done: number; total: number; onClick: () => void };
  /**
   * [tools concept] Global Search in the header row (demo only). Wide screens show the field; from
   * 767px down a Search button expands it under the header. Omitted: unchanged.
   */
  search?: (options: { autoFocus: boolean }) => ReactNode;
}

/** Home header. Starting a Chat lives in the Start panel below it, so the header keeps New Project and Customize Home. */
export function HomeHeader({ userName, onNewProject, onCustomize, customizing, firstVisit = false, getStarted, customizeBar, search }: HomeHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const greeting = firstVisit ? "Welcome to Luxia" : "Welcome back";
  // The normal header's footprint, kept for the Customize toolbar that replaces it.
  const footprintRef = useRef<number | null>(null);
  const topGapRef = useRef(0);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const replaced = customizing && Boolean(customizeBar);
  useLayoutEffect(() => {
    if (replaced) return;
    const header = anchorRef.current?.nextElementSibling;
    if (!(header instanceof HTMLElement)) return;
    const measure = () => {
      const next = header.nextElementSibling;
      if (next) footprintRef.current = Math.round(next.getBoundingClientRect().top - header.getBoundingClientRect().top);
      topGapRef.current = parseFloat(getComputedStyle(header).paddingTop) || 0;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [replaced]);

  if (replaced && customizeBar) {
    return <>{customizeBar({ footprint: footprintRef.current, topGap: topGapRef.current })}</>;
  }

  return (
    <>
    {/* Measuring anchor only (no box): the header is its next sibling. */}
    <span ref={anchorRef} hidden />
    <LuxiaPageHeader
      contentGap="page"
      className="luxia-home-header"
      pageTypeLabel="HOME"
      // Normal Home: no in-app Back (native browser Back still works). Its browse views
      // (Chats & Galaxies, Projects) keep Back.
      back={false}
      title={userName ? `${greeting}, ${userName}` : greeting}
      // One step below the page-title size, so the Ask Luxia question is the single starting point.
      titleClassName="luxia-type-heading-h3"
      titleStyle={{ color: "var(--luxia-purple-70)", letterSpacing: "-0.025em" }}
      context={
        firstVisit ? (
          <LuxiaPageContext>Use Ask Luxia for guidance, discover what Luxia can do and start building your workspace.</LuxiaPageContext>
        ) : undefined
      }
      secondaryAction={
        onNewProject ? (
          <Button type="button" {...LUXIA_PAGE_HEADER_ACTION.secondary} onClick={onNewProject}>
            New Project
          </Button>
        ) : undefined
      }
      actions={
        <>
        {search ? (
          <>
            <div className="w-[17rem] lg:w-[22rem] max-md:hidden" data-home-header-search="">{search({ autoFocus: false })}</div>
            <span className="md:hidden">
              <Button type="button" {...LUXIA_PAGE_HEADER_ACTION.tertiary} onClick={() => setSearchOpen((open) => !open)} aria-expanded={searchOpen} aria-label="Search" className="luxia-home-touch-target" data-home-header-search-toggle="">
                <Search size={16} strokeWidth={2} aria-hidden />
              </Button>
            </span>
          </>
        ) : null}
        {getStarted ? (
          <Button
            type="button"
            {...LUXIA_PAGE_HEADER_ACTION.secondary}
            onClick={getStarted.onClick}
            aria-label={`Get started: ${getStarted.done} of ${getStarted.total} steps done. Go to the checklist`}
            data-home-get-started-entry=""
            className="luxia-home-touch-target"
          >
            <ListChecks size={16} strokeWidth={2} aria-hidden />
            Get started
            <span className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{`${getStarted.done}/${getStarted.total}`}</span>
          </Button>
        ) : null}
        {/* Labelled wherever it fits; beside Get started on narrower rows it shows its icon and a tooltip. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              {...LUXIA_PAGE_HEADER_ACTION.tertiary}
              onClick={onCustomize}
              aria-pressed={customizing}
              aria-label="Customize Home"
              data-home-customize-entry=""
              className="luxia-home-customize-entry luxia-home-touch-target"
            >
              <LayoutGrid size={16} strokeWidth={2} aria-hidden />
              <span className={getStarted ? "max-lg:sr-only" : undefined}>Customize Home</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className={getStarted ? "lg:hidden" : "hidden"}>Customize Home</TooltipContent>
        </Tooltip>
        </>
      }
    />
    {search && searchOpen ? <div className="mb-5 md:hidden" data-home-header-search-mobile="">{search({ autoFocus: true })}</div> : null}
    </>
  );
}
