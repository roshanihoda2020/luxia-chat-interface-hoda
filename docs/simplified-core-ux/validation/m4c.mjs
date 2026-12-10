// M4c · Guided knowledge setup inside the real create flow: type- and mode-aware guidance (PDF, CSV,
// Database; new or existing Data Source), and an experienced user's "Show guidance" without setup.
// The first-time PDF journey and the after-create settings mark are covered by m2.mjs.
// Usage: node m4c.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9451, outDir: out, user: "user-05" });
let n = 0; const shot = (name) => b.shot(`m4c-${String(++n).padStart(2, "0")}-${name}`);
const guide = () => b.ev(`document.querySelector("[data-core-ux-guide-inline]")?.innerText.replace(/\\s+/g," ").trim() ?? null`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const name = (v) => b.ev(`(()=>{const i=[...document.querySelectorAll("input")].find(e=>/Constellation name/.test(e.placeholder||"")); i&&i.setAttribute("data-val-cname","1")})()`).then(() => b.type("[data-val-cname]", v));

for (const [type, newText, existingText] of [["CSV", "Upload a CSV file", "Pick your table"], ["Database", "Name it and pick tables", "Pick your tables"]]) {
  await b.go("/projects/project-05/constellations/new?core-ux=preview", 2500);
  b.ok(await has("[data-core-ux-create-help]") && (await guide()) === null, `${type}: experienced user sees only "Show guidance"`);
  if (type === "CSV") await shot("create-show-guidance-link");
  await b.click("[data-core-ux-create-help]"); await sleep(400);
  b.ok(/Choose the kind of knowledge/.test((await guide()) || ""), `${type}: guidance opens at the type choice`, await guide());
  b.ok(!/Step \d/.test((await guide()) || ""), `${type}: help mode shows no setup step`);
  await b.clickText("button, [role=radio]", type); await sleep(400);
  b.ok(/Name your Constellation/.test((await guide()) || ""), `${type}: adapts after choosing the type`, await guide());
  await name(`${type} guided test`);
  await b.clickText("button", "Continue"); await sleep(900);
  b.ok(new RegExp(newText).test((await guide()) || ""), `${type}: data step (new Data Source)`, await guide());
  await shot(`${type.toLowerCase()}-new`);
  const existing = await b.ev(`(()=>{const e=[...document.querySelectorAll("[role=radio]")].find(x=>/Use existing/.test(x.innerText)); if(!e||e.getAttribute("aria-disabled")==="true") return false; e.click(); return true})()`);
  if (existing) {
    await sleep(500);
    b.ok(new RegExp(existingText).test((await guide()) || ""), `${type}: data step (existing Data Source)`, await guide());
    await shot(`${type.toLowerCase()}-existing`);
  } else console.log(`${type}: no compatible existing Data Source for this user`);
  await b.click("[data-core-ux-create-help-hide]"); await sleep(300);
  b.ok((await guide()) === null, `${type}: Hide closes the guidance`);
}
process.exit(b.done() ? 1 : 0);
