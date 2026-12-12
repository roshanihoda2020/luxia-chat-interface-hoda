// P3-N5 · Sidebar stability (preview variant e), updated for v3.1 (approved model: PROJECT header with all
// eight pages, Recent chats that fit, View all, global pages with Your Projects). Kept guarantees:
// switching a Project or reloading changes only the header text and the one current row; no row moves,
// the sidebar never scrolls by itself, nothing is inserted or evicted; one flat current row; rows never
// move under the pointer; Home stays global; 1280×720 keeps the Project in view; 44 px touch targets.
// Usage: node p3n5.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9825, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n5-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PF = "[data-quick-project-switch]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const switchTo = async (name) => {
  await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
  await b.ev(`document.querySelector("${PF} [data-finder-input]")?.focus()`); await b.send("Input.insertText", { text: name }); await sleep(400);
  await key("Enter", "Enter", 13); await sleep(1300);
};
// Geometry of every sidebar control by a stable key (label), plus the scroll position.
const geometry = () => b.ev(`(() => { const s = document.querySelector("${S}"); let sc = s; while (sc && !(sc.scrollHeight > sc.clientHeight && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  const rows = [...s.querySelectorAll("[data-sidebar-row] > button, [data-sidebar-switcher], [data-sidebar-find-chat] button, button[aria-controls]")].filter((e) => e.offsetParent !== null);
  return { scroll: sc ? sc.scrollTop : 0, rows: rows.map((e) => { const r = e.getBoundingClientRect(); const k = e.hasAttribute("data-sidebar-switcher") ? "switcher" : e.closest("[data-sidebar-conversation]") ? "recent:" + [...e.closest("[data-sidebar-conversation]").parentElement.children].indexOf(e.closest("[data-sidebar-conversation]")) : (e.getAttribute("aria-label") || e.innerText).replace(/ (of|in) Project name \\d+/, "").split(",")[0].trim(); return [k, Math.round(r.top), Math.round(r.height)]; }) }; })()`);
