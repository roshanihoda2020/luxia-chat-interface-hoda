// P5-C1 · Contextual Primary Sidebar (approved architecture). Global: Home, New chat, Search (⌘K), then Projects ›
// and Chats › (each opens its Secondary Sidebar panel) and a short Recent Activity list (≤3, type and context on every
// row, collapsible, never empty). In a Project: CURRENT PROJECT (name once, real role, ⇅ opens the Projects panel)
// and the Project's pages with Chats in place; no global collections or Recent Activity. Search works from every
// context and ⌘K always opens it with the field focused. Panels: no duplicate Projects, Pinned first, the full pages
// one action away, Project Chats scoped without repeating the Project. Pins live in the panels only, independent of
// Home Tiles; identically named resources stay distinguishable; per-user and per-dataset storage stays isolated.
// Usage: node p5c1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9871, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p5c1-${String(++n).padStart(2, "0")}-${name}`);
const P = "?core-ux=preview&ux=e&dataset=presentation";
const S = "nav[data-unified-sidebar]";
const rows = () => b.ev(`[...document.querySelectorAll("${S} [data-sidebar-row]")].filter((e) => e.getClientRects().length).map((e) => (e.querySelector("button")?.getAttribute("aria-label") || e.getAttribute("aria-label") || e.innerText).trim())`);
const fills = () => b.ev(`document.querySelectorAll("${S} [data-selected]").length`);
const panel = () => b.ev(`(() => { const p = [...document.querySelectorAll("[role=navigation]")].find((e) => e.id && /rail|panel|flyout/i.test(e.id) && e.getClientRects().length && e !== document.querySelector("${S}")); return p ? { title: p.getAttribute("aria-label"), text: p.innerText } : null; })()`);
const focusPlaceholder = () => b.ev(`document.activeElement?.getAttribute("placeholder") || document.activeElement?.tagName`);
const cmdK = () => b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }))`);
const esc = () => b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);

// Activity: open two Projects and a chat so Recent Activity has mixed entries.
await b.go("/projects/project-04" + P, 2600);
await b.go("/projects/project-02" + P, 2600);
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + P, 3000);

// 1 · Global hierarchy.
await b.go("/" + P, 2800);
await shot("home");
const g = await b.ev(`(() => { const s = document.querySelector("${S}"); const t = (sel) => s.querySelector(sel)?.getBoundingClientRect().top ?? -1;
  return { order: [t("[data-sidebar-row] > button[aria-label='Home']"), t("[data-guide=sidebar-new-chat]"), t("[data-sidebar-search]"), t("[data-sidebar-projects]"), t("[data-sidebar-chats]")],
    overlines: [...s.querySelectorAll("[data-sidebar-overline]")].map((e) => e.innerText.trim().toLowerCase()),
    oldRows: s.querySelectorAll("[data-sidebar-all-projects], [data-sidebar-shortlist-project], [data-sidebar-recent], [data-sidebar-find-chat], [data-sidebar-pinned-project], [data-sidebar-pinned-chat]").length,
    searchKeys: s.querySelector("[data-sidebar-search] > button")?.getAttribute("aria-keyshortcuts"), searchHint: s.querySelector("[data-sidebar-search]")?.innerText,
    newChatFill: s.querySelector("[data-guide=sidebar-new-chat]")?.closest("[data-sidebar-row]")?.hasAttribute("data-selected") }; })()`);
b.ok(g.order.every((y, i) => y > 0 && (i === 0 || y > g.order[i - 1])), "global order: Home, New chat, Search, Projects, Chats", g.order);
b.ok(g.oldRows === 0, "no Your Projects, All Projects, Recent chats, Find a chat or pinned shortcuts in the Primary Sidebar", g);
b.ok(g.searchKeys === "Meta+K Control+K" && /⌘K|Ctrl K/.test(g.searchHint), "Search shows its shortcut and exposes aria-keyshortcuts", g);
b.ok(g.newChatFill === false && (await fills()) === 1, "one filled row (Home); New chat is never filled", await fills());

// 2 · Recent Activity: ≤3, typed rows with context, no duplicates.
const ra = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity]")].map((e) => ({ key: e.getAttribute("data-sidebar-activity"), text: e.innerText.split("\\n").map((x) => x.trim()), name: e.querySelector("button").getAttribute("aria-label") }))`);
b.ok(ra.length > 0 && ra.length <= 3, "Recent Activity shows at most 3 entries", ra.length);
b.ok(new Set(ra.map((r) => r.key)).size === ra.length, "Recent Activity has no duplicates", ra.map((r) => r.key));
b.ok(ra.every((r) => r.text[1] === "Project" || /^Chat · .+/.test(r.text[1])), "every entry names its type (and a chat its Project or Ask Luxia) in visible text", ra.map((r) => r.text));
b.ok(ra.every((r) => /, Project$|, chat, (Ask Luxia|in .+)$/.test(r.name)), "accessible names carry the type and context", ra.map((r) => r.name));
b.ok(ra.some((r) => r.key.startsWith("project:")) && ra.some((r) => r.key.startsWith("chat:")), "Projects and chats are mixed", ra.map((r) => r.key));
// The toggle spans the heading row under the ⓘ; activate it as a click on the heading text would.
await b.ev(`document.querySelector("${S} [data-sidebar-section-toggle]").click()`); await sleep(300);
const region = `document.getElementById(document.querySelector("${S} [data-sidebar-section-toggle]")?.getAttribute("aria-controls"))`;
const collapsed = await b.ev(`${region}?.hidden`);
await b.go("/" + P, 2600);
const stillCollapsed = await b.ev(`${region}?.hidden`);
b.ok(collapsed === true && stillCollapsed === true, "Recent Activity collapses with ⌄/⌃ and the choice is remembered", { collapsed, stillCollapsed });
// The toggle spans the heading row under the ⓘ; activate it as a click on the heading text would.
await b.ev(`document.querySelector("${S} [data-sidebar-section-toggle]").click()`); await sleep(300);

