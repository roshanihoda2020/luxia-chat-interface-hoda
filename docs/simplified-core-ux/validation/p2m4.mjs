// P2-M4 · Conversation management (preview variant e): one ⋯ menu on sidebar conversation rows (hidden
// at rest), inline rename synchronised everywhere, Pin/Unpin, "Delete chat…" with the existing rule and
// confirmation (never on the Galaxy), Close all tabs in the Open tabs menu (never deletes), a 24 px close
// target, tabs that keep a readable title, and close-versus-delete wording.
// Usage: node p2m4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9817, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m4-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
// A conversation row wherever it is listed: under the open Project's Chats, or in Recent.
const row = (rowKey, inner = "") => `${S} [data-sidebar-conversation="nested:${rowKey}"]${inner}, ${S} [data-sidebar-conversation="${rowKey}"]${inner}`;
const menuItems = () => b.ev(`[...document.querySelectorAll("[data-sidebar-row-menu] [role=menuitem]")].map((i) => i.innerText.trim())`);
const openMenu = async (rowKey) => { await b.ev(`(() => { const r = document.querySelector('${row(rowKey)}'); r.scrollIntoView({ block: "center" }); r.querySelector("[data-sidebar-row-actions]").focus(); return true; })()`); await key("Enter", "Enter", 13); await sleep(500); };
const focusInfo = () => b.ev(`(() => { const a = document.activeElement; return { body: !a || a === document.body, text: (a?.innerText || a?.getAttribute("aria-label") || "").slice(0, 50) }; })()`);
const toastText = () => b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.innerText).join(" | ")`);

await b.go("/" + E, 2500);
await b.click('[aria-label^="Chat name 02, "]'); await sleep(1200);
await b.click('[aria-label^="Chat name 01, "]'); await sleep(1200);

// 1 · The ⋯ button is hidden at rest and appears on focus.
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 900, y: 450 }); await b.ev(`document.activeElement?.blur()`); await sleep(800);
const rest = await b.ev(`getComputedStyle(document.querySelector('${row("chat:chat-02", " [data-sidebar-row-actions]")}')).opacity`);
b.ok(rest === "0", "⋯ is hidden at rest (no clutter)", rest);
await b.ev(`document.querySelector('${row("chat:chat-02", " [data-sidebar-row-actions]")}').focus()`); await sleep(300);
b.ok((await b.ev(`getComputedStyle(document.activeElement).opacity`)) === "1", "⋯ appears on keyboard focus");

// 2 · The menu: Rename, Pin/Unpin, Delete chat… (keyboard-opened).
await openMenu("chat:chat-02");
const items = await menuItems();
b.ok(/^Rename,(Pin|Unpin),Delete chat…$/.test(items.join(",")), "chat menu: Rename · Pin/Unpin · Delete chat…", items);
await shot("row-menu");

// 3 · Inline rename: synchronised with the tab, the header (when open) and the Chats lists.
await b.ev(`document.querySelector('[data-sidebar-row-menu] [data-sidebar-row-action=rename]').click()`); await sleep(500);
b.ok(await b.ev(`document.activeElement?.tagName === "INPUT" && !!document.activeElement.closest("[data-sidebar-renaming]")`), "Rename: the row becomes a focused text field");
await b.type("[data-sidebar-renaming] input", "Supplier renewals");
await key("Enter", "Enter", 13); await sleep(700);
const synced = await b.ev(`({ sidebar: !!document.querySelector('[aria-label="Supplier renewals, latest chat in Project name 01"], [aria-label="Supplier renewals, in Project name 01"]'), tab: [...document.querySelectorAll("[data-chat-tab-name]")].some((t) => t.dataset.chatTabName === "Supplier renewals") })`);
b.ok(synced.sidebar && synced.tab, "Rename: the sidebar row and the tab show the new name", synced);
const fRename = await focusInfo();
b.ok(!fRename.body && /Supplier renewals/.test(fRename.text), "Rename: focus returns to the row", fRename);
await shot("renamed");

// 4 · Rename to an existing name shows an error and keeps the field; Escape cancels.
await openMenu("chat:chat-02");
await b.ev(`document.querySelector('[data-sidebar-row-menu] [data-sidebar-row-action=rename]').click()`); await sleep(500);
await b.type("[data-sidebar-renaming] input", "Chat name 01");
await key("Enter", "Enter", 13); await sleep(500);
const err = await b.ev(`document.querySelector("[data-sidebar-renaming] [role=alert]")?.innerText ?? null`);
b.ok(err && err.length > 0, "Rename: a duplicate name is refused with a message", err);
await key("Escape", "Escape", 27); await sleep(500);
b.ok(!(await b.ev(`!!document.querySelector("[data-sidebar-renaming]")`)) && /Supplier renewals/.test((await focusInfo()).text), "Rename: Escape cancels and returns focus");

// 5 · Pin from the menu is reflected in the tab.
await openMenu("chat:chat-02");
const pinLabel = (await menuItems())[1];
await b.ev(`document.querySelector('[data-sidebar-row-menu] [data-sidebar-row-action=pin]').click()`); await sleep(600);
await openMenu("chat:chat-02");
const pinLabel2 = (await menuItems())[1];
b.ok(pinLabel !== pinLabel2 && /^(Pin|Unpin)$/.test(pinLabel2), "Pin/Unpin toggles", { pinLabel, pinLabel2 });
await key("Escape", "Escape", 27); await sleep(300);

// 6 · Galaxy rows offer no Delete.
const galaxyKey = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-conversation^='chat:galaxy']")][0]?.getAttribute("data-sidebar-conversation") ?? null`);
if (galaxyKey) {
  await openMenu(galaxyKey);
  b.ok(!(await menuItems()).some((i) => /Delete/.test(i)), "Galaxy row: no Delete", await menuItems());
  await key("Escape", "Escape", 27); await sleep(300);
}

