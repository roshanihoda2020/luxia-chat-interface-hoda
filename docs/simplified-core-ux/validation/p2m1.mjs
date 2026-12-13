// P2-M1 · Safety and integrity (preview variant e): unsaved Capsule edits are guarded on every exit,
// focus is never left on <body>, the tab menu is a real keyboard menu with real actions only, the
// Galaxy has a tab only once opened, and closing the active tab selects its left neighbour.
// Original mode keeps its earlier tab menu.
// Usage: node p2m1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9811, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m1-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const dialogText = () => b.ev(`document.querySelector("[role=alertdialog]")?.innerText ?? ""`);
const instruction = () => b.ev(`document.querySelector("[data-luxia-inspector] textarea")?.value ?? null`);
const tabs = () => b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName)`);
const activeTab = () => b.ev(`document.querySelector("[data-chat-tab][data-active] [data-chat-tab-name]")?.dataset.chatTabName ?? null`);
const focusInfo = () => b.ev(`(() => { const a = document.activeElement; return { body: !a || a === document.body, tag: a?.tagName, text: (a?.innerText || a?.getAttribute("aria-label") || "").slice(0, 40) }; })()`);
const clickButton = (text) => b.ev(`(() => { const x = [...document.querySelectorAll("[role=alertdialog] button")].find((e) => e.innerText.trim() === ${JSON.stringify(text)}); x?.click(); return !!x; })()`);

// Contextual sidebar: chats are retrieved through Search (the Secondary Sidebar panel ⌘K and the Search row open);
// same job, same guarantee as the former Find a chat.
const FIND = '[role=navigation][aria-label="Search"]';
// The Search row is a button in the rail (in a chat at 1440) and holds a button in the expanded sidebar.
const openFindChat = async () => { if (!(await b.ev(`!!document.querySelector('${FIND}')`))) { await b.ev(`(document.querySelector('[data-unified-sidebar] [data-sidebar-search] > button') || document.querySelector('[data-unified-sidebar] button[data-sidebar-search]'))?.click()`); await sleep(600); } };
const openViaFindChat = async (name) => { await openFindChat(); await b.ev(`(() => { const i = document.querySelector('${FIND} input[type=search]'); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: name }); await sleep(450); await b.ev(`document.querySelector('${FIND} [data-find-chat-row]')?.click()`); await sleep(1400); };
async function openChatWithEdit(chatLabel = "Chat name 01") {
  await b.go("/" + E, 2500);
  await openViaFindChat("Chat name 02");
  await openViaFindChat(chatLabel);
  await b.click('[aria-label="Expand instruction"]'); await sleep(600);
  await b.type("[data-luxia-inspector] textarea", "Unsaved instruction edit"); await sleep(600);
}

// 1 · Clean Capsule: switching tabs asks nothing (negative case).
await b.go("/" + E, 2500);
await openViaFindChat("Chat name 01");
const firstTabs = await tabs();
b.ok(firstTabs.length >= 1 && !firstTabs.includes("Galaxy"), "Galaxy tab: not shown before the Galaxy is opened", firstTabs);
await openViaFindChat("Chat name 02");
b.ok(!(await dialogText()), "clean Capsule: no leave dialog when switching chats");
const pathClean = await b.ev("location.pathname");
b.ok(/chat-02/.test(pathClean), "clean Capsule: the chat switch happened", pathClean);

// 2 · Dirty Capsule + tab click: dialog; Keep editing keeps the edit and the page.
await openChatWithEdit();
const pathA = await b.ev("location.pathname");
await b.clickText("[data-chat-tab] button", "Chat name 02"); await sleep(900);
let d = await dialogText();
b.ok(/Discard unsaved Constellation changes\?/.test(d), "dirty Capsule + tab click: the leave dialog appears", d);
await shot("guard-dialog-tab");
await clickButton("Keep editing"); await sleep(700);
b.ok((await instruction()) === "Unsaved instruction edit" && (await b.ev("location.pathname")) === pathA, "Keep editing: the edit and the page are kept");
// 3 · Discard leaves.
await b.clickText("[data-chat-tab] button", "Chat name 02"); await sleep(900);
await clickButton("Discard and leave"); await sleep(1300);
b.ok(/chat-02/.test(await b.ev("location.pathname")), "Discard and leave: the tab switch completes");

// 4 · Sidebar Home, a Search result and header Settings are guarded.
for (const [label, act] of [
  ["sidebar Home", () => b.click('[data-unified-sidebar] button[aria-label="Home"]')],
  ["sidebar Search result", async () => { await openFindChat(); await b.ev(`document.querySelector('${FIND} [data-find-chat-row="chat:chat-02"]')?.click()`); }],
  ["header Settings", () => b.ev(`(() => { const x = [...document.querySelectorAll("button")].find((e) => /Constellation Settings|^Settings$/.test(e.innerText.trim()) && e.offsetParent); x?.click(); return !!x; })()`)],
]) {
  await openChatWithEdit();
  const before = await b.ev("location.pathname");
  await act(); await sleep(900);
  d = await dialogText();
  b.ok(/Discard unsaved Constellation changes\?/.test(d) && (await b.ev("location.pathname")) === before, `dirty Capsule + ${label}: the dialog appears and nothing has moved yet`, { d, path: await b.ev("location.pathname") });
  await clickButton("Keep editing"); await sleep(500);
}

