// P3-N1 · Dismissing a temporary surface never activates what is underneath (preview variant e).
// The outside press lands on a real link (a Chat card on the Project Overview); the page must not move.
// Also checks the non-scrolling click helper: a sidebar click leaves the sidebar scroll untouched.
// Usage: node p3n1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9821, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n1-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const linkPoint = () => b.ev(`(() => { const e = document.elementFromPoint(1000, 380); return e && /Chat name 01/.test(e.closest("li, a, button, [role=button], [class*=card]")?.innerText || e.innerText || "") ? { x: 1000, y: 380 } : null; })()`);
const press = async (p) => {
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); await sleep(80);
  await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: p.x, y: p.y, button: "left", clickCount: 1 }); await sleep(60);
  await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p.x, y: p.y, button: "left", clickCount: 1 }); await sleep(1200);
};
const panelOpen = () => b.ev(`!!document.querySelector("[data-sidebar-overlay-panel]")`);

for (const [label, open] of [
  ["Find a Project", async () => b.click(`${S} [data-sidebar-find-project] button`)],
  ["Chats search panel", async () => b.ev(`(() => { const x = document.querySelector("${S} [data-sidebar-section=chats] button[aria-label^='Search']"); x?.click(); return !!x; })()`)],
]) {
  await b.go("/projects/project-01" + E, 2500);
  const p = await linkPoint();
  b.ok(!!p, `${label}: a Chat link sits under the outside press point`, p);
  await open(); await sleep(800);
  b.ok(await panelOpen(), `${label}: opens`);
  const before = await b.ev("location.pathname");
  if (p) await press(p);
  b.ok(!(await panelOpen()), `${label}: an outside press closes it`);
  b.ok((await b.ev("location.pathname")) === before, `${label}: the outside press does not open the link underneath`, { before, after: await b.ev("location.pathname") });
  await shot(label.replace(/\W+/g, "-").toLowerCase() + "-after-outside-press");
  // A second, deliberate press on the same link now works normally.
  if (p) await press(p);
  b.ok((await b.ev("location.pathname")) !== before, `${label}: the next press on the link opens it (nothing stays blocked)`, await b.ev("location.pathname"));
}

// Escape closes without navigating.
await b.go("/projects/project-01" + E, 2500);
await b.click(`${S} [data-sidebar-find-project] button`); await sleep(700);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(500);
b.ok(!(await panelOpen()) && (await b.ev("location.pathname")) === "/projects/project-01", "Escape closes Find a Project without navigating");

// Non-scrolling click helper: clicking a visible sidebar row does not scroll the sidebar first.
const scrollTop = () => b.ev(`(() => { let s = document.querySelector("${S}"); while (s && !(s.scrollHeight > s.clientHeight && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s ? s.scrollTop : 0; })()`);
const t0 = await scrollTop();
const clicked = await b.click(`${S} [data-sidebar-section=galaxy] button`, { scroll: false }); await sleep(1200);
b.ok(clicked && /galaxy/.test(await b.ev("location.pathname")) && (await scrollTop()) === t0, "non-scrolling click: navigates, sidebar scroll unchanged", { clicked, t0, t1: await scrollTop() });
process.exit(b.done() ? 1 : 0);