// 3 · Projects panel: one entry per Project, page link, Overview-first, current Project marked.
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(800);
const pp = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Projects]"); const labels = [...p.querySelectorAll("[data-switcher-row]")].map((e) => e.getAttribute("aria-label").split(",")[0]);
  return { labels, groups: [...p.querySelectorAll("[data-panel-group]")].map((e) => e.innerText.trim()), page: Boolean(p.querySelector("[data-projects-page]")), newProject: Boolean(p.querySelector("[data-panel-new-project]")), pin: Boolean(p.querySelector("[data-panel-row-actions]")) }; })()`);
b.ok(pp.labels.length === 4 && new Set(pp.labels).size === 4, "Projects panel lists each of the 4 Projects once while browsing", pp);
b.ok(pp.groups[0]?.toLowerCase() === "pinned" && pp.page && pp.newProject && pp.pin, "Pinned first, Open Projects page, New Project and a pin action", pp);
b.ok((await b.ev(`document.querySelector("${S} [data-sidebar-projects] > button").getAttribute("aria-expanded")`)) === "true", "Projects row reports its open panel");
await shot("projects-panel");
await b.click(`[data-projects-page]`); await sleep(1200);
b.ok(await b.ev(`location.pathname === "/projects"`), "Open Projects page opens the full Projects page");
b.ok((await b.ev(`document.querySelector("${S} [data-sidebar-projects]")?.hasAttribute("data-selected")`)) === true && (await fills()) === 1, "on the Projects page, Projects is the one filled row");

// 4 · Global Chats panel: Pinned first, Project or Ask Luxia on every row, All chats page.
await b.go("/" + P, 2600);
await b.click(`${S} [data-sidebar-chats] > button`, { scroll: false }); await sleep(800);
const cp = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Chats]"); const r = [...p.querySelectorAll("[data-find-chat-row]")];
  return { groups: [...p.querySelectorAll("[data-panel-group]")].map((e) => e.innerText.trim().toLowerCase()), context: r.every((e) => (e.innerText.split("\\n")[1] || "").trim().length > 0), keys: r.map((e) => e.getAttribute("data-find-chat-row")), footer: p.querySelector("[data-find-chat-all]")?.innerText.trim() }; })()`);