// 5 · Back while dirty: the dialog appears and Keep editing stays on the chat.
await openChatWithEdit();
const chatPath = await b.ev("location.pathname");
await b.ev("history.back()"); await sleep(1300);
d = await dialogText();
b.ok(/Discard unsaved Constellation changes\?/.test(d), "dirty Capsule + Back: the dialog appears", d);
await clickButton("Keep editing"); await sleep(900);
b.ok((await b.ev("location.pathname")) === chatPath && (await instruction()) === "Unsaved instruction edit", "Back + Keep editing: same chat, edit kept", await b.ev("location.pathname"));

// 5b · Review fixes: focus returns after Keep editing; the composer knowledge picker is guarded;
// "+" opens the Create Chat form without asking (the guard asks only when a chat is created).
await openChatWithEdit();
await b.ev(`document.querySelector('[data-unified-sidebar] button[aria-label="Home"]').focus()`);
await b.ev(`document.querySelector('[data-unified-sidebar] button[aria-label="Home"]').click()`); await sleep(800);
await clickButton("Keep editing"); await sleep(500);
const fKeep = await focusInfo();
b.ok(!fKeep.body && /^Home/.test(fKeep.text), "Keep editing: focus returns to the control the user activated", fKeep);
await b.click("[data-core-ux-context-trigger]"); await sleep(700);
const optionPicked = await b.ev(`(() => { const o = [...document.querySelectorAll("[data-home-ask-context-menu] [data-luxia-ctx-knowledge-option]")].find((x) => x.offsetParent && !/Constellation name 01/.test(x.innerText) && x.getAttribute("aria-disabled") !== "true"); o?.click(); return o?.innerText.split("\\n")[0] ?? null; })()`); await sleep(900);
d = await dialogText();
b.ok(optionPicked && /Discard unsaved Constellation changes\?/.test(d), "composer knowledge picker: guarded too", { optionPicked, d });
await clickButton("Keep editing"); await sleep(500);
b.ok((await instruction()) === "Unsaved instruction edit", "composer knowledge picker + Keep editing: edit kept");
await b.ev(`document.querySelector("[data-chat-tab-new]").click()`); await sleep(900);
b.ok(!(await dialogText()) && (await b.ev(`!!document.querySelector("[role=dialog]")`)), "+ (new tab): the Create Chat form opens without asking first");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(600);

// 5c · Phone: closing the knowledge sheet keeps the unsaved edit.
await b.viewport(390, 844); await sleep(600);
await b.go("/chats/chat-01" + E, 2500);
await b.click("[data-phone-inspector-opener]"); await sleep(700);
await b.click('[aria-label="Expand instruction"]'); await sleep(500);
await b.type("[data-luxia-inspector] textarea", "Phone edit"); await sleep(500);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(700);
b.ok(!(await b.ev(`!!document.querySelector("[data-phone-inspector-sheet]")`)), "phone: Escape closes the knowledge sheet");
await b.click("[data-phone-inspector-opener]"); await sleep(700);
const phoneText = await b.ev(`(() => { const t = document.querySelector("[data-phone-inspector-sheet] [data-luxia-inspector] textarea"); if (t) return t.value; document.querySelector('[data-phone-inspector-sheet] [aria-label="Expand instruction"]')?.click(); return null; })()`);
await sleep(400);
const phoneText2 = phoneText ?? await b.ev(`document.querySelector("[data-phone-inspector-sheet] [data-luxia-inspector] textarea")?.value ?? null`);
b.ok(phoneText2 === "Phone edit", "phone: reopening the sheet shows the unsaved edit (not lost)", phoneText2);
await b.viewport(1440, 900); await sleep(600);

// 6 · Tab menu: Shift+F10 opens a real menu, real actions only, Escape returns focus to the tab.
await b.go("/" + E, 2500);
await openViaFindChat("Chat name 01");
await openViaFindChat("Chat name 02");
await openViaFindChat("Chat name 04 Project name 01");
await b.ev(`document.querySelector("[data-chat-tab][data-active] button").focus()`);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "F10", code: "F10", windowsVirtualKeyCode: 121, modifiers: 8 });
await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "F10", code: "F10", windowsVirtualKeyCode: 121, modifiers: 8 });
await sleep(600);
const menu = await b.ev(`(() => { const m = document.querySelector("[data-chat-tab-menu]"); return m ? { role: m.getAttribute("role"), items: [...m.querySelectorAll("[role=menuitem]")].map((i) => i.innerText.trim()), focusIn: m.contains(document.activeElement) } : null; })()`);
b.ok(menu && menu.role === "menu", "tab menu: Shift+F10 opens a role=menu", menu);
b.ok(menu && /^Rename,(Pin tab|Unpin tab),Close other tabs,Close tab,Close all tabs$/.test(menu.items.join(",")), "tab menu: Rename, Pin tab / Unpin tab, Close other tabs, Close tab, Close all tabs (no Duplicate)", menu?.items);
b.ok(menu?.focusIn, "tab menu: focus moves into the menu");
await shot("tab-menu");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
await sleep(600);
const fEsc = await focusInfo();
b.ok(!(await b.ev(`!!document.querySelector("[data-chat-tab-menu]")`)) && !fEsc.body && /Chat name 04/.test(fEsc.text), "tab menu: Escape closes it and focus returns to the tab", fEsc);

