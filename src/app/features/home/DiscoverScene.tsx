import type { CSSProperties, ReactNode } from "react";
import "./discoverScene.css";

export type DiscoverSceneKind = "ask" | "galaxy" | "write" | "verify" | "dashboards" | "knowledge" | "data" | "vidget";

const INK = "var(--luxia-purple-70)";
const PURPLE = "var(--luxia-purple-50)";
const VIOLET = "var(--luxia-purple-60)";
const LILAC = "var(--luxia-purple-20)";
const LAVENDER = "var(--luxia-purple-10)";
const SKY = "var(--luxia-brand-tertiary)";
const SUN = "var(--luxia-data-yellow)";
const PAPER = "var(--luxia-surface)";
const MIST = "var(--luxia-border-default)";
// Review outcomes, as in the VerifAI illustration.
const MET = "var(--luxia-success)";
const NOT_MET = "var(--luxia-error)";
const REVIEW = "var(--luxia-warning-50)";

/**
 * A looping motion layer (discoverScene.css). It wraps existing shapes without changing them.
 * - bob: up and down by `amp` px (default -3).
 * - drift: diagonally by `x`/`y` px.
 * - tilt: rotates by `deg` around `origin` (viewBox units), e.g. a pen around its tip.
 * - grow: stretches horizontally from its left edge (a line being written).
 * - rise: stretches vertically from its bottom edge (a bar in a chart).
 * - pulse: fades between `low` and full opacity.
 * Durations are 1.8–3.6 s; `delay` offsets a layer within its cycle (negative = already running).
 * The loops run only while Discover is visible and not paused, and never with reduced motion.
 */
function Loop({
  kind,
  dur,
  delay = 0,
  amp,
  x,
  y,
  deg,
  low,
  origin,
  children,
}: {
  kind: "bob" | "drift" | "tilt" | "grow" | "rise" | "pulse";
  dur: number;
  delay?: number;
  amp?: number;
  x?: number;
  y?: number;
  deg?: number;
  low?: number;
  origin?: string;
  children: ReactNode;
}) {
  const style: Record<string, string> = {
    "--lx-dur": `${dur}ms`,
    "--lx-delay": `${delay}ms`,
  };
  if (amp !== undefined) style["--lx-amp"] = `${amp}px`;
  if (x !== undefined) style["--lx-x"] = `${x}px`;
  if (y !== undefined) style["--lx-y"] = `${y}px`;
  if (deg !== undefined) style["--lx-deg"] = `${deg}deg`;
  if (low !== undefined) style["--lx-low"] = String(low);
  if (origin) {
    style.transformBox = "view-box";
    style.transformOrigin = origin;
  }
  return <g className={`lx-loop lx-loop-${kind}`} style={style as CSSProperties}>{children}</g>;
}

function Spark({ x, y, size = 1, color = SUN, delay = 0 }: { x: number; y: number; size?: number; color?: string; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="lx-loop lx-loop-turn" style={{ "--lx-dur": "3200ms", "--lx-delay": `${delay}ms` } as CSSProperties}>
        <path
          transform={`scale(${size})`}
          d="M0 -9C1.2 -2.6 2.6 -1.2 9 0C2.6 1.2 1.2 2.6 0 9C-1.2 2.6 -2.6 1.2 -9 0C-2.6 -1.2 -1.2 -2.6 0 -9Z"
          fill={color}
        />
      </g>
    </g>
  );
}

