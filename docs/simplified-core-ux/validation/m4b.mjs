// M4b · First-time Home and the controls around the guided journey: the setup panel leads Home
// (Search under the header), Start vs Resume, Explore on my own, Hide setup and the header chip,
// skip and close semantics, the spotlight, Replay (read-only, nothing redone), Restart First-Time
// Demo (isolated fresh demo user) and Return to the original user, data preserved.
// Usage: node m4b.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9443, outDir: out, user: "user-05" });
let n = 0; const shot = (name) => b.shot(`m4b-${String(++n).padStart(2, "0")}-${name}`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const substep = () => b.ev(`document.querySelector("[data-core-ux-guide-substep]")?.getAttribute("data-core-ux-guide-substep")??null`);
const panel = () => b.ev(`document.querySelector("[data-core-ux-setup-panel]")?.getAttribute("data-core-ux-setup-panel")??null`);
const above = (a, c) => b.ev(`(()=>{const x=document.querySelector(${JSON.stringify(a)})?.getBoundingClientRect(),y=document.querySelector(${JSON.stringify(c)})?.getBoundingClientRect();return !!x&&!!y&&x.top<y.top})()`);
const dismiss = () => b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`).then(() => sleep(400));
const userName = () => b.ev(`document.querySelector('[aria-label^="Account menu"]')?.innerText.replace(/\\s+/g," ").trim()`);
const keys = (filter) => b.ev(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter((k)=>${filter}).sort().map((k)=>[k,localStorage.getItem(k)])))`);

// 1 · Everyday Home for an experienced user: no setup, Search right under the header.
await b.go("/?core-ux=preview", 3000);
const original = await userName();
const before = await keys(`k.includes("user-05")`);
b.ok(!(await has("[data-core-ux-setup-panel]")) && !(await has("[data-core-ux-guide-card]")), "experienced user: no setup panel, no guide");
b.ok(await above('input[aria-label^="Search Projects"]', "[data-home-start-panel]"), "Search above Ask Luxia");
await shot("everyday-home");

// 2 · Restart First-Time Demo: a fresh isolated user; the panel leads, Start + Explore on my own.
await b.click("[data-core-ux-restart-demo]"); await sleep(2200);
b.ok((await userName()) !== original, "restart signs in a fresh demo user", await userName());
b.ok((await panel()) === "new" && !(await has("[data-core-ux-resume-setup]")), "never started: Start guided setup, no Resume");
b.ok(await above('input[aria-label^="Search Projects"]', "[data-core-ux-setup-panel]") && await above("[data-core-ux-setup-panel]", "[data-home-start-panel]"), "order: Search, setup, Ask Luxia");
b.ok((await b.ev(`document.querySelectorAll("[data-home-tile-id]").length`)) === 0, "no empty collections before there is anything to list");
await shot("first-time-home");

// 3 · Explore on my own → hidden, header chip; the chip brings back the start choice (not Resume).
await b.click("[data-core-ux-explore-alone]"); await sleep(700); await dismiss();
b.ok(!(await has("[data-core-ux-setup-panel]")), "Explore on my own hides setup");
const chip = await b.ev(`document.querySelector("[data-home-get-started-entry]")?.innerText.replace(/\\s+/g," ")`);
b.ok(/Setup\s*0\/3/.test(chip || ""), "header chip shows essential progress", chip);
await b.click("[data-home-get-started-entry]"); await sleep(800);
b.ok((await panel()) === "new", "chip restores the start choice for a journey never started");

// 4 · Start, Skip tour (optional, not a failure), close → Resume setup at the same place.
await b.click("[data-core-ux-start-setup]"); await sleep(900);
b.ok((await substep()) === "orientation:navigation", "starts at the tour");
const sp = await b.ev(`(()=>{const s=document.querySelector("[data-core-ux-spotlight]"),t=document.querySelector("[data-core-ux-guide-target]");if(!s||!t)return null;const r=s.getBoundingClientRect(),q=t.getBoundingClientRect();return r.left<=q.left&&r.top<=q.top&&r.right>=q.right&&r.bottom>=q.bottom&&getComputedStyle(s).pointerEvents==="none"})()`);
b.ok(sp === true, "spotlight around the target; the page stays usable");
await b.click("[data-core-ux-guide-skip]"); await sleep(800);
b.ok((await substep()) === "project:start", "Skip tour moves on to the Project");
await b.click("[data-core-ux-guide-close]"); await sleep(700); await dismiss();
b.ok(!(await has("[data-core-ux-guide-card]")) && (await panel()) === "started" && (await has("[data-core-ux-resume-setup]")), "closed: Resume setup only after starting");
const tour = await b.ev(`document.querySelector('[data-home-guide-step="core-ux-orientation"]').innerText.replace(/\\s+/g," ")`);
b.ok(/Optional/.test(tour) && /Take the tour/.test(tour) && !/Skipped/.test(tour), "skipped tour: optional, offered again, not a failure", tour);
await shot("returning-incomplete");
await b.click("[data-core-ux-resume-setup]"); await sleep(900);
b.ok((await substep()) === "project:start", "Resume returns to the same substep");

// 5 · Hide setup and back; Replay is read-only.
await b.click("[data-core-ux-guide-close]"); await sleep(600); await dismiss();
await b.click("[data-home-guide-hide]"); await sleep(700);
b.ok(!(await has("[data-core-ux-setup-panel]")), "Hide setup");
await b.click("[data-home-get-started-entry]"); await sleep(800);
b.ok((await panel()) === "started", "chip brings back Resume for a started journey");
await b.click('[aria-label^="Account menu"]'); await sleep(600);
await b.click("[data-core-ux-replay-setup]"); await sleep(1000);
b.ok((await substep()) === "orientation:navigation" && (await has("[data-core-ux-guide-review]")), "Replay starts at stage 1, read-only", { s: await substep(), r: await has("[data-core-ux-guide-review]"), ls: await keys(`k.includes("core-ux-setup")`) });
for (let i = 0; i < 3; i++) { await b.click("[data-core-ux-guide-primary]"); await sleep(600); }
b.ok((await substep()) === "project:start" && !(await has("[data-core-ux-guide-review]")), "Replay walks to the live substep, then continues live");

// 6 · Return to the original user: their data untouched.
await b.click("[data-core-ux-return-user]"); await sleep(2200);
b.ok((await userName()) === original, "Return restores the original user");
b.ok((await keys(`k.includes("user-05")`)) === before, "original user's stored data unchanged");
process.exit(b.done() ? 1 : 0);
