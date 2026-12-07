/**
 * Galaxy illustration (Home tiles). A Project's one Galaxy as a two-arm spiral with Helios — the
 * Luxia star — at its core; the Project's Constellations sit on the arms. A question flows in and
 * one highlighted arm ends at the single best-matching Constellation: what Galaxy does today, one
 * conversation across a Project's Constellations with one Constellation chosen per question.
 *
 * `GalaxyArt` follows the Home tile art language (140 × 104, soft halo, flat brand fills, white
 * capsules with a purple-20 outline, brand tertiary as the only cool accent). `GalaxyMarkArt` is the
 * compact mark for Small tiles, rows and cards: the same spiral and core in `currentColor`, so the
 * surrounding chip sets its colour on every appearance.
 */

/** The two spiral arms of the Galaxy icon (25 × 25 coordinates). */
const ARM_A = "M12.856 7.32398C9.70852 6.48028 6.47367 8.34854 5.63048 11.4955C4.6337 15.2153 6.84096 19.0382 10.5608 20.035C15.7109 21.4147 21.0045 18.3587 22.3847 13.2086C23.7033 8.28691 21.1838 3.24088 16.6612 1.24885";
const ARM_B = "M11.394 16.9264C14.5415 17.7696 17.7763 15.9019 18.6195 12.7544C19.6163 9.03509 17.4086 5.21168 13.6892 4.2149C8.53911 2.83518 3.24554 5.89169 1.86531 11.0418C0.546716 15.963 3.06619 21.009 7.58882 23.0011";
/** The arm segment that leads from Helios to the chosen Constellation. */
const ROUTE = "M11.394 16.9264C14.5415 17.7696 17.7763 15.9019 18.6195 12.7544";
/** The Luxia star (Helios), 26 × 32. */
const STAR = "M12.6678 15.9346V3.73185L16.4181 0V11.1425L12.6785 15.9134L17.4728 12.2027H25.3356L21.596 15.924H12.6678V15.9346ZM12.6678 15.9346V28.1373L8.92818 31.8586V20.716L12.6571 15.9452L7.86277 19.6664H0L3.73961 15.9452H12.6678V15.9346Z";

const OUTLINE = "var(--luxia-purple-20)";

/** A Constellation capsule with its small three-node network. */
function Capsule({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="28" height="12" rx="6" fill="var(--luxia-surface)" stroke={OUTLINE} strokeWidth="1.2" />
      <path d="M6.6 7.44 L11.4 4.08 L15.6 7.2" fill="none" stroke="var(--luxia-purple-30)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.6" cy="7.44" r="1.8" fill="var(--luxia-purple-50)" />
      <circle cx="11.4" cy="4.08" r="1.56" fill="var(--luxia-purple-60)" />
      <circle cx="15.6" cy="7.2" r="1.44" fill="var(--luxia-purple-40)" />
    </g>
  );
}