b.ok(cp.groups[0] === "pinned" && cp.groups.includes("today"), "global Chats: Pinned first, then time groups", cp.groups);
b.ok(cp.context && new Set(cp.keys).size === cp.keys.length, "every chat row shows its Project or Ask Luxia; no duplicates", cp.keys.length);
b.ok(cp.footer === "See all chats", "footer leads to All chats", cp.footer);
await shot("chats-panel");
await b.click(`[data-find-chat-all]`); await sleep(1200);
b.ok(await b.ev(`/All chats/.test(document.querySelector("h1")?.innerText || "")`), "the full page is called All chats");
b.ok((await b.ev(`document.querySelector("${S} [data-sidebar-chats]")?.hasAttribute("data-selected")`)) === true, "on All chats, Chats is the filled row");

// 5 · Project context.
await b.go("/projects/project-01" + P, 2800);
await shot("project-overview");
const pc = await b.ev(`(() => { const s = document.querySelector("${S}"); return {
  overline: [...s.querySelectorAll("[data-sidebar-overline]")].map((e) => e.innerText.trim().toLowerCase()),
  globalRows: s.querySelectorAll("[data-sidebar-projects], [data-sidebar-chats], [data-sidebar-recent-activity]").length,
  nameCount: (s.innerText.match(/Project Name 01/g) || []).length,
  role: s.querySelector("[data-sidebar-switcher-role]")?.innerText,
  pages: [...s.querySelectorAll("[data-sidebar-section]")].map((e) => e.getAttribute("data-sidebar-section")),
  newChat: s.querySelector("[data-guide=sidebar-new-chat]")?.innerText.trim() }; })()`);
b.ok(pc.overline.includes("current project") && pc.globalRows === 0, "CURRENT PROJECT replaces the global collections and Recent Activity", pc);
b.ok(pc.nameCount === 1 && pc.role === "Analyst" && pc.newChat === "New chat", "the Project name appears once, with the user's real role; New chat carries no Project name", pc);
b.ok(JSON.stringify(pc.pages) === JSON.stringify(["overview", "galaxy", "constellations", "chats", "dashboard", "vidgets", "pipelines", "members"]), "Project pages keep their order, Chats in place", pc.pages);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(800);
const sw = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Projects]"); return { open: Boolean(p), current: p ? [...p.querySelectorAll("[data-switcher-row]")].filter((e) => /current Project/.test(e.getAttribute("aria-label"))).length : 0, quick: document.querySelectorAll("[data-quick-project-switch]").length }; })()`);
b.ok(sw.open && sw.current === 1 && sw.quick === 0, "the Project identity opens the Projects panel (current marked once); no floating switcher", sw);
await b.clickText(`[role=navigation][aria-label=Projects] [data-switcher-row]`, "Project Name 04"); await sleep(1600);
b.ok(await b.ev(`location.pathname === "/projects/project-04"`), "switching opens the other Project's Overview (M1)", await b.ev("location.pathname"));

// 6 · Project Chats panel: scoped, no repeated Project, page link, hand-off to Search with the query.
await b.go("/projects/project-01" + P, 2600);
await b.click(`${S} [data-sidebar-section=chats] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(800);
const pcp = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Chats]"); return { scope: p.querySelector("[data-panel-scope]")?.innerText, repeats: [...p.querySelectorAll("[data-luxia-chat-row]")].filter((e) => /Project Name 01/.test(e.innerText)).length, page: p.querySelector("[data-chats-page]")?.innerText.trim(), galaxy: Boolean(p.querySelector("[data-luxia-chat-row]")) }; })()`);
b.ok(pcp.scope === "Project Name 01" && pcp.repeats === 0, "Project Chats names its scope once, rows don't repeat the Project", pcp);
b.ok(/See all chats in Project Name 01/.test(pcp.page || ""), "Project Chats links to the full Project Chats page", pcp.page);
await shot("project-chats");
await b.type(`[role=navigation][aria-label=Chats] input[type=search]`, "market"); await sleep(500);
await b.click(`[data-chats-search-all]`); await sleep(900);
const handoff = await b.ev(`({ title: document.querySelector("[role=navigation][aria-label=Search]") ? "Search" : null, value: document.activeElement?.value, focused: document.activeElement?.getAttribute("placeholder") })`);
b.ok(handoff.title === "Search" && handoff.value === "market" && handoff.focused === "Search chats, Projects and Constellations", "Search all chats keeps the query and focuses global search", handoff);