// 7 · Delete chat…: the existing confirmation; the chat leaves Recent and the tabs; focus is kept.
await openMenu("chat:chat-02");
await b.ev(`document.querySelector('[data-sidebar-row-menu] [data-sidebar-row-action=delete]').click()`); await sleep(600);
const dlg = await b.ev(`document.querySelector("[role=alertdialog]")?.innerText ?? ""`);
b.ok(/Delete chat\?/.test(dlg) && /Supplier renewals/.test(dlg), "Delete: the existing confirmation names the chat", dlg);
await shot("delete-confirm");
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(900);
const gone = await b.ev(`({ recent: !!document.querySelector('[aria-label^="Supplier renewals, "]'), tab: [...document.querySelectorAll("[data-chat-tab-name]")].some((t) => t.dataset.chatTabName === "Supplier renewals") })`);
b.ok(!gone.recent && !gone.tab, "Delete: removed from Recent and from the tabs", gone);
await sleep(400);
b.ok(!(await focusInfo()).body, "Delete: focus is not left on <body>", await focusInfo());

// 8 · Header menu wording.
await b.ev(`document.querySelector("button[aria-label*='More actions'], button[aria-label*='more actions'], [data-luxia-page-header-menu]")?.click()`); await sleep(500);
const headerItems = await b.ev(`[...document.querySelectorAll("[role=menuitem]")].map((i) => i.innerText.trim())`);
if (headerItems.length) b.ok(headerItems.includes("Delete chat…"), "header menu: Delete chat…", headerItems);
await key("Escape", "Escape", 27); await sleep(300);

// 9 · Tabs: 24 px close target; Close all tabs in the Open tabs menu keeps the chats.
const closeSize = await b.ev(`(() => { const r = document.querySelector("[data-chat-tab-close]").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
b.ok(closeSize[0] >= 24 && closeSize[1] >= 24, "tab close target is at least 24 × 24 px", closeSize);
await b.click('[aria-label^="Chat name 03, "]'); await sleep(1000);
await b.click('[aria-label^="Chat name 06, "]'); await sleep(300);
await b.go("/chats/chat-03" + E, 2500);
await b.click('[aria-label^="Chat name 01, "]'); await sleep(1000);
await b.click("[data-chat-tabs-menu]"); await sleep(600);
b.ok(await b.ev(`!!document.querySelector("[data-chat-tabs-close-all]") && /Chats are kept/.test(document.querySelector("[data-chat-tabs-close-all]").innerText)`), "Open tabs menu: Close all tabs, saying the chats are kept");
await shot("close-all");
await b.ev(`document.querySelector("[data-chat-tabs-close-all]").click()`); await sleep(1000);
const afterAll = await b.ev(`({ tabs: [...document.querySelectorAll("[data-chat-tab]")].map((t) => ({ name: t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName, pinned: !!t.querySelector("svg.lucide-pin") })), path: location.pathname })`);
b.ok(afterAll.tabs.every((t) => t.pinned), "Close all tabs: only pinned tabs stay (or the Chats page)", afterAll);
b.ok(/tabs? closed\. The chats are kept\./.test(await toastText()), "Close all tabs: the toast says the chats are kept", await toastText());
b.ok(await b.ev(`!!document.querySelector('[aria-label^="Chat name 03,"], [data-sidebar-project-chat="chat-03"]') || location.pathname.includes("chats")`), "Close all tabs: the chats still exist (sidebar)");

// 10 · At 1024 with many tabs, tabs keep a readable width; the Open tabs button counts them.
await b.viewport(1024, 768); await sleep(700);
for (const id of ["01", "03", "04", "05", "02"]) {
  await b.ev(`document.querySelector('[aria-label^="Chat name ${id}, "]')?.click()`); await sleep(700);
}
await b.go("/chats/chat-01" + E, 2000);
for (const id of ["chat-03", "chat-04", "chat-05"]) { await b.go(`/chats/${id}` + E, 1500); }
const widths = await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => Math.round(t.getBoundingClientRect().width))`);
b.ok(widths.length >= 2 && Math.min(...widths) >= 95, "1024: no icon-only tabs (each tab ≥ 96 px)", widths);
await shot("tabs-1024");

process.exit(b.done() ? 1 : 0);
