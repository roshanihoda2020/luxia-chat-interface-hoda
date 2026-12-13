// P4-S1 · v3.1 sidebar zones, row heights and states (preview variant e).
// Three zones: top fixed (New chat, Find a chat ⌘K, Home), middle scrolling (YOUR PROJECTS shortlist and
// All Projects, or the PROJECT header with all eight pages, then RECENT CHATS), bottom fixed (Data Sources,
// Tools, Explore Luxia, Organization). Rows are 36 px, 32 px below 800 px height. Exactly one filled row
// (0.12) across the sidebar and its panel; no gradients, strokes or boxes on rows; no half-clipped
// Recent row; a scroll cue only when the middle zone overflows.
// Usage: node p4s1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9851, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s1-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";

const zones = () => b.ev(`(() => {
  const nav = document.querySelector("${S}"); if (!nav) return null;
  const [top, mid, bottom] = [...nav.children];
  const labels = (el) => [...el.querySelectorAll("[data-sidebar-row]")].map((r) => r.getAttribute("aria-label") || r.innerText.split("\\n")[0].trim());
  const rect = (el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
  const midScroll = nav.querySelector("[data-sidebar-middle]");
  return { top: labels(top), mid: labels(mid), bottom: labels(bottom), rTop: rect(top), rMid: rect(mid), rBottom: rect(bottom),
    overlines: [...nav.querySelectorAll("[data-sidebar-overline]")].map((o) => o.innerText.trim()),
    midScrolls: getComputedStyle(midScroll).overflowY === "auto", overflow: midScroll.scrollHeight > midScroll.clientHeight + 1,
    cue: !!nav.querySelector("[data-sidebar-scroll-cue]") };
})()`);
const rowHeights = () => b.ev(`[...new Set([...document.querySelectorAll("${S} [data-sidebar-row]")].map((r) => Math.round(r.getBoundingClientRect().height)).filter((h) => h > 0))]`);
const filled = () => b.ev(`(() => {
  const rows = [...document.querySelectorAll("${S} [data-selected], [role=navigation][id$='-rail'] [data-selected]")].filter((e) => e.getBoundingClientRect().height > 0);
  return rows.map((e) => ({ label: (e.getAttribute("aria-label") || e.innerText).split("\\n")[0].trim(), bg: getComputedStyle(e).backgroundColor }));
})()`);
const decoration = () => b.ev(`[...document.querySelectorAll("${S} [data-sidebar-row]")].filter((r) => { const s = getComputedStyle(r);
  return /gradient/.test(s.backgroundImage) || parseFloat(s.borderLeftWidth) > 0 || parseFloat(s.borderTopWidth) > 0 || (s.boxShadow !== "none" && !r.matches(":focus-visible")); }).map((r) => r.innerText.split("\\n")[0])`);
const clippedRecent = () => b.ev(`(() => { const mid = document.querySelector("${S} [data-sidebar-middle]").getBoundingClientRect();
  return [...document.querySelectorAll("${S} [data-sidebar-recent] [data-sidebar-row]")].filter((r) => { const x = r.getBoundingClientRect(); return x.bottom > mid.bottom + 0.5 || x.top < mid.top - 0.5; }).length; })()`);