// 7 · Search from every context (⌘K and the Search row), field focused, global scope.
for (const [name, route] of [["home", "/"], ["overview", "/projects/project-01"], ["project page", "/projects/project-01/dashboard"], ["active chat", "/projects/project-01/constellations/con1/chats/chat-01"], ["global page", "/data-sources"]]) {
  await b.go(route + P, 2800);
  await cmdK(); await sleep(800);
  const s = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Search]"); return { open: Boolean(p), rows: p ? p.querySelectorAll("[data-find-chat-row]").length : 0, focus: document.activeElement?.getAttribute("placeholder") }; })()`);
  b.ok(s.open && s.focus === "Search chats, Projects and Constellations" && s.rows >= 8, `⌘K opens global search with the field focused (${name})`, s);
  await esc(); await sleep(400);
  b.ok((await b.ev(`document.activeElement?.closest("[data-sidebar-search]") !== null || document.activeElement === document.body`)), `Esc closes Search and focus returns (${name})`);
}
await b.go("/projects/project-01" + P, 2600);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(800);
b.ok((await focusPlaceholder()) === "Search chats, Projects and Constellations", "the visible Search row opens global search (pointer)");
await b.type(`[role=navigation][aria-label=Search] input[type=search]`, "Chat Name 06"); await sleep(500);
const other = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label=Search] [data-find-chat-row]")].map((e) => e.innerText)`);
b.ok(other.length > 0 && other.every((t) => !/Project Name 01/.test(t)), "from inside one Project, Search finds chats in another Project", other);
await shot("search-in-project");

// 8 · Pins live in the panels only and stay independent of Home Tiles.
await b.go("/" + P, 2600);
const layoutBefore = await b.ev(`Object.keys(localStorage).filter((k) => /luxia-home-layout/.test(k)).map((k) => k + "=" + localStorage.getItem(k)).join("|")`);
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(700);
await b.ev(`(() => { const row = [...document.querySelectorAll("[role=navigation][aria-label=Projects] [data-switcher-row]")].find((e) => /^Project Name 03/.test(e.innerText)); row?.parentElement.querySelector("[data-panel-row-actions]")?.setAttribute("data-t", "1"); })()`);
await b.click(`[data-t="1"]`); await sleep(400);
await b.clickText(`[data-panel-row-action]`, "Pin"); await sleep(600);
const afterPin = await b.ev(`({ pinned: [...document.querySelectorAll("[role=navigation][aria-label=Projects] [role=group]")].find((g) => g.getAttribute("aria-label") === "Pinned")?.innerText || "", sidebarPins: document.querySelectorAll("${S} [data-sidebar-pinned-project], ${S} [data-sidebar-pinned-chat]").length })`);
b.ok(/Project Name 03/.test(afterPin.pinned) && afterPin.sidebarPins === 0, "a pin appears in the panel's Pinned group, never as a Primary Sidebar shortcut", afterPin);
const layoutAfter = await b.ev(`Object.keys(localStorage).filter((k) => /luxia-home-layout/.test(k)).map((k) => k + "=" + localStorage.getItem(k)).join("|")`);
b.ok(layoutBefore === layoutAfter, "pinning does not change the Home Tile layout");

