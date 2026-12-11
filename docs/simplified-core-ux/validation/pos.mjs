// Floating-element positioning matrix (Simplified Core UX preview).
// For each viewport: Home "+" menu, Home context picker (long Project list), Project Chat context
// picker (trigger near the bottom), on an unscrolled and a scrolled page. Checks: inside the
// viewport, attached to the trigger, no page scroll on open, internal scroll for long lists,
// Escape closes and returns focus. Usage: node pos.mjs <outDir> [user]
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const user = process.argv[3] || "user-05";
const VIEWPORTS = [[1440, 1000], [1280, 720], [390, 844]];
const b = await openBrowser({ port: 9437, outDir: out, user });

/** Geometry of the open floating element vs its trigger, and every scroll position on the page. */
const measure = (trigger, popup) => b.ev(`(()=>{
  const t=document.querySelector(${JSON.stringify(trigger)}); const p=document.querySelector(${JSON.stringify(popup)});
  if(!t||!p) return {open:!!p, trigger:!!t};
  const tr=t.getBoundingClientRect(), pr=p.getBoundingClientRect();
  const scrollers=[...p.querySelectorAll("*")].filter(e=>{const s=getComputedStyle(e);return /(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+2});
  const gap = pr.top>=tr.bottom-1 ? pr.top-tr.bottom : tr.top-pr.bottom;
  return {open:true, side: pr.top>=tr.bottom-1?"below":"above", gap:Math.round(gap),
    inside: pr.top>=-1&&pr.left>=-1&&pr.bottom<=innerHeight+1&&pr.right<=innerWidth+1,
    overlapX: Math.min(pr.right,tr.right)-Math.max(pr.left,tr.left)>0 || Math.abs(pr.left-tr.left)<24,
    h:Math.round(pr.height), vh:innerHeight, internalScroll: scrollers.length>0,
    clipped: p.scrollHeight>p.clientHeight+2 && !scrollers.length && getComputedStyle(p).overflowY!=="visible"};
})()`);
const scrolls = () => b.ev(`JSON.stringify([scrollY,...[...document.querySelectorAll("*")].filter(e=>e.scrollTop>0).map(e=>Math.round(e.scrollTop))])`);

async function check(label, trigger, popup, { long = false } = {}) {
  const before = await scrolls();
  const clicked = await b.ev(`(()=>{const e=document.querySelector(${JSON.stringify(trigger)}); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.bottom>0&&r.top<innerHeight})()`);
  if (!clicked) { b.ok(false, `${label}: trigger visible`); return; }
  const c = await b.ev(`(()=>{const r=document.querySelector(${JSON.stringify(trigger)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
  await sleep(700);
  const m = await measure(trigger, popup);
  const after = await scrolls();
  console.log(label.padEnd(44), JSON.stringify(m));
  b.ok(m.open, `${label}: opens`);
  if (m.open) {
    b.ok(m.inside, `${label}: inside viewport`, m);
    b.ok(m.gap >= 0 && m.gap <= 16 && m.overlapX, `${label}: attached to trigger`, m);
    b.ok(!m.clipped, `${label}: not clipped`, m);
    if (long) b.ok(m.internalScroll, `${label}: long list scrolls internally`, m);
  }
  b.ok(before === after, `${label}: no page scroll on open`, { before, after });
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(400);
  b.ok(!(await b.ev(`!!document.querySelector(${JSON.stringify(popup)})`)), `${label}: Escape closes`);
  b.ok(await b.ev(`(()=>{const t=document.querySelector(${JSON.stringify(trigger)});return !!t&&(t===document.activeElement||t.contains(document.activeElement))})()`), `${label}: focus returns to trigger`);
}

for (const [w, h] of VIEWPORTS) {
  await b.viewport(w, h);
  const tag = `${w}x${h}`;
  await b.go("/?core-ux=preview");
  await check(`${tag} Home "+" menu`, "[data-home-ask-plus]", "[data-home-ask-plus-menu]");
  await check(`${tag} Home context picker`, "[data-core-ux-home-context]", "[data-home-ask-context-menu]", { long: true });
  await b.shot(`pos-${tag}-home`);
  // Scrolled page: the composer near the top edge.
  await b.ev(`(()=>{const c=document.querySelector("[data-home-ask-composer]"); const sc=[...document.querySelectorAll("*")].find(e=>e.scrollHeight>e.clientHeight+200&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)); if(c&&sc){sc.scrollTop+= c.getBoundingClientRect().top-8;}})()`);
  await sleep(500);
  await check(`${tag} Home "+" (scrolled)`, "[data-home-ask-plus]", "[data-home-ask-plus-menu]");
  await check(`${tag} Home picker (scrolled)`, "[data-core-ux-home-context]", "[data-home-ask-context-menu]", { long: true });
  // Project Chat: the trigger sits at the bottom of the screen.
  await b.go("/projects/project-05/chats?core-ux=preview");
  await b.clickText("button:not([data-unified-sidebar] *)", "Chat name 13"); await sleep(1500); // outside the sidebar (Phase 2 lists latest chats there too)
  await check(`${tag} Chat context picker (bottom)`, "[data-core-ux-context-trigger]", "[data-home-ask-context-menu]");
  await b.shot(`pos-${tag}-chat`);
}
process.exit(b.done() ? 1 : 0);