const current = () => b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => (e.getAttribute("aria-label") || e.innerText).replace(/ (of|in) Project name \\d+/, ""))`);
// Sidebar and its open panel together (v3.1: the panel carries the current row when it lists it).
const currentAll = () => b.ev(`[...document.querySelectorAll("${S} [aria-current=page], [role=navigation][id$='-rail'] [aria-current=page]")].map((e) => (e.getAttribute("aria-label") || e.innerText.split("\\n")[0]).replace(/ (of|in) Project name \\d+/, "").trim())`);
const switcher = () => b.ev(`(() => { const e = document.querySelector("${S} [data-sidebar-switcher]"); return e ? { name: e.querySelector("[data-sidebar-switcher-name]")?.innerText, label: e.getAttribute("aria-label"), current: e.hasAttribute("data-sidebar-active-project") } : null; })()`);
const same = (a, c) => JSON.stringify(a.rows) === JSON.stringify(c.rows) && a.scroll === c.scroll;
const sameShape = (a, c) => JSON.stringify(a.rows.map((r) => r.slice(1))) === JSON.stringify(c.rows.map((r) => r.slice(1))) && a.scroll === c.scroll;

// 1 · Structure: no Project list; the PROJECT header; all eight pages; Recent (rows that fit, ≤ 5) + View all.
await b.go("/projects/project-01" + E, 2600);
const st = await b.ev(`({ listRows: document.querySelectorAll("${S} [data-guide-project-id]").length, pages: [...document.querySelectorAll("${S} [data-sidebar-project-pages] [data-sidebar-section]")].map((e) => e.getAttribute("data-sidebar-section")), recent: document.querySelectorAll("${S} [data-sidebar-conversation]").length, all: !!document.querySelector("${S} [data-sidebar-all-chats]"), chevrons: document.querySelectorAll("${S} [data-sidebar-disclosure]").length, searchIcons: document.querySelectorAll("${S} button[aria-label^='Search ']").length, nested: document.querySelectorAll("${S} [data-sidebar-project-chats]").length })`);
b.ok(st.listRows === 0 && st.chevrons === 0 && st.searchIcons === 0 && st.nested === 0, "no Project list, no expand chevrons, no hover search icons, no nested chats", st);
b.ok(JSON.stringify(st.pages) === JSON.stringify(["overview", "galaxy", "constellations", "chats", "dashboard", "vidgets", "pipelines", "members"]), "fixed Project pages: all eight, in order (no More group)", st.pages);
b.ok(((st.recent >= 2 && st.recent <= 5) || (st.recent === 0 && (await b.ev(`!!document.querySelector("${S} [data-sidebar-recent-collapsed]")`)))) && st.all, "Recent chats: 2–5 rows that fit (or one Recent chats row), then All conversations", st);
let sw = await switcher();
b.ok(sw && sw.name === "Project name 01" && sw.current && /^Current Project: Project name 01.*Switch Project$/.test(sw.label), "the switcher names the current Project and says it switches", sw);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Overview"]), "Overview is the one current row", await current());
await shot("project01-overview");

// 2 · Switching changes only the switcher text and the current row: identical geometry, no scroll.
const g1 = await geometry();
await switchTo("Project name 04");
sw = await switcher();
const g2 = await geometry();
b.ok(sw?.name === "Project name 04" && /^\/projects\/project-04/.test(await b.ev("location.pathname")), "the quick switch under the header opens Project 04", sw);
b.ok(same(g1, g2), "switching Projects: every row keeps its position; the sidebar does not scroll", { g1: g1.rows.slice(0, 14), g2: g2.rows.slice(0, 14), s1: g1.scroll, s2: g2.scroll });
await shot("project04-same-geometry");
await switchTo("Project name 31");
b.ok(same(g1, await geometry()), "a Project never opened before: still no row moves, nothing inserted", (await geometry()).rows.slice(0, 12));
await switchTo("Project name 01");

// 2b · With a panel open, switching Projects still moves nothing in the sidebar (v3.1: More is retired;
// the user's open panel is the per-user choice that must not shift rows).
await b.click(`${S} [data-sidebar-panel-toggle="Dashboards"]`, { scroll: false }); await sleep(500);
const gm1 = await geometry();
await switchTo("Project name 04");
const gm2 = await geometry();
b.ok(sameShape(gm1, gm2), "panel open: switching Projects keeps every row in place", { gm1: gm1.rows.slice(-8), gm2: gm2.rows.slice(-8) });
await switchTo("Project name 01");
if (await b.ev(`!!document.querySelector("[role=navigation][id$='-rail']")`)) { await b.ev(`document.querySelector("[aria-label='Close Dashboards navigation']")?.click()`); await sleep(400); }

// 3 · Reload: the sidebar is identical.
const g3 = await geometry();
await b.go("/projects/project-01" + E, 2600);
b.ok(same(g3, await geometry()), "reload: the same sidebar, same positions", { before: g3.rows.slice(0, 10), after: (await geometry()).rows.slice(0, 10) });

// 4 · One current row: in a Constellation chat at 1440 (rail + Chats panel, the original default layout)
// it is the chat in the panel; on the Galaxy page it is the Galaxy; no decorative indicator.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
b.ok((await currentAll()).length === 1 && /^Chat name 01\b/.test((await currentAll())[0]), "in a Constellation chat, the chat (in the Chats panel) is the one current row", await currentAll());
const deco = await b.ev(`(() => { const r = [...document.querySelectorAll("${S} [data-selected], [role=navigation][id$='-rail'] [data-selected]")].find((e) => e.getBoundingClientRect().height > 0); const cs = r ? getComputedStyle(r) : null; return cs ? { shadow: cs.boxShadow, bg: cs.backgroundColor, before: getComputedStyle(r, "::before").content, after: getComputedStyle(r, "::after").content } : null; })()`);
b.ok(deco && deco.shadow === "none" && deco.bg === "rgba(255, 255, 255, 0.12)" && ["none", "normal"].includes(deco.before) && ["none", "normal"].includes(deco.after), "selected row: flat 0.12 tone, no shadow or pseudo-element indicator", deco);
await shot("chat01");
await b.go("/projects/project-01/galaxy" + E, 2800);
const gal = await currentAll();
b.ok(gal.length === 1 && /Galaxy/.test(gal[0]), "Galaxy page: the Galaxy is the one current row", gal);

// 5 · Clicking a Recent chat does not move rows under the pointer. (In a chat with the sidebar expanded by
// the user; entering a chat from a page collapses to the rail by the original default layout.)
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2600);
await b.ev(`document.querySelector('[aria-label="Expand sidebar"]')?.click()`); await sleep(700);
const rr = await b.ev(`(() => { const e = document.querySelectorAll("${S} [data-sidebar-conversation] > button")[2]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left + 60), y: Math.round(r.top + r.height / 2) }; })()`);
if (rr) {
  const under = () => b.ev(`document.elementFromPoint(${rr.x}, ${rr.y})?.closest("button")?.getAttribute("aria-label") ?? null`);
  const before = await under();
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) { await b.send("Input.dispatchMouseEvent", { type, x: rr.x, y: rr.y, button: "left", clickCount: 1 }); await sleep(70); }
  await sleep(1400);
  b.ok((await under()) === before, "after opening a Recent chat, the same row is still under the pointer", { before, after: await under() });
}

// 6 · Home: global (v3.1, owner decision 8: the Your Projects shortlist replaces "Last opened"); the top and
// bottom zones keep their positions; a shortlist row opens that Project where the user left off.
const zones = () => b.ev(`(() => { const nav = document.querySelector("${S}"); const [top, , bottom] = [...nav.children]; const pos = (el) => [...el.querySelectorAll("[data-sidebar-row]")].map((r) => { const x = r.getBoundingClientRect(); return [r.innerText.split("\\n")[0].trim(), Math.round(x.top)]; }); return { top: pos(top), bottom: pos(bottom) }; })()`);
await b.go("/projects/project-01" + E, 2600);
const zp = await zones();
await b.go("/" + E, 2600);
b.ok(!(await switcher()) && (await b.ev(`document.querySelectorAll("${S} [data-sidebar-section]").length`)) === 0 && (await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-shortlist-project]")].map((e) => e.getAttribute("data-sidebar-shortlist-project"))`)).includes("project-01"), "Home: no Project header or pages; the shortlist includes the last Project");
b.ok(JSON.stringify(await current()) === JSON.stringify(["Home"]), "Home: Home is the one current row (no Project page selected)", await current());
b.ok(/Welcome back|Home/.test(await b.ev(`document.querySelector("h1")?.innerText`)) && !(await b.ev(`/Project name 01/.test(document.querySelector("h1")?.innerText ?? "")`)), "Home: the page itself stays global");
const zh = await zones();
b.ok(JSON.stringify(zp.top) === JSON.stringify(zh.top), "Home: the top zone keeps its positions", { zp: zp.top, zh: zh.top });
b.ok(JSON.stringify(zp.bottom) === JSON.stringify(zh.bottom), "Home: the bottom zone keeps its positions", { zp: zp.bottom, zh: zh.bottom });
await shot("home-shortlist");
await b.click(`${S} [data-sidebar-shortlist-project="project-01"] button`, { scroll: false }); await sleep(1400);
b.ok(/^\/projects\/project-01/.test(await b.ev("location.pathname")), "Home: a shortlist row opens that Project", await b.ev("location.pathname"));

