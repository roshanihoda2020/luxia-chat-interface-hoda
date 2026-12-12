// P3-N5 · Model C sidebar (preview variant e): one Project workspace (switcher + fixed pages), Recent 4,
// All conversations, global pages. Switching a Project or reloading changes only the switcher text and the
// one current row; no row moves, the sidebar never scrolls by itself, nothing is inserted or evicted.
// Home keeps the last Project in the switcher with no page selected (Home stays global).
// Usage: node p3n5.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9825, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n5-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PF = "[data-find-project-finder]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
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
const switcher = () => b.ev(`(() => { const e = document.querySelector("${S} [data-sidebar-switcher]"); return e ? { name: e.querySelector("[data-sidebar-switcher-name]")?.innerText, label: e.getAttribute("aria-label"), current: e.hasAttribute("data-sidebar-active-project") } : null; })()`);
const same = (a, c) => JSON.stringify(a.rows) === JSON.stringify(c.rows) && a.scroll === c.scroll;
const sameShape = (a, c) => JSON.stringify(a.rows.map((r) => r.slice(1))) === JSON.stringify(c.rows.map((r) => r.slice(1))) && a.scroll === c.scroll;

// 1 · Structure: no Project list; switcher; fixed pages; Recent ≤ 4 + All conversations.
await b.go("/projects/project-01" + E, 2600);
const st = await b.ev(`({ listRows: document.querySelectorAll("${S} [data-guide-project-id]").length, pages: [...document.querySelectorAll("${S} [data-sidebar-project-pages] [data-sidebar-section]")].map((e) => e.getAttribute("data-sidebar-section")), recent: document.querySelectorAll("${S} [data-sidebar-conversation]").length, all: !!document.querySelector("${S} [data-sidebar-all-chats]"), chevrons: document.querySelectorAll("${S} [data-sidebar-disclosure]").length, searchIcons: document.querySelectorAll("${S} button[aria-label^='Search ']").length, nested: document.querySelectorAll("${S} [data-sidebar-project-chats]").length })`);
b.ok(st.listRows === 0 && st.chevrons === 0 && st.searchIcons === 0 && st.nested === 0, "no Project list, no expand chevrons, no hover search icons, no nested chats", st);
b.ok(JSON.stringify(st.pages.slice(0, 5)) === JSON.stringify(["overview", "galaxy", "constellations", "chats", "dashboard"]), "fixed Project pages: Overview, Galaxy, Constellations, Chats, Dashboards (+ More)", st.pages);
b.ok(st.recent >= 1 && st.recent <= 4 && st.all, "Recent chats: at most 4, then All conversations", st);
let sw = await switcher();
b.ok(sw && sw.name === "Project name 01" && sw.current && /^Current Project: Project name 01.*Switch Project$/.test(sw.label), "the switcher names the current Project and says it switches", sw);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Overview"]), "Overview is the one current row", await current());
await shot("project01-overview");

// 2 · Switching changes only the switcher text and the current row: identical geometry, no scroll.
const g1 = await geometry();
await switchTo("Project name 04");
sw = await switcher();
const g2 = await geometry();
b.ok(sw?.name === "Project name 04" && /^\/projects\/project-04/.test(await b.ev("location.pathname")), "Find a Project from the switcher opens Project 04", sw);
b.ok(same(g1, g2), "switching Projects: every row keeps its position; the sidebar does not scroll", { g1: g1.rows.slice(0, 14), g2: g2.rows.slice(0, 14), s1: g1.scroll, s2: g2.scroll });
await shot("project04-same-geometry");
await switchTo("Project name 31");
b.ok(same(g1, await geometry()), "a Project never opened before: still no row moves, nothing inserted", (await geometry()).rows.slice(0, 12));
await switchTo("Project name 01");

// 2b · With More open, switching Projects still moves nothing (More is one choice per user).
await b.click(`${S} [data-sidebar-more] [data-sidebar-group-toggle]`, { scroll: false }); await sleep(400);
const gm1 = await geometry();
await switchTo("Project name 04");
const gm2 = await geometry();
b.ok(sameShape(gm1, gm2), "More open: switching Projects keeps every row in place", { gm1: gm1.rows.slice(-8), gm2: gm2.rows.slice(-8) });
await switchTo("Project name 01");
await b.click(`${S} [data-sidebar-more] [data-sidebar-group-toggle]`, { scroll: false }); await sleep(400);

// 3 · Reload: the sidebar is identical.
const g3 = await geometry();
await b.go("/projects/project-01" + E, 2600);
b.ok(same(g3, await geometry()), "reload: the same sidebar, same positions", { before: g3.rows.slice(0, 10), after: (await geometry()).rows.slice(0, 10) });

