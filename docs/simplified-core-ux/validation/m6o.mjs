// M6o · Refined R Project Overview (preview variant e): controlled adaptive composition on the
// Universal Tile Catalog. Catalog presets only, rows that align without fixed pixel heights, empty
// tiles at their natural height, no clipped headings (1440, 1280, 200 % text), no Helios in the
// everyday Overview, one heading style, Add Constellation where it belongs in each state.
// Usage: node m6o.mjs <outDir>
import { openBrowser } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9793, outDir: out, user: "user-05", width: 1440, height: 900 });
let n = 0; const shot = (name) => b.shot(`m6o-${String(++n).padStart(2, "0")}-${name}`, true);
const vp = (w, h) => b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const cells = () => b.ev(`[...document.querySelectorAll("[data-overview-preset]")].map((c)=>({preset:c.dataset.overviewPreset,tile:c.querySelector("[data-project-overview-tile]")?.dataset.projectOverviewTile,top:Math.round(c.getBoundingClientRect().top),h:Math.round(c.getBoundingClientRect().height)}))`);
const clippedHeadings = () => b.ev(`[...document.querySelectorAll("[data-project-overview-tiles] h2")].filter((e)=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map((e)=>e.innerText)`);
const PRESETS = new Set(["small", "medium", "large", "two-thirds", "wide"]);

// Ready, established Project
await b.go("/projects/project-05?core-ux=preview&ux=e", 2500);
let c = await cells();
b.ok(c.length > 0 && c.every((x) => PRESETS.has(x.preset)), "every Overview tile uses a catalog size preset", c);
const row1 = c.filter((x) => ["constellations", "chats", "galaxy"].includes(x.tile));
b.ok(row1.length === 3 && row1.every((x) => x.preset === "medium") && new Set(row1.map((x) => x.top)).size === 1, "ready: Constellations, Chats and Galaxy share the first row as Mediums", row1);
b.ok(await b.ev(`(()=>{const lists=[...document.querySelectorAll("[data-overview-body]")];return lists.every((d)=>!d.style.minHeight)})()`), "no preset minimum heights: rows follow their content");
b.ok(new Set(row1.map((x) => x.h)).size === 1, "the first row is aligned (equal heights)", row1.map((x) => x.h));
// The visible cards in each row share top and bottom edges (not just their grid cells).
const cardEdges = () => b.ev(`[...document.querySelectorAll('[data-overview-preset]')].map((c)=>{const body=c.querySelector('[data-project-overview-tile] > div:last-child');const card=[...body.querySelectorAll('*')].find((e)=>{const s=getComputedStyle(e);return s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.borderTopWidth!=='0px'})||body;const r=card.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom)}})`);
const aligned = (edges) => { const rows = new Map(); for (const e of edges) { rows.set(e.top, [...(rows.get(e.top) ?? []), e.bottom]); } return [...rows.values()].every((bottoms) => new Set(bottoms).size === 1); };
b.ok(aligned(await cardEdges()), "every row: cards share top and bottom edges", await cardEdges());
b.ok(await b.ev(`new Set([...document.querySelectorAll("[data-project-overview-tiles] [data-project-overview-tile] h2")].map((h)=>h.className+getComputedStyle(h).fontSize)).size===1`), "one heading style for every section");
b.ok(await b.ev(`[...document.querySelectorAll("[data-project-overview-tiles] [data-project-overview-tile]")].every((t)=>!!t.querySelector("h2 + p, h2 ~ p"))`), "every section has a short description");
b.ok(!/Helios/.test(await b.ev(`document.querySelector("[data-project-overview-tiles]").innerText`)), "no Helios in the everyday Overview");
b.ok((await clippedHeadings()).length === 0, "no clipped headings at 1440", await clippedHeadings());
b.ok(await b.ev(`(()=>{const hs=[...document.querySelectorAll('[data-project-overview-tile="constellations"] h2, [data-project-overview-tile="chats"] h2, [data-project-overview-tile="galaxy"] h2')];return new Set(hs.map((h)=>h.className)).size===1})()`), "Galaxy uses the same heading style as its row");
b.ok(await b.ev(`!!document.querySelector('[data-project-overview-tile="constellations"] [data-home-tile-create]')&&!document.querySelector('[data-project-overview-tile="constellations"] [data-home-empty-primary]')`), "populated: Add Constellation is the compact action in the tile");
await shot("ready-1440");
// 1024 and phone: no half-empty rows, no clipped headings
await vp(1024, 768); await b.go("/projects/project-05?core-ux=preview&ux=e", 2500);
b.ok(await b.ev(`(()=>{const cs=[...document.querySelectorAll("[data-overview-preset]")].filter((c)=>!c.closest("[data-project-overview-later]")).map((c)=>c.getBoundingClientRect());const grid=document.querySelector("[data-project-overview-tiles] > div").getBoundingClientRect();const rows=new Map();cs.forEach((r)=>rows.set(Math.round(r.top),(rows.get(Math.round(r.top))||0)+r.width));return [...rows.values()].every((w)=>w>grid.width-40)})()`), "1024: every row is full (no lone half-width tile)");
b.ok((await clippedHeadings()).length === 0, "no clipped headings at 1024", await clippedHeadings());
await shot("ready-1024");
await vp(390, 844); await b.go("/projects/project-05?core-ux=preview&ux=e", 2500);
b.ok((await clippedHeadings()).length === 0, "no clipped headings at 390", await clippedHeadings());
await shot("ready-390");
await vp(1280, 720); await b.go("/projects/project-02?core-ux=preview&ux=e", 2500);
b.ok((await clippedHeadings()).length === 0, "no clipped headings at 1280", await clippedHeadings());
await shot("ready-1280");
await vp(1440, 900);

// 200 % text: tiles grow with their content, nothing is cut off inside a tile body
await b.go("/projects/project-05?core-ux=preview&ux=e", 2500);
await b.ev(`document.documentElement.style.fontSize="200%"`); await new Promise((r) => setTimeout(r, 600));
b.ok(await b.ev(`[...document.querySelectorAll("[data-overview-preset] [data-project-overview-tile] > div")].every((d)=>d.scrollHeight<=d.clientHeight+2)`), "200 % text: headings and tile bodies grow instead of spilling");
await b.ev(`document.documentElement.style.fontSize=""`);

// No usable knowledge (restricted Member): natural heights, unavailable families wait as Small tiles
await b.go("/projects/project-07?core-ux=preview&ux=e", 2500);
c = await cells();
b.ok(c.find((x) => x.tile === "constellations")?.preset === "large" && c.find((x) => x.tile === "chats")?.preset === "large", "not ready: Constellations Large, Chats Large (sizes the catalog allows)", c);
b.ok(c.filter((x) => ["constellations", "chats"].includes(x.tile)).every((x) => x.h < 330), "empty tiles are not stretched to a preset height", c);
b.ok(await b.ev(`(()=>{const l=document.querySelector("[data-project-overview-later]");return !!l&&/later in this project/i.test(l.innerText)&&!!l.querySelector('[data-project-overview-tile="galaxy"]')})()`), "the Galaxy waits as a Small tile under Later in this Project");
b.ok(!(await b.ev(`!!document.querySelector('[data-project-overview-later] [data-project-overview-create-vidget]')`)), "no Create Vidget while nothing can power a Vidget");
b.ok((await clippedHeadings()).length === 0, "no clipped headings in the Later row", await clippedHeadings());
b.ok(aligned(await cardEdges()), "not ready: every row aligned", await cardEdges());
await shot("no-knowledge");
process.exit(b.done() ? 1 : 0);