/** An empty Constellation slot (no Constellations yet, or none the user can access). */
function EmptyCapsule({ x, y, w = 28, h = 12 }: { x: number; y: number; w?: number; h?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="var(--luxia-surface)" fillOpacity="0.55" stroke="var(--luxia-purple-30)" strokeWidth="1.2" strokeDasharray="2.4 2.4" />;
}

export function GalaxyArt({ className = "", empty = false }: { className?: string; empty?: boolean }) {
  return (
    <svg viewBox="0 0 140 104" aria-hidden focusable="false" className={`block shrink-0 ${className}`} data-home-galaxy-art={empty ? "empty" : ""}>
      <circle cx="72" cy="52" r="46" fill="var(--home-galaxy-art-halo, var(--luxia-opacity-brand-secondary-08))" />
      <g transform="translate(31.99 13.99) scale(3.3)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={ARM_A} stroke={OUTLINE} strokeWidth="2.12" strokeOpacity="0.45" />
        <path d={ARM_B} stroke={OUTLINE} strokeWidth="2.12" strokeOpacity="0.45" />
        <path d={ARM_A} stroke="var(--luxia-purple-40)" strokeWidth="0.45" />
        <path d={ARM_B} stroke="var(--luxia-purple-40)" strokeWidth="0.45" />
        {empty ? null : <path d={ROUTE} stroke="var(--luxia-purple-60)" strokeWidth="0.73" />}
      </g>
      {empty ? (
        <>
          <EmptyCapsule x={69.16} y={18.88} />
          <EmptyCapsule x={18.16} y={50.42} />
          <EmptyCapsule x={48.84} y={78.09} />
          <EmptyCapsule x={91.43} y={49.56} w={30} h={13} />
        </>
      ) : (
        <>
          {/* The question flowing in. */}
          <rect x="4" y="6" width="32" height="14" rx="7" fill="var(--luxia-surface)" stroke={OUTLINE} strokeWidth="1.2" />
          <circle cx="11" cy="13" r="3.64" fill="var(--luxia-purple-50)" />
          <rect x="17.3" y="11.5" width="13.1" height="3" rx="1.5" fill="var(--luxia-purple-30)" />
          <path d="M36 15 C48 19 56 30 62 44" fill="none" stroke="var(--luxia-purple-40)" strokeWidth="1.4" strokeDasharray="2.6 3" strokeLinecap="round" />
          <Capsule x={69.16} y={18.88} />
          <Capsule x={18.16} y={50.42} />
          <Capsule x={48.84} y={78.09} />
          {/* The chosen Constellation for this question. */}
          <rect x="88.83" y="46.96" width="35.2" height="18.2" rx="9.1" fill="none" stroke="var(--luxia-brand-tertiary)" strokeWidth="1.4" />
          <rect x="91.43" y="49.56" width="30" height="13" rx="6.5" fill="var(--luxia-purple-60)" />
          <path d="M98.58 57.62 L103.78 53.98 L108.33 57.36" fill="none" stroke="var(--luxia-surface)" strokeOpacity="0.7" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="98.58" cy="57.62" r="1.95" fill="var(--luxia-brand-tertiary)" />
          <circle cx="103.78" cy="53.98" r="1.69" fill="var(--luxia-surface)" />
          <circle cx="108.33" cy="57.36" r="1.56" fill="var(--luxia-surface)" />
        </>
      )}
      {/* Helios at the core. */}
      <circle cx="72" cy="54" r="10.5" fill={empty ? "var(--luxia-purple-30)" : "var(--luxia-purple-60)"} />
      <path d={STAR} transform="translate(65.41 45.72) scale(0.52)" fill="var(--luxia-surface)" />
    </svg>
  );
}

/**
 * The compact Galaxy mark: spiral arms, Helios core and the chosen Constellation, drawn in
 * `currentColor` with heavier strokes so it stays legible from 20 to 56px.
 */
export function GalaxyMarkArt({ size, empty = false }: { size: number; empty?: boolean }) {
  return (
    <svg viewBox="0 0 25 25" width={size} height={size} aria-hidden focusable="false" className="block shrink-0" data-home-galaxy-mark={empty ? "empty" : ""}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor">
        <path d={ARM_A} strokeWidth="1.5" strokeOpacity={empty ? 0.45 : 0.6} />
        <path d={ARM_B} strokeWidth="1.5" strokeOpacity={empty ? 0.45 : 0.6} />
        {empty ? null : <path d={ROUTE} strokeWidth="2" />}
      </g>
      <circle cx="12.5" cy="12.5" r="2.6" fill="currentColor" fillOpacity={empty ? 0.5 : 1} />
      {empty ? null : (
        <>
          <circle cx="18.6" cy="12.8" r="2.3" fill="currentColor" />
          <circle cx="18.6" cy="12.8" r="0.95" fill="var(--luxia-brand-tertiary)" />
        </>
      )}
    </svg>
  );
}
