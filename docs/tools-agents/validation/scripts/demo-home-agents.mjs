// Concept Demo: Agent tiles on the real Home, personal Agent start in Ask Luxia, Tool run in the conversation.
import { spawn } from "node:child_process"; import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true }); const BASE = process.env.BASE_URL || "http://127.0.0.1:5241"; const PORT = 9794; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn((process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"), ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "lx-ag-"))}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
let t; for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === "page"); } catch { await sleep(300); } }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const P = new Map(); const errors = [];
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0]); });
const send = (method, params = {}) => new Promise((res) => { const i = ++id; P.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => { const r = await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) console.log("EVAL ERR", r.result.exceptionDetails.exception?.description?.split("\n")[0]); return r.result?.result?.value; };
const shot = async (name, full = false) => { const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full }); writeFileSync(path.join(OUT, name + ".png"), Buffer.from(s.result.data, "base64")); };
const click = async (sel) => { const c = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return null; e.scrollIntoView({block:"center"}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}})()`); if (!c) return false; for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 }); await sleep(400); return true; };
const typeInto = async (sel, text) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); e.focus(); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(e, ${JSON.stringify(text)}); e.dispatchEvent(new Event("input",{bubbles:true})); return 1})()`);
let pass = 0, fail = 0; const ok = (c, m, d) => { if (c) pass++; else { fail++; console.log("FAIL", m, d === undefined ? "" : JSON.stringify(d).slice(0, 300)); } };
await send("Page.enable"); await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("luxia.prototype-signed-in.v1","1");localStorage.setItem("luxia.prototype-demo-identity.v1","user-05");localStorage.setItem("luxia-home-visited:v1:user:user-05","true")}catch(e){}` });
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
const realBefore = await (async () => { await send("Page.navigate", { url: BASE + "/" }); await sleep(5000); return ev(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("luxia-home-layout")||k.startsWith("luxia-ai-conversations")).sort().map(k=>[k,localStorage.getItem(k)])))`); })();
await send("Page.navigate", { url: BASE + "/?tools-demo=concept" }); await sleep(7000);
const tiles = await ev(`[...document.querySelectorAll("[data-agent-tile]")].map(e=>e.getAttribute("data-agent-tile")+":"+e.getAttribute("data-agent-key"))`);
ok(tiles.length >= 4, "agent tiles on concept Home", tiles);
ok(!!(await ev(`!!document.querySelector("[data-agents-collection]")`)), "agents collection tile");
await shot("01-concept-home", true);
// Personal Agent without context → Ask Luxia conversation.
ok(await click('[data-agent-key="personal:market-research"] [data-agent-start]'), "start market research");
await sleep(800);
await typeInto("#home-ask-input", "What's the euro to dollar rate today?");
await ev(`document.querySelector("#home-ask-input").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}))`);
await sleep(3500);
const run = await ev(`(()=>{const r=document.querySelector("[data-concept-run-for-answer] [data-tool-run]"); return r? r.getAttribute("data-tool-run-status") : null})()`);
ok(Boolean(run), "tool run card inside Ask Luxia conversation", run);
await shot("02-ask-luxia-agent-run");
// Agents manager
ok(await click('[data-agents-collection] button[aria-label="View all Agents"]'), "view all agents");
await sleep(500);
ok(!!(await ev(`!!document.querySelector("[data-agents-manager]")`)), "agents manager open");
await shot("03-agents-manager");
ok(await click("[data-agents-manager-new]"), "new agent"); await sleep(500);
ok(await click('[data-agent-template="tpl-sales"]'), "pick sales template"); await sleep(300);
const preview = await ev(`document.querySelector("[data-agent-template-preview]")?.innerText`);
ok(/Left off/.test(preview || ""), "unavailable template tool left off", preview);
await shot("04-agent-editor-template");
// Normal-mode keys untouched
await send("Page.navigate", { url: BASE + "/" }); await sleep(500);
const realAfter = await ev(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("luxia-home-layout")||k.startsWith("luxia-ai-conversations")).filter(k=>!k.includes("tools-concept")).sort().map(k=>[k,localStorage.getItem(k)])))`);
ok(realBefore === realAfter, "real Home and Ask Luxia keys unchanged", { realBefore: realBefore?.slice(0, 200), realAfter: realAfter?.slice(0, 200) });
console.log(JSON.stringify({ pass, fail, errors: errors.slice(0, 5) }));
ws.close(); proc.kill();
