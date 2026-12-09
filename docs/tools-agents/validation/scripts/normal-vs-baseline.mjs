// Normal mode (no ?tools-demo) on the feature branch vs the f1ce174 baseline worktree.
// Same routes, same user, fresh isolated Chrome profiles; compares visible text and pixels.
// Usage: node normal-vs-baseline.mjs <outDir> <branchBase> <baselineBase>
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [OUT, BRANCH, BASELINE] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openBrowser(port) {
  const proc = spawn((process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"), ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "lx-nvb-"))}`, "--no-first-run", "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank"], { stdio: "ignore" });
  let t; for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page"); } catch { await sleep(300); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const P = new Map(); const errors = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0]); });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; P.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("luxia.prototype-signed-in.v1","1");localStorage.setItem("luxia.prototype-demo-identity.v1","user-05");for(const u of ["user-01","user-02","user-03","user-04","user-05"])localStorage.setItem("luxia-home-visited:v1:user:"+u,"true");const s=document.createElement("style");s.textContent="*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}";document.documentElement.appendChild(s)}catch(e){}` });
  return { send, ev, errors, close: () => { ws.close(); proc.kill(); } };
}

const ROUTES = [
  ["home", "/"],
  ["tools", "/tools"],
  ["org-settings", "/settings/organization"],
  ["org-settings-tools-param", "/settings/organization?tab=tools"],
  ["galaxy-settings-helios", "/projects/project-05/galaxy/settings?tab=helios-tools"],
  ["constellation-settings", "/projects/project-05/constellations/con16/settings"],
  ["constellation-settings-tools-param", "/projects/project-05/constellations/con16/settings?tab=tools"],
  ["galaxy-chat", "/projects/project-05/galaxy"],
  ["project-overview", "/projects/project-05"],
  ["project-chats", "/projects/project-05/chats"],
  ["project-dashboards", "/projects/project-05/dashboard"],
  ["luxia-ai", "/luxia-ai"],
  // Opens the sidebar Chat "Chat name 13" (Constellation Chat with the Inspector Capsule).
  ["constellation-chat", "/projects/project-05/galaxy", `[...document.querySelectorAll("button,a")].find(e=>e.textContent.trim()==="Chat name 13")?.click()`],
];
const WIDTHS = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : [1440, 390];
// Optional: ROUTES=home,tools to compare a subset.
if (process.env.ROUTES) { const keep = new Set(process.env.ROUTES.split(",")); for (let i = ROUTES.length - 1; i >= 0; i--) if (!keep.has(ROUTES[i][0])) ROUTES.splice(i, 1); }

async function capture(b, base, route, width, act) {
  await b.send("Emulation.setDeviceMetricsOverride", { width, height: 950, deviceScaleFactor: 1, mobile: width < 600 });
  await b.send("Page.navigate", { url: base + route });
  for (let i = 0; i < 60; i++) { if ((await b.ev(`document.body.innerText.trim().length`)) > 50) break; await sleep(500); }
  await sleep(2500);
  if (act) { await b.ev(act); await sleep(2500); }
  const text = await b.ev(`document.body.innerText`);
  const tabs = await b.ev(`[...document.querySelectorAll('[role=tab],nav a,nav button')].map(e=>e.textContent.trim()).filter(Boolean).join(" | ")`);
  const shot = await b.send("Page.captureScreenshot", { format: "png" });
  return { text, tabs, png: shot.result.data };
}

const branch = await openBrowser(9791);
const baseline = await openBrowser(9792);
const rows = [];
for (const [name, route, act] of ROUTES) {
  for (const width of WIDTHS) {
    const a = await capture(baseline, BASELINE, route, width, act);
    const b = await capture(branch, BRANCH, route, width, act);
    writeFileSync(path.join(OUT, `${name}-${width}-baseline.png`), Buffer.from(a.png, "base64"));
    writeFileSync(path.join(OUT, `${name}-${width}-branch.png`), Buffer.from(b.png, "base64"));
    const diff = await branch.ev(`(async()=>{const load=(d)=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src="data:image/png;base64,"+d});const [x,y]=await Promise.all([load(${JSON.stringify(a.png)}),load(${JSON.stringify(b.png)})]);if(x.width!==y.width||x.height!==y.height)return -1;const c=(i)=>{const k=document.createElement("canvas");k.width=i.width;k.height=i.height;const g=k.getContext("2d");g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data};const p=c(x),q=c(y);let n=0;for(let j=0;j<p.length;j+=4){if(Math.abs(p[j]-q[j])+Math.abs(p[j+1]-q[j+1])+Math.abs(p[j+2]-q[j+2])>30)n++}return n})()`);
    const sameText = a.text === b.text;
    rows.push({ route: name, width, rendered: a.text.trim().length > 50 && b.text.trim().length > 50, sameText, sameNav: a.tabs === b.tabs, diffPixels: diff });
    if (!sameText) {
      const al = a.text.split("\n"), bl = b.text.split("\n");
      writeFileSync(path.join(OUT, `${name}-${width}-textdiff.txt`), `BASELINE-ONLY:\n${al.filter((l) => !bl.includes(l)).join("\n")}\n\nBRANCH-ONLY:\n${bl.filter((l) => !al.includes(l)).join("\n")}\n`);
    }
  }
}
const storage = await branch.ev(`Object.keys(localStorage).filter(k=>k.includes("tools-concept")).join(",")`);
rows.push({ conceptKeysInNormalMode: storage || "none", branchErrors: branch.errors.length, baselineErrors: baseline.errors.length });
writeFileSync(path.join(OUT, "normal-vs-baseline.json"), JSON.stringify(rows, null, 2));
console.table(rows);
branch.close(); baseline.close();