// 4 · One current row: Chats in a Constellation chat, Galaxy on the Galaxy page; no decorative indicator.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Chats"]), "in a Constellation chat, Chats is the one current row", await current());
const deco = await b.ev(`(() => { const r = document.querySelector("${S} [data-selected]"); const cs = r ? getComputedStyle(r) : null; return cs ? { shadow: cs.boxShadow, bg: cs.backgroundColor, before: getComputedStyle(r, "::before").content, after: getComputedStyle(r, "::after").content } : null; })()`);
b.ok(deco && deco.shadow === "none" && deco.bg === "rgba(255, 255, 255, 0.16)" && ["none", "normal"].includes(deco.before) && ["none", "normal"].includes(deco.after), "selected row: flat tone, no shadow or pseudo-element indicator", deco);
await shot("chat01");
await b.go("/projects/project-01/galaxy" + E, 2800);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Galaxy"]), "Galaxy page: Galaxy is the one current row", await current());

// 5 · Clicking a Recent chat does not move rows under the pointer.
await b.go("/projects/project-01" + E, 2600);
const rr = await b.ev(`(() => { const e = document.querySelectorAll("${S} [data-sidebar-conversation] > button")[2]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left + 60), y: Math.round(r.top + r.height / 2) }; })()`);
if (rr) {
  const under = () => b.ev(`document.elementFromPoint(${rr.x}, ${rr.y})?.closest("button")?.getAttribute("aria-label") ?? null`);
  const before = await under();
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) { await b.send("Input.dispatchMouseEvent", { type, x: rr.x, y: rr.y, button: "left", clickCount: 1 }); await sleep(70); }
  await sleep(1400);
  b.ok((await under()) === before, "after opening a Recent chat, the same row is still under the pointer", { before, after: await under() });
}

// 6 · Home: global; the last Project stays in the switcher with no page selected; its pages open that Project.
await b.go("/" + E, 2600);
sw = await switcher();
b.ok(sw && sw.name === "Project name 01" && !sw.current && /^Last Project: Project name 01/.test(sw.label) && /Last opened/.test(await b.ev(`document.querySelector("${S} [data-sidebar-switcher]").innerText`)), "Home: the switcher shows the last Project, marked 'Last opened'", sw);
b.ok(JSON.stringify(await current()) === JSON.stringify(["Home"]), "Home: Home is the one current row (no Project page selected)", await current());
b.ok(/Welcome back|Home/.test(await b.ev(`document.querySelector("h1")?.innerText`)) && !(await b.ev(`/Project name 01/.test(document.querySelector("main h1")?.innerText ?? "")`)), "Home: the page itself stays global");
b.ok(sameShape(g3, await geometry()), "Home: the sidebar keeps the same shape as in a Project", { home: (await geometry()).rows.slice(0, 12) });
await shot("home-last-project");
await b.click(`${S} [data-sidebar-section=chats] button`, { scroll: false }); await sleep(1400);
b.ok(/^\/projects\/project-01\/chats/.test(await b.ev("location.pathname")), "Home: a page row opens that page of the last Project", await b.ev("location.pathname"));

// 7 · 1280×720: global actions, the switcher, every Project page and the start of Recent are above the fold.
await b.viewport(1280, 720); await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
const fold = await b.ev(`(() => { const limit = innerHeight - 64; const vis = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom <= limit; };
  return { newChat: vis("${S} [data-guide=sidebar-new-chat]"), findChat: vis("${S} [data-sidebar-find-chat] button"), switcher: vis("${S} [data-sidebar-switcher]"), more: vis("${S} [data-sidebar-more] button"), firstRecent: vis("${S} [data-sidebar-conversation] > button") }; })()`);
b.ok(Object.values(fold).every(Boolean), "1280×720: New chat, Find a chat, switcher, all Project pages and a Recent chat are above the fold", fold);
await shot("1280-chat");

// 8 · Touch targets in the phone drawer.
await b.viewport(390, 844); await b.go("/" + E, 2600);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: 34, y: 38, button: "left", clickCount: 1 });
await sleep(900);
const small = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-row] > button, ${S} [data-sidebar-switcher], ${S} [data-sidebar-find-chat] button")].filter((e) => e.offsetParent !== null && e.getBoundingClientRect().height < 44).map((e) => e.getAttribute("aria-label") || e.innerText)`);
b.ok(small.length === 0, "phone drawer: every row is at least 44 px tall", small);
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
