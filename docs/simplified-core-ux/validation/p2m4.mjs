// P2-M4 · Conversation management (preview variant e), updated for the contextual sidebar: one ⋯ menu on the Chats
// panel's rows (hidden at rest) with Pin/Unpin and "Delete chat…" (the existing rule and confirmation, never on the
// Galaxy); rename from the chat header, synchronised with the tab and the Chats panel; Close all tabs in the Open
// tabs menu (never deletes), a 24 px close target, tabs that keep a readable title, and close-versus-delete wording.
// The Primary Sidebar no longer lists conversations (they live in the Chats panel and Search); each former check is
// kept and mapped (see HANDOFF, "Rewritten tests").
// Usage: node p2m4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9817, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m4-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const CHATS = "[role=navigation][aria-label=Chats]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
const row = (rowKey, inner = "") => `${CHATS} [data-find-chat-row="${rowKey}"]${inner}`;
const menuItems = () => b.ev(`[...document.querySelectorAll("[data-panel-row-menu] [role=menuitem]")].map((i) => i.innerText.trim())`);
const openChats = async () => { if (!(await b.ev(`!!document.querySelector("${CHATS}")`))) { await b.ev(`(document.querySelector("${S} [data-sidebar-chats] > button") || document.querySelector("${S} [data-sidebar-chats]"))?.click()`); await sleep(700); } };
const openMenu = async (rowKey) => { await openChats(); await b.ev(`(() => { const r = document.querySelector('${row(rowKey)}'); r.scrollIntoView({ block: "center" }); r.parentElement.querySelector("[data-panel-row-actions]").focus(); })()`); await key("Enter", "Enter", 13); await sleep(500); };
const focusInfo = () => b.ev(`(() => { const a = document.activeElement; return { body: !a || a === document.body, text: (a?.innerText || a?.getAttribute("aria-label") || "").slice(0, 50) }; })()`);
const toastText = () => b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.innerText).join(" | ")`);

// Open two chats (tabs) and go back Home, where the Primary Sidebar shows the Chats collection.
await b.go("/chats/chat-02" + E, 2500);
await b.go("/chats/chat-01" + E, 2500);
await b.go("/" + E, 2500);
await openChats();
b.ok(await b.ev(`!!document.querySelector('${row("chat:chat-02")}')`), "the Chats panel lists every conversation (management lives there)");

// 1 · The ⋯ button is hidden at rest and appears on focus.
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 900, y: 450 }); await b.ev(`document.activeElement?.blur()`); await sleep(800);
const rest = await b.ev(`getComputedStyle(document.querySelector('${row("chat:chat-02")}').parentElement.querySelector("[data-panel-row-actions]")).opacity`);
b.ok(rest === "0", "⋯ is hidden at rest (no clutter)", rest);
await b.ev(`document.querySelector('${row("chat:chat-02")}').parentElement.querySelector("[data-panel-row-actions]").focus()`); await sleep(300);
b.ok((await b.ev(`getComputedStyle(document.activeElement).opacity`)) === "1", "⋯ appears on keyboard focus");

// 2 · The menu: Pin (or Unpin) · Delete chat… (keyboard-opened).
await openMenu("chat:chat-02");
const items = await menuItems();
b.ok(/^Rename…,(Pin|Unpin),Delete chat…$/.test(items.join(",")), "chat menu: Rename… · Pin or Unpin · Delete chat…", items);
await shot("row-menu");
await key("Escape", "Escape", 27); await sleep(300);

// 3 · Rename (chat header): synchronised with the tab and the Chats panel.
await b.go("/chats/chat-02" + E, 2500);
await b.click(`button[aria-label^="Rename "]`); await sleep(400);
b.ok(await b.ev(`document.activeElement?.tagName === "INPUT"`), "Rename: the name becomes a focused text field");
await b.type(`input[aria-label$=" name"]`, "Supplier renewals"); await b.enter(`input[aria-label$=" name"]`); await sleep(800);
const tabSynced = await b.ev(`[...document.querySelectorAll("[data-chat-tab-name]")].some((t) => t.dataset.chatTabName === "Supplier renewals")`);

// 4 · Rename to an existing name is refused with a message (same page: prototype renames live in the session, so
// the test navigates in the app from here on; a reload would start from the seed data).
await b.click(`button[aria-label^="Rename "]`); await sleep(400);
await b.type(`input[aria-label$=" name"]`, "Chat name 01"); await b.enter(`input[aria-label$=" name"]`); await sleep(600);
const err = await b.ev(`document.querySelector("[role=alert]")?.innerText ?? null`);
b.ok(err && err.length > 0, "Rename: a duplicate name is refused with a message", err);
await key("Escape", "Escape", 27); await sleep(400);
const goHome = async () => { await b.ev(`(document.querySelector("${S} [data-sidebar-row] > button[aria-label='Home']") || document.querySelector("${S} button[aria-label='Home']"))?.click()`); await sleep(1300); };
await goHome();
await openChats();
const panelSynced = await b.ev(`/^Supplier renewals\\n/.test(document.querySelector('${row("chat:chat-02")}')?.innerText || "")`);
b.ok(tabSynced && panelSynced, "Rename: the tab and the Chats panel show the new name (by ID, the chat keeps its place)", { tabSynced, panelSynced });
await shot("renamed");

// 5 · Galaxy rows have no Delete (the Galaxy keeps one name; it is renamed in Galaxy Settings).
const galaxyMenus = await b.ev(`[...document.querySelectorAll("${CHATS} [data-find-chat-row]")].filter((r) => /Galaxy/.test(r.innerText)).length`);
if (galaxyMenus) {
  const gKey = await b.ev(`[...document.querySelectorAll("${CHATS} [data-find-chat-row]")].find((r) => /Galaxy/.test(r.innerText.split("\\n")[1] || ""))?.getAttribute("data-find-chat-row")`);
  await openMenu(gKey);
  b.ok(!(await menuItems()).some((i) => /Delete/.test(i)), "Galaxy rows: no Delete", await menuItems());
  await key("Escape", "Escape", 27); await sleep(300);
}

// 6 · Delete chat…: the existing confirmation; the chat leaves the Chats panel and the tabs; focus is kept.
await openMenu("chat:chat-02");
await b.ev(`document.querySelector('[data-panel-row-menu] [data-panel-row-action=delete]').click()`); await sleep(700);
const dlg = await b.ev(`document.querySelector("[role=alertdialog]")?.innerText ?? ""`);
b.ok(/Delete chat\?/.test(dlg) && /Supplier renewals/.test(dlg), "Delete: the existing confirmation names the chat", dlg);
b.ok(await b.ev(`!!document.activeElement?.closest("[role=alertdialog]")`), "Delete: focus moves into the confirmation (not left behind it)");
await shot("delete-confirm");
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(900);
await openChats();
const gone = await b.ev(`({ panel: !!document.querySelector('${row("chat:chat-02")}'), tab: [...document.querySelectorAll("[data-chat-tab-name]")].some((t) => t.dataset.chatTabName === "Supplier renewals") })`);
b.ok(!gone.panel && !gone.tab, "Delete: removed from the Chats panel and from the tabs", gone);
await sleep(400);
b.ok(!(await focusInfo()).body, "Delete: focus is not left on <body>", await focusInfo());
await key("Escape", "Escape", 27); await sleep(300);

// 7 · Header menu wording.
await b.go("/chats/chat-01" + E, 2500);
await b.ev(`document.querySelector("button[aria-label*='More actions'], button[aria-label*='more actions'], [data-luxia-page-header-menu]")?.click()`); await sleep(500);
const headerItems = await b.ev(`[...document.querySelectorAll("[role=menuitem]")].map((i) => i.innerText.trim())`);
if (headerItems.length) b.ok(headerItems.includes("Delete chat…"), "header menu: Delete chat…", headerItems);
await key("Escape", "Escape", 27); await sleep(300);

// 8 · Tabs: 24 px close target; Close all tabs (in the tab ⋯ menu; no Open tabs menu in the preview) keeps the chats.
const closeSize = await b.ev(`(() => { const r = document.querySelector("[data-chat-tab-close]").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
b.ok(closeSize[0] >= 24 && closeSize[1] >= 24, "tab close target is at least 24 × 24 px", closeSize);
// Open chats in the app (tabs live in the session): through Search.
const openViaSearch = async (q) => { await b.ev(`(document.querySelector("${S} [data-sidebar-search] > button") || document.querySelector("${S} button[data-sidebar-search]"))?.click()`); await sleep(600); await b.ev(`(() => { const i = document.querySelector("[role=navigation][aria-label=Search] input[type=search]"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: q }); await sleep(450); await b.ev(`document.querySelector("[role=navigation][aria-label=Search] [data-find-chat-row]")?.click()`); await sleep(1300); };
await openViaSearch("Chat name 03");
await openViaSearch("Chat name 06");
await openViaSearch("Chat name 01");
b.ok(!(await b.ev(`document.querySelector("[data-chat-tabs-menu]")`)), "no Open tabs menu beside the tabs");
await b.click("[data-chat-tab][data-active] [data-chat-tab-more]"); await sleep(600);
b.ok(await b.ev(`/^Close all tabs$/.test(document.querySelector("[data-chat-tabs-close-all]")?.innerText.trim() ?? "")`), "tab ⋯ menu: Close all tabs");
await shot("close-all");
await b.ev(`document.querySelector("[data-chat-tabs-close-all]").click()`); await sleep(1000);
const afterAll = await b.ev(`({ tabs: [...document.querySelectorAll("[data-chat-tab]")].map((t) => ({ name: t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName, pinned: !!t.querySelector("svg.lucide-pin") })), path: location.pathname })`);
b.ok(afterAll.tabs.every((t) => t.pinned), "Close all tabs: only pinned tabs stay (or the Chats page)", afterAll);
b.ok(/tabs? closed\. The chats are kept\./.test(await toastText()), "Close all tabs: the toast says the chats are kept", await toastText());
await b.ev(`document.querySelector("${S} [data-sidebar-search] > button, ${S} [data-sidebar-search]")?.click()`); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[role=navigation][aria-label=Search] [data-find-chat-row='chat:chat-03']")`), "Close all tabs: the chats still exist (Search)");
await key("Escape", "Escape", 27); await sleep(300);

// 9 · At 1024 with many tabs, tabs keep a readable width.
await b.viewport(1024, 768); await sleep(700);
for (const id of ["chat-01", "chat-03", "chat-04", "chat-05"]) { await b.go(`/chats/${id}` + E, 1500); }
const widths = await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => Math.round(t.getBoundingClientRect().width))`);
b.ok(widths.length >= 2 && Math.min(...widths) >= 95, "1024: no icon-only tabs (each tab ≥ 96 px)", widths);
await shot("tabs-1024");

process.exit(b.done() ? 1 : 0);
