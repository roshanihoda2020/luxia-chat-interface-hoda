// Browser helpers for the Simplified Core UX validation scripts (headless Chrome via the DevTools
// protocol, no dependencies). Each run uses a fresh temporary Chrome profile.
// Env: CHROME_PATH (default: standard Windows install), BASE_URL (default http://127.0.0.1:5300).
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const CHROME = process.env.CHROME_PATH || (process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe");
export const BASE = process.env.BASE_URL || "http://127.0.0.1:5300";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Removes test profiles older than 3 hours (no test run lasts that long; only `lx-cux-*` folders). */
export function sweepStaleProfiles(maxAgeMs = 3 * 60 * 60 * 1000) {
  const dir = tmpdir();
  let names = [];
  try { names = readdirSync(dir).filter((name) => /^lx-cux-[A-Za-z0-9]+$/.test(name)); } catch { return; }
  for (const name of names) {
    const full = path.join(dir, name);
    try { if (Date.now() - statSync(full).mtimeMs > maxAgeMs) rmSync(full, { recursive: true, force: true }); } catch { /* in use or gone */ }
  }
}

/** Opens headless Chrome on `port`, signed in as `user` (prototype demo identity). */
export async function openBrowser({ port, outDir, user = "user-05", width = 1440, height = 1000 }) {
  if (outDir) mkdirSync(outDir, { recursive: true });
  // A throwaway profile per run (they once piled up to ~95 GB). Removed on every kind of exit:
  // normal end, failure, Ctrl+C, timeout signals. Profiles left by a crashed run are swept first.
  sweepStaleProfiles();
  const profileDir = mkdtempSync(path.join(tmpdir(), "lx-cux-"));
  const cleanup = () => { try { proc.kill("SIGKILL"); } catch { /* already gone */ } try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* best effort */ } };
  process.on("exit", cleanup);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGALRM"]) process.once(signal, () => { cleanup(); process.exit(1); });
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, "--no-first-run", "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank"], { stdio: "ignore" });
  let target; for (let i = 0; i < 60 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch { await sleep(300); } }
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pending = new Map(); const errors = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0]); });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) console.log("EVAL ERR", r.result.exceptionDetails.exception?.description?.split("\n")[0]); return r.result?.result?.value; };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("luxia.prototype-signed-in.v1","1");localStorage.setItem("luxia.prototype-demo-identity.v1",${JSON.stringify(user)});localStorage.setItem("luxia-home-visited:v1:user:"+${JSON.stringify(user)},"true");}catch(e){}` });
  let innerHeightCache = height;
  const viewport = async (w, h = height) => { innerHeightCache = h; return send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); };
  await viewport(width);
  const go = async (route, wait = 2500) => {
    await send("Page.navigate", { url: BASE + route });
    for (let i = 0; i < 60; i++) { if ((await ev(`document.body ? document.body.innerText.trim().length : 0`)) > 50) break; await sleep(500); }
    await sleep(wait);
  };
  const shot = async (name, full = false) => { const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full }); writeFileSync(path.join(outDir, name + ".png"), Buffer.from(s.result.data, "base64")); };
  // { scroll: false } clicks where the element is, like a person: no scrollIntoView first, so the
  // sidebar's own scroll position is real evidence. Returns false when the target is not on screen.
  const click = async (selector, { scroll = true } = {}) => {
    const c = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return null; ${scroll ? `e.scrollIntoView({block:"center"});` : ""} const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,h:r.height}})()`);
    if (!c || (!scroll && (c.h === 0 || c.y < 0 || c.y > innerHeightCache))) return false;
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y }); await sleep(scroll ? 0 : 120);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: "left", clickCount: 1 }); await sleep(scroll ? 0 : 60);
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", clickCount: 1 });
    await sleep(450); return true;
  };
  const clickText = async (selector, text) => {
    const tag = await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(x=>x.innerText.trim().includes(${JSON.stringify(text)})); if(!e) return null; const k="v"+Math.random().toString(36).slice(2); e.setAttribute("data-val-pick",k); return k})()`);
    return tag ? click(`[data-val-pick="${tag}"]`) : false;
  };
  const type = async (selector, text) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return false; e.focus(); const proto=e.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto,"value").set.call(e, ${JSON.stringify(text)}); e.dispatchEvent(new Event("input",{bubbles:true})); return true})()`);
  const enter = async (selector) => ev(`document.querySelector(${JSON.stringify(selector)}).dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}))`);
  const realKeys = () => ev(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>!k.includes("tools-concept")).sort().map(k=>[k,localStorage.getItem(k)])))`);
  // Account menu › Prototype tools (Restart first-time demo, Return to …). Phones open the navigation drawer first.
  const prototypeTool = async (selector) => {
    const phone = await ev(`(()=>{const o=document.querySelector("[data-luxia-nav-opener]");if(!o)return false;const r=o.getBoundingClientRect();return r.width>0&&r.right>0&&r.left<innerWidth})()`);
    if (phone) { await ev(`document.querySelector("[data-luxia-nav-opener]").click()`); await sleep(900); }
    await click('[aria-label^="Account menu"]'); await sleep(600);
    const done = await click(selector); await sleep(1200);
    // A phone drawer left open after the action is closed, so the page starts as a person would see it.
    if (phone && await ev(`!!document.querySelector("[data-luxia-nav-opener][aria-expanded=true]")`)) { await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(500); }
    return done;
  };
  let pass = 0, fail = 0;
  const ok = (cond, label, detail) => { if (cond) pass++; else { fail++; console.log("FAIL", label, detail === undefined ? "" : JSON.stringify(detail).slice(0, 400)); } };
  const done = () => { console.log(JSON.stringify({ pass, fail, errors: errors.slice(0, 8) })); ws.close(); proc.kill(); return fail; };
  return { send, ev, go, shot, click, clickText, type, enter, viewport, realKeys, prototypeTool, ok, done, errors };
}