/** Ask a Project: a question travels through the Project's knowledge and comes back as an answer with its source. */
function AskScene() {
  return (
    <>
      <ellipse cx="128" cy="86" rx="104" ry="58" fill={LAVENDER} opacity="0.55" />
      {/* The Project's knowledge: links carry a steady flow and the nodes rise in turn. */}
      <g className="lx-loop lx-loop-flow" style={{ "--lx-dur": "1800ms", "--lx-flow": "-12" } as CSSProperties} stroke={LILAC} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" fill="none">
        <path d="M150 34 L178 24 L204 44 L178 62 L214 76" />
        <path d="M178 24 L186 8" />
      </g>
      <Loop kind="bob" dur={1600} delay={0} amp={-2.5}><circle cx="150" cy="34" r="5" fill={VIOLET} /></Loop>
      <Loop kind="bob" dur={1600} delay={-400} amp={-2.5}><circle cx="178" cy="24" r="6.5" fill={INK} /></Loop>
      <Loop kind="bob" dur={1600} delay={-800} amp={-2.5}><circle cx="204" cy="44" r="5" fill={PURPLE} /></Loop>
      <Loop kind="bob" dur={1600} delay={-1200} amp={-2.5}><circle cx="178" cy="62" r="4.5" fill={SKY} /></Loop>
      <Loop kind="bob" dur={1600} delay={-200} amp={-2}><circle cx="214" cy="76" r="4" fill={VIOLET} /></Loop>
      <circle cx="186" cy="8" r="3" fill={LILAC} />
      {/* The question bubble and the answer bubble breathe in opposite phase. */}
      <Loop kind="bob" dur={3200} amp={-3}>
        <rect x="18" y="26" width="104" height="48" rx="20" fill={INK} />
        <path d="M38 74 L30 92 L58 74Z" fill={INK} />
        <circle cx="44" cy="50" r="13" fill={PURPLE} />
        <path d="M40 45.5a4.5 4.5 0 1 1 6 4.2c-1.4.6-2 1.4-2 2.8" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
        <circle cx="44" cy="57" r="1.9" fill={PAPER} />
        <rect x="64" y="41" width="44" height="6" rx="3" fill={PAPER} opacity="0.95" />
        <rect x="64" y="53" width="30" height="6" rx="3" fill={PAPER} opacity="0.55" />
      </Loop>
      {/* The question's path to the answer: its dashes travel continuously. */}
      <path className="lx-loop lx-loop-flow" style={{ "--lx-dur": "1200ms", "--lx-flow": "-16" } as CSSProperties} d="M118 52 C142 54 150 70 148 86" fill="none" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="3 5" strokeLinecap="round" />
      <Loop kind="bob" dur={3200} delay={-1600} amp={-3}>
        <rect x="92" y="88" width="132" height="58" rx="20" fill={PAPER} stroke={LILAC} strokeWidth="2" />
        <path d="M204 146 L214 158 L190 146Z" fill={PAPER} />
        <rect x="108" y="102" width="86" height="7" rx="3.5" fill={INK} />
        <rect x="108" y="115" width="62" height="7" rx="3.5" fill={MIST} />
        {/* The source chip glows softly: the answer comes with its source. */}
        <Loop kind="pulse" dur={1600} low={0.7}>
          <rect x="108" y="128" width="58" height="12" rx="6" fill={SKY} />
          <rect x="114" y="132" width="8" height="4" rx="1" fill={INK} />
          <rect x="126" y="132" width="32" height="4" rx="2" fill={INK} opacity="0.7" />
        </Loop>
      </Loop>
      <Spark x={226} y={16} size={0.9} />
      <Spark x={86} y={106} size={0.6} color={PURPLE} delay={-1600} />
    </>
  );
}

