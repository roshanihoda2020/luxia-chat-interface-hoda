import { useToolsConceptDemo } from "@/app/features/tools-concept/demoMode";
import {
  LuxiaBreadcrumb,
  type LuxiaBreadcrumbHandlers,
  type LuxiaBreadcrumbItem,
} from "@/app/components/LuxiaBreadcrumb";
import { LuxiaPageBody, LuxiaPageFrame } from "@/app/components/LuxiaPageFrame";
import { LuxiaPageHeader } from "@/app/components/LuxiaPageHeader";
import { HS } from "@/app/features/home/homeSurfaces";
import { Button } from "@/app/components/ui/button";
import { useState } from "react";
import { ConceptToolsCatalog } from "@/app/features/tools-concept/ui/ConceptToolsCatalog";
import { LUXIA_TOOLS } from "./data";
import { PUBLISHED_TOOL_CAPABILITIES, type ToolCapability } from "./scope";
import { ToolDetailDrawer } from "./ToolDetailDrawer";
import { ToolCard } from "./ToolCard";
import type { LuxiaToolDefinition } from "./types";

const PAGE_GUIDANCE =
  "Explore specialized AI workspaces to create, review, and work with documents.";

type ToolsPageProps = {
  onNavigateHome: () => void;
  onOpenTool: (tool: LuxiaToolDefinition) => void;
  /** Current user (the Tools Concept Demo section is permission-aware). */
  currentUserId?: string;
};

export function ToolsPage({ onNavigateHome, onOpenTool, currentUserId }: ToolsPageProps) {
  const [detail, setDetail] = useState<ToolCapability | null>(null);
  const toolsConceptOn = useToolsConceptDemo(); // [tools concept] Details exist only in the demo
  const breadcrumbItems: LuxiaBreadcrumbItem[] = [
    { id: "home", label: "Home", destination: { kind: "home" } },
    {
      id: "tools",
      label: "Tools",
      destination: { kind: "current" },
    },
  ];

  const breadcrumbHandlers: LuxiaBreadcrumbHandlers = {
    onHome: onNavigateHome,
  };

  return (
    <LuxiaPageFrame variant="standard">
      <LuxiaPageHeader
        contentGap="page"
        pageTypeLabel="APPLICATION"
        title="Tools"
        titleStyle={{ color: HS.sectionHeading }}
        breadcrumb={
          <LuxiaBreadcrumb
            tone="page"
            items={breadcrumbItems}
            handlers={breadcrumbHandlers}
          />
        }
        guide={PAGE_GUIDANCE}
        guideIcon={false}
      />

      <LuxiaPageBody>
        {/* Showcase cards: two per row from tablet width, one per row below. */}
        <div className="grid max-w-[68rem] grid-cols-1 gap-5 md:grid-cols-2" data-tools-grid="">

          {LUXIA_TOOLS.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onOpen={onOpenTool} onDetails={toolsConceptOn ? (entry) => setDetail(PUBLISHED_TOOL_CAPABILITIES.find((capability) => capability.id === entry.id) ?? null) : undefined} />
          ))}
        </div>
        {/* Tools Concept Demo only (renders nothing otherwise). */}
        {currentUserId && toolsConceptOn ? <ConceptToolsCatalog userId={currentUserId} /> : null}
        {toolsConceptOn ? (
          <ToolDetailDrawer
            tool={detail}
            onOpenChange={(open) => { if (!open) setDetail(null); }}
            actions={detail ? (() => {
              const tool = LUXIA_TOOLS.find((entry) => entry.id === detail.id);
              return tool ? <Button type="button" variant="primary" size="compact" onClick={() => { setDetail(null); onOpenTool(tool); }}>Open {tool.name}</Button> : null;
            })() : null}
          />
        ) : null}
      </LuxiaPageBody>
    </LuxiaPageFrame>
  );
}