// 7 · 1280×720 (v3.1, approved: compact rows; Recent is one scroll away): global actions, the header and
// every Project page are in view; Recent is reachable, marked by the scroll cue.
await b.viewport(1280, 720); await b.go("/projects/project-01/dashboard" + E, 2800);
if (await b.ev(`!!document.querySelector('[data-unified-sidebar="rail"]')`)) { await b.ev(`document.querySelector('[aria-label="Expand sidebar"]')?.click()`); await sleep(700); }
const fold = await b.ev(`(() => { const mid = document.querySelector("${S} [data-sidebar-middle]"); const limit = mid.getBoundingClientRect().bottom + 0.5; const vis = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom <= limit; };
  return { newChat: vis("${S} [data-guide=sidebar-new-chat]"), findChat: vis("${S} [data-sidebar-find-chat] button"), switcher: vis("${S} [data-sidebar-switcher]"), members: vis("${S} [data-sidebar-section=members]"),
    recent: !!document.querySelector("${S} [data-sidebar-recent], ${S} [data-sidebar-recent-collapsed]") && (vis("${S} [data-sidebar-recent] [data-sidebar-row], ${S} [data-sidebar-recent-collapsed] [data-sidebar-row]") || (mid.scrollHeight > mid.clientHeight && !!document.querySelector("${S} [data-sidebar-scroll-cue]"))) }; })()`);