/** Write or improve: a rough line is crossed out and rewritten as a clearer one, with the pen still moving. */
function WriteScene() {
  return (
    <>
      <circle cx="176" cy="66" r="62" fill={LAVENDER} opacity="0.5" />
      <g transform="rotate(-5 96 82)">
        <rect x="30" y="16" width="132" height="128" rx="14" fill={PAPER} stroke={LILAC} strokeWidth="2" />
        <rect x="48" y="36" width="60" height="9" rx="4.5" fill={INK} />
        <rect x="48" y="56" width="92" height="6" rx="3" fill={MIST} />
        <rect x="48" y="70" width="80" height="6" rx="3" fill={MIST} />
        <path d="M46 73 H132" stroke={VIOLET} strokeWidth="2.5" strokeLinecap="round" />
        {/* The rewritten passage: its highlight breathes and its two lines are written out in turn. */}
        <Loop kind="pulse" dur={2400} low={0.6}>
          <rect x="42" y="84" width="104" height="30" rx="9" fill={LILAC} opacity="0.55" />
        </Loop>
        <Loop kind="grow" dur={2400}><rect x="50" y="92" width="84" height="6" rx="3" fill={PURPLE} /></Loop>
        <Loop kind="grow" dur={2400} delay={-600}><rect x="50" y="103" width="56" height="6" rx="3" fill={PURPLE} /></Loop>
        <rect x="48" y="124" width="70" height="6" rx="3" fill={MIST} />
      </g>
      <path d="M150 128 C170 112 186 140 206 124 C216 116 222 120 228 128" fill="none" stroke={PURPLE} strokeWidth="5" strokeLinecap="round" />
      {/* The pen writes: it rocks around its tip. */}
      <Loop kind="tilt" dur={1200} deg={-6} origin="163px 87px">
        <g transform="translate(190 52) rotate(38)">
          <rect x="-9" y="-46" width="18" height="70" rx="5" fill={INK} />
          <rect x="-9" y="-46" width="18" height="12" rx="5" fill={SKY} />
          <path d="M-9 24 L0 44 L9 24Z" fill={SUN} />
          <path d="M-3 36 L0 44 L3 36Z" fill={INK} />
        </g>
      </Loop>
      <Loop kind="bob" dur={2400} delay={-1200} amp={-2.5}>
        <rect x="168" y="12" width="46" height="24" rx="12" fill={INK} />
        <text x="191" y="29" textAnchor="middle" fontFamily="Nunito, sans-serif" fontSize="14" fontWeight="800" fill={PAPER}>Aa</text>
      </Loop>
      <Spark x={22} y={30} size={0.8} />
      <Spark x={222} y={96} size={0.6} color={PURPLE} delay={-1600} />
    </>
  );
}

/**
 * Browse your data: the kinds of Data Sources Luxia works with (a database, a spreadsheet and a
 * document) side by side, with a lens browsing them. No chart: the destination lists sources.
 */
function DataScene() {
  return (
    <>
      <ellipse cx="120" cy="96" rx="110" ry="52" fill={LAVENDER} opacity="0.55" />
      <path d="M22 118 L104 96 L192 118 L110 142Z" fill={PAPER} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
      <g stroke={LILAC} strokeWidth="1.5">
        <path d="M42.5 112.5 L130.5 136.5" />
        <path d="M63 107 L151 131" />
        <path d="M83.5 101.5 L171.5 125.5" />
        <path d="M48 126 L130 104" />
        <path d="M76 133 L158 111" />
      </g>
      {/* The three sources rise in turn, like a wave passing along the shelf. */}
      <Loop kind="bob" dur={1800} amp={-4}>
        <rect x="46" y="52" width="40" height="50" fill={INK} />
        <ellipse cx="66" cy="102" rx="20" ry="7" fill={INK} />
        <path d="M46 68 A20 7 0 0 0 86 68" fill="none" stroke={VIOLET} strokeWidth="2" />
        <path d="M46 84 A20 7 0 0 0 86 84" fill="none" stroke={VIOLET} strokeWidth="2" />
        <ellipse cx="66" cy="52" rx="20" ry="7" fill={PURPLE} />
      </Loop>
      <Loop kind="bob" dur={1800} delay={-600} amp={-4}>
        <rect x="96" y="34" width="46" height="60" rx="7" fill={PAPER} stroke={LILAC} strokeWidth="2" />
        <path d="M96 41 A7 7 0 0 1 103 34 H135 A7 7 0 0 1 142 41 V47 H96Z" fill={SKY} />
        <g stroke={LILAC} strokeWidth="1.5">
          <path d="M111 47 V94" />
          <path d="M127 47 V94" />
          <path d="M96 59 H142" />
          <path d="M96 71 H142" />
          <path d="M96 83 H142" />
        </g>
      </Loop>
      <Loop kind="bob" dur={1800} delay={-1200} amp={-4}>
        <path d="M152 50 H178 L190 62 V104 H152Z" fill={PAPER} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
        <path d="M178 50 V62 H190" fill={LILAC} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
        <rect x="159" y="70" width="22" height="5" rx="2.5" fill={INK} />
        <rect x="159" y="80" width="24" height="4" rx="2" fill={MIST} />
        <rect x="159" y="89" width="18" height="4" rx="2" fill={MIST} />
      </Loop>
      {/* The lens browses across the sources and back. */}
      <Loop kind="drift" dur={3600} x={-10} y={6}>
        <circle cx="200" cy="34" r="15" fill={PAPER} stroke={LILAC} strokeWidth="2" />
        <circle cx="200" cy="34" r="8" fill="none" stroke={PURPLE} strokeWidth="3" />
        <path d="M206 40 L216 50" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      </Loop>
      <Spark x={30} y={40} size={0.8} />
      <Spark x={226} y={110} size={0.55} color={PURPLE} delay={-1600} />
    </>
  );
}

