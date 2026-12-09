import { useId } from "react";
import type { AgentAccent, AgentCharacter } from "../behaviour";

/**
 * Agent illustration family (Tools Concept Demo).
 *
 * One family, built from the Home illustration language (soft halo, layered rounded shapes, brand
 * gradients, orbital accents like the Galaxy art): a friendly companion with a calm face, and small
 * capability satellites on its orbit — one per Tool, up to three.
 * - Six characters (orbit, prism, bloom, beacon, comet, spark) give each agent its own silhouette.
 * - Six accents use only brand tokens (purple / blue scales, and the data yellow as a highlight).
 * - Personal agents ride a solid orbit; Constellation agents a dotted constellation path with
 *   linked stars — same family, a meaningful difference.
 * Colours are CSS variables, so the art adapts to Default, Soft and Featured tiles.
 */

interface AccentTokens {
  main: string;
  deep: string;
  soft: string;
  glow: string;
  eye: string;
}

export const AGENT_ACCENT_TOKENS: Record<AgentAccent, AccentTokens> = {
  violet: { main: "var(--luxia-purple-50)", deep: "var(--luxia-purple-60)", soft: "var(--luxia-purple-10)", glow: "var(--luxia-blue-50)", eye: "var(--luxia-surface)" },
  sky: { main: "var(--luxia-blue-40)", deep: "var(--luxia-blue-60)", soft: "var(--luxia-blue-20)", glow: "var(--luxia-purple-40)", eye: "var(--luxia-purple-70)" },
  lavender: { main: "var(--luxia-purple-20)", deep: "var(--luxia-purple-40)", soft: "var(--luxia-purple-10)", glow: "var(--luxia-blue-40)", eye: "var(--luxia-purple-70)" },
  midnight: { main: "var(--luxia-purple-60)", deep: "var(--luxia-purple-70)", soft: "var(--luxia-purple-20)", glow: "var(--luxia-blue-50)", eye: "var(--luxia-surface)" },
  ocean: { main: "var(--luxia-blue-60)", deep: "var(--luxia-blue-70)", soft: "var(--luxia-blue-20)", glow: "var(--luxia-purple-30)", eye: "var(--luxia-surface)" },
  sunlit: { main: "var(--luxia-purple-40)", deep: "var(--luxia-purple-60)", soft: "var(--luxia-blue-10)", glow: "var(--luxia-data-yellow)", eye: "var(--luxia-surface)" },
};

export const AGENT_ACCENT_LABEL: Record<AgentAccent, string> = {
  violet: "Violet",
  sky: "Sky",
  lavender: "Lavender",
  midnight: "Midnight",
  ocean: "Ocean",
  sunlit: "Sunlit",
};

export const AGENT_CHARACTER_LABEL: Record<AgentCharacter, string> = {
  orbit: "Orbit",
  prism: "Prism",
  bloom: "Bloom",
  beacon: "Beacon",
  comet: "Comet",
  spark: "Spark",
};

const CX = 70;
const CY = 54;

/** The body silhouette of each character, centred on (CX, CY). */
function Body({ character, fill }: { character: AgentCharacter; fill: string }) {
  switch (character) {
    case "prism":
      return <path d="M70 29 L92 41.5 Q95 43.2 95 46.6 L95 63.4 Q95 66.8 92 68.5 L73 79.4 Q70 81 67 79.4 L48 68.5 Q45 66.8 45 63.4 L45 46.6 Q45 43.2 48 41.5 L67 30.6 Q70 29 70 29Z" fill={fill} />;
    case "bloom":
      return (
        <g fill={fill}>
          <circle cx={CX} cy={CY - 13} r="13" />
          <circle cx={CX + 13} cy={CY} r="13" />
          <circle cx={CX} cy={CY + 13} r="13" />
          <circle cx={CX - 13} cy={CY} r="13" />
          <circle cx={CX} cy={CY} r="16" />
        </g>
      );
    case "beacon":
      return <rect x={CX - 18} y={CY - 25} width="36" height="50" rx="18" fill={fill} />;
    case "comet":
      return <circle cx={CX + 2} cy={CY} r="22" fill={fill} />;
    case "spark":
      return <rect x={CX - 23} y={CY - 20} width="46" height="42" rx="15" fill={fill} />;
    case "orbit":
    default:
      return <circle cx={CX} cy={CY} r="23" fill={fill} />;
  }
}

