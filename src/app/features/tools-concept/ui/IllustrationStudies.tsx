import { useEffect } from "react";
import { X } from "lucide-react";
import { HomeTileSurfaceProvider } from "@/app/features/home/homeBuilder/HomeTileSurface";
import { HOME_TILE_GRID, homeTileRowsToPx } from "@/app/features/home/homeBuilder/grid";
import type { HomeTileSurfaceStyle } from "@/app/features/home/homeBuilder/types";
import type { ResolvedAgent } from "../conceptActions";
import { ART_STUDIES, DEFAULT_ART_STUDY, type ArtStudy } from "./AgentArt";
import { AgentHomeTile, AgentsCollectionHomeTile } from "./AgentHomeTiles";

/**
 * Illustration studies review screen (Tools Concept Demo only). Renders the three candidate
 * directions with the real tile components, at the real Home sizes, on every tile surface, so they
 * can be compared before a choice is approved. Nothing here is interactive except closing it.
 */

const CONTENT_PX = 1063;
const colPx = (CONTENT_PX - (HOME_TILE_GRID.columns - 1) * HOME_TILE_GRID.gapPx) / HOME_TILE_GRID.columns;
const widthOf = (w: number) => Math.round(w * colPx + (w - 1) * HOME_TILE_GRID.gapPx);

const base = { starters: [], canManage: false, status: "ready" as const, character: "orbit" as const, accent: "violet" as const };
const tool = (name: string) => ({ toolId: name.toLowerCase().replace(/\s+/g, "-"), name, available: true });
const SAMPLES: ResolvedAgent[] = [
  { ...base, key: "personal:study-market", ref: { kind: "personal", agentId: "study-market" }, kind: "personal", name: "Market Research", description: "Country briefs with growth, currency and a chart.", sourceLabel: "Personal", tools: [tool("Exchange rates"), tool("World Bank data"), tool("Chart maker")] },
  { ...base, key: "constellation:study-sales", ref: { kind: "constellation", projectId: "study", constellationId: "study-sales" }, kind: "constellation", name: "Sales Intelligence", description: "Account research from the Project's data and company registries.", sourceLabel: "Project name 05 · Constellation name 15", tools: [tool("Company data"), tool("CRM")] },
  { ...base, key: "personal:study-vat", ref: { kind: "personal", agentId: "study-vat" }, kind: "personal", name: "Company Verification", description: "VAT and registry checks for suppliers.", sourceLabel: "Personal", tools: [tool("EU VAT check")] },
];

const SURFACES: ReadonlyArray<[HomeTileSurfaceStyle, string]> = [["default", "Default"], ["soft", "Soft"], ["featured", "Featured"]];
const noop = () => undefined;

function Slot({ w, h, label, children }: { w: number; h: number; label: string; children: React.ReactNode }) {
  return (
    <figure className="flex shrink-0 flex-col gap-1.5" style={{ width: widthOf(w) }}>
      <div style={{ height: homeTileRowsToPx(h) }}>{children}</div>
      <figcaption className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{label}</figcaption>
    </figure>
  );
}

function StudyRow({ study, surface }: { study: ArtStudy; surface: HomeTileSurfaceStyle }) {
  return (
    <HomeTileSurfaceProvider value={surface}>
      <div className="flex flex-wrap items-start gap-4" data-study-row={`${study}-${surface}`}>
        <Slot w={3} h={2} label="Small · saved configuration"><AgentHomeTile agent={SAMPLES[0]} density="small" onStart={noop} study={study} /></Slot>
        <Slot w={4} h={4} label="Medium · saved configuration"><AgentHomeTile agent={SAMPLES[2]} density="medium" onStart={noop} study={study} /></Slot>
        <Slot w={6} h={4} label="Large · Constellation"><AgentHomeTile agent={SAMPLES[1]} density="large" onStart={noop} study={study} /></Slot>
        <Slot w={6} h={4} label="Collection · large"><AgentsCollectionHomeTile agents={SAMPLES} density="large" onStart={noop} onViewAll={noop} study={study} /></Slot>
      </div>
    </HomeTileSurfaceProvider>
  );
}

export function IllustrationStudies({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="illustration-studies-title" className="fixed inset-0 z-[90] overflow-y-auto" style={{ background: "var(--luxia-surface-page, #f6f5fa)" }} data-illustration-studies="">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-8 px-6 py-8">
        <header className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="luxia-type-overline-data" style={{ color: "var(--luxia-purple-60)" }}>Concept demo · for review</p>
            <h1 id="illustration-studies-title" className="luxia-type-title-page" style={{ color: "var(--luxia-purple-70)" }}>Chat shortcut illustration studies</h1>
            <p className="mt-1 max-w-[52rem] luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>
              Three directions in the approved Home illustration language (no faces, no characters). Each is shown with the real tiles, at Home sizes, on the Default, Soft and Featured surfaces. Variation comes from the shortcut itself; there are no illustration or colour pickers. <strong>C is the provisional default</strong> and can be switched in one place.
            </p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border outline-none hover:bg-[var(--luxia-opacity-brand-secondary-08)] focus-visible:ring-2 focus-visible:ring-[var(--luxia-border-focus)]"
            style={{ borderColor: "var(--luxia-border-default)", background: "var(--luxia-surface)" }} aria-label="Close illustration studies" data-illustration-studies-close="">
            <X size={16} aria-hidden />
          </button>
        </header>

        {ART_STUDIES.map((entry) => (
          <section key={entry.id} className="flex flex-col gap-4 border-t pt-6" style={{ borderColor: "var(--luxia-border-default)" }} aria-labelledby={`study-${entry.id}`} data-study={entry.id}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id={`study-${entry.id}`} className="luxia-type-title-card">{entry.id} · {entry.name}</h2>
              {entry.id === DEFAULT_ART_STUDY ? (
                <span className="rounded-full px-2 py-0.5 luxia-type-caption" style={{ background: "var(--luxia-opacity-brand-secondary-08)", color: "var(--luxia-purple-70)" }}>Provisional default</span>
              ) : null}
              <p className="w-full luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{entry.summary}</p>
            </div>
            {SURFACES.map(([surface, label]) => (
              <div key={surface} className="flex flex-col gap-2">
                <h3 className="luxia-type-label-small" style={{ color: "var(--luxia-text-secondary)" }}>{label}</h3>
                <StudyRow study={entry.id} surface={surface} />
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
