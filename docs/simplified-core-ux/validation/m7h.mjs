// M7h · Refined R Home (H1, H2). Expert default (variant e, no saved layout): the latest chat as one
// Individual Chat tile (Medium, "Continue chat") beside Projects at Two-thirds (status), at 1440, 1280,
// 1024 and 390. Variant b keeps its default. A saved layout is never modified, and new work (the chat
// just used, a newly created Project) surfaces in the sidebar.
// Usage: node m7h.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9798, outDir: out, user: "user-05", width: 1440, height: 900 });
const KEY = "luxia-home-layout:v1:user-05";
const widths = () => b.ev(`Object.fromEntries([...document.querySelectorAll("[data-home-tile-type]:not([hidden])")].map((e)=>[e.getAttribute("data-home-tile-type"), Math.round(e.getBoundingClientRect().width)]))`);

// H1 · expert default.
await b.go("/?core-ux=preview&ux=e", 3000);
let w = await widths();
b.ok(!w["chats-collection"] && w["chat"] && w["projects-collection"] && w["chat"] / w["projects-collection"] > 0.4 && w["chat"] / w["projects-collection"] < 0.6, "e: the latest chat (Medium) beside Projects (Two-thirds); no second Recent list", w);
b.ok(/Chat name 01/.test(await b.ev(`document.querySelector('[data-home-tile-type="chat"]')?.innerText ?? ""`)) && /Continue chat/.test(await b.ev(`document.querySelector('[data-home-tile-type="chat"]')?.innerText ?? ""`)), "e: the tile continues the most recent chat");
b.ok(await b.ev(`localStorage.getItem(${JSON.stringify(KEY)}) === null`), "e: showing the default saves nothing");
await b.shot("m7h-01-expert-default", true);

for (const [vw, vh] of [[1280, 720], [1024, 768], [390, 844]]) {
  await b.viewport(vw, vh); await sleep(900);
  const ov = await b.ev(`(()=>{const t=[...document.querySelectorAll("[data-home-tile-type]:not([hidden])")].map(e=>e.getBoundingClientRect());let o=0;for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const a=t[i],c=t[j];if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)o++}return {o, wide: Math.max(...t.map(r=>r.right))<=innerWidth+1}})()`);
  b.ok(ov.o === 0 && ov.wide, `e ${vw}: Home tiles do not overlap or overflow`, ov);
  await b.shot(`m7h-${vw}-expert-default`, true);
}
await b.viewport(1440, 900); await sleep(700);

// Variant b keeps its checkpoint default (two equal Large tiles first).
await b.go("/?core-ux=preview&ux=b", 3000);
w = await widths();
b.ok(w["chats-collection"] && Math.abs(w["chats-collection"] - w["projects-collection"]) < 4, "b: default unchanged (Projects and Recent chats equal)", w);

// H2 · a saved layout is kept exactly as saved.
const saved = JSON.stringify({ schemaVersion: 3, tiles: [{ id: "mine-tools", type: "tools-collection", x: 0, y: 0, w: 12, h: 4, config: { surface: "soft" } }], sections: { getStarted: "auto", discover: "shown" } });
await b.ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(saved)})`);
await b.go("/?core-ux=preview&ux=e", 3000);
w = await widths();
b.ok(Object.keys(w).join() === "tools-collection", "saved layout: only the user's own tile is shown", w);
// New work: open a chat the sidebar lists, then come back Home (no reload).
// Contextual sidebar: Search (the Secondary Sidebar panel the Search row opens) retrieves any chat; same job.
const FIND = '[role=navigation][aria-label="Search"]';
const openViaFindChat = async (name) => { await b.ev(`(document.querySelector('[data-unified-sidebar] [data-sidebar-search] > button') || document.querySelector('[data-unified-sidebar] [data-sidebar-search]'))?.click()`); await sleep(600); await b.ev(`(() => { const i = document.querySelector('${FIND} input[type=search]'); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: name }); await sleep(450); await b.ev(`document.querySelector('${FIND} [data-find-chat-row]')?.click()`); await sleep(1400); };
await openViaFindChat("Chat name 04");
await b.click('[data-unified-sidebar] button[aria-label="Home"]'); await sleep(800);
// Rows never move under the pointer or focus: the new recency order applies once both leave the sidebar.
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 900, y: 450 }); await b.ev("document.activeElement?.blur()"); await sleep(800);
const recent = await b.ev(`[...document.querySelectorAll('[data-unified-sidebar] button[aria-label*=", in Project"]')].map((x)=>x.getAttribute("aria-label"))`);
b.ok(/^Chat name 04/.test(recent[0] ?? ""), "saved layout: the chat just used is first in the sidebar's Recent Activity", recent.slice(0, 3));
// Contextual sidebar on Home: the Projects row opens the Projects panel with every Project.
await b.click('[data-unified-sidebar] [data-sidebar-projects] > button', { scroll: false }); await sleep(600);
b.ok((await b.ev(`document.querySelectorAll('[role=navigation][aria-label="Projects"] [data-switcher-row]').length`)) >= 3, "saved layout: Projects stay reachable from the sidebar (Projects panel)");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
b.ok(await b.ev(`localStorage.getItem(${JSON.stringify(KEY)}) === ${JSON.stringify(saved)}`), "saved layout: stored layout byte-identical after use");
// New work: a Project created now appears in the sidebar; the saved layout stays as saved.
// New Project is in the Projects panel; the new Project then appears in Recent Activity.
if (!(await b.ev(`!!document.querySelector('[role=navigation][aria-label="Projects"]')`))) { await b.click('[data-unified-sidebar] [data-sidebar-projects] > button', { scroll: false }); await sleep(600); }
await b.click('[role=navigation][aria-label="Projects"] [data-panel-new-project]'); await sleep(900);
await b.type('[role=dialog] input', "M7 new work"); await sleep(300);
await b.clickText('[role=dialog] button', "Create Project"); await sleep(1800);
await b.ev(`document.querySelector('[data-unified-sidebar] button[aria-label="Home"]')?.click()`); await sleep(1500);
b.ok(await b.ev(`!![...document.querySelectorAll("[data-unified-sidebar] button")].find((x)=>/M7 new work/.test((x.getAttribute("aria-label")||"")+" "+x.innerText))`), "saved layout: a newly created Project appears in the sidebar");
b.ok(Object.keys(await widths()).join() === "tools-collection" && await b.ev(`localStorage.getItem(${JSON.stringify(KEY)}) === ${JSON.stringify(saved)}`), "saved layout: still exactly as saved after new work");
await b.shot("m7h-02-saved-layout");
await b.ev(`localStorage.removeItem(${JSON.stringify(KEY)})`);
process.exit(b.done() ? 1 : 0);
