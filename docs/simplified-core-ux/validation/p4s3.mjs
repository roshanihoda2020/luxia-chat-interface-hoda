// P4-S3 · v3.1 original Secondary Sidebar panels in the preview (variant e): the › on each collection opens
// its original panel inline (content is pushed, never covered), one panel at a time, it stays open after a
// pick, Esc and × close it and return focus. Exactly one filled row across sidebar and panel (the panel
// carries it when it lists the current item; the parent page is brighter, unfilled). Entering a chat at
// ≥1200 px collapses to the rail and opens the Chats panel with the current chat, without taking focus
// from the composer; the user can close it, and the close holds for the session.
// Usage: node p4s3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9853, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s3-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const path = () => b.ev("location.pathname");
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const panels = () => b.ev(`[...document.querySelectorAll("[role=navigation][id$='-rail']")].map((p) => p.getAttribute("aria-label"))`);
const geometry = () => b.ev(`(() => { const p = document.querySelector("[role=navigation][id$='-rail']"); const main = document.querySelector("h1"); if (!p || !main) return null;
  const r = p.getBoundingClientRect(); return { panelRight: Math.round(r.right), mainLeft: Math.round(main.getBoundingClientRect().left), bg: getComputedStyle(p).backgroundImage }; })()`);
const filled = () => b.ev(`[...document.querySelectorAll("${S} [data-selected], [role=navigation][id$='-rail'] [data-selected], [role=navigation][id$='-rail'] [aria-current=page]")]
  .filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)")
  .map((e) => ({ where: e.closest("${S}") ? "sidebar" : "panel", label: (e.getAttribute("aria-label") || e.innerText).split("\\n")[0].trim() }))`);

// 1 · Every collection › opens its original panel inline; one at a time; × and Esc close.
await b.go("/projects/project-01" + E, 2600);
for (const [label, title] of [["Constellations", "Constellations"], ["Chats", "Chats"], ["Dashboards", "Dashboards"], ["Vidgets", "Vidgets"], ["Pipelines", "Pipelines"]]) {
  await b.click(`${S} [data-sidebar-panel-toggle="${label}"]`, { scroll: false }); await sleep(600);
  const open = await panels(); const g = await geometry();
  b.ok(open.length === 1 && open[0] === title, `${label} › opens the ${title} panel (one panel at a time)`, open);
  b.ok(g && g.mainLeft >= g.panelRight - 1 && /linear-gradient/.test(g.bg) && (g.bg.match(/linear-gradient/g) || []).length >= 2, `${title} panel is inline (content pushed) and keeps the original surface (nav gradient + lift)`, g);
}
await b.click(`${S} [data-sidebar-panel-toggle="Pipelines"]`, { scroll: false }); await sleep(500);
b.ok((await panels()).length === 0, "the › toggle closes its own panel");
await b.click(`${S} [data-sidebar-panel-toggle="Constellations"]`, { scroll: false }); await sleep(500);
await key("Escape", "Escape", 27);
b.ok((await panels()).length === 0 && (await b.ev(`document.activeElement?.getAttribute("data-sidebar-panel-toggle")`)) === "Constellations", "Esc closes the panel and returns focus to its ›");
await b.click(`${S} [data-sidebar-panel-toggle="Dashboards"]`, { scroll: false }); await sleep(500);
await b.click(`[aria-label="Close Dashboards navigation"]`, { scroll: false }); await sleep(400);
b.ok((await panels()).length === 0, "× closes the panel");

