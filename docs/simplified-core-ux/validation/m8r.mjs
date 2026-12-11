// M8r · Refined R responsive and accessibility (preview variant e; b unchanged).
// - Rail by default below 1280px when the user has not chosen (a stored choice is respected).
// - Phones: the knowledge panel (Capsule or Galaxy panel) is not a column beside the chat; a
//   "Show knowledge" button opens it as a full-screen dialog sheet, closed by Escape.
// - Ask Navigator is icon-only below 1280px and the Overview scrolls clear of it.
// - 1280×900 at 200% zoom (640×450): no sideways scrolling on Home, Overview and chat.
// - The phone drawer's rows and controls are at least 44px.
// Usage: node m8r.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9805, outDir: out, user: "user-05", width: 1024, height: 768 });
const KEY = "luxia-left-nav-collapsed";
// Where the page content starts = the width the navigation takes.
const navW = () => b.ev(`Math.round(document.querySelector('h1')?.getBoundingClientRect().left ?? -1)`);
const fresh = async (path, w, h) => { await b.ev(`try{localStorage.removeItem(${JSON.stringify(KEY)})}catch(e){}`); await b.viewport(w, h); await b.go(path, 2800); };
const escape = async () => { for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };

// Rail by default (N6 / R1).
await fresh("/?core-ux=preview&ux=e", 1024, 768);
b.ok((await navW()) > 0 && (await navW()) < 140, "e 1024: the sidebar starts as the rail", await navW());
await b.shot("m8r-01-e-1024-rail");
await fresh("/?core-ux=preview&ux=e", 1280, 800);
b.ok((await navW()) >= 280, "e 1280: the full sidebar", await navW());
await fresh("/?core-ux=preview&ux=b", 1024, 768);
b.ok((await navW()) >= 280, "b 1024: unchanged (full sidebar)", await navW());
await b.ev(`localStorage.setItem(${JSON.stringify(KEY)}, "false")`); await b.go("/?core-ux=preview&ux=e", 2800);
b.ok((await navW()) >= 280, "e 1024: a stored choice (expanded) is respected", await navW());
await b.ev(`localStorage.removeItem(${JSON.stringify(KEY)})`);

// Phone knowledge sheet.
const sheetState = () => b.ev(`(()=>{const ta=[...document.querySelectorAll("textarea")].find(t=>t.offsetParent);const col=[...document.querySelectorAll('[data-luxia-inspector], [data-galaxy-shell]')].find((e)=>e.getClientRects().length>0); /* visible only: Phase 2 keeps the closed sheet's panel mounted (hidden) so an unsaved edit survives */const sheet=document.querySelector('[data-phone-inspector-sheet]');return {composer: ta?Math.round(ta.getBoundingClientRect().width):0, column: !!col && !sheet, opener: document.querySelector('[data-phone-inspector-opener]')?.getAttribute('aria-label') ?? null, sheet: sheet?{role: sheet.getAttribute('role'), modal: sheet.getAttribute('aria-modal'), w: Math.round(sheet.firstElementChild.getBoundingClientRect().width)}:null, docW: document.documentElement.scrollWidth}})()`);
await fresh("/chats/chat-01?core-ux=preview&ux=e", 390, 844);
let s = await sheetState();
b.ok(!s.column && s.composer >= 230 && s.opener === "Show knowledge" && s.docW <= 390, "e 390 chat: no knowledge column; the composer keeps its width; a Show knowledge button", s);
await b.shot("m8r-02-e-390-chat");
await b.click("[data-phone-inspector-opener]"); await sleep(900);
s = await sheetState();
b.ok(s.sheet && s.sheet.role === "dialog" && s.sheet.modal === "true" && s.sheet.w >= 380, "e 390: Show knowledge opens a full-width dialog sheet", s);
await b.shot("m8r-03-e-390-knowledge-sheet");
b.ok(await b.ev(`!!document.querySelector('[data-phone-inspector-sheet]')?.contains(document.activeElement)`), "e 390: focus moves into the sheet when it opens");
await escape();
await sleep(700);
s = await sheetState();
b.ok(!s.sheet && s.opener === "Show knowledge", "e 390: Escape closes the sheet", s);
b.ok(await b.ev(`document.activeElement?.hasAttribute("data-phone-inspector-opener") === true`), "e 390: closing returns focus to Show knowledge");
await b.ev(`document.activeElement?.blur()`); await b.click("[data-phone-inspector-opener]"); await sleep(700); await b.ev(`document.activeElement?.blur()`);
await escape(); await sleep(600);
b.ok(!(await b.ev(`!!document.querySelector('[data-phone-inspector-sheet]')`)), "e 390: Escape closes the sheet even when focus is outside it");
await fresh("/chats/galaxy-01?core-ux=preview&ux=e", 390, 844);
s = await sheetState();
b.ok(!s.column && s.opener === "Show Galaxy details" && s.composer >= 230, "e 390 Galaxy chat: no panel column; a Show Galaxy details button", s);
await b.click("[data-phone-inspector-opener]"); await sleep(900);
s = await sheetState();
b.ok(s.sheet && s.sheet.w >= 380, "e 390: the Galaxy panel opens as a sheet", s);
await b.shot("m8r-04-e-390-galaxy-sheet");
await fresh("/chats/chat-01?core-ux=preview&ux=b", 390, 844);
s = await sheetState();
b.ok(s.column && !s.opener, "b 390 chat: unchanged (knowledge column)", s);

