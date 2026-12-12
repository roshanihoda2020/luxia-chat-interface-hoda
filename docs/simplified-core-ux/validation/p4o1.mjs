// P4-O1 · Original mode is preserved in BEHAVIOUR (not only pixels) while the preview sidebar changes.
// Original mode = no ?core-ux=preview flag. Checks the owner's original Secondary Sidebar: each panel opens
// from its chevron, searches, keeps open after a child pick, a Projects pick goes to that Project's Overview,
// Escape closes and returns focus to the trigger, entering a Chat at ≥1200 px collapses the rail and opens
// the Chats panel with the current Chat, and the Chats panel keeps its Select (bulk delete) mode.
// Usage: node p4o1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9841, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4o1-${String(++n).padStart(2, "0")}-${name}`);
const path = () => b.ev("location.pathname");
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const panelOpen = (label) => b.ev(`!!document.querySelector('[aria-label="${label}"]') && !!document.querySelector('[aria-label="Close ${label} navigation"]')`);

await b.go("/projects/project-01", 3000);
b.ok((await b.ev(`!!document.querySelector("[data-unified-sidebar]")`)) === false, "Original mode: the preview sidebar is not rendered");
b.ok((await b.ev(`!!document.querySelector("[data-core-ux-banner]")`)) === false, "Original mode: no preview banner");

// 1 · Every resource panel opens from its chevron and closes with ×.
for (const [label, kind] of [["Constellations", "Constellations"], ["Chats", "Chats"], ["Dashboard", "Dashboard"], ["Vidgets", "Vidgets"], ["Pipelines", "Pipelines"]]) {
  const clicked = await b.click(`[aria-label="Open ${label} panel"]`, { scroll: false });
  await sleep(500);
  b.ok(clicked && await panelOpen(kind), `${kind} panel opens from its chevron`);
  await b.click(`[aria-label="Close ${kind} navigation"]`, { scroll: false }); await sleep(400);
  b.ok(!(await panelOpen(kind)), `${kind} panel closes with ×`);
}

// 2 · Chats panel: search, a pick navigates and the panel stays open; Select mode exists.
await b.click('[aria-label="Open Chats panel"]', { scroll: false }); await sleep(500);
await shot("chats-panel");
await b.type('[aria-label="Chats"] input[type="search"]', "Chat name 02"); await sleep(400);
const rows = await b.ev(`[...document.querySelectorAll('[aria-label="Chats"] a')].map((a) => a.innerText.trim())`);
b.ok(rows.length === 1 && rows[0] === "Chat name 02", "Chats panel search filters by name", rows);
await b.click('[aria-label="Chats"] a', { scroll: false }); await sleep(1500);
b.ok(/chats\/chat-02$/.test(await path()), "a Chat picked in the panel opens", await path());
b.ok(await panelOpen("Chats"), "the Chats panel stays open after a pick");
b.ok(await b.ev(`!!document.querySelector("[data-chats-select-start]")`), "the Chats panel keeps its Select mode");

// 3 · Escape closes the panel and returns focus to its trigger.
await b.go("/projects/project-01", 3000);
await b.click('[aria-label="Open Constellations panel"]', { scroll: false }); await sleep(500);
await key("Escape", "Escape", 27); await sleep(300);
b.ok(!(await panelOpen("Constellations")), "Escape closes the panel");
b.ok((await b.ev(`document.activeElement?.getAttribute("aria-label") ?? ""`)) === "Open Constellations panel", "focus returns to the panel's trigger", await b.ev(`document.activeElement?.getAttribute("aria-label")`));

// 4 · Projects panel: opens from the Project name, lists roles, a pick goes to that Project's Overview and closes it.
const projOpened = await b.ev(`(() => { const e = [...document.querySelectorAll("button[aria-controls]")].find((x) => /projects-rail/.test(x.getAttribute("aria-controls"))); if (!e) return false; e.click(); return true; })()`);
await sleep(600);
b.ok(projOpened && await panelOpen("Projects"), "Projects panel opens from the Project name");
await shot("projects-panel");
b.ok((await b.ev(`document.querySelectorAll('[aria-label="Projects"] [data-switcher-row]').length`)) > 5, "Projects panel lists Projects");
await b.type('[aria-label="Projects"] input[type="search"]', "Project name 04"); await sleep(400);
await b.click('[aria-label="Projects"] [data-switcher-row]', { scroll: false }); await sleep(1500);
b.ok((await path()) === "/projects/project-04", "a Projects pick opens that Project's Overview", await path());
b.ok(!(await panelOpen("Projects")), "the Projects panel closes after a pick");

// 5 · Entering a Chat at ≥1200 px: the rail collapses and the Chats panel opens with the current Chat.
await b.go("/projects/project-01/constellations/con1/chats/chat-01", 3200);
const railWidth = await b.ev(`Math.round(document.getElementById("luxia-sidebar")?.getBoundingClientRect().width ?? document.querySelector("aside")?.getBoundingClientRect().width ?? 0)`);
b.ok(railWidth < 120, "in a Chat the primary sidebar is collapsed to the rail", railWidth);
b.ok(await panelOpen("Chats"), "in a Chat the Chats panel opens by default");
b.ok((await b.ev(`document.querySelector('[aria-label="Chats"] [aria-current]')?.innerText.trim() ?? ""`)) === "Chat name 01", "the current Chat is marked in the panel");
await shot("chat-workspace");
// The user can close it.
await b.click('[aria-label="Close Chats navigation"]', { scroll: false }); await sleep(400);
b.ok(!(await panelOpen("Chats")), "the user can close the auto-opened Chats panel");
process.exit(b.done() ? 1 : 0);