// 9 · Identically named Project and chat stay distinguishable; renaming updates every surface.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + P, 3000);
await b.click(`button[aria-label^="Rename "]`); await sleep(400);
await b.type(`input[aria-label$=" name"]`, "Project Name 04"); await b.enter(`input[aria-label$=" name"]`); await sleep(800);
// Prototype renames live in the session, so move on in-app as a user would (a reload would discard them).
await b.ev(`document.querySelector("${S} button[aria-label='Home']")?.click()`); await sleep(1600);
const same = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity]")].filter((e) => e.innerText.startsWith("Project Name 04")).map((e) => ({ key: e.getAttribute("data-sidebar-activity"), second: e.innerText.split("\\n")[1], name: e.querySelector("button").getAttribute("aria-label") }))`);
b.ok(same.length === 2 && same.some((x) => x.second === "Project") && same.some((x) => /^Chat · Project Name 01/.test(x.second)), "a Project and a chat with the same name are told apart by type and context", same);
b.ok(same.every((x) => /^(project|chat):/.test(x.key)), "entries are keyed by stable IDs, not names", same.map((x) => x.key));
await shot("identical-names");
await b.click(`${S} [data-sidebar-chats] > button`, { scroll: false }); await sleep(700);
b.ok(await b.ev(`[...document.querySelectorAll("[data-find-chat-row='chat:chat-01']")].some((e) => /Project Name 04/.test(e.innerText) && /Project Name 01/.test(e.innerText))`), "the renamed chat shows its new name in the Chats panel, with its Project");

// 10 · First-time user: no empty Recent Activity; Create your first Project.
const b6 = await openBrowser({ port: 9872, outDir: out, user: "user-06", width: 1440, height: 900 });
await b6.go("/" + P, 2800);
const ft = await b6.ev(`({ recent: document.querySelectorAll("${S} [data-sidebar-recent-activity]").length, create: Boolean(document.querySelector("${S} [data-sidebar-create-first-project], ${S} [data-sidebar-projects]")) })`);
b.ok(ft.recent === 0 && ft.create, "first-time user: no empty Recent Activity section", ft);
await b6.shot("p5c1-first-time");
b6.done();

// 11 · Responsive: essential rows stay reachable; touch targets; rail.
for (const [w, h, label] of [[1280, 720, "1280×720"], [1024, 600, "1024×600"]]) {
  await b.viewport(w, h);
  await b.go("/organization/users" + P, 2600);
  if (await b.ev(`!document.querySelector("${S} [data-sidebar-middle]")`)) { await b.ev(`[...document.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === "Expand sidebar")?.click()`); await sleep(700); }
  const vis = await b.ev(`["[data-sidebar-search]", "[data-sidebar-projects]", "[data-sidebar-chats]"].map((sel) => { const r = document.querySelector("${S} " + sel)?.getBoundingClientRect(); return r ? r.top >= 0 && r.bottom <= innerHeight : false; })`);
  b.ok(vis.every(Boolean), `${label} with Organization open: Search, Projects and Chats stay visible`, vis);
}
await b.viewport(1440, 900);
await b.go("/" + P, 2600);
await b.ev(`[...document.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === "Collapse sidebar")?.click()`); await sleep(700);
const railOrder = await b.ev(`[...document.querySelectorAll("nav[data-unified-sidebar=rail] [data-sidebar-row]")].slice(0, 5).map((e) => e.getAttribute("aria-label"))`);
b.ok(/^Home$/.test(railOrder[0]) && /New chat/.test(railOrder[1]) && /Search/.test(railOrder[2]) && railOrder[3] === "Projects" && railOrder[4] === "Chats", "rail: Home, New chat, Search, Projects, Chats", railOrder);
await cmdK(); await sleep(700);
b.ok((await focusPlaceholder()) === "Search chats, Projects and Constellations", "⌘K works from the rail");
await esc(); await sleep(300);
await shot("rail");
await b.ev(`[...document.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === "Expand sidebar")?.click()`); await sleep(500);
await b.viewport(390, 844);
await b.go("/" + P, 2600);
await b.ev(`[...document.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === "Open navigation")?.click()`); await sleep(800);
const touch = await b.ev(`["[data-sidebar-search] > button", "[data-sidebar-projects] > button", "[data-sidebar-chats] > button"].map((sel) => Math.round(document.querySelector("${S} " + sel)?.getBoundingClientRect().height || 0))`);
b.ok(touch.every((hgt) => hgt >= 44), "phone drawer: Search, Projects and Chats are at least 44 px tall", touch);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(800);
b.ok((await focusPlaceholder()) === "Search chats, Projects and Constellations", "phone: Search opens as a sheet with its field focused (pointer and touch, no keyboard needed to open)");
await shot("phone-search");
await b.viewport(1440, 900);

