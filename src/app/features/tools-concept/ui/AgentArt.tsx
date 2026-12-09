import { useId, type ReactNode } from "react";
import type { AgentAccent, AgentCharacter } from "../behaviour";
import "./agentArt.css";

/**
 * Chat-shortcut illustration family (Tools Concept Demo only).
 *
 * Built only from the approved Home illustration language (ProjectTrayArt, GalaxyArt, DashboardBoardArt,
 * ChatBubblesArt): 140×104 viewBox, a soft halo that follows the tile surface (lighter on Featured),
 * white "paper" shapes outlined in purple-20/30, purple-50/60/70 fills, the brand tertiary as the one
 * cool accent, slight rotations. No faces, no characters, no mascots.
 *
 * Three studies are kept for review (see the Illustration studies screen):
 *   A · Orbital geometry — a Luxia core with Tool satellites on an orbit.
 *   B · Layered forms — rotated cards: instructions and Tool chips on paper.
 *   C · Connected capability — a paper card holding a small knowledge network linked to Tool tiles.
 * C is the PROVISIONAL default. The choice is reversible through DEFAULT_ART_STUDY alone.
 *
 * Variation is deterministic from the shortcut's id (no illustration or colour pickers). Personal
 * configurations carry a small person badge; shared Constellations use dotted links and a tertiary
 * ring (the Galaxy cue). `character` / `accent` are accepted for stored-data compatibility only.
 */

export type ArtStudy = "A" | "B" | "C";
export const ART_STUDIES: ReadonlyArray<{ id: ArtStudy; name: string; summary: string }> = [
  { id: "A", name: "Orbital geometry", summary: "A Luxia core with Tool satellites on an orbit. Clear, but close to the Galaxy art." },
  { id: "B", name: "Layered forms", summary: "Rotated cards: instructions and Tool chips on paper. Very native, less distinctive." },
  { id: "C", name: "Connected capability", summary: "A knowledge card whose network connects to Tool tiles. Explains context + Tools at a glance." },
];
/** Provisional choice (reversible): change this one constant to switch every shortcut illustration. */
export const DEFAULT_ART_STUDY: ArtStudy = "C";

type Kind = "personal" | "constellation";

const P10 = "var(--luxia-purple-10)";
const P20 = "var(--luxia-purple-20)";
const P30 = "var(--luxia-purple-30)";
const P40 = "var(--luxia-purple-40)";
const P50 = "var(--luxia-purple-50)";
const P60 = "var(--luxia-purple-60)";
const P70 = "var(--luxia-purple-70)";
const PAPER = "#FFFFFF";
const TERTIARY = "var(--luxia-brand-tertiary)";
const HALO = "var(--config-art-halo, var(--luxia-opacity-brand-secondary-12))";

function hash(seed: string | undefined): number {
  let value = 2166136261;
  for (const char of seed ?? "") value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

/** The Luxia four-point star (Helios language). */
function Star({ x, y, size, fill = PAPER }: { x: number; y: number; size: number; fill?: string }) {
  return <path d={`M${x} ${y - size} Q${x} ${y} ${x + size} ${y} Q${x} ${y} ${x} ${y + size} Q${x} ${y} ${x - size} ${y} Q${x} ${y} ${x} ${y - size}Z`} fill={fill} />;
}

/** A Tool tile: white paper square with an abstract capability glyph (never a real logo). */
function ToolTile({ x, y, size, variant }: { x: number; y: number; size: number; variant: number }) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const g = size * 0.36;
  return (
    <g data-config-art-tool="">
      <rect x={x} y={y} width={size} height={size} rx={size * 0.3} fill={PAPER} stroke={P30} strokeWidth="1.2" />
      {variant % 3 === 0 ? <rect x={cx - g / 2} y={cy - g / 2} width={g} height={g} rx={g * 0.25} fill={P50} /> : null}
      {variant % 3 === 1 ? <circle cx={cx} cy={cy} r={g / 2} fill={P50} /> : null}
      {variant % 3 === 2 ? (
        <>
          <rect x={cx - g / 2} y={cy - g / 2} width={g} height={g * 0.32} rx={g * 0.16} fill={P40} />
          <rect x={cx - g / 2} y={cy + g * 0.18} width={g * 0.7} height={g * 0.32} rx={g * 0.16} fill={P50} />
        </>
      ) : null}
    </g>
  );
}

