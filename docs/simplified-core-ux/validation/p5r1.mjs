// P5-R1 · Recent Activity, behaviour (owner definition, 13 Dec 2026): Projects, Project chats, Galaxy and Ask Luxia
// chats; at most 3; ordered only by when THIS user opened them; deduplicated; stable while the pointer or focus is in
// the sidebar; deleted items leave it (individual and bulk) together with their pins; another user never sees them;
// hidden when empty; ⓘ explains it.
// Usage: node p5r1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const E = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const SR = "[role=navigation][aria-label=Search]";
const PR = "[role=navigation][aria-label=Projects]";
let failed = false;

const b = await openBrowser({ port: 9888, outDir: out, user: "user-05", width: 1440, height: 900 });
const ra = () => b.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity]")].map((e) => e.getAttribute("data-sidebar-activity"))`);
const away = async () => { await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1000, y: 600 }); await b.ev(`document.activeElement?.blur()`); await sleep(400); };
const home = async () => { await b.click(`${S} button[aria-label="Home"]`, { scroll: false }); await sleep(1200); await away(); };
const openChat = async (q, key) => {
  await b.ev(`(document.querySelector("${S} [data-sidebar-search] > button") ?? document.querySelector("${S} button[data-sidebar-search]")).click()`); await sleep(600);
  await b.ev(`(() => { const i = document.querySelector("${SR} input[type=search]"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await b.send("Input.insertText", { text: q }); await sleep(500);
  await b.ev(`document.querySelector("${SR} [data-find-chat-row='${key}']").click()`); await sleep(1500);
  await away();
};
const openProject = async (name) => {
  await b.ev(`(document.querySelector("${S} [data-sidebar-projects] > button") ?? document.querySelector("${S} button[data-sidebar-projects]")).click()`); await sleep(700);
  await b.ev(`[...document.querySelectorAll("${PR} [data-switcher-row]")].find((e) => e.innerText.startsWith(${JSON.stringify(name)})).click()`); await sleep(1500);
  await away();
};

// 1 · Order follows only this user's opens; at most 3; no duplicates.
await b.go("/" + E, 2800);
await openProject("Project name 02");
await openChat("Chat name 03", "chat:chat-03");
await openChat("Galaxy name 01", "chat:galaxy-01");
await home();
let r = await ra();
b.ok(r.length === 3 && r[0] === "chat:galaxy-01" && r[1] === "chat:chat-03" && r[2] === "project:project-02", "newest opened first, Galaxy included, at most 3", r);
await openChat("Chat name 03", "chat:chat-03");
await home();
r = await ra();
b.ok(r[0] === "chat:chat-03" && new Set(r).size === r.length && r.length <= 3, "re-opening moves the item to the top, no duplicate", r);
b.ok(await b.ev(`/Quick access to your recently opened Projects and Chats\\./.test(document.querySelector("${S} [data-sidebar-section-info]")?.getAttribute("aria-label") ?? "")`), "ⓘ explains Recent Activity");

// 2 · Stable while the user is in the sidebar: pinning from the row menu does not reorder.
const before = await ra();
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 120, y: 400 });
await b.ev(`(() => { const row = document.querySelector("${S} [data-sidebar-activity='${before[1]}']").parentElement; row.querySelector("[data-panel-row-actions]").setAttribute("data-t", "1"); })()`);
await b.click(`[data-t="1"]`, { scroll: false }); await sleep(500);
await b.clickText("[data-panel-row-menu] [data-panel-row-action]", "Pin"); await sleep(700);
b.ok(JSON.stringify(await ra()) === JSON.stringify(before), "stable while the pointer is in the sidebar (Pin does not reorder)", { before, after: await ra() });
await away();

// 3 · Ask Luxia: a conversation opened on Home joins Recent Activity; deleting it from the row removes it and its pin.
await b.ev(`document.querySelector("[data-home-ask-composer] textarea")?.focus()`);
await b.send("Input.insertText", { text: "Sample question for Recent Activity" }); await sleep(300);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(2500);
await away();
r = await ra();
const askKey = r.find((k) => k.startsWith("ask:"));
b.ok(Boolean(askKey) && r[0] === askKey, "an Ask Luxia conversation joins Recent Activity at the top", r);
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 120, y: 400 });
await b.ev(`(() => { const row = document.querySelector("${S} [data-sidebar-activity='${askKey}']").parentElement; row.querySelector("[data-panel-row-actions]").setAttribute("data-t", "2"); })()`);
await b.click(`[data-t="2"]`, { scroll: false }); await sleep(500);
await b.clickText("[data-panel-row-menu] [data-panel-row-action]", "Delete conversation…"); await sleep(700);
await b.ev(`document.querySelector("[data-luxia-delete-confirm], [data-luxia-ai-delete-confirm]")?.click()`); await sleep(1200);
await away();
b.ok(!(await ra()).includes(askKey), "a deleted Ask Luxia conversation leaves Recent Activity", await ra());

// 4 · Bulk delete from the Chats panel: the chats leave Recent Activity, pins and Search (no stale references).
const pinnedKey = before[1];
await b.ev(`(document.querySelector("${S} [data-sidebar-chats] > button") ?? document.querySelector("${S} button[data-sidebar-chats]")).click()`); await sleep(800);
const CH = "[role=navigation][aria-label=Chats]";
await b.ev(`document.querySelector("${CH} [data-allchats-select-start]").click()`); await sleep(400);
const targets = ["chat:chat-03", pinnedKey].filter((k, i, a) => k.startsWith("chat:") && !k.includes("galaxy") && a.indexOf(k) === i);
for (const key of targets) await b.ev(`document.querySelector("${CH} [data-allchats-select-row='${key}']").click()`);
await sleep(300);
const count = await b.ev(`document.querySelector("${CH} [data-allchats-selected-count]")?.innerText ?? ""`);
b.ok(new RegExp(`^${targets.length} selected$`).test(count), "bulk: the chosen chats are selected", { count, targets });
await b.ev(`document.querySelector("${CH} [data-allchats-delete-selected]").click()`); await sleep(700);
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(1500);
await away();
r = await ra();
b.ok(targets.every((k) => !r.includes(k)), "bulk-deleted chats leave Recent Activity", { r, targets });
const pins = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label=Chats] [role=group][aria-label=Pinned] [data-find-chat-row]")].map((e) => e.getAttribute("data-find-chat-row"))`);
b.ok(targets.every((k) => !pins.includes(k)), "bulk-deleted chats leave the Pinned group", pins);
const found = await b.ev(`[...document.querySelectorAll("[role=navigation] [data-find-chat-row]")].map((e) => e.getAttribute("data-find-chat-row"))`);
b.ok(targets.every((k) => !found.includes(k)), "bulk-deleted chats are no longer listed anywhere", found.slice(0, 8));
await b.shot("p5r1-01-after-bulk");
if (b.done()) failed = true;

// 5 · Another user never sees user-05's Recent Activity; a first-time user has none and the section is hidden.
for (const user of ["user-01", "user-06"]) {
  const o = await openBrowser({ port: user === "user-01" ? 9889 : 9890, outDir: out, user, width: 1440, height: 900 });
  await o.go("/" + E, 2800);
  const keys = await o.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity]")].map((e) => e.getAttribute("data-sidebar-activity"))`);
  o.ok(!keys.some((k) => /chat-03|galaxy-01|project-02/.test(k)), `${user}: no entries from another user`, keys);
  if (keys.length === 0) o.ok(!(await o.ev(`!!document.querySelector("${S} [data-sidebar-recent-activity]")`)), `${user}: with no activity the section is hidden`);
  if (o.done()) failed = true;
}
process.exit(failed ? 1 : 0);
