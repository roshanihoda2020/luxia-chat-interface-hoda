// P6-H1 · Home refinement 01: the global sidebar's New chat row shows a muted secondary label "Ask Luxia" on the
// right; inside a Project the row stays "New chat". Row height, accessible name, tooltip text and the action are
// unchanged; the label uses the sidebar's caption style (the Search row's ⌘K slot). Desktop, rail and phone.
// Usage: node p6h1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const S = "nav[data-unified-sidebar]";
const row = `${S} [data-guide="sidebar-new-chat"]`;
const info = (b) => b.ev(`(()=>{const r=document.querySelector('${row}');if(!r)return null;const box=r.getBoundingClientRect();const meta=[...r.querySelectorAll("span")].find(s=>s.innerText.trim()==="Ask Luxia");const label=[...r.querySelectorAll("span")].find(s=>s.innerText.trim()==="New chat");const search=document.querySelector('${S} [data-sidebar-search]');const ms=meta?getComputedStyle(meta):null,ls=label?getComputedStyle(label):null;return {text:r.innerText.replace(/\\s+/g," ").trim(),name:r.getAttribute("aria-label"),h:Math.round(box.height),searchH:search?Math.round(search.getBoundingClientRect().height):null,meta:!!meta,metaRight:meta&&label?meta.getBoundingClientRect().left>label.getBoundingClientRect().right:null,metaColor:ms?.color,labelColor:ls?.color,metaSize:ms?parseFloat(ms.fontSize):null,labelSize:ls?parseFloat(ls.fontSize):null,metaInRow:meta?meta.getBoundingClientRect().right<=box.right+0.5:null}})()`);
let failed = 0;
{
  const b = await openBrowser({ port: 9941, outDir: out, user: "user-05", width: 1440, height: 900 });
  await b.go("/", 3000);
  let i = await info(b);
  b.ok(i && i.meta && i.text === "New chat Ask Luxia", "Home: the row reads New chat · Ask Luxia", i);
  b.ok(i?.metaRight && i.metaInRow, "Home: Ask Luxia sits on the right of the same row", i);
  b.ok(i && i.metaSize < i.labelSize && i.metaColor !== i.labelColor, "Home: secondary label is smaller and muted", i);
  b.ok(i && i.h === i.searchH, "Home: row height unchanged (same as the Search row)", i);
  b.ok(i?.name === "New chat with Ask Luxia", "Home: accessible name unchanged", i?.name);
  await b.shot("p6h1-home-1440");
  for (const route of ["/data-sources", "/tools", "/projects"]) {
    await b.go(route, 2200); i = await info(b);
    b.ok(i?.meta, `${route}: Ask Luxia shown outside Projects`, i?.text);
  }
  for (const route of ["/projects/project-01", "/projects/project-01/constellations/con1/chats/chat-01", "/projects/project-01/galaxy"]) {
    await b.go(route, 2600); i = await info(b);
    b.ok(i && !i.meta && !/Ask Luxia/.test(i.text), `${route}: inside a Project the row stays New chat`, i);
  }
  await b.go("/projects/project-01", 2500); await b.shot("p6h1-project-1440");
  // Action unchanged (as on main f0c22c8): on Home it puts focus in the Ask Luxia message box.
  await b.go("/", 2500);
  await b.click(row); await sleep(1500);
  const focus = await b.ev(`({ path: location.pathname, placeholder: document.activeElement?.getAttribute("placeholder") })`);
  b.ok(focus.path === "/" && /^Ask Luxia/.test(focus.placeholder || ""), "Home: New chat still starts an Ask Luxia chat (focus in its message box)", focus);
  failed += b.done();
}
{
  // Rail (narrow desktop): icon only, as before; phone drawer: the label shows outside Projects.
  const b = await openBrowser({ port: 9942, outDir: out, user: "user-05", width: 1100, height: 800 });
  await b.go("/projects/project-01/constellations/con1/chats/chat-01", 3000);
  const rail = await b.ev(`(()=>{const r=document.querySelector('${row}');return r?r.innerText.trim():null})()`);
  b.ok(rail !== null && !/Ask Luxia/.test(rail), "rail: no text added", rail);
  failed += b.done();
  const p = await openBrowser({ port: 9943, outDir: out, user: "user-05", width: 390, height: 844 });
  await p.go("/", 3000);
  await p.ev(`document.querySelector("[data-luxia-nav-opener]")?.click()`); await sleep(900);
  const ph = await info(p);
  p.ok(ph?.meta && ph.metaInRow, "phone drawer: New chat · Ask Luxia in one row", ph);
  p.ok(ph && ph.h >= 44, "phone drawer: 44 px row kept", ph?.h);
  await p.shot("p6h1-phone");
  failed += p.done();
}
process.exit(failed ? 1 : 0);