/** Customer assistants: a website and a phone, each with a friendly chat that answers visitors. */
function VidgetScene() {
  return (
    <>
      <ellipse cx="124" cy="84" rx="108" ry="60" fill={LAVENDER} opacity="0.55" />
      <rect x="16" y="22" width="146" height="100" rx="14" fill={PAPER} stroke={LILAC} strokeWidth="2" />
      <path d="M16 40 H162" stroke={LILAC} strokeWidth="2" />
      <circle cx="28" cy="31" r="3" fill={LILAC} />
      <circle cx="38" cy="31" r="3" fill={LILAC} />
      <circle cx="48" cy="31" r="3" fill={LILAC} />
      <rect x="30" y="52" width="70" height="10" rx="5" fill={INK} />
      <rect x="30" y="68" width="88" height="6" rx="3" fill={MIST} />
      <rect x="30" y="80" width="64" height="6" rx="3" fill={MIST} />
      <rect x="30" y="96" width="44" height="14" rx="7" fill={PURPLE} />
      {/* The website's assistant (the Luxia character, as on Vidget tiles) is typing a reply. */}
      <rect x="92" y="92" width="30" height="16" rx="8" fill={LAVENDER} />
      <Loop kind="pulse" dur={1200} low={0.35}><circle cx="100" cy="100" r="2" fill={VIOLET} /></Loop>
      <Loop kind="pulse" dur={1200} delay={-800} low={0.35}><circle cx="107" cy="100" r="2" fill={VIOLET} /></Loop>
      <Loop kind="pulse" dur={1200} delay={-400} low={0.35}><circle cx="114" cy="100" r="2" fill={VIOLET} /></Loop>
      <Loop kind="bob" dur={1600} amp={-2}>
        <g transform="translate(126 84) scale(0.5)">
          <path d="M36 9v6" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M36 4.5l1.3 3.2 3.2 1.3-3.2 1.3L36 13.5l-1.3-3.2-3.2-1.3 3.2-1.3z" fill={INK} />
          <rect x="16" y="15" width="40" height="30" rx="13" fill={INK} />
          <rect x="21" y="21" width="30" height="16" rx="8" fill="#1E173A" />
          <circle cx="29.5" cy="29" r="3.3" fill="#96DBFB" />
          <circle cx="42.5" cy="29" r="3.3" fill="#96DBFB" />
          <path d="M32 33.5q4 2.6 8 0" stroke="#96DBFB" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <rect x="12" y="25" width="5" height="11" rx="2.5" fill={INK} />
          <rect x="55" y="25" width="5" height="11" rx="2.5" fill={INK} />
        </g>
      </Loop>
      {/* The link between the website and the phone: its dashes travel continuously. */}
      <path className="lx-loop lx-loop-flow" style={{ "--lx-dur": "1000ms", "--lx-flow": "-14" } as CSSProperties} d="M150 64 C160 56 166 58 172 64" fill="none" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" />
      <Loop kind="bob" dur={3200} amp={-2.5}>
        <rect x="168" y="30" width="62" height="118" rx="14" fill={INK} />
        <rect x="174" y="40" width="50" height="98" rx="9" fill={PAPER} />
        <rect x="190" y="33" width="18" height="3" rx="1.5" fill={VIOLET} />
        {/* The conversation: messages light up one after another. */}
        <Loop kind="pulse" dur={3200} low={0.4}><rect x="180" y="50" width="32" height="14" rx="7" fill={LAVENDER} /></Loop>
        <Loop kind="pulse" dur={3200} delay={-2400} low={0.4}><rect x="188" y="70" width="30" height="14" rx="7" fill={PURPLE} /></Loop>
        <Loop kind="pulse" dur={3200} delay={-1600} low={0.4}><rect x="180" y="90" width="36" height="14" rx="7" fill={LAVENDER} /></Loop>
        <Loop kind="pulse" dur={3200} delay={-800} low={0.4}><rect x="194" y="110" width="24" height="14" rx="7" fill={SKY} /></Loop>
      </Loop>
      <Spark x={14} y={140} size={0.7} />
      <Spark x={162} y={16} size={0.8} delay={-1600} />
    </>
  );
}

