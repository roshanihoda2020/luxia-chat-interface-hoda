import { openBrowser, sleep } from "./lib.mjs";
const user = process.argv[3];
const b = await openBrowser({ port: 9436, outDir: process.argv[2], user });
await b.go("/?core-ux=preview");
const panel = await b.ev(`document.querySelector("[data-core-ux-setup-panel]")?.innerText.replace(/\\s+/g," ")`);
console.log(user, "panel:", panel ?? "none");
if (panel) { await b.click("[data-core-ux-setup-all]"); await sleep(300); console.log(" steps:", await b.ev(`[...document.querySelectorAll("[data-core-ux-setup-step]")].map(e=>e.dataset.coreUxSetupStep+":"+e.dataset.state).join(", ")`)); }
console.log(" chip:", await b.ev(`document.querySelector("[data-home-get-started-entry]")?.innerText.replace(/\\s+/g," ") ?? "none"`));
await b.shot("m2-home-" + user);
await b.go("/?core-ux=original");
console.log(" original: getstarted", await b.ev(`!!document.querySelector('[data-home-section="get-started"]')`), "setup panel", await b.ev(`!!document.querySelector("[data-core-ux-setup-panel]")`));
process.exit(b.done());
