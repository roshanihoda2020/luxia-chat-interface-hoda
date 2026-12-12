// P4-O0 · Original mode is pixel-identical to the frozen reference build (port 5301) on 10 screens
// (Home, Overview, Chat, Galaxy, Chats at 1440×900 and 390×844). Screens that are not byte-identical are
// diffed pixel by pixel; ≤ 4000 pixels with a channel off by more than 16 is the measured render-noise band.
// Usage: node p4o0.mjs <outDir>   (needs the frozen build served on 127.0.0.1:5301)
import { openBrowser, sleep } from "./lib.mjs";
import { readFileSync } from "node:fs";
const out = process.argv[2];
const screens = [["home", "/"], ["overview", "/projects/project-01"], ["chat", "/projects/project-01/constellations/con1/chats/chat-01"], ["galaxy", "/projects/project-01/galaxy"], ["chats", "/projects/project-01/chats"]];
const sizes = [[1440, 900], [390, 844]];
async function capture(base, port, tag) {
  process.env.BASE_URL = base;
  const b = await openBrowser({ port, outDir: out, user: "user-05", width: 1440, height: 900 });
  for (const [w, h] of sizes) {
    await b.viewport(w, h);
    for (const [name, route] of screens) {
      await b.send("Page.navigate", { url: base + route });
      await sleep(3500);
      await b.ev(`document.activeElement?.blur?.()`);
      await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: w - 2, y: h - 2 }); await sleep(400);
      await b.shot(`${tag}-${name}-${w}`);
    }
  }
  b.done();
}
await capture("http://127.0.0.1:5300", 9846, "dev");
await capture("http://127.0.0.1:5301", 9847, "ref");
const b = await openBrowser({ port: 9848, outDir: out, width: 800, height: 600 });
await b.send("Page.navigate", { url: "about:blank" }); await sleep(300);
let identical = 0, noise = 0, differ = 0;
for (const [w] of sizes) for (const [name] of screens) {
  const a = readFileSync(`${out}/dev-${name}-${w}.png`), r = readFileSync(`${out}/ref-${name}-${w}.png`);
  if (a.equals(r)) { identical++; continue; }
  const count = await b.ev(`(async () => {
    const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [x, y] = await Promise.all([load("data:image/png;base64,${a.toString("base64")}"), load("data:image/png;base64,${r.toString("base64")}")]);
    if (x.width !== y.width || x.height !== y.height) return -1;
    const c = (img) => { const k = document.createElement("canvas"); k.width = img.width; k.height = img.height; const g = k.getContext("2d"); g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height).data; };
    const p = c(x), q = c(y); let n = 0;
    for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 16 || Math.abs(p[i + 1] - q[i + 1]) > 16 || Math.abs(p[i + 2] - q[i + 2]) > 16) n++;
    return n;
  })()`);
  if (count >= 0 && count <= 4000) { noise++; console.log(`within noise: ${name} ${w} (${count} px)`); }
  else { differ++; console.log(`DIFFERS: ${name} ${w} (${count} px)`); }
}
b.ok(differ === 0, "Original mode matches the frozen reference build", { identical, noise, differ });
console.log(`Original: ${identical}/10 byte-identical, ${noise} within render noise, ${differ} different`);
process.exit(b.done() ? 1 : 0);