/**
 * Ask across your Project: a question goes to the Project's Galaxy, which holds the Project's
 * Constellations; for each question one Constellation is chosen to answer (shown in turn).
 */
function GalaxyScene() {
  const flow = (dur: number, offset: number) => ({ "--lx-dur": `${dur}ms`, "--lx-flow": String(offset) } as CSSProperties);
  const capsule = (y: number, a: string, b: string, c: string) => (
    <>
      <rect x="122" y={y} width="94" height="26" rx="13" fill={PAPER} stroke={LILAC} strokeWidth="2" />
      <path d={`M134 ${y + 15} L144 ${y + 9} L152 ${y + 17}`} fill="none" stroke={LILAC} strokeWidth="1.5" />
      <circle cx="134" cy={y + 15} r="3.5" fill={a} />
      <circle cx="144" cy={y + 9} r="2.8" fill={b} />
      <circle cx="152" cy={y + 17} r="2.5" fill={c} />
      <rect x="162" y={y + 10} width="40" height="6" rx="3" fill={MIST} />
    </>
  );
  return (
    <>
      <ellipse cx="124" cy="86" rx="108" ry="58" fill={LAVENDER} opacity="0.55" />
      {/* The question. */}
      <rect x="14" y="54" width="72" height="38" rx="16" fill={INK} />
      <path d="M30 92 L24 106 L46 92Z" fill={INK} />
      <circle cx="34" cy="73" r="10" fill={PURPLE} />
      <path d="M31 69.5a3.5 3.5 0 1 1 4.6 3.3c-1.1.5-1.6 1.1-1.6 2.2" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="34" cy="78.6" r="1.5" fill={PAPER} />
      <rect x="50" y="66" width="26" height="5" rx="2.5" fill={PAPER} opacity="0.95" />
      <rect x="50" y="76" width="18" height="5" rx="2.5" fill={PAPER} opacity="0.55" />
      {/* It goes to the Galaxy of the whole Project. */}
      <path className="lx-loop lx-loop-flow" style={flow(1200, -16)} d="M86 72 C96 72 100 74 108 74" fill="none" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="3 5" strokeLinecap="round" />
      <rect x="108" y="12" width="120" height="138" rx="18" fill={LAVENDER} stroke={LILAC} strokeWidth="2" />
      <circle cx="126" cy="28" r="9" fill={INK} />
      <path d="M120 28 C120 23 132 22 132 27 C132 33 122 34 122 29" fill="none" stroke={PURPLE} strokeWidth="2" strokeLinecap="round" />
      <rect x="140" y="25" width="50" height="6" rx="3" fill={INK} />
      {capsule(46, VIOLET, SKY, PURPLE)}
      {capsule(80, INK, PURPLE, SKY)}
      {capsule(114, PURPLE, VIOLET, LILAC)}
      {/* One Constellation is chosen for each question: the highlight moves from one to the next. */}
      <Loop kind="pulse" dur={1800} low={0}><rect x="122" y="46" width="94" height="26" rx="13" fill="none" stroke={PURPLE} strokeWidth="2.5" /></Loop>
      <Loop kind="pulse" dur={1800} delay={-600} low={0}><rect x="122" y="80" width="94" height="26" rx="13" fill="none" stroke={PURPLE} strokeWidth="2.5" /></Loop>
      <Loop kind="pulse" dur={1800} delay={-1200} low={0}><rect x="122" y="114" width="94" height="26" rx="13" fill="none" stroke={PURPLE} strokeWidth="2.5" /></Loop>
      <Spark x={226} y={8} size={0.7} />
      <Spark x={22} y={30} size={0.6} color={PURPLE} delay={-1600} />
    </>
  );
}

