import { useRef } from "react";
import { Button } from "@/app/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/app/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import { LuxiaProjectsIcon } from "@/assets/icons";
import type { HomeProjectCard } from "@/app/features/project/types";
import { focusDiscoverTrigger } from "./homeBuilder/GuideHomeTiles";

export interface DiscoverProjectChoice {
  /** "Open a Galaxy", "Open Dashboards"… */
  title: string;
  /** Why these Projects are listed (the existing access rule, in plain words). */
  description: string;
  /** Only Projects the user may use for this action, most recently updated first. */
  projects: HomeProjectCard[];
  onChoose: (projectId: string) => void;
}

/**
 * Discover: when an action needs a specific Project and more than one qualifies, the user chooses it
 * explicitly (never the first, latest or a default Project). Same search-and-list pattern as Home's
 * "Chat in a Project" picker, in the standard dialog. Cancel leaves the user on Home.
 * Closing without a choice (Esc, Cancel, outside) returns focus to the Discover card that opened it;
 * after a choice the destination keeps focus.
 */
export function DiscoverProjectChooser({ choice, onClose }: { choice: DiscoverProjectChoice | null; onClose: () => void }) {
  const chosen = useRef(false);
  return (
    <Dialog open={Boolean(choice)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        className="flex max-h-[min(90vh,34rem)] max-w-md flex-col gap-0 overflow-hidden p-0 sm:max-w-md"
        data-discover-project-chooser=""
        onOpenAutoFocus={() => { chosen.current = false; }}
        onCloseAutoFocus={(event) => {
          if (chosen.current) {
            chosen.current = false;
            event.preventDefault();
            return;
          }
          if (focusDiscoverTrigger()) event.preventDefault();
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{choice?.title}</DialogTitle>
          <DialogDescription>{choice?.description}</DialogDescription>
        </DialogHeader>
        <Command loop className="min-h-0 flex-1 px-3 pt-3">
          {choice && choice.projects.length > 6 ? <CommandInput placeholder="Find a Project" aria-label="Find a Project" /> : null}
          <CommandList className="max-h-[300px] py-1">
            <CommandEmpty>No Projects found</CommandEmpty>
            <CommandGroup>
              {choice?.projects.map((project) => (
                <CommandItem
                  key={project.id}
                  value={`${project.name} ${project.id}`}
                  onSelect={() => {
                    const pick = choice.onChoose;
                    chosen.current = true;
                    onClose();
                    pick(project.id);
                  }}
                  className="flex items-center gap-3 rounded-[10px] px-2.5 py-2"
                  data-discover-project-option={project.id}
                >
                  <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-[8px]" style={{ background: "var(--luxia-opacity-brand-secondary-12)", color: "var(--luxia-purple-60)" }}>
                    <LuxiaProjectsIcon size={16} color="currentColor" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate luxia-type-body-dense-strong" style={{ color: "var(--luxia-purple-70)" }}>{project.name}</span>
                    <span className="truncate luxia-type-caption" style={{ color: "var(--luxia-text-secondary)" }}>
                      {[project.viewerProjectRole ? `Your role: ${project.viewerProjectRole}` : null, project.updatedAt ? `Updated ${project.updatedAt}` : null].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
        <DialogFooter className="shrink-0">
          <Button type="button" variant="secondary" size="compact" onClick={onClose}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
