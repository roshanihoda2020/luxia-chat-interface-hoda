import { BarChart3, Building2, CalendarDays, Contact, Euro, FileText, Globe2, RefreshCw, ShieldCheck, ShoppingBag, Wrench, type LucideIcon } from "lucide-react";
import type { ToolCapability, ToolOrigin } from "@/app/features/tools/scope";

const GLYPH_ICONS: Record<string, LucideIcon> = {
  chart: BarChart3,
  shield: ShieldCheck,
  currency: Euro,
  crm: Contact,
  building: Building2,
  shop: ShoppingBag,
  globe: Globe2,
  calendar: CalendarDays,
  sync: RefreshCw,
  write: FileText,
  verify: ShieldCheck,
};

const ORIGIN_TINT: Record<ToolOrigin, { from: string; to: string; back: string }> = {
  luxia: { from: "var(--luxia-purple-50)", to: "var(--luxia-purple-60)", back: "var(--luxia-purple-10)" },
  integration: { from: "var(--luxia-blue-50)", to: "var(--luxia-blue-60)", back: "var(--luxia-blue-20)" },
  "custom-api": { from: "var(--luxia-purple-40)", to: "var(--luxia-purple-60)", back: "var(--luxia-blue-20)" },
  "customer-specific": { from: "var(--luxia-purple-60)", to: "var(--luxia-purple-70)", back: "var(--luxia-purple-20)" },
};

/**
 * The Tool glyph of the concept Catalog: a small layered mark (back plate, gradient front plate,
 * the Tool's sign) tinted by origin, in the shape language of the Home tiles. Used where a Tool has
 * no approved illustration; Writing Assistant and VerifAI keep their own illustrations.
 */
export function ToolGlyph({ tool, size = 44 }: { tool: Pick<ToolCapability, "glyph" | "originKind">; size?: number }) {
  const Icon = GLYPH_ICONS[tool.glyph ?? ""] ?? Wrench;
  const tint = ORIGIN_TINT[tool.originKind ?? "luxia"];
  return (
    <span aria-hidden className="relative inline-block shrink-0" style={{ width: size, height: size }} data-tool-glyph={tool.glyph ?? "tool"}>
      <span className="absolute inset-0 rotate-[8deg] rounded-[30%]" style={{ background: tint.back }} />
      <span
        className="absolute inset-[7%] flex items-center justify-center rounded-[28%] shadow-[0_6px_14px_-8px_rgba(48,33,78,0.55)]"
        style={{ background: `linear-gradient(140deg, ${tint.from}, ${tint.to})`, color: "var(--luxia-text-inverse)" }}
      >
        <Icon size={Math.round(size * 0.44)} strokeWidth={2} />
      </span>
      <span className="absolute -right-[4%] -top-[4%] rounded-full" style={{ width: size * 0.22, height: size * 0.22, background: "var(--luxia-brand-tertiary)", boxShadow: "0 0 0 2px var(--luxia-surface)" }} />
    </span>
  );
}