// 1 · Home, 1440×900: global zones.
await b.go("/" + E, 2600);
let z = await zones();
b.ok(z && z.top.length === 3 && /New chat/.test(z.top[0]) && /Find a chat/.test(z.top[1]) && /^Home/.test(z.top[2]), "top zone: New chat, Find a chat, Home", z?.top);
b.ok(await b.ev(`/⌘K/.test(document.querySelector("${S} [data-sidebar-find-chat]")?.innerText || "")`), "Find a chat shows the ⌘K hint");
b.ok(z && z.overlines[0] === "YOUR PROJECTS" || z?.overlines[0]?.toUpperCase() === "YOUR PROJECTS", "global middle zone starts with the Your Projects overline", z?.overlines);
const shortlist = await b.ev(`document.querySelectorAll("${S} [data-sidebar-shortlist-project]").length`);
b.ok(shortlist >= 1 && shortlist <= 5, "Your Projects shortlist has 1–5 Projects", shortlist);
b.ok(await b.ev(`/All Projects\\s*\\d+/.test(document.querySelector("${S} [data-sidebar-all-projects]")?.innerText.replace(/\\n/g, " ") || "")`), "All Projects row with its count");
b.ok(z && z.overlines.some((o) => /recent chats/i.test(o)) && (await b.ev(`!!document.querySelector("${S} [data-sidebar-recent] [data-sidebar-all-chats]")`)), "Recent chats overline with View all");
b.ok(z && ["Data Sources", "Tools", "Explore Luxia"].every((l, i) => z.bottom[i]?.startsWith(l)) && (await b.ev(`!!document.querySelector("${S}").children[2].querySelector("[data-sidebar-organization]")`)), "bottom zone: Data Sources, Tools, Explore Luxia, Organization", z?.bottom);
b.ok(z && z.midScrolls && z.rTop.bottom <= z.rMid.top && z.rMid.bottom <= z.rBottom.top, "only the middle zone scrolls; zones do not overlap", z && { t: z.rTop, m: z.rMid, b: z.rBottom });
b.ok(!(await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-section]")].some((e) => e.getBoundingClientRect().height > 0)`)), "no Project pages on a global page");
let h = await rowHeights();
b.ok(h.length === 1 && h[0] === 36, "rows are 36 px at 900 px height", h);
let f = await filled();
b.ok(f.length === 1 && /^Home/.test(f[0].label) && f[0].bg === "rgba(255, 255, 255, 0.12)", "exactly one filled row (Home, white 0.12)", f);
b.ok((await decoration()).length === 0, "no gradients, strokes or boxes on rows", await decoration());
b.ok((await clippedRecent()) === 0, "no half-clipped Recent chat row");
b.ok(!z.overflow || z.cue, "a scroll cue whenever the middle zone overflows", { overflow: z.overflow, cue: z.cue });
await shot("home-1440");

// 2 · Inside a Project: PROJECT header and all eight pages (no More group).
await b.go("/projects/project-01" + E, 2600);
z = await zones();
b.ok(z && z.overlines[0]?.toUpperCase() === "PROJECT", "Project middle zone starts with the PROJECT overline", z?.overlines);
const header = await b.ev(`(() => { const h = document.querySelector("${S} [data-sidebar-switcher]"); if (!h) return null; const s = getComputedStyle(h);
  return { label: h.getAttribute("aria-label"), name: h.querySelector("[data-sidebar-switcher-name]")?.innerText, border: parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth), text: h.innerText }; })()`);
b.ok(header && header.name === "Project name 01" && /Current Project: Project name 01.*Switch Project/.test(header.label) && header.border === 0 && !/\bSwitch\b/.test(header.text), "Project header: name and role, no box, no 'Switch' word, accessible name says Switch Project", header);
const pages = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-section]")].map((e) => e.getAttribute("data-sidebar-section"))`);
b.ok(JSON.stringify(pages) === JSON.stringify(["overview", "galaxy", "constellations", "chats", "dashboard", "vidgets", "pipelines", "members"]), "all eight Project pages are visible, in order", pages);
b.ok(!(await b.ev(`[...document.querySelectorAll("${S} button, ${S} a")].some((e) => /^More$/.test(e.innerText.trim()))`)), "no More group");
const toggles = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-panel-toggle]")].map((e) => e.getAttribute("data-sidebar-panel-toggle"))`);
b.ok(JSON.stringify(toggles) === JSON.stringify(["Constellations", "Chats", "Dashboards", "Vidgets", "Pipelines"]), "collections carry a › panel toggle", toggles);
f = await filled();
b.ok(f.length === 1 && /Overview/.test(f[0].label), "one filled row: Overview", f);
b.ok(!(await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-row]")].some((r) => /^\\d+$/.test((r.innerText.split("\\n")[1] || "").trim()) && r.hasAttribute("data-sidebar-section"))`)), "no row counts on Project pages");
await shot("project-1440");

// 3 · 1280×720: compact 32 px rows; the PROJECT header and all eight pages fit; Recent never half-clipped.
await b.viewport(1280, 720); await b.go("/projects/project-01" + E, 2600);
await b.ev(`document.querySelector("[aria-label='Expand sidebar'],[aria-label='Expand navigation']")?.click()`); await sleep(500);
if (!(await b.ev(`!!document.querySelector("${S} [data-sidebar-middle]")`))) await b.ev(`document.querySelector("[data-left-nav-collapse-toggle]")?.click()`);
await sleep(500);
if (await b.ev(`!!document.querySelector("${S} [data-sidebar-middle]")`)) {
  h = await rowHeights();
  b.ok(h.length === 1 && h[0] === 32, "rows are 32 px below 800 px height", h);
  const fit = await b.ev(`(() => { const mid = document.querySelector("${S} [data-sidebar-middle]").getBoundingClientRect();
    return [...document.querySelectorAll("${S} [data-sidebar-switcher], ${S} [data-sidebar-section]")].every((e) => { const r = e.getBoundingClientRect(); return r.top >= mid.top - 0.5 && r.bottom <= mid.bottom + 0.5; }); })()`);
  b.ok(fit, "at 1280×720 the Project header and all eight pages are fully visible");
  b.ok((await clippedRecent()) === 0, "1280×720: no half-clipped Recent chat row");
  z = await zones();
  b.ok(!z.overflow || z.cue, "1280×720: scroll cue when the middle zone overflows", { overflow: z.overflow, cue: z.cue });
  await shot("project-1280x720");
} else b.ok(false, "the expanded sidebar can be shown at 1280×720");

// 4 · Review M3: an opened Organization group lasts for the session only; a new session starts closed, so
// Recent chats and the lower Project pages are not pushed out on later visits. It opens by itself on its pages.
await b.viewport(1440, 900); await b.go("/projects/project-01" + E, 2600);
const recentBefore = await b.ev(`document.querySelectorAll("${S} [data-sidebar-recent] [data-sidebar-row]").length`);
await b.ev(`document.querySelector("${S} [data-sidebar-organization] > button")?.click()`); await sleep(500);
const stored = await b.ev(`({ local: Object.keys(localStorage).filter((k) => /organization-open/.test(k)), session: Object.keys(sessionStorage).filter((k) => /organization-open/.test(k)) })`);
b.ok(stored.local.length === 0 && stored.session.length === 1, "Organization's open state is kept for the session only (not in localStorage)", stored);
await b.ev(`Object.keys(sessionStorage).filter((k) => /organization-open/.test(k)).forEach((k) => sessionStorage.removeItem(k))`); // a new session
await b.go("/projects/project-01" + E, 2600);
const fresh = await b.ev(`({ open: document.querySelector("${S} [data-sidebar-organization] > button")?.getAttribute("aria-expanded"), recent: document.querySelectorAll("${S} [data-sidebar-recent] [data-sidebar-row]").length })`);
b.ok(fresh.open === "false" && fresh.recent === recentBefore && recentBefore >= 2, "a new session starts with Organization closed and Recent chats in view", { recentBefore, fresh });
await b.go("/organization/users" + E, 2600);
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-organization] > button")?.getAttribute("aria-expanded") === "true"`), "Organization opens by itself on its own pages");
process.exit(b.done() ? 1 : 0);
