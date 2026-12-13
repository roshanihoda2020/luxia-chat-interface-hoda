// P3-N1 · Dismissing a temporary surface never activates what is underneath (preview variant e).
// Contextual sidebar: the temporary surface is Search (the global chat search the Search row and ⌘K open); the
// resource panels (Projects, a Project's Chats, Constellations, …) stay open beside the page, as in the original.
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
const searchOpen = () => b.ev(`!!document.querySelector("[role=navigation][aria-label='Search']")`);

for (const [label, open] of [
  ["Search (row)", async () => b.click(`${S} [data-sidebar-search] > button`, { scroll: false })],
  ["Search (⌘K)", async () => b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }))`)],
]) {
  await b.go("/projects/project-01" + E, 2500);
  const p = await linkPoint();
  b.ok(!!p, `${label}: a Chat link sits under the outside press point`, p);
  await open(); await sleep(800);
  b.ok(await searchOpen(), `${label}: opens`);
  const before = await b.ev("location.pathname");
  if (p) await press(p);
  b.ok(!(await searchOpen()), `${label}: an outside press closes it`);
  b.ok((await b.ev("location.pathname")) === before, `${label}: the outside press does not open the link underneath`, { before, after: await b.ev("location.pathname") });
  await shot(label.replace(/\W+/g, "-").toLowerCase() + "-after-outside-press");
  // A second, deliberate press on the same link now works normally.
  if (p) await press(p);
  b.ok((await b.ev("location.pathname")) !== before, `${label}: the next press on the link opens it (nothing stays blocked)`, await b.ev("location.pathname"));
}

// Slow press (held 1.8 s) and touch tap outside: still only closes.
for (const [label, run] of [
  ["held press", async (p) => { await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: p.x, y: p.y, button: "left", clickCount: 1 }); await sleep(1800); await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: p.x, y: p.y, button: "left", clickCount: 1 }); await sleep(1200); }],
  ["touch tap", async (p) => { await b.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 }); await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await sleep(90); await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1500); await b.send("Emulation.setTouchEmulationEnabled", { enabled: false }); }],
]) {
  await b.go("/projects/project-01" + E, 2500);
  const p = await linkPoint();
  await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(800);
  const before = await b.ev("location.pathname");
  if (p) await run(p);
  b.ok(p && !(await searchOpen()) && (await b.ev("location.pathname")) === before, `Search: a ${label} outside only closes it`, { p, after: await b.ev("location.pathname") });
  b.ok(await b.ev(`document.activeElement?.closest("[data-unified-sidebar]") !== null`), `Search: after a ${label} outside, focus returns to the sidebar trigger`);
}

// The Projects panel (a resource panel) stays beside the page; Escape closes it without navigating.
await b.go("/projects/project-01" + E, 2500);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[role=navigation][aria-label='Projects']")`), "the Project identity opens the Projects panel");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(500);
b.ok(!(await b.ev(`!!document.querySelector("[role=navigation][aria-label='Projects']")`)) && (await b.ev("location.pathname")) === "/projects/project-01", "Escape closes the Projects panel without navigating");

// Non-scrolling click helper: clicking a visible sidebar row does not scroll the sidebar first.
const scrollTop = () => b.ev(`(() => { let s = document.querySelector("${S}"); while (s && !(s.scrollHeight > s.clientHeight && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s ? s.scrollTop : 0; })()`);
const t0 = await scrollTop();
const clicked = await b.click(`${S} [data-sidebar-section=galaxy] button`, { scroll: false }); await sleep(1200);
b.ok(clicked && /galaxy/.test(await b.ev("location.pathname")) && (await scrollTop()) === t0, "non-scrolling click: navigates, sidebar scroll unchanged", { clicked, t0, t1: await scrollTop() });
process.exit(b.done() ? 1 : 0);
