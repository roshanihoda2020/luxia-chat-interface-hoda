import { useState } from "react";
import { ChevronDown, Info, SquareArrowOutUpRight, Wrench } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Switch } from "@/app/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import { LuxiaDialog } from "@/app/app-sections/ChatDialogs";
import { IC, IC_BTN_ICON, IC_BTN_OPEN, IC_CARD_HEADER, icCardStyle, icHoverOff, icHoverOn, icOpenActiveOn } from "@/app/features/active-data-tables/inspectorTheme";
import {
  AVAILABILITY_LABEL,
  conceptAvailability,
  conceptCatalogList,
  effectiveConceptTools,
  isConceptToolUsable,
  setConstellationToolActive,
} from "@/app/features/tools-concept/conceptActions";
import { useToolsConcept } from "@/app/features/tools-concept/conceptStore";
import { TOOL_EFFECT_LABEL, TOOL_KIND_LABEL, TOOL_ORIGIN_LABEL, TOOL_SCOPE_LABEL, type ToolCapability, type ToolScope } from "./scope";

type Detail = { tool: ToolCapability; source: string; readiness: string };

/**
 * Constellation Capsule → Tools (Tools Concept Demo only). Same accordion card as PDF Files,
 * Knowledge, Instruction and Crawler URLs. Users who can configure the Constellation turn its own
 * Tools on or off here; inherited Project and Organization Tools are read-only. Changes are kept in
 * concept state only — the real Constellation configuration is never written. Contextual guidance
 * per Tool lives in Constellation Settings → Tools.
 */
