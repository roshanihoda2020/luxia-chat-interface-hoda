// M6c · Refined R chat entry points (preview variant e). Chat Tabs list only the chats the user
// opened, plus pinned chats and the Galaxy (not every chat in the Project); closing and reopening keep working; variant b keeps its
// tabs. The Home context picker lists Projects that cannot answer yet last (still visible), and the
// Galaxy context explains itself ("All knowledge you can access in this Project").
// Usage: node m6c.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9795, outDir: out, user: "user-05", width: 1440, height: 900 });
let n = 0; const shot = (name) => b.shot(`m6c-${String(++n).padStart(2, "0")}-${name}`);
const tabs = () => b.ev(`[...document.querySelectorAll("[data-chat-tab] [data-chat-tab-name]")].map((t)=>t.getAttribute("data-chat-tab-name"))`);

// Variant b: every chat of the Project is a tab (checkpoint behaviour).
await b.go("/chats/chat-01?core-ux=preview&ux=b", 2500);
const tabsB = await tabs();
b.ok(tabsB.length > 2, "variant b: the Project's chats are all tabs", tabsB);

// Variant e: what the user opened, plus pinned chats. The Galaxy has a tab only once opened (Phase 2, D19).
const kept = (list) => list.filter((x) => !/Chat name 02|Chat name 03/.test(x));
await b.go("/chats/chat-02?core-ux=preview&ux=e", 2500);
let t = await tabs();
b.ok(t.length < tabsB.length && t.some((x) => /Chat name 02/.test(x)) && !t.some((x) => /Chat name 03/.test(x)), "e: a chat opened from a link is a tab; unopened, unpinned chats are not", t);
b.ok(t.some((x) => /Chat name 01/.test(x)) && !t.some((x) => /galaxy/i.test(x)), "e: pinned chats keep their tab; the unopened Galaxy has none", t);
const base = kept(t).length;
await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].find((x)=>/Chat name 01/.test(x.querySelector("[data-chat-tab-name]")?.getAttribute("data-chat-tab-name")||""))?.click()`); await sleep(1200);
t = await tabs();
b.ok(t.some((x) => /Chat name 02/.test(x)), "e: the chat opened from the link keeps its tab after switching", t);
// Contextual sidebar: Search (the Secondary Sidebar panel the Search row opens) retrieves any chat; same job.
const FIND = '[role=navigation][aria-label="Search"]';
const openViaFindChat = async (name) => { await b.ev(`(document.querySelector('[data-unified-sidebar] [data-sidebar-search] > button') || document.querySelector('[data-unified-sidebar] [data-sidebar-search]'))?.click()`); await sleep(600); await b.ev(`(() => { const i = document.querySelector('${FIND} input[type=search]'); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: name }); await sleep(450); await b.ev(`document.querySelector('${FIND} [data-find-chat-row]')?.click()`); await sleep(1400); };
await openViaFindChat("Chat name 03 Project name 01"); // P3-N3: Find a chat replaces the Chats search panel
t = await tabs();
const opened3 = t.some((x) => /Chat name 03/.test(x));
b.ok(opened3, "e: opening another chat adds its tab", t);
await shot("opened-tabs");
await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].find((x)=>/Chat name 02/.test(x.querySelector("[data-chat-tab-name]")?.getAttribute("data-chat-tab-name")||""))?.querySelector('[aria-label^="Close"]')?.click()`); await sleep(1200);
t = await tabs();
b.ok(!t.some((x) => /Chat name 02/.test(x)) && kept(t).length === base, "e: closing a tab removes only that tab", t);
// Reopen from the sidebar: the Chats panel (open beside the rail in a chat), else Recent chats.
// Open the Chats panel if a Find a chat pick replaced it; it lists its quick subset until searched (original).
if (!(await b.ev(`!!document.querySelector('[role=navigation][aria-label="Chats"]')`))) { await b.click('[data-unified-sidebar] [data-sidebar-section="chats"] [data-sidebar-panel-toggle], [data-unified-sidebar] button[data-sidebar-section="chats"]'); await sleep(700); }
await b.ev(`(() => { const i = document.querySelector('[role=navigation][aria-label="Chats"] input[type=search]'); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: "Chat name 02" }); await sleep(500);
const reopened = await b.ev(`(() => { const x = [...document.querySelectorAll('[role=navigation][aria-label="Chats"] [data-luxia-chat-row]')].find((r) => /^Chat name 02(\\n|$)/.test(r.innerText)) ?? [...document.querySelectorAll('[data-unified-sidebar] button[aria-label]')].find((r) => /^Chat name 02, /.test(r.getAttribute("aria-label"))); x?.click(); return !!x; })()`); await sleep(1500);
b.ok(reopened, "e: the closed chat is still listed in the sidebar (Chats panel or Recent)");
t = await tabs();
b.ok(t.some((x) => /Chat name 02/.test(x)), "e: reopening a closed chat brings its tab back", t);

// Home context picker: unusable Projects last, Galaxy explained.
await b.click('[data-unified-sidebar] button[aria-label="Home"]'); await sleep(1500);
await b.ev(`[...document.querySelectorAll("[data-home-ask-composer] button")].find((x)=>/Luxia help|Project name|Galaxy/.test(x.innerText))?.click()`); await sleep(700);
if (await b.ev(`!!document.querySelector("[data-home-ask-picker-back]")`)) { await b.click("[data-home-ask-picker-back]"); await sleep(400); }
const order = await b.ev(`[...document.querySelectorAll("[data-home-ask-context-option]")].filter((x)=>x.getAttribute("data-home-ask-context-option")!=="general"&&!x.closest("[cmdk-group-heading]")).map((x)=>/No knowledge available/.test(x.innerText)?0:1)`);
const firstEmpty = order.indexOf(0);
b.ok(order.length > 3 && firstEmpty > 0 && order.slice(firstEmpty).every((v) => v === 0), "picker: Projects without knowledge come after the ones that can answer", order.join(""));
await b.click('[data-home-ask-context-option="project-01"]'); await sleep(600);
b.ok(/knowledge you can access in this Project/i.test(await b.ev(`document.querySelector("[data-home-ask-picker-knowledge]")?.innerText ?? ""`)), "picker: Galaxy is explained as all knowledge in this Project");
await shot("picker");
process.exit(b.done() ? 1 : 0);