// 7 · Close the active middle tab: the left neighbour becomes active; focus is not lost.
const order = await tabs();
const mid = order.indexOf("Chat name 02");
await b.clickText("[data-chat-tab] button", "Chat name 02"); await sleep(1000);
await b.ev(`document.querySelector("[data-chat-tab][data-active] [data-chat-tab-close]").focus()`);
await b.ev(`document.querySelector("[data-chat-tab][data-active] [data-chat-tab-close]").click()`); await sleep(1000);
const afterClose = await activeTab();
b.ok(mid > 0 && afterClose === order[mid - 1], "close active tab: its left neighbour becomes active", { order, afterClose });
const fClose = await focusInfo();
b.ok(!fClose.body, "close active tab: focus is not left on <body>", fClose);
b.ok(/Tab closed\. The chat is kept\./.test(await b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.innerText).join(" ")`)), "close active tab: the toast confirms (with Undo)");

// 8 · Close other tabs: only the chosen tab stays; nothing is deleted (the chat can still be found).
await b.ev(`document.querySelector("[data-chat-tab][data-active] button").focus()`);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "F10", code: "F10", windowsVirtualKeyCode: 121, modifiers: 8 }); await sleep(500);
await b.ev(`document.querySelector('[data-chat-tab-menu-item="close-others"]')?.click()`); await sleep(900);
const left = await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => ({ name: t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName, pinned: !!t.querySelector("svg.lucide-pin") }))`);
b.ok(left.some((t) => t.name === afterClose) && left.every((t) => t.name === afterClose || t.pinned), "Close other tabs: only the chosen tab and pinned tabs remain", left);
// The tab menu stays open when "Close other tabs" had nothing to close (all others pinned): close it first.
if (await b.ev(`!!document.querySelector("[data-chat-tab-menu]")`)) { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400); }
await openFindChat();
await b.ev(`(() => { const i = document.querySelector('${FIND} input[type=search]'); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: "Chat name 04" }); await sleep(450);
b.ok(await b.ev(`[...document.querySelectorAll('${FIND} [data-find-chat-row]')].some((r) => /^Chat name 04\\n/.test(r.innerText))`), "Close other tabs: closed chats still exist (Search)", await b.ev(`({ open: !!document.querySelector('${FIND}'), q: document.querySelector('${FIND} input')?.value, rows: [...document.querySelectorAll('${FIND} [data-find-chat-row]')].slice(0, 3).map((r) => r.innerText) })`));
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);

// 9 · Opening the Galaxy adds its tab.
// The sidebar's Galaxy row (by its accessible name: in a chat at 1440 the sidebar is the rail).
await b.ev(`(() => { const x = document.querySelector('[data-unified-sidebar] [data-sidebar-section="galaxy"]'); (x?.matches("button") ? x : x?.querySelector("button"))?.click(); return !!x; })()`); await sleep(1500);
b.ok((await tabs()).includes("Galaxy"), "Galaxy tab: appears once the Galaxy is opened", await tabs());
await shot("galaxy-opened");

// 10 · Original mode keeps its earlier tab menu (no change outside the refined variants).
const o = await openBrowser({ port: 9812, outDir: out, user: "user-05", width: 1440, height: 900 });
await o.go("/chats/chat-01", 3000);
const rect = await o.ev(`(() => { const r = document.querySelector("[data-chat-tab] button")?.getBoundingClientRect(); return r ? { x: r.left + 20, y: r.top + 10 } : null; })()`);
if (rect) {
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await o.send("Input.dispatchMouseEvent", { type, x: rect.x, y: rect.y, button: "right", clickCount: 1 });
  await o.ev(`document.querySelector("[data-chat-tab]").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: ${rect.x}, clientY: ${rect.y} }))`);
  await sleep(500);
}
const origMenu = await o.ev(`[...document.querySelectorAll("button")].filter((x) => /^(Rename|Toggle pin|Duplicate|Close tab)$/.test(x.innerText.trim())).map((x) => x.innerText.trim())`);
b.ok(!(await o.ev(`!!document.querySelector("[data-chat-tab-menu]")`)) && origMenu.includes("Toggle pin"), "Original: the earlier tab menu is unchanged", origMenu);
o.done();

process.exit(b.done() ? 1 : 0);