// Phone drawer targets.
await fresh("/?core-ux=preview&ux=e", 390, 844);
await b.click('button[aria-label="Open navigation"]'); await sleep(900);
const small = await b.ev(`[...document.querySelectorAll("[data-unified-sidebar] button, [data-unified-sidebar] a")].filter(x=>{const q=x.getBoundingClientRect();return q.width>0&&(q.height<44||q.width<44)}).map(x=>x.getAttribute("aria-label")||x.innerText)`);
b.ok(small.length === 0, "e 390 drawer: every row and control is at least 44px", small);

// Ask Navigator below 1280: icon-only, and the Overview scrolls clear of it.
await fresh("/projects/project-01?core-ux=preview&ux=e", 1024, 768);
const nav = await b.ev(`(()=>{const l=document.querySelector('button[aria-label="Ask Navigator"]');if(!l)return null;const r=l.getBoundingClientRect();const sc=[...document.querySelectorAll("*")].find(e=>e.scrollHeight>e.clientHeight+50&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)&&e.contains(document.querySelector('[data-project-overview-tiles]')));if(sc)sc.scrollTop=sc.scrollHeight;const tiles=[...document.querySelectorAll('[data-project-overview-tiles] [data-overview-preset]')];const last=Math.max(...tiles.map(t=>t.getBoundingClientRect().bottom));return {w: Math.round(r.width), top: Math.round(r.top), lastBottom: Math.round(last)}})()`);
await sleep(300);
const nav2 = await b.ev(`(()=>{const l=document.querySelector('button[aria-label="Ask Navigator"]');if(!l)return null;const r=l.getBoundingClientRect();const tiles=[...document.querySelectorAll('[data-project-overview-tiles] [data-overview-preset]')];return {w: Math.round(r.width), top: Math.round(r.top), lastBottom: Math.round(Math.max(...tiles.map(t=>t.getBoundingClientRect().bottom)))}})()`);
// When the Overview's own Navigator entry is on screen the floating button is hidden by design.
const inlineNavigator = await b.ev(`[...document.querySelectorAll("button, a")].some((x)=>/Open Navigator/.test(x.innerText||"")&&x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().bottom>0)`);
b.ok(nav2 ? (nav2.w <= 48 && nav2.lastBottom <= nav2.top) : inlineNavigator, "e 1024 Overview: Ask Navigator is icon-only and the last tiles scroll clear of it (or the Overview's own entry is shown instead)", { nav2, inlineNavigator });
await b.shot("m8r-05-e-1024-overview-end");

// 200% zoom equivalent: no sideways scrolling.
for (const path of ["/", "/projects/project-01", "/chats/chat-01"]) {
  await fresh(`${path}?core-ux=preview&ux=e`, 640, 450);
  const w = await b.ev(`document.documentElement.scrollWidth`);
  b.ok(w <= 641, `e 640×450 (200% zoom) ${path}: no sideways scrolling`, w);
}
await b.shot("m8r-06-e-640-chat");
process.exit(b.done() ? 1 : 0);