export function InspectorToolsSection({
  constellationId,
  projectId,
  canManage = false,
  onManage,
}: {
  constellationId: string;
  projectId?: string | null;
  canManage?: boolean;
  onManage?: () => void;
}) {
  const concept = useToolsConcept();
  const [isOpen, setIsOpen] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);
  if (!concept) return null;

  const effective = effectiveConceptTools(concept, { projectId, constellationId });
  const own = effective.filter((entry) => entry.source === "constellation").map((entry) => entry.tool);
  const ownIds = new Set(own.map((tool) => tool.id));
  const inheritedIds = new Set(effective.filter((entry) => entry.source !== "constellation").map((entry) => entry.tool.id));
  const fromProject = effective.filter((entry) => entry.source === "project").map((entry) => entry.tool);
  const fromOrganization = effective.filter((entry) => entry.source === "organization").map((entry) => entry.tool);
  const constellationScoped = conceptCatalogList().filter((tool) => tool.supportedScopes.includes("constellation") && tool.kind !== "background");
  const canTurnOn = constellationScoped.filter((tool) => !ownIds.has(tool.id) && !inheritedIds.has(tool.id) && isConceptToolUsable(concept, tool.id));
  const needsSetup = constellationScoped.filter((tool) => {
    const availability = conceptAvailability(concept, tool);
    return availability === "needs-setup" || availability === "setup-requested" || availability === "requested";
  });
  const activeCount = effective.length;
  const readinessOf = (tool: ToolCapability) => AVAILABILITY_LABEL[conceptAvailability(concept, tool)];
  const manageLabel = canManage ? "Manage Tools" : "View Tools";

  const row = (tool: ToolCapability, source: ToolScope | "constellation", control: React.ReactNode, meta?: string) => (
    <div
      key={`${source}-${tool.id}`}
      className="flex min-w-0 items-center gap-1.5 rounded-[7px] px-2 py-1.5 transition-colors"
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = IC.hover; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      data-inspector-tool={tool.id}
      data-inspector-tool-source={source}
    >
      <Wrench size={10} color={IC.iconSemantic} className="flex-shrink-0" aria-hidden />
      <button
        type="button"
        className="min-w-0 flex-1 text-left outline-none focus-visible:underline"
        onClick={() => setDetail({ tool, source: source === "constellation" ? "This Constellation" : TOOL_SCOPE_LABEL[source], readiness: readinessOf(tool) })}
        aria-label={`${tool.name} details`}
        title={tool.name}
        data-inspector-tool-details={tool.id}
      >
        <span className="block truncate luxia-type-caption" style={{ color: IC.textPrimary }}>{tool.name}</span>
        {meta ? <span className="block truncate luxia-type-caption" style={{ color: IC.textMuted }}>{meta}</span> : null}
      </button>
      {control}
    </div>
  );

  const group = (title: string, children: React.ReactNode[]) => children.length ? (
    <div className="mt-1.5" key={title}>
      <p className="px-2 pb-0.5 pt-1 luxia-type-caption font-semibold" style={{ color: IC.textMuted }}>{title}</p>
      {children}
    </div>
  ) : null;

  const toggle = (tool: ToolCapability, on: boolean) => (
    <Switch
      checked={on}
      disabled={!canManage}
      onCheckedChange={(next) => setConstellationToolActive(constellationId, tool.id, next)}
      aria-label={`${tool.name} for this Constellation`}
      className="flex-shrink-0"
      data-inspector-tool-switch={tool.id}
    />
  );

  return (
    <div style={icCardStyle(isOpen)} data-inspector-tools="">
      <div className={IC_CARD_HEADER}>
        <Wrench size={14} color={IC.iconSemantic} className="flex-shrink-0" aria-hidden />
        <span className="flex-1 truncate luxia-type-title-component" style={{ color: IC.iconSemantic }}>Tools</span>
        <span className="flex-shrink-0 luxia-type-caption tabular-nums" style={{ color: IC.textMuted }} aria-label={`${activeCount} Tools in use`} data-inspector-tools-count="">{activeCount}</span>
        {onManage ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className={IC_BTN_OPEN} aria-label={manageLabel}
                onClick={(e) => { e.stopPropagation(); onManage(); }}
                onMouseEnter={icHoverOn} onMouseLeave={icHoverOff}
                onMouseDown={icOpenActiveOn} onMouseUp={icHoverOn}
                data-inspector-tools-manage="">
                <SquareArrowOutUpRight size={14} strokeWidth={2} style={{ color: IC.textMuted }} />
              </button>
            </TooltipTrigger>
            <TooltipContent sideOffset={6}>{manageLabel}</TooltipContent>
          </Tooltip>
        ) : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className={IC_BTN_ICON} aria-label={isOpen ? "Collapse Tools" : "Expand Tools"} aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)}
              onMouseEnter={icHoverOn} onMouseLeave={icHoverOff} data-inspector-tools-toggle="">
              <ChevronDown size={15} style={{ color: IC.textMuted, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 160ms ease" }} />
            </button>
          </TooltipTrigger>
          <TooltipContent sideOffset={6}>{isOpen ? "Collapse" : "Expand"}</TooltipContent>
        </Tooltip>
      </div>

      {isOpen ? (
        <div className="px-2 pb-2.5" style={{ borderTop: `1px solid ${IC.borderSubtle}` }} data-inspector-tools-body="">
          {activeCount === 0 && canTurnOn.length === 0 && needsSetup.length === 0 ? (
            <p className="px-2 py-2 luxia-type-caption" style={{ color: IC.textMuted }}>No Tools for this Constellation yet.</p>
          ) : null}
          {group("On for this Constellation", own.map((tool) => row(tool, "constellation", toggle(tool, true))))}
          {group(canManage ? "Can be turned on" : "Available for this Constellation", canTurnOn.map((tool) => row(tool, "constellation", toggle(tool, false), tool.summary)))}
          {group("From the Project", fromProject.map((tool) => row(tool, "project", null, "Inherited · read-only")))}
          {group("From the Organization", fromOrganization.map((tool) => row(tool, "organization", null, "Inherited · read-only")))}
          {group("Needs setup", needsSetup.map((tool) => row(tool, "constellation", null, readinessOf(tool))))}
          <p className="mt-1.5 flex items-start gap-1.5 px-2 luxia-type-caption" style={{ color: IC.textMuted }}>
            <Info size={11} className="mt-0.5 flex-shrink-0" aria-hidden />
            {canManage
              ? "Changes apply to every chat with this Constellation. Concept demo: saved in this browser only."
              : "Only Project Owners and Managers change this Constellation's Tools."}
          </p>
        </div>
      ) : null}

      <LuxiaDialog
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.tool.name ?? "Tool"}
        footer={<>
          <Button type="button" variant="secondary" onClick={() => setDetail(null)}>Close</Button>
          {onManage ? <Button type="button" variant="primary" onClick={() => { setDetail(null); onManage(); }} data-inspector-tool-manage="">{manageLabel}</Button> : null}
        </>}
      >
        {detail ? (
          <div className="flex flex-col gap-3 py-4" data-inspector-tool-detail={detail.tool.id}>
            <p className="luxia-type-body-dense" style={{ color: "var(--luxia-text-secondary)" }}>{detail.tool.summary}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 luxia-type-body-dense">
              <dt style={{ color: "var(--luxia-text-muted)" }}>Comes from</dt><dd>{detail.source}</dd>
              <dt style={{ color: "var(--luxia-text-muted)" }}>Status</dt><dd>{detail.readiness}</dd>
              {detail.tool.kind ? <><dt style={{ color: "var(--luxia-text-muted)" }}>How it works</dt><dd>{TOOL_KIND_LABEL[detail.tool.kind]}</dd></> : null}
              {detail.tool.originKind ? <><dt style={{ color: "var(--luxia-text-muted)" }}>Type</dt><dd>{TOOL_ORIGIN_LABEL[detail.tool.originKind]}</dd></> : null}
            </dl>
            {detail.tool.operations?.length ? (
              <div>
                <p className="mb-1 luxia-type-label-small">What it can do</p>
                <ul className="flex flex-col gap-1">
                  {detail.tool.operations.map((op) => (
                    <li key={op.id} className="flex items-baseline justify-between gap-3 luxia-type-body-dense">
                      <span>{op.label}{op.illustrative ? <span style={{ color: "var(--luxia-text-muted)" }}> · illustrative</span> : null}</span>
                      <span className="shrink-0 luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>{TOOL_EFFECT_LABEL[op.effect]}{op.consequential ? " · asks first" : ""}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {detail.tool.limitations?.length ? (
              <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>Limitations: {detail.tool.limitations.join(" ")}</p>
            ) : null}
            <p className="luxia-type-caption" style={{ color: "var(--luxia-text-muted)" }}>When to use it in this Constellation is set in Constellation Settings → Tools.</p>
          </div>
        ) : null}
      </LuxiaDialog>
    </div>
  );
}