// 12 · Keyboard order.
await b.go("/" + P, 2600);
await b.ev(`document.querySelector("${S} [data-sidebar-row] > button").focus()`);
const tabOrder = [];
for (let i = 0; i < 3; i++) { tabOrder.push(await b.ev(`document.activeElement?.getAttribute("aria-label")`)); await b.ev(`(() => { const all = [...document.querySelectorAll("${S} button")].filter((e) => e.getClientRects().length && e.tabIndex >= 0); all[all.indexOf(document.activeElement) + 1]?.focus(); })()`); }
b.ok(tabOrder[0] === "Home" && /New chat/.test(tabOrder[1]) && tabOrder[2] === "Search", "keyboard order: Home, New chat, Search", tabOrder);

// 13 · Isolation: the test dataset and another user never see these pins or this activity.
const keys = await b.ev(`Object.keys(localStorage).filter((k) => /pinned-chat-order|project-visit-times|recent-activity-open/.test(k))`);
b.ok(keys.length > 0 && keys.every((k) => k.startsWith("luxia-pres:") && /:user-05:/.test(k)), "new per-user state lives in the presentation namespace, keyed by user", keys);

// 14 · Below the Typing bar the knowledge control is labelled while closed: "Constellation: <name>" (like "Assistant:"),
// and "Constellation: Galaxy" in a Galaxy chat. The dropdown opens with the title "Change Constellation" only.
const ctx = () => b.ev(`(() => { const g = document.querySelector("[data-luxia-ctx-group=unified]"); const l = g?.querySelector(".luxia-ctx-label"); return { text: g?.innerText.replace(/\\s+/g, " ").trim() || "", label: l?.innerText.trim() || "", labelVisible: Boolean(l && l.getBoundingClientRect().width > 0), assistant: document.querySelector("[data-luxia-ctx-group=assistant] .luxia-ctx-label")?.innerText.trim() || "" }; })()`);
await b.go("/projects/project-01/constellations/con2/chats/chat-02" + P, 3000);
const conCtx = await ctx();
b.ok(conCtx.label === "Constellation:" && conCtx.labelVisible && /^Constellation: Constellation Name 02\b/.test(conCtx.text) && conCtx.assistant === "Assistant:", "closed selector reads \"Constellation: Constellation Name 02\", beside \"Assistant:\"", conCtx);
await shot("constellation-label");
await b.click(`[data-core-ux-context-trigger]`); await sleep(700);
const openPicker = await b.ev(`(() => { const m = document.querySelector("[data-home-ask-context-menu]"); return { expanded: document.querySelector("[data-core-ux-context-trigger]")?.getAttribute("aria-expanded"), title: m?.querySelector("[data-home-ask-picker-title]")?.innerText.trim(), project: Boolean(m?.querySelector("[data-home-ask-picker-project]")), guidance: m?.querySelector("[data-core-ux-context-guidance]")?.innerText.trim() ?? "" }; })()`);
b.ok(openPicker.expanded === "true" && openPicker.title === "Change Constellation" && !openPicker.project && openPicker.guidance === "Starts a new chat. History is kept.", "open: \"Change Constellation\", no Project line, one short sentence", openPicker);
await shot("constellation-picker");
await esc(); await sleep(400);
await b.go("/chats/galaxy-01" + P, 3000);
const galCtx = await ctx();
b.ok(galCtx.label === "Constellation:" && galCtx.labelVisible && /^Constellation: Galaxy\b/.test(galCtx.text), "in a Galaxy chat the same label reads \"Constellation: Galaxy\"", galCtx);

process.exit(b.done() ? 1 : 0);
