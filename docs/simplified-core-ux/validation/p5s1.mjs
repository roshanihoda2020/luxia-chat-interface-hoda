// P5-S1 · Unified Search: the sidebar Search panel (Search row and ⌘K) and Home Search share one engine over the
// lists this user can open: Chats (Ask Luxia included), Projects and Constellations. The same query gives the same
// results in both places; Home's "See all results" opens the panel with the query; the Chats panel stays scoped to
// chats; a Member never sees Projects outside their memberships.
// Usage: node p5s1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
let failed = false;
const P = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const PANEL = "[role=navigation][aria-label=Search]";

const type = async (b, selector, text) => {
  await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(selector)}); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await b.send("Input.insertText", { text });
  await sleep(600);
};
const groups = (b) => b.ev(`[...document.querySelectorAll("${PANEL} [data-panel-group]")].map((e) => e.innerText.trim().toUpperCase())`);
const panelTotal = (b) => b.ev(`Number((document.querySelector("${PANEL} [data-secondary-status]")?.innerText ?? "").match(/\\d+/)?.[0] ?? -1)`);
const panelLabels = (b) => b.ev(`[...document.querySelectorAll("${PANEL} [data-find-chat-row]")].map((e) => e.getAttribute("data-find-chat-row"))`);

for (const user of ["user-05", "user-01"]) {
  const b = await openBrowser({ port: user === "user-05" ? 9876 : 9877, outDir: out, user, width: 1440, height: 900 });
  const shot = (name) => b.shot(`p5s1-${String(++n).padStart(2, "0")}-${user}-${name}`);

  // 1 · Sidebar Search row → grouped results.
  await b.go("/" + P, 2800);
  await b.ev(`(document.querySelector("${S} [data-sidebar-search] > button") ?? document.querySelector("${S} button[data-sidebar-search]")).click()`); await sleep(800);
  b.ok(await b.ev(`!!document.querySelector("${PANEL}")`), `${user}: Search row opens the Search panel`);
  b.ok(await b.ev(`document.querySelectorAll("${PANEL} [data-find-chat-row^='chat:'], ${PANEL} [data-find-chat-row^='ask:']").length > 0 && !document.querySelector("${PANEL} [data-search-result]")`), `${user}: empty Search lists your chats (Pinned, then by time)`);
  await type(b, `${PANEL} input[type=search]`, "01");
  const g = await groups(b);
  const total = await panelTotal(b);
  b.ok(g.includes("CHATS") && g.includes("PROJECTS") && total > 0, `${user}: results are grouped (Chats, Projects, Constellations)`, { g, total });
  b.ok(!(await b.ev(`!!document.querySelector("${PANEL} [data-allchats-select-start]")`)), `${user}: Search has no bulk Select (that belongs to Chats)`);
  const sidebarKeys = await panelLabels(b);
  await shot("sidebar-search");

  // 2 · Permissions: every Project result is one of this user's Projects (the Projects panel list).
  await type(b, `${PANEL} input[type=search]`, "Project");
  const projectResults = await b.ev(`[...document.querySelectorAll("${PANEL} [data-search-result=project]")].map((e) => e.innerText.split("\\n")[0].trim())`);
  await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400);
  await b.ev(`(document.querySelector("${S} [data-sidebar-projects] > button") ?? document.querySelector("${S} button[data-sidebar-projects]")).click()`); await sleep(800);
  const memberProjects = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label=Projects] [data-switcher-row]")].map((e) => e.innerText.split("\\n")[0].trim())`);
  b.ok(projectResults.length > 0 && projectResults.every((name) => memberProjects.includes(name)), `${user}: Search lists only Projects this user belongs to`, { projectResults: projectResults.length, memberProjects: memberProjects.length });
  await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400);

  // 3 · Home Search: same engine, same total, "See all results" opens the panel with the query.
  await b.go("/" + P, 2800);
  await type(b, `input[aria-label="Search chats, Projects and Constellations"]`, "01");
  const home = await b.ev(`[...document.querySelectorAll("[data-home-search-result]")].map((e) => e.getAttribute("data-home-search-result"))`);
  const seeAll = await b.ev(`document.querySelector("[data-home-search-result=see-all]")?.innerText ?? ""`);
  const homeTotal = Number(seeAll.match(/\((\d+)\)/)?.[1] ?? -1);
  b.ok(homeTotal === total, `${user}: Home Search finds the same number of results as the sidebar`, { homeTotal, total });
  b.ok(home.includes("project") && home.includes("chat") === sidebarKeys.some((k) => k.startsWith("chat:")), `${user}: Home lists the same kinds`, home.slice(0, 6));
  await shot("home-search");
  await b.ev(`(() => { const e = document.querySelector("[data-home-search-result=see-all]"); e.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); e.click(); })()`); await sleep(900);
  b.ok(await b.ev(`document.querySelector("${PANEL} input[type=search]")?.value === "01"`), `${user}: See all results opens Search with the query`);
  b.ok((await panelTotal(b)) === total, `${user}: the panel shows every result`);
  await shot("see-all");

  // 3b · Ranking (review finding): an exact name comes first on Home and leads its group in the sidebar
  // (user-05 is a member of Project name 06).
  if (user === "user-05") {
  await b.go("/" + P, 2800);
  await type(b, `input[aria-label="Search chats, Projects and Constellations"]`, "Project name 06");
  const first = await b.ev(`document.querySelector("[data-home-search-result]")?.innerText.split("\\n")[0] ?? ""`);
  b.ok(first === "Project name 06", `${user}: Home: the exact Project name is the first result`, first);
  b.ok(await b.ev(`(() => { const s = document.querySelector("[data-home-search-result=see-all]")?.closest("li"); return !!s && getComputedStyle(s).position === "sticky"; })()`), `${user}: Home: See all results stays visible at the bottom`);
  await b.ev(`(document.querySelector("${S} [data-sidebar-search] > button") ?? document.querySelector("${S} button[data-sidebar-search]")).click()`); await sleep(800);
  await type(b, `${PANEL} input[type=search]`, "Project name 06");
  const g2 = await groups(b);
  b.ok(g2[0] === "PROJECTS", `${user}: sidebar: the group with the exact name comes first`, g2);
  await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400);
  }

  // 4 · ⌘K opens Search; Chats stays a chats-only browser.
  await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400);
  await b.go("/" + P, 2800);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "k", code: "KeyK", modifiers: 4, windowsVirtualKeyCode: 75 }); await sleep(900);
  b.ok(await b.ev(`!!document.querySelector("${PANEL}") && document.activeElement?.matches("${PANEL} input[type=search]")`), `${user}: ⌘K opens Search with the field focused`);
  await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400);
  await b.ev(`(document.querySelector("${S} [data-sidebar-chats] > button") ?? document.querySelector("${S} button[data-sidebar-chats]")).click()`); await sleep(800);
  const CHATS = "[role=navigation][aria-label=Chats]";
  await type(b, `${CHATS} input[type=search]`, "01");
  b.ok(await b.ev(`!document.querySelector("${CHATS} [data-search-result]")`), `${user}: the Chats panel search stays scoped to chats`);
  if (b.done()) failed = true;
}
process.exit(failed ? 1 : 0);
