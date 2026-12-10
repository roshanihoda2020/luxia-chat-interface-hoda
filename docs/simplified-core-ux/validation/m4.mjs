// M4 · Simplified Project experience (preview vs original). Usage: node m4.mjs <outDir> [user]
// Populated Project (Start working, Navigator as secondary action, Chats without a competing New
// Chat, compact Galaxy with details on demand, Start a conversation into Galaxy and a Constellation),
// a Project without knowledge (no dead ends, honest copy), the original Overview unchanged, and the
// Start a conversation popover's positioning at three viewports.
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const user = process.argv[3] || "user-05";
const b = await openBrowser({ port: 9439, outDir: out, user });
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const text = () => b.ev(`document.querySelector("main")?.innerText ?? document.body.innerText`);
const btn = (label) => b.ev(`[...document.querySelectorAll("button")].some((e)=>e.innerText.trim()===${JSON.stringify(label)})`);

// Populated Project
await b.go("/projects/project-05?core-ux=preview");
b.ok(await has("[data-core-ux-start-conversation]"), "Start a conversation shown");
b.ok(await has("[data-core-ux-open-navigator]"), "Project Navigator kept as secondary action");
b.ok(!(await has("#project-navigator-overview-heading")), "no separate Navigator card competing");
b.ok(!(await btn("New Chat")), "no competing New Chat on Overview");
b.ok(/Chats/.test(await text()), "Chats module kept");
b.ok(!(await b.ev(`/helios/i.test(document.querySelector("#project-galaxy-heading")?.closest("section")?.innerText||"")`)), "Galaxy details hidden by default");
await b.click("[data-core-ux-galaxy-details]"); await sleep(400);
b.ok(await b.ev(`/helios/i.test(document.querySelector("#project-galaxy-heading")?.closest("section")?.innerText||"")`), "Galaxy details on demand");
await b.shot("m4-overview-populated");
await b.click("[data-core-ux-start-conversation]"); await sleep(600);
b.ok(await has("[data-core-ux-start-menu]"), "knowledge menu opens");
await b.shot("m4-start-menu");
await b.click(`[data-core-ux-start-menu] [data-luxia-ctx-knowledge-option]`); await sleep(1500);
const first = await b.ev(`location.pathname`);
b.ok(/\/projects\/project-05\/(galaxy|constellations\/)/.test(first), "first option opens a conversation", first);
await b.go("/projects/project-05?core-ux=preview");
await b.click("[data-core-ux-start-conversation]"); await sleep(600);
await b.ev(`(()=>{const o=[...document.querySelectorAll("[data-core-ux-start-menu] [data-luxia-ctx-knowledge-option]")]; const c=o.find((e)=>!/^Galaxy/.test(e.innerText.trim())); c&&c.setAttribute("data-val-con","1")})()`);
await b.click("[data-val-con]"); await sleep(1500);
const second = await b.ev(`location.pathname`);
b.ok(/\/constellations\/[^/]+\/chats\//.test(second), "Constellation option opens a Constellation chat", second);

// Project without knowledge
await b.go("/projects/project-07?core-ux=preview");
const empty = await text();
b.ok(/Get this Project ready/.test(empty), "empty Project guidance");
b.ok(!(await btn("Open Galaxy")), "no dead-end Open Galaxy");
b.ok(!(await btn("New Chat")), "no dead-end New Chat");
b.ok(await has("[data-core-ux-galaxy-empty]"), "Galaxy explains it needs knowledge");
b.ok(!/Data Source permissions/.test(empty), "no misleading permission message", empty.slice(0, 200));
b.ok((await has("[data-core-ux-add-knowledge]")) || /Project Owner or Manager can add/.test(empty), "Add knowledge or who can add it");
await b.shot("m4-overview-empty");

// Original unchanged
await b.go("/projects/project-05?core-ux=original");
b.ok(await has("#project-navigator-overview-heading"), "original: Navigator card");
b.ok(await btn("New Chat"), "original: New Chat");
b.ok(!(await has("[data-core-ux-start-conversation]")), "original: no Start working");
b.ok(await b.ev(`/helios/i.test(document.querySelector("#project-galaxy-heading")?.closest("section")?.innerText||"")`), "original: full Galaxy card");
await b.shot("m4-overview-original");

// Popover positioning
for (const [w, h] of [[1440, 1000], [1280, 720], [390, 844]]) {
  await b.viewport(w, h);
  await b.go("/projects/project-05?core-ux=preview");
  const before = await b.ev(`JSON.stringify([...document.querySelectorAll("*")].filter(e=>e.scrollTop>0).map(e=>e.scrollTop))`);
  await b.click("[data-core-ux-start-conversation]"); await sleep(600);
  const m = await b.ev(`(()=>{const t=document.querySelector("[data-core-ux-start-conversation]").getBoundingClientRect(); const p=document.querySelector("[data-core-ux-start-menu]"); if(!p) return null; const r=p.getBoundingClientRect(); const gap=r.top>=t.bottom-1?r.top-t.bottom:t.top-r.bottom; return {inside:r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1, gap:Math.round(gap)}})()`);
  b.ok(m && m.inside && m.gap >= 0 && m.gap <= 16, `${w}x${h}: start menu inside and attached`, m);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
  b.ok(!(await has("[data-core-ux-start-menu]")), `${w}x${h}: Escape closes`);
  if (w === 390) await b.shot("m4-overview-390");
}
process.exit(b.done() ? 1 : 0);
