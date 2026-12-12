// P2-M6 · Phone and zoom (preview variant e). On phones the chat keeps room for the conversation: a
// labelled Knowledge button early in the focus order, Constellation Settings in ⋯, breadcrumbs in place on
// one line, the active chat plus "+N" open tabs, and the knowledge chip in the composer's controls row.
// Desktop is unchanged; the phone knowledge sheet (Phase 1) still works.
// Usage: node p2m6.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9821, outDir: out, user: "user-05", width: 390, height: 844 });
const shot = (name) => b.shot(`p2m6-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); };
const measure = () => b.ev(`(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
  const composer = document.querySelector(".luxia-composer");
  const cTop = composer ? composer.getBoundingClientRect().top : innerHeight;
  const tabs = document.querySelector("[data-chat-tab-bar]");
  const tBottom = tabs ? tabs.getBoundingClientRect().bottom : 0;
  const bubbles = [...document.querySelectorAll("[data-luxia-message], .luxia-user-bubble, [data-message-role]")];
  const ol = document.querySelector('nav[aria-label="Breadcrumb"] > ol');
  return {
    room: Math.round(cTop - tBottom),
    composerRows: composer ? Math.round(composer.getBoundingClientRect().height) : 0,
    crumbH: ol ? Math.round(ol.getBoundingClientRect().height) : null,
    visibleTabs: [...document.querySelectorAll("[data-chat-tab]")].filter(vis).length,
    tabsButton: document.querySelector("[data-chat-tabs-menu]")?.innerText.trim() ?? null,
    settingsButton: [...document.querySelectorAll("button")].some((x) => vis(x) && /^Constellation Settings$/.test(x.innerText.trim())),
    opener: document.querySelector("[data-phone-inspector-opener]")?.innerText.trim() ?? null,
    docW: document.documentElement.scrollWidth,
  };
})()`);

// 1 · 390×844 chat.
await b.go("/chats/chat-01" + E, 2500);
await b.go("/chats/chat-04" + E, 2000);
await b.go("/chats/chat-01" + E, 2000);
let m = await measure();
b.ok(m.opener === "Knowledge", "390: a labelled Knowledge button", m);
b.ok(!m.settingsButton, "390: Constellation Settings is in ⋯ (no separate row)", m);
b.ok(m.crumbH !== null && m.crumbH <= 24, "390: breadcrumbs stay in place on one line", m);
b.ok(m.visibleTabs === 1 && /^\+\d+/.test(m.tabsButton ?? ""), "390: the active chat plus \"+N\" open tabs", m);
b.ok(m.room >= 330, "390: at least 330 px between the tabs and the composer (was ≈ 300)", m);
b.ok(m.docW <= 390, "390: no horizontal scroll", m);
await shot("390-chat");

// 2 · Focus order: the Knowledge button comes within the first Tab stops.
await b.ev(`document.activeElement?.blur(); document.body.focus()`);
let stops = 0, found = false;
for (let i = 0; i < 8 && !found; i++) {
  await key("Tab", "Tab", 9); await sleep(120); stops++;
  found = await b.ev(`document.activeElement?.hasAttribute("data-phone-inspector-opener") ?? false`);
}
b.ok(found, "390: Knowledge is within the first 8 Tab stops (after the title and breadcrumbs)", { stops, found });

// 3 · Settings from ⋯.
await b.click("button[aria-label='Chat options']"); await sleep(600);
const menu = await b.ev(`[...document.querySelectorAll("[role=menuitem]")].map((i) => i.innerText.trim())`);
b.ok(menu[0] === "Constellation Settings" || menu[0] === "View settings", "390: ⋯ starts with the settings entry", menu);
await shot("390-options");
await key("Escape", "Escape", 27); await sleep(400);

// 4 · The phone knowledge sheet still opens and closes (Phase 1 behaviour).
await b.click("[data-phone-inspector-opener]"); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[data-phone-inspector-sheet]")`), "390: Knowledge opens the full-screen sheet");
await key("Escape", "Escape", 27); await sleep(600);
b.ok(!(await b.ev(`!!document.querySelector("[data-phone-inspector-sheet]")`)), "390: Escape closes the sheet");

// 5 · 320×640.
await b.viewport(320, 640); await sleep(800);
m = await measure();
b.ok(m.docW <= 320 && m.room >= 150, "320: no horizontal scroll and at least 150 px for messages (was ≈ 90–160)", m);
await shot("320-chat");

// 6 · 640×450 (about 200 % zoom on a laptop).
await b.viewport(640, 450); await sleep(800);
m = await measure();
b.ok(m.room >= 80, "640×450: the conversation area is visible (was ≈ 0)", m);
await shot("640x450-chat");

// 7 · Desktop unchanged: Settings button, all tabs, context row under the composer.
await b.viewport(1440, 900); await sleep(900);
m = await measure();
b.ok(m.settingsButton && m.visibleTabs >= 2 && m.opener === null, "1440: unchanged (Settings button, all tabs, no phone opener)", m);

process.exit(b.done() ? 1 : 0);