/** Character accessories drawn behind or above the body. */
function Accessory({ character, tokens, position }: { character: AgentCharacter; tokens: AccentTokens; position: "back" | "front" }) {
  if (character === "beacon" && position === "front") {
    return (
      <g>
        <path d={`M${CX} ${CY - 25} L${CX} ${CY - 33}`} stroke={tokens.deep} strokeWidth="2" strokeLinecap="round" />
        <circle cx={CX} cy={CY - 36} r="4.2" fill={tokens.glow} />
        <circle cx={CX} cy={CY - 36} r="7.5" fill={tokens.glow} fillOpacity="0.28" />
      </g>
    );
  }
  if (character === "comet" && position === "back") {
    return (
      <g fill="none" strokeLinecap="round" stroke={tokens.main}>
        <path d={`M${CX - 22} ${CY - 8} C${CX - 36} ${CY - 12} ${CX - 44} ${CY - 6} ${CX - 52} ${CY - 12}`} strokeWidth="4" strokeOpacity="0.45" />
        <path d={`M${CX - 21} ${CY + 3} C${CX - 38} ${CY + 3} ${CX - 46} ${CY + 9} ${CX - 58} ${CY + 5}`} strokeWidth="5" strokeOpacity="0.3" />
        <path d={`M${CX - 17} ${CY + 13} C${CX - 30} ${CY + 18} ${CX - 38} ${CY + 22} ${CX - 47} ${CY + 21}`} strokeWidth="3" strokeOpacity="0.38" />
      </g>
    );
  }
  if (character === "spark" && position === "front") {
    return (
      <path
        d={`M${CX} ${CY - 34} Q${CX + 1.6} ${CY - 26.6} ${CX + 7} ${CY - 25} Q${CX + 1.6} ${CY - 23.4} ${CX} ${CY - 16} Q${CX - 1.6} ${CY - 23.4} ${CX - 7} ${CY - 25} Q${CX - 1.6} ${CY - 26.6} ${CX} ${CY - 34}Z`}
        fill={tokens.glow}
      />
    );
  }
  if (character === "bloom" && position === "front") {
    return <circle cx={CX + 17} cy={CY - 17} r="3.4" fill={tokens.glow} />;
  }
  return null;
}

function Face({ tokens, character }: { tokens: AccentTokens; character: AgentCharacter }) {
  const y = character === "beacon" ? CY - 4 : CY - 2;
  const x = character === "comet" ? CX + 4 : CX;
  return (
    <g>
      <rect x={x - 9.5} y={y - 4.6} width="5" height="7.2" rx="2.5" fill={tokens.eye} />
      <rect x={x + 4.5} y={y - 4.6} width="5" height="7.2" rx="2.5" fill={tokens.eye} />
      <path d={`M${x - 5} ${y + 7} Q${x} ${y + 11} ${x + 5} ${y + 7}`} fill="none" stroke={tokens.eye} strokeWidth="2" strokeLinecap="round" />
      <circle cx={x - 13} cy={y + 6} r="3" fill={tokens.glow} fillOpacity="0.45" />
      <circle cx={x + 13} cy={y + 6} r="3" fill={tokens.glow} fillOpacity="0.45" />
    </g>
  );
}