/** Personal configurations: a generic person glyph on a small paper disc (no facial features). */
function PersonBadge({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g data-config-art-personal="">
      <circle cx={x} cy={y} r={r} fill={PAPER} stroke={P20} strokeWidth="1.1" />
      <circle cx={x} cy={y - r * 0.22} r={r * 0.26} fill={P60} />
      <path d={`M${x - r * 0.46} ${y + r * 0.5} a${r * 0.46} ${r * 0.4} 0 0 1 ${r * 0.92} 0Z`} fill={P60} />
    </g>
  );
}

function Link({ d, kind }: { d: string; kind: Kind }) {
  return kind === "constellation"
    ? <path d={d} fill="none" stroke={P40} strokeWidth="1.3" strokeDasharray="1.5 3.5" strokeLinecap="round" />
    : <path d={d} fill="none" stroke={P30} strokeWidth="1.4" strokeLinecap="round" />;
}

/* ---------- Study C · Connected capability (provisional default) ---------- */

const C_LAYOUTS = [
  [{ x: 79, y: 31 }, { x: 77, y: 58 }, { x: 52, y: 64 }],
  [{ x: 80, y: 40 }, { x: 70, y: 63 }, { x: 47, y: 62 }],
  [{ x: 77, y: 27 }, { x: 81, y: 52 }, { x: 58, y: 66 }],
];
const C_TOOL_SLOTS = [
  { x: 103, y: 22, from: (n: { x: number; y: number }) => `M${n.x + 3} ${n.y} L103 31` },
  { x: 108, y: 58, from: (n: { x: number; y: number }) => `M${n.x + 3} ${n.y} L108 67` },
  { x: 14, y: 58, from: (n: { x: number; y: number }) => `M${n.x - 3} ${n.y} L32 67` },
];

function StudyC({ kind, tools, seed }: { kind: Kind; tools: number; seed: number }) {
  const nodes = C_LAYOUTS[seed % C_LAYOUTS.length];
  const primary = { x: 58, y: 42 };
  return (
    <>
      <circle cx="70" cy="52" r="46" fill={HALO} />
      {/* Links from the card's network out to the Tool tiles (drawn first, under the card edge). */}
      {C_TOOL_SLOTS.slice(0, tools).map((slot, index) => <Link key={index} d={slot.from(nodes[index])} kind={kind} />)}
      <g transform="rotate(-5 63 48)">
        <rect x="34" y="16" width="58" height="64" rx="12" fill={PAPER} stroke={P20} strokeWidth="1.2" />
        {nodes.map((node, index) => <Link key={index} d={`M${primary.x} ${primary.y} L${node.x} ${node.y}`} kind={kind} />)}
        {nodes.map((node, index) => <circle key={index} cx={node.x} cy={node.y} r={index === 2 ? 3 : 3.4} fill={index === 2 ? P40 : P50} />)}
        {kind === "constellation" ? <rect x="47" y="31" width="22" height="22" rx="7.5" fill="none" stroke={TERTIARY} strokeWidth="1.5" /> : null}
        <rect x="50" y="34" width="16" height="16" rx="5" fill={P60} />
        <Star x={58} y={42} size={5} />
        <rect x="42" y="70" width="22" height="3.6" rx="1.8" fill={P20} />
      </g>
      {C_TOOL_SLOTS.slice(0, tools).map((slot, index) => <ToolTile key={index} x={slot.x} y={slot.y} size={18} variant={seed + index} />)}
      {kind === "personal" ? <PersonBadge x={38} y={20} /> : null}
    </>
  );
}

/* ---------- Study A · Orbital geometry ---------- */

function StudyA({ kind, tools, seed, gradient }: { kind: Kind; tools: number; seed: number; gradient: string }) {
  const cx = 72;
  const cy = 54;
  const angles = [[205, 335, 80], [190, 320, 100], [215, 350, 60]][seed % 3];
  const point = (deg: number) => {
    const t = (deg * Math.PI) / 180;
    const x = 52 * Math.cos(t);
    const y = 19 * Math.sin(t);
    const r = (-12 * Math.PI) / 180;
    return { x: cx + x * Math.cos(r) - y * Math.sin(r), y: cy + x * Math.sin(r) + y * Math.cos(r) };
  };
  return (
    <>
      <circle cx={cx} cy="52" r="46" fill={HALO} />
      <ellipse cx={cx} cy={cy} rx="52" ry="19" transform={`rotate(-12 ${cx} ${cy})`} fill="none"
        stroke={kind === "constellation" ? P40 : P30} strokeWidth="1.4" strokeDasharray={kind === "constellation" ? "1.5 3.5" : undefined} strokeLinecap="round" />
      {kind === "constellation" ? <rect x="52" y="34" width="40" height="40" rx="13" fill="none" stroke={TERTIARY} strokeWidth="1.5" /> : null}
      <rect x="56" y="38" width="32" height="32" rx="10" fill={`url(#${gradient})`} />
      <Star x={72} y={54} size={8} />
      {angles.slice(0, tools).map((deg, index) => {
        const p = point(deg);
        return <ToolTile key={index} x={p.x - 8} y={p.y - 8} size={16} variant={seed + index} />;
      })}
      {kind === "personal" ? <PersonBadge x={91} y={36} /> : null}
    </>
  );
}