/** Verify documents: passages of a document are matched to checklist requirements, each with its outcome. */
function VerifyScene() {
  const flow = (dur: number, offset: number) => ({ "--lx-dur": `${dur}ms`, "--lx-flow": String(offset) } as CSSProperties);
  return (
    <>
      <ellipse cx="124" cy="86" rx="106" ry="58" fill={LAVENDER} opacity="0.55" />
      <path d="M26 16 H86 L104 34 V144 H26Z" fill={PAPER} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
      <path d="M86 16 V34 H104" fill={LILAC} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
      <rect x="38" y="40" width="40" height="7" rx="3.5" fill={INK} />
      <rect x="34" y="56" width="62" height="18" rx="6" fill={LILAC} opacity="0.7" />
      <rect x="40" y="62" width="48" height="6" rx="3" fill={PURPLE} />
      <rect x="34" y="82" width="62" height="18" rx="6" fill="var(--luxia-warning-10)" />
      <rect x="40" y="88" width="40" height="6" rx="3" fill={REVIEW} />
      <rect x="38" y="110" width="52" height="6" rx="3" fill={MIST} />
      <rect x="38" y="122" width="38" height="6" rx="3" fill={MIST} />
      {/* A reading line passes down the document while it is checked. */}
      <Loop kind="drift" dur={2400} x={0} y={70}>
        <rect x="30" y="50" width="70" height="3" rx="1.5" fill={VIOLET} opacity="0.45" />
      </Loop>
      {/* Matches travel to the checklist. */}
      <path className="lx-loop lx-loop-flow" style={flow(1200, -10)} d="M96 65 C112 65 114 52 130 52" fill="none" stroke={PURPLE} strokeWidth="2" strokeDasharray="2 3" strokeLinecap="round" />
      <path className="lx-loop lx-loop-flow" style={flow(1200, -10)} d="M96 91 C112 91 114 98 130 98" fill="none" stroke={REVIEW} strokeWidth="2" strokeDasharray="2 3" strokeLinecap="round" />
      <rect x="128" y="22" width="84" height="104" rx="12" fill={PAPER} stroke={LILAC} strokeWidth="2" />
      <path d="M128 34 A12 12 0 0 1 140 22 H200 A12 12 0 0 1 212 34 V38 H128Z" fill={INK} />
      <rect x="140" y="27" width="34" height="5" rx="2.5" fill={PAPER} opacity="0.85" />
      {/* Outcomes appear one after another: met, not met, needs review. */}
      <Loop kind="pulse" dur={2400} low={0.35}>
        <circle cx="146" cy="52" r="7" fill={MET} />
        <path d="M142.6 52 L145 54.6 L149.6 49.6" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </Loop>
      <rect x="160" y="49" width="40" height="6" rx="3" fill={MIST} />
      <Loop kind="pulse" dur={2400} delay={-1600} low={0.35}>
        <circle cx="146" cy="75" r="7" fill={NOT_MET} />
        <path d="M143 72 L149 78 M149 72 L143 78" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
      </Loop>
      <rect x="160" y="72" width="32" height="6" rx="3" fill={MIST} />
      <Loop kind="pulse" dur={2400} delay={-800} low={0.35}>
        <circle cx="146" cy="98" r="7" fill={REVIEW} />
        <path d="M146 94 V99" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
        <circle cx="146" cy="102" r="1.2" fill={PAPER} />
      </Loop>
      <rect x="160" y="95" width="36" height="6" rx="3" fill={MIST} />
      <g transform="translate(204 128)">
        <path d="M0 -16L13 -11V-1C13 8 7 13 0 17C-7 13 -13 8 -13 -1V-11Z" fill={INK} stroke={PAPER} strokeWidth="2" strokeLinejoin="round" />
        <path d="M-5.5 0.5L-1.3 4.6L6 -3.4" fill="none" stroke={SKY} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Spark x={118} y={16} size={0.75} />
      <Spark x={18} y={140} size={0.55} color={PURPLE} delay={-1600} />
    </>
  );
}