function Sparkle({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  const s = size;
  return <path d={`M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z`} fill={fill} />;
}

/** Points on the orbit (ellipse rx 54, ry 16, tilted) where satellites sit. */
const SATELLITES = [
  { x: 120, y: 44 },
  { x: 22, y: 66 },
  { x: 104, y: 70 },
];

export function AgentArt({
  character,
  accent,
  kind,
  satellites = 2,
  className = "",
  title,
}: {
  character: AgentCharacter;
  accent: AgentAccent;
  kind: "personal" | "constellation";
  /** Capability satellites, one per Tool (0–3). */
  satellites?: number;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const tokens = AGENT_ACCENT_TOKENS[accent];
  const body = `agent-body-${uid}`;
  const shine = `agent-shine-${uid}`;
  const count = Math.max(0, Math.min(3, satellites));
  const orbit = "M16 60 C 30 38, 110 30, 124 44 C 132 54, 96 78, 46 76 C 26 75, 12 69, 16 60Z";
  return (
    <svg
      viewBox="0 0 140 104"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      className={`block shrink-0 ${className}`}
      data-agent-art={character}
      data-agent-accent={accent}
      data-agent-kind={kind}
    >
      <defs>
        <linearGradient id={body} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={tokens.main} />
          <stop offset="1" stopColor={tokens.deep} />
        </linearGradient>
        <radialGradient id={shine} cx="0.35" cy="0.25" r="0.6">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Soft halo, like the Galaxy and Project art. */}
      <circle cx={CX} cy={CY} r="44" fill={tokens.soft} style={{ fillOpacity: "var(--agent-art-halo-opacity, 0.7)" }} />
      <circle cx={CX} cy={CY} r="34" fill={tokens.soft} style={{ fillOpacity: "var(--agent-art-halo-inner-opacity, 0.9)" }} />
      {/* Orbit: back half. */}
      {kind === "personal" ? (
        <path d={orbit} fill="none" stroke={tokens.main} strokeOpacity="0.5" strokeWidth="1.6" />
      ) : (
        <g fill="none">
          <path d={orbit} stroke={tokens.main} strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="1.5 4.5" strokeLinecap="round" />
          <path d="M22 66 L38 34 L58 22" stroke={tokens.deep} strokeOpacity="0.5" strokeWidth="1.1" />
          <circle cx="38" cy="34" r="2.6" fill={tokens.glow} />
          <circle cx="58" cy="22" r="2" fill={tokens.main} />
        </g>
      )}
      <Accessory character={character} tokens={tokens} position="back" />
      {/* Body with a soft shine and a gentle shadow for depth. */}
      <ellipse cx={CX} cy={CY + 30} rx="20" ry="3.2" fill={tokens.deep} fillOpacity="0.16" />
      <Body character={character} fill={`url(#${body})`} />
      <Body character={character} fill={`url(#${shine})`} />
      <Face tokens={tokens} character={character} />
      <Accessory character={character} tokens={tokens} position="front" />
      {/* Capability satellites: one per Tool. */}
      {SATELLITES.slice(0, count).map((point, index) => (
        <g key={index}>
          <circle cx={point.x} cy={point.y} r="7.2" fill="var(--luxia-surface)" stroke={tokens.main} strokeWidth="1.4" />
          <circle cx={point.x} cy={point.y} r="3" fill={index === 0 ? tokens.deep : index === 1 ? tokens.glow : tokens.main} />
        </g>
      ))}
      <Sparkle x={112} y={18} size={4.5} fill={tokens.glow} />
      <Sparkle x={26} y={30} size={3} fill={tokens.main} />
    </svg>
  );
}

/** Compact avatar of an agent (lists, chips, the chat header): body and face only. */
export function AgentAvatar({ character, accent, size = 32, className = "" }: { character: AgentCharacter; accent: AgentAccent; size?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const tokens = AGENT_ACCENT_TOKENS[accent];
  return (
    <svg viewBox="38 14 64 76" width={size} height={size * (76 / 64)} aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-agent-avatar={character}>
      <defs>
        <linearGradient id={`agent-avatar-${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={tokens.main} />
          <stop offset="1" stopColor={tokens.deep} />
        </linearGradient>
      </defs>
      <circle cx={CX} cy={CY} r="31" fill={tokens.soft} />
      <Body character={character} fill={`url(#agent-avatar-${uid})`} />
      <Face tokens={tokens} character={character} />
      <Accessory character={character} tokens={tokens} position="front" />
    </svg>
  );
}

/** A small cluster of agents (collection tiles): three companions at different depths. */
export function AgentsClusterArt({ agents, className = "" }: { agents: ReadonlyArray<{ character: AgentCharacter; accent: AgentAccent }>; className?: string }) {
  const shown = agents.slice(0, 3);
  const slots = [
    { x: 6, y: 18, w: 58 },
    { x: 76, y: 22, w: 54 },
    { x: 40, y: 0, w: 66 },
  ];
  return (
    <div className={`relative ${className}`} aria-hidden data-agents-cluster="">
      <svg viewBox="0 0 140 104" className="absolute inset-0 h-full w-full" focusable="false">
        <ellipse cx="70" cy="58" rx="64" ry="40" fill="var(--luxia-opacity-brand-secondary-08)" />
        <path d="M14 70 C 40 40, 100 38, 128 58" fill="none" stroke="var(--luxia-purple-30)" strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="1.5 4" strokeLinecap="round" />
      </svg>
      {shown.map((agent, index) => {
        const slot = slots[shown.length === 1 ? 2 : index];
        return (
          <span key={index} className="absolute" style={{ left: `${(slot.x / 140) * 100}%`, top: `${(slot.y / 104) * 100}%`, width: `${(slot.w / 140) * 100}%`, zIndex: index === 2 ? 2 : 1 }}>
            <AgentAvatar character={agent.character} accent={agent.accent} size={200} className="h-auto w-full" />
          </span>
        );
      })}
    </div>
  );
}