// 2 · Chats panel: Galaxy first, groups, a pick opens the chat and the panel stays open; one filled row.
await b.click(`${S} [data-sidebar-panel-toggle="Chats"]`, { scroll: false }); await sleep(600);
const chats = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Chats]"); return { first: p.querySelector("[data-luxia-chat-row]")?.innerText.split("\\n")[0],
  groups: [...p.querySelectorAll("[data-panel-group]")].map((g) => g.innerText.trim()), select: !!p.querySelector("[data-chats-select-start]"), scope: p.querySelector("[data-panel-scope]")?.innerText }; })()`);
b.ok(chats && /Galaxy/.test(chats.first ?? ""), "Chats panel: the Galaxy is first", chats);
b.ok(chats && chats.groups.length >= 1 && chats.groups.every((g) => /^(PINNED|TODAY|PREVIOUS 7 DAYS|OLDER|Pinned|Today|Previous 7 days|Older)$/.test(g)), "Chats panel: Pinned / Today / Previous 7 days / Older", chats?.groups);
b.ok(chats && chats.select && chats.scope === "Project name 01", "Chats panel keeps Select and names its Project", chats);
await b.type(`[role=navigation][aria-label=Chats] input[type=search]`, "Chat name 02"); await sleep(400);
await b.click(`[role=navigation][aria-label=Chats] [data-luxia-chat-row]`, { scroll: false }); await sleep(1500);
b.ok(/chats\/chat-02$/.test(await path()) && (await panels())[0] === "Chats", "a chat picked in the panel opens; the panel stays open", { path: await path(), panels: await panels() });
let f = await filled();
b.ok(f.length === 1 && f[0].where === "panel" && /Chat name 02/.test(f[0].label), "one filled row: the chat in the panel (Chats row is the unfilled parent)", f);
await shot("chats-panel-pick");

// 3 · Entering a chat at 1440: rail + Chats panel with the current chat; focus stays with the page.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3200);
const rail = await b.ev(`Math.round(document.querySelector("aside")?.getBoundingClientRect().width ?? 0)`);
b.ok(rail < 120 && (await panels())[0] === "Chats", "in a chat at 1440 the sidebar is the rail and the Chats panel is open", { rail, panels: await panels() });
b.ok((await b.ev(`document.querySelector("[role=navigation][aria-label=Chats] [aria-current]")?.innerText.trim().split("\\n")[0]`)) === "Chat name 01", "the current chat is marked in the panel");
b.ok(!(await b.ev(`!!document.activeElement?.closest("[role=navigation][aria-label=Chats]")`)), "the auto-opened panel does not take focus");
const room = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Chats]"); const a = document.querySelector("aside"); return p && a ? { content: Math.round(innerWidth - p.getBoundingClientRect().right), rail: Math.round(a.getBoundingClientRect().width) } : null; })()`);
b.ok(room && room.rail <= 88 && room.content >= 1440 - 88 - 280, "the conversation keeps all the width beside rail + panel (no extra sidebar width)", room);
await shot("chat-auto-open");
await b.click(`[aria-label="Close Chats navigation"]`, { scroll: false }); await sleep(500);
b.ok((await panels()).length === 0, "the user can close the auto-opened Chats panel");
await b.click(`${S} [data-sidebar-find-chat] button, ${S} [data-sidebar-find-chat]`, { scroll: false }); await sleep(600);
await b.type(`[role=navigation][aria-label="Find a chat"] input[type=search]`, "Chat name 03 Project name 01"); await sleep(400);
await b.click(`[role=navigation][aria-label="Find a chat"] [data-find-chat-row]`, { scroll: false }); await sleep(1500);
b.ok(/chat-03/.test(await path()) && (await panels()).length === 0, "the close holds when the user moves to another chat in the session", { path: await path(), panels: await panels() });

// 4 · Narrow desktop (1100): no auto-open below 1200 px; a panel opens over the page (v3.1 §7) and an
// outside press closes it without activating the page.
await b.viewport(1100, 900); await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3200);
b.ok((await panels()).length === 0, "below 1200 px the Chats panel does not open by itself", await panels());
await b.go("/projects/project-01" + E, 2600);
const h1Before = await b.ev(`Math.round(document.querySelector("h1").getBoundingClientRect().left)`);
await b.click(`${S} button[data-sidebar-section="dashboard"]`, { scroll: false }); await sleep(600);
const over = await b.ev(`(() => { const p = document.querySelector("[role=navigation][aria-label=Dashboards]"); return p ? { overlay: !!p.closest("[data-sidebar-overlay-panel]"), h1: Math.round(document.querySelector("h1").getBoundingClientRect().left) } : null; })()`);
b.ok(over && over.overlay && over.h1 === h1Before, "1100: the panel opens over the page; the page does not move", { h1Before, over });
await shot("overlay-1100");
const pathOver = await path();
await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 900, y: 500, button: "left", clickCount: 1 });
await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 900, y: 500, button: "left", clickCount: 1 }); await sleep(800);
b.ok((await panels()).length === 0 && (await path()) === pathOver, "1100: an outside press closes the overlay panel and does not activate the page", { panels: await panels(), path: await path() });

process.exit(b.done() ? 1 : 0);