b.ok(Object.values(fold).every(Boolean), "1280×720: New chat, Find a chat, the header and all eight pages in view; Recent reachable with a scroll cue", fold);
await shot("1280-chat");

// 8 · Touch targets in the phone drawer.
await b.viewport(390, 844); await b.go("/" + E, 2600);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: 34, y: 38, button: "left", clickCount: 1 });
await sleep(900);
const small = await b.ev(`[...document.querySelectorAll("${S} button")].filter((e) => e.offsetParent !== null && e.getBoundingClientRect().height < 44).map((e) => e.getAttribute("aria-label") || e.innerText)`);
b.ok(small.length === 0, "phone drawer: every row and control is at least 44 px tall", small);
await shot("phone-drawer");

// 9 · Chats page bulk delete acts only on the visible selection (search hides a selected Chat).
await b.viewport(1440, 900); await b.go("/projects/project-01/chats" + E, 2600);
await b.click("[data-chats-select-mode]", { scroll: false }); await sleep(400);
await b.ev(`[...document.querySelectorAll("[data-chats-select-row] input:not([disabled])")].slice(0, 2).forEach((i) => i.click())`); await sleep(300);
const twoSelected = await b.ev(`document.querySelector("[data-chats-selection-toolbar] [role=status]")?.innerText`);
await b.type('input[aria-label="Search Chats"], input[placeholder="Search Chats"]', "Chat name 01"); await sleep(500);
const afterSearch = await b.ev(`({ status: document.querySelector("[data-chats-selection-toolbar] [role=status]")?.innerText, button: document.querySelector("[data-chats-delete-selected]")?.innerText })`);
b.ok(twoSelected === "2 selected" && afterSearch.status === "1 selected" && afterSearch.button === "Delete Chat…", "bulk delete: only the visible selected Chats are counted and deleted", { twoSelected, afterSearch });

// 10 · First-time (no Projects): "Create your first Project" is a full row (44 px on touch).
const f = await openBrowser({ port: 9834, outDir: out, user: "user-06", width: 390, height: 844 });
await f.go("/" + E, 3000);
await f.ev(`[...document.querySelectorAll("button")].find((x) => /Explore on my own/.test(x.innerText))?.click()`); await sleep(500);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await f.send("Input.dispatchMouseEvent", { type, x: 34, y: 38, button: "left", clickCount: 1 });
await sleep(900);
const create = await f.ev(`(() => { const e = document.querySelector("[data-unified-sidebar] [data-sidebar-create-first-project] button, [data-unified-sidebar] [data-sidebar-create-first-project]"); return e ? Math.round(e.getBoundingClientRect().height) : null; })()`);
b.ok(create !== null && create >= 44, "first-time phone drawer: Create your first Project is at least 44 px tall", create);
f.done();
process.exit(b.done() ? 1 : 0);