/* ---------- Study B · Layered forms ---------- */

function StudyB({ kind, tools, seed }: { kind: Kind; tools: number; seed: number }) {
  const lineWidths = [[40, 30], [34, 40], [38, 24]][seed % 3];
  return (
    <>
      <circle cx="74" cy="52" r="46" fill={HALO} />
      <rect x="64" y="12" width="50" height="58" rx="11" fill={kind === "constellation" ? P20 : P30} stroke={kind === "constellation" ? TERTIARY : "none"} strokeWidth="1.4" transform="rotate(9 89 41)" />
      {kind === "constellation" ? (
        <g>
          <Link d="M104 24 L118 14 L126 26" kind={kind} />
          <circle cx="118" cy="14" r="2.4" fill={P50} />
          <circle cx="126" cy="26" r="2" fill={P40} />
        </g>
      ) : null}
      <g transform="rotate(-6 63 52)">
        <rect x="34" y="20" width="58" height="66" rx="12" fill={PAPER} stroke={P20} strokeWidth="1.2" />
        <rect x="42" y="28" width="13" height="13" rx="4" fill={P60} />
        <Star x={48.5} y={34.5} size={4} />
        <rect x="59" y="29.5" width="24" height="3.6" rx="1.8" fill={P30} />
        <rect x="59" y="36" width="16" height="3.6" rx="1.8" fill={P20} />
        <rect x="42" y="49" width={lineWidths[0]} height="3.6" rx="1.8" fill={P20} />
        <rect x="42" y="56" width={lineWidths[1]} height="3.6" rx="1.8" fill={P20} />
        {Array.from({ length: tools }, (_, index) => (
          <g key={index}>
            <rect x={42 + index * 15} y="67" width="12" height="9" rx="4.5" fill={P10} stroke={P30} strokeWidth="1" />
            <circle cx={48 + index * 15} cy="71.5" r="2" fill={index === 0 ? P60 : P50} />
          </g>
        ))}
      </g>
      {kind === "personal" ? <PersonBadge x={94} y={82} /> : null}
    </>
  );
}

