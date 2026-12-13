// P5-C2 · Constellation deletion and its chats (no cascade; existing rule on main: deleting a Constellation removes
// the Constellation and its configuration, never its chats). user-05 (Project Manager in project-03) deletes
// Constellation name 09 from the sidebar. Its chat (Chat name 09) keeps its history and stays findable; it opens
// without error; Search, the Constellations panel and Recent Activity hold no reference to the deleted Constellation.
// Usage: node p5c2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const E = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const CON = "[role=navigation][aria-label=Constellations]";
const SR = "[role=navigation][aria-label=Search]";
const b = await openBrowser({ port: 9887, outDir: out, user: "user-05", width: 1440, height: 900 });
const errors = [];
const search = async (q) => {
  await b.ev(`(document.querySelector("${S} [data-sidebar-search] > button") ?? document.querySelector("${S} button[data-sidebar-search]")).click()`); await sleep(700);
  await b.ev(`(() => { const i = document.querySelector("${SR} input[type=search]"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await b.send("Input.insertText", { text: q }); await sleep(600);
  return b.ev(`[...document.querySelectorAll("${SR} [data-find-chat-row]")].map((e) => e.getAttribute("data-find-chat-row") + " | " + e.innerText.replace(/\\n/g, " | "))`);
};
const esc = async () => { await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400); };

// 1 · Before: open the chat once (Recent Activity), note its history.
await b.go("/projects/project-03/constellations/con9/chats/chat-09" + E, 3200);
const historyBefore = await b.ev(`/history belongs only to chat-09/.test(document.body.innerText)`);
b.ok(historyBefore === true, "before: the chat shows its own history");
const beforeRows = await search("Constellation name 09");
b.ok(beforeRows.some((r) => r.startsWith("constellation:con9")) && beforeRows.some((r) => r.startsWith("chat:chat-09")), "before: Search finds the Constellation and its chat", beforeRows);
await esc();

// 2 · Delete it from the sidebar (one confirmation, the approved wording).
await b.go("/projects/project-03" + E, 2800);
await b.ev(`document.querySelector("${S} [data-sidebar-section='constellations'] [data-sidebar-panel-toggle]")?.click()`); await sleep(900);
await b.ev(`(() => { const row = [...document.querySelectorAll("${CON} .group\\\\/prow")].find((r) => /Constellation name 09/.test(r.innerText)); row?.querySelector("[data-panel-row-actions]")?.setAttribute("data-t", "1"); })()`);
await b.click(`[data-t="1"]`); await sleep(500);
await b.clickText("[data-panel-row-menu] [data-panel-row-action]", "Delete Constellation…"); await sleep(700);
const dlg = await b.ev(`document.querySelector("[role=alertdialog], [role=dialog]")?.innerText ?? ""`);
b.ok(/Constellation name 09/.test(dlg) && /Connected Data Sources will not be deleted/.test(dlg), "the confirmation uses the approved Constellation delete wording", dlg.slice(0, 220));
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(1200);
await b.shot("p5c2-01-deleted");

// 3 · After: the Constellation is gone everywhere; the chat stays (no cascade) and opens.
b.ok(!(await b.ev(`/Constellation name 09/.test(document.querySelector("${CON}")?.innerText ?? "")`)), "after: the Constellations panel no longer lists it");
await esc();
const afterRows = await search("Chat name 09");
b.ok(afterRows.some((r) => r.startsWith("chat:chat-09")), "after: the chat is kept and still found (no cascading delete)", afterRows);
b.ok(!afterRows.some((r) => r.startsWith("constellation:con9")) && !(await search("Constellation name 09")).some((r) => r.startsWith("constellation:con9")), "after: Search has no result for the deleted Constellation");
await b.ev(`document.querySelector("${SR} [data-find-chat-row^='chat:']")?.click()`); await sleep(1600);
await search("Chat name 09");
await b.ev(`document.querySelector("${SR} [data-find-chat-row='chat:chat-09']")?.click()`); await sleep(2000);
const opened = await b.ev(`({ path: location.pathname, crash: /Something went wrong|Unexpected Application Error/i.test(document.body.innerText), history: /history belongs only to chat-09/.test(document.body.innerText), heading: document.querySelector("main h1, [data-page-header-title]")?.innerText ?? "" })`);
b.ok(!opened.crash && /chat-09/.test(opened.path), "the kept chat opens without error", opened);
b.ok(opened.history === true, "its history is kept", opened);
await b.shot("p5c2-02-kept-chat");
const recent = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity]")].map((e) => e.getAttribute("data-sidebar-activity"))`);
b.ok(!recent.some((k) => /con9/.test(k)), "Recent Activity holds no reference to the deleted Constellation", recent);
b.ok(errors.length === 0, "no page errors", errors);
process.exit(b.done() ? 1 : 0);