/** Keep your insights: a Dashboard board of saved results, with a chart whose bars and trend keep updating. */
function DashboardsScene() {
  return (
    <>
      <ellipse cx="120" cy="90" rx="108" ry="56" fill={LAVENDER} opacity="0.55" />
      <rect x="26" y="18" width="188" height="126" rx="14" fill={PAPER} stroke={LILAC} strokeWidth="2" />
      <rect x="40" y="30" width="56" height="8" rx="4" fill={INK} />
      <rect x="168" y="29" width="34" height="10" rx="5" fill={LAVENDER} />
      {/* Saved chart: bars rise and settle in turn, the trend point follows. */}
      <rect x="38" y="48" width="104" height="84" rx="10" fill={LAVENDER} opacity="0.6" />
      <Loop kind="rise" dur={1800}><rect x="52" y="88" width="14" height="34" rx="4" fill={SKY} /></Loop>
      <Loop kind="rise" dur={1800} delay={-450}><rect x="72" y="74" width="14" height="48" rx="4" fill={PURPLE} /></Loop>
      <Loop kind="rise" dur={1800} delay={-900}><rect x="92" y="62" width="14" height="60" rx="4" fill={INK} /></Loop>
      <Loop kind="rise" dur={1800} delay={-1350}><rect x="112" y="80" width="14" height="42" rx="4" fill={LILAC} /></Loop>
      <path d="M59 80 L79 66 L99 54 L119 72" fill="none" stroke={VIOLET} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <Loop kind="bob" dur={1800} delay={-900} amp={-4}>
        <circle cx="99" cy="54" r="5" fill={SUN} stroke={INK} strokeWidth="2" />
      </Loop>
      {/* A second saved result: a share that turns slowly. */}
      <rect x="150" y="48" width="52" height="46" rx="10" fill={LAVENDER} opacity="0.6" />
      <Loop kind="tilt" dur={3200} deg={24} origin="176px 71px">
        <g transform="translate(176 71)">
          <circle r="16" fill={PAPER} stroke={LILAC} strokeWidth="2" />
          <path d="M0 0 L0 -12 A12 12 0 0 1 10.4 6 Z" fill={PURPLE} />
          <path d="M0 0 L10.4 6 A12 12 0 0 1 -7.2 9.6 Z" fill={SKY} />
          <circle r="4" fill={PAPER} />
        </g>
      </Loop>
      <rect x="150" y="102" width="52" height="7" rx="3.5" fill={INK} />
      <rect x="150" y="115" width="38" height="6" rx="3" fill={MIST} />
      <Spark x={222} y={14} size={0.8} />
      <Spark x={18} y={124} size={0.55} color={PURPLE} delay={-1600} />
    </>
  );
}

/**
 * Build specialized knowledge: Data Sources (a database and a document) and Instructions come
 * together in a Constellation, a focused knowledge capsule.
 */