export function AgentArt({
  kind,
  satellites = 2,
  seed,
  study = DEFAULT_ART_STUDY,
  className = "",
  title,
}: {
  /** Kept for stored-data compatibility; not drawn. */
  character?: AgentCharacter;
  /** Kept for stored-data compatibility; not drawn. */
  accent?: AgentAccent;
  kind: Kind;
  /** Tool tiles drawn (1–3); reflects the number of Tools, never their names. */
  satellites?: number;
  /** Stable id (the shortcut's key) for deterministic variation. */
  seed?: string;
  study?: ArtStudy;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradient = `config-art-core-${uid}`;
  const tools = Math.max(1, Math.min(3, satellites || 1));
  const variant = hash(seed);
  return (
    <svg
      viewBox="0 0 140 104"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      className={`block shrink-0 ${className}`}
      data-config-art={study}
      data-agent-kind={kind}
    >
      <defs>
        <linearGradient id={gradient} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor={P50} />
          <stop offset="1" stopColor={P70} />
        </linearGradient>
      </defs>
      {study === "A" ? <StudyA kind={kind} tools={tools} seed={variant} gradient={gradient} /> : null}
      {study === "B" ? <StudyB kind={kind} tools={tools} seed={variant} /> : null}
      {study === "C" ? <StudyC kind={kind} tools={tools} seed={variant} /> : null}
    </svg>
  );
}

/** Compact mark (lists, collection rows, small tiles) in a 40×40 box. */
function markContent(study: ArtStudy, kind: Kind, seed: number): ReactNode {
  const dashed = kind === "constellation" ? "1.3 2.8" : undefined;
  const link = kind === "constellation" ? P40 : P30;
  if (study === "A") {
    return (
      <>
        <ellipse cx="20" cy="21" rx="17" ry="6.5" transform="rotate(-12 20 21)" fill="none" stroke={link} strokeWidth="1.2" strokeDasharray={dashed} />
        {kind === "constellation" ? <rect x="10" y="11" width="20" height="20" rx="7" fill="none" stroke={TERTIARY} strokeWidth="1.2" /> : null}
        <rect x="12.5" y="13.5" width="15" height="15" rx="5" fill={P60} />
        <Star x={20} y={21} size={4.2} />
        <rect x={seed % 2 ? 31 : 2.5} y={seed % 2 ? 14 : 22} width="7" height="7" rx="2.2" fill={PAPER} stroke={P30} strokeWidth="1" />
      </>
    );
  }
  if (study === "B") {
    return (
      <>
        <rect x="15" y="6" width="19" height="23" rx="5" fill={kind === "constellation" ? P20 : P30} stroke={kind === "constellation" ? TERTIARY : "none"} strokeWidth="1.1" transform="rotate(9 24 17)" />
        <rect x="7" y="10" width="21" height="25" rx="5.5" fill={PAPER} stroke={P20} strokeWidth="1" transform="rotate(-6 17 22)" />
        <rect x="10.5" y="14" width="7" height="7" rx="2.2" fill={P60} transform="rotate(-6 17 22)" />
        <rect x="10.5" y="25" width="13" height="2.4" rx="1.2" fill={P20} transform="rotate(-6 17 22)" />
      </>
    );
  }
  const a = seed % 2 ? { x: 32, y: 10 } : { x: 33, y: 17 };
  const b = seed % 2 ? { x: 8, y: 31 } : { x: 11, y: 33 };
  return (
    <>
      <path d={`M20 20 L${a.x} ${a.y} M20 20 L${b.x} ${b.y}`} stroke={link} strokeWidth="1.3" strokeDasharray={dashed} strokeLinecap="round" />
      <circle cx={a.x} cy={a.y} r="2.6" fill={P50} />
      <circle cx={b.x} cy={b.y} r="2.4" fill={P40} />
      {kind === "constellation" ? <rect x="9.5" y="9.5" width="21" height="21" rx="7" fill="none" stroke={TERTIARY} strokeWidth="1.3" /> : null}
      <rect x="12" y="12" width="16" height="16" rx="5" fill={P60} />
      <Star x={20} y={20} size={4.5} />
    </>
  );
}

export function AgentAvatar({
  kind = "personal",
  seed,
  study = DEFAULT_ART_STUDY,
  size = 32,
  className = "",
}: {
  character?: AgentCharacter;
  accent?: AgentAccent;
  kind?: Kind;
  seed?: string;
  study?: ArtStudy;
  size?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-config-mark={study} data-agent-kind={kind}>
      <circle cx="20" cy="20" r="19" fill={HALO} />
      {markContent(study, kind, hash(seed))}
      {kind === "personal" ? <PersonBadge x={31} y={31} r={5.5} /> : null}
    </svg>
  );
}

/** Collection art: up to three paper cards fanned with depth, each carrying a shortcut mark. */
export function AgentsClusterArt({
  agents,
  study = DEFAULT_ART_STUDY,
  className = "",
}: {
  agents: ReadonlyArray<{ character?: AgentCharacter; accent?: AgentAccent; kind?: Kind; seed?: string }>;
  study?: ArtStudy;
  className?: string;
}) {
  const shown = agents.length ? agents.slice(0, 3) : [{ kind: "personal" as Kind, seed: "empty" }];
  const slots = [
    { x: 16, y: 26, rotate: -10 },
    { x: 80, y: 24, rotate: 9 },
    { x: 47, y: 14, rotate: -2 },
  ];
  const order = shown.length === 1 ? [2] : shown.length === 2 ? [0, 1] : [0, 1, 2];
  return (
    <svg viewBox="0 0 140 104" aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-config-cluster={study} data-agents-cluster="">
      <circle cx="70" cy="52" r="46" fill={HALO} />
      {order.map((slotIndex, index) => {
        const slot = slots[slotIndex];
        const agent = shown[index];
        const kind = agent.kind ?? "personal";
        return (
          <g key={index} transform={`rotate(${slot.rotate} ${slot.x + 22} ${slot.y + 28})`}>
            <rect x={slot.x} y={slot.y} width="44" height="56" rx="10" fill={PAPER} stroke={P20} strokeWidth="1.2" />
            <svg x={slot.x + 7} y={slot.y + 8} width="30" height="30" viewBox="0 0 40 40">{markContent(study, kind, hash(agent.seed))}</svg>
            <rect x={slot.x + 9} y={slot.y + 43} width="20" height="3.4" rx="1.7" fill={P20} />
          </g>
        );
      })}
    </svg>
  );
}
