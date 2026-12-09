// Concept Demo: Galaxy task steps inside the existing Activity card (no separate card).
// Usage: node demo-galaxy-activity.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/galaxy-activity";
const b = await openBrowser({ port: 9796, outDir: OUT });
const before = await (async () => { await b.go("/"); return b.realKeys(); })();

await b.go("/projects/project-05/galaxy?tools-demo=concept", 3000);
const INPUT = 'textarea[placeholder="Ask something"]';
b.ok(await b.ev(`!!document.querySelector(${JSON.stringify(INPUT)})`), "galaxy composer");
await b.type(INPUT, "Compare exchange rates and check the company VAT number");
await sleep(300);
await b.enter(INPUT);
let steps = [];
for (let i = 0; i < 20 && steps.length < 2; i++) { await sleep(500); steps = await b.ev(`[...document.querySelectorAll("[data-galaxy-concept-step]")].map(e=>e.getAttribute("data-galaxy-concept-step"))`); }
b.ok(steps.length >= 2, "concept steps in Activity card", steps);
b.ok(!(await b.ev(`!!document.querySelector('[data-galaxy-activity] ~ [data-galaxy-concept-activity]')`)), "no separate card");
b.ok(await b.ev(`!!document.querySelector('[data-galaxy-activity] [data-galaxy-concept-activity]')`), "inside existing activity card");
await sleep(2500);
await b.shot("01-galaxy-activity");

await b.go("/");
b.ok(before === (await b.realKeys()), "real (non-concept) storage unchanged");
process.exit(b.done() ? 1 : 0);