function KnowledgeScene() {
  const flow = (dur: number, offset: number) => ({ "--lx-dur": `${dur}ms`, "--lx-flow": String(offset) } as CSSProperties);
  return (
    <>
      <ellipse cx="122" cy="88" rx="108" ry="58" fill={LAVENDER} opacity="0.55" />
      {/* Knowledge sources: a database and a document. */}
      <Loop kind="bob" dur={1800} amp={-3}>
        <rect x="20" y="46" width="34" height="34" fill={INK} />
        <ellipse cx="37" cy="80" rx="17" ry="6" fill={INK} />
        <path d="M20 60 A17 6 0 0 0 54 60" fill="none" stroke={VIOLET} strokeWidth="2" />
        <ellipse cx="37" cy="46" rx="17" ry="6" fill={PURPLE} />
      </Loop>
      <Loop kind="bob" dur={1800} delay={-900} amp={-3}>
        <path d="M18 98 H44 L56 110 V146 H18Z" fill={PAPER} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
        <path d="M44 98 V110 H56" fill={LILAC} stroke={LILAC} strokeWidth="2" strokeLinejoin="round" />
        <rect x="25" y="116" width="22" height="5" rx="2.5" fill={INK} />
        <rect x="25" y="126" width="24" height="4" rx="2" fill={MIST} />
        <rect x="25" y="135" width="18" height="4" rx="2" fill={MIST} />
      </Loop>
      {/* Instructions: how answers should be given. */}
      <Loop kind="bob" dur={2400} delay={-600} amp={-3}>
        <rect x="78" y="10" width="62" height="40" rx="9" fill={PAPER} stroke={LILAC} strokeWidth="2" />
        <g stroke={VIOLET} strokeWidth="2" strokeLinecap="round">
          <path d="M87 22 H99" /><path d="M87 30 H95" /><path d="M87 38 H101" />
        </g>
        <circle cx="103" cy="22" r="2.6" fill={PURPLE} />
        <circle cx="99" cy="30" r="2.6" fill={SKY} />
        <circle cx="105" cy="38" r="2.6" fill={PURPLE} />
        <rect x="112" y="19" width="20" height="5" rx="2.5" fill={INK} />
        <rect x="112" y="29" width="16" height="4" rx="2" fill={MIST} />
      </Loop>
      {/* Everything flows into the Constellation. */}
      <path className="lx-loop lx-loop-flow" style={flow(1200, -16)} d="M56 64 C82 64 94 78 122 80" fill="none" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="3 5" strokeLinecap="round" />
      <path className="lx-loop lx-loop-flow" style={flow(1200, -16)} d="M58 120 C86 120 96 106 122 104" fill="none" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="3 5" strokeLinecap="round" />
      <path className="lx-loop lx-loop-flow" style={flow(1200, -16)} d="M120 50 C126 56 136 58 140 62" fill="none" stroke={PURPLE} strokeWidth="2.5" strokeDasharray="3 5" strokeLinecap="round" />
      <rect x="122" y="58" width="100" height="88" rx="28" fill={PAPER} stroke={LILAC} strokeWidth="2" />
      <g className="lx-loop lx-loop-flow" style={flow(1800, -12)} stroke={LILAC} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" fill="none">
        <path d="M148 86 L182 78 L198 108 L160 116 Z" />
        <path d="M148 86 L198 108" />
      </g>
      {/* Its knowledge points light up in turn. */}
      <Loop kind="pulse" dur={2400} low={0.45}><circle cx="148" cy="86" r="7" fill={VIOLET} /></Loop>
      <Loop kind="pulse" dur={2400} delay={-600} low={0.45}><circle cx="182" cy="78" r="8" fill={INK} /></Loop>
      <Loop kind="pulse" dur={2400} delay={-1200} low={0.45}><circle cx="198" cy="108" r="6.5" fill={PURPLE} /></Loop>
      <Loop kind="pulse" dur={2400} delay={-1800} low={0.45}><circle cx="160" cy="116" r="5.5" fill={SKY} /></Loop>
      <rect x="150" y="128" width="44" height="6" rx="3" fill={INK} />
      <Spark x={224} y={36} size={0.75} />
      <Spark x={66} y={24} size={0.55} color={PURPLE} delay={-1600} />
    </>
  );
}

const SCENES: Record<DiscoverSceneKind, () => ReactNode> = {
  ask: AskScene,
  galaxy: GalaxyScene,
  write: WriteScene,
  verify: VerifyScene,
  dashboards: DashboardsScene,
  knowledge: KnowledgeScene,
  data: DataScene,
  vidget: VidgetScene,
};

/**
 * Illustrated preview of what a capability does, for Discover. Drawn on its own
 * light stage so it reads on Default, Soft and Featured tiles. Decorative: the
 * card's title carries the meaning. Looping motion: discoverScene.css.
 */
export function DiscoverScene({ kind, className = "" }: { kind: DiscoverSceneKind; className?: string }) {
  return (
    <span
      className={`relative block overflow-hidden rounded-[12px] ${className}`}
      style={{
        background: "linear-gradient(150deg, rgba(255, 255, 255, 0) 30%, var(--luxia-opacity-brand-secondary-16) 100%), var(--luxia-surface)",
        boxShadow: "inset 0 0 0 1px var(--luxia-opacity-brand-secondary-16)",
      }}
      data-discover-scene={kind}
    >
      <svg viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet" aria-hidden focusable="false" className="pointer-events-none absolute inset-0 h-full w-full">
        {SCENES[kind]()}
      </svg>
    </span>
  );
}
