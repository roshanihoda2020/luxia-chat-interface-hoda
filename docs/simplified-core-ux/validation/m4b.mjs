// M4b · First-time experience: automatic welcome, progress, Back across steps and review, pause and
// resume, Replay guided setup (account menu), Restart First-Time Demo (isolated fresh demo user,
// repeatable) and Return to original user, with the original user's data preserved.
// Usage: node m4b.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9443, outDir: out, user: "user-06" });
let n = 0; const shot = (name) => b.shot(`m4b-${String(++n).padStart(2, "0")}-${name}`);
const card = () => b.ev(`document.querySelector("[data-core-ux-guide-card]:not([data-core-ux-welcome])")?.innerText.replace(/\\s+/g," ").trim() ?? null`);
const percent = () => b.ev(`document.querySelector("[data-core-ux-setup-percent]")?.getAttribute("data-core-ux-setup-percent")`);
const position = () => b.ev(`(()=>{const bar=document.querySelector("[data-core-ux-guide-position]"); if(!bar) return null; return [...bar.children].map(s=>Math.round(parseFloat(s.firstElementChild.style.width)))})()`);
const spot = () => b.ev(`(()=>{const s=document.querySelector("[data-core-ux-spotlight]"); const t=document.querySelector("[data-core-ux-guide-target]"); if(!s||!t) return null; const r=s.getBoundingClientRect(), q=t.getBoundingClientRect(); const top=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2); return {box:[r.left,r.top,r.right,r.bottom].map(Math.round), contains: r.left<=q.left&&r.top<=q.top&&r.right>=q.right&&r.bottom>=q.bottom, passThrough: getComputedStyle(s).pointerEvents==="none", targetClickable: !!top&&(t===top||t.contains(top))}})()`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const userName = () => b.ev(`document.querySelector('[aria-label^="Account menu"]')?.innerText.replace(/\\s+/g," ").trim()`);
const keys = (filter) => b.ev(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter((k)=>${filter}).sort().map((k)=>[k,localStorage.getItem(k)])))`);
const actions = () => b.ev(`[...document.querySelectorAll("[data-core-ux-guide-card] [data-core-ux-guide-body] > div:last-child button")].map((e)=>e.innerText.trim()).join("|")`);
const inView = () => b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card],[data-core-ux-welcome]");if(!c)return null;const r=c.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth})()`);

// 1. First entry
await b.go("/?core-ux=preview", 3000);
b.ok(await has("[data-core-ux-welcome]"), "first entry: welcome opens by itself");
b.ok(await inView(), "welcome inside viewport");
await shot("welcome");
await b.click("[data-core-ux-welcome-start]"); await sleep(1200);
b.ok(/Set up your profile/.test((await card()) || ""), "guide starts at step 1", await card());
b.ok(!(await has("[data-core-ux-guide-back]")), "no Back on the very first mark");
b.ok((await actions()) === "Skip for now|Edit profile", "profile: only Skip for now and Edit profile", await actions());
b.ok(await has("[data-core-ux-guide-close]"), "close (×) in the corner");
await shot("step1-profile");
// 2. Skip, tour, Back across steps
await b.click("[data-core-ux-guide-skip]"); await sleep(1000);
b.ok(/Find your way/.test((await card()) || ""), "skip moves to the tour", await card());
b.ok((await percent()) === "0", "skipping is not counting as done", await percent());
b.ok((await actions()) === "Skip tour|Back|Next", "tour: Skip tour, Back, Next", await actions());
// Close keeps the position; Resume setup returns to it.
await b.click("[data-core-ux-guide-close]"); await sleep(700);
b.ok((await card()) === null && !(await has("[data-core-ux-spotlight]")), "close removes the guide and the spotlight");
b.ok(await has("[data-core-ux-resume-setup]"), "Home shows Resume setup after closing");
b.ok(await b.ev(`[...document.querySelectorAll('[data-home-guide-step="core-ux-profile"] button')].some((e)=>/Edit profile/.test(e.innerText))`), "skipped step stays available on Home");
await shot("closed-resume-setup");
await b.click("[data-core-ux-resume-setup]"); await sleep(900);
b.ok(/Find your way/.test((await card()) || ""), "Resume setup returns to the same mark", await card());
const s1 = await spot();
b.ok(s1 && s1.contains && s1.passThrough && s1.targetClickable, "spotlight around the target, page stays clickable", s1);
const pos1 = await position();
await b.click("[data-core-ux-guide-primary]"); await sleep(700);
const pos2 = await position();
b.ok(pos1 && pos2 && pos2[1] > pos1[1], "position advances on Next (within a step)", { pos1, pos2 });
b.ok((await percent()) === "0", "completed setup unchanged by Next", await percent());
b.ok(!/Step 2 of 5 · Ask Luxia/.test((await card()) || "") && /Step 2 of 5 · Get to know Luxia/.test((await card()) || ""), "label names the step once, title names the mark", await card());
// A dropdown opened from the highlighted control stays inside the spotlight.
await b.click("[data-home-ask-plus]"); await sleep(700);
const sd = await b.ev(`(()=>{const s=document.querySelector("[data-core-ux-spotlight]")?.getBoundingClientRect(); const m=document.querySelector("[data-home-ask-plus-menu]")?.getBoundingClientRect(); if(!s||!m) return null; return s.left<=m.left+1&&s.top<=m.top+1&&s.right>=m.right-1&&s.bottom>=m.bottom-1})()`);
b.ok(sd === true, "spotlight widens to an opened dropdown", sd);
await shot("spotlight-with-dropdown");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(500);
const still = await card();
if (!still) await b.click("[data-core-ux-resume-setup]");
await sleep(600);
await b.click("[data-core-ux-guide-primary]"); await sleep(700);
b.ok(/Your workspace/.test((await card()) || ""), "tour reaches its last mark (three sections)", await card());
await shot("tour-last-mark");
for (let i = 0; i < 3; i++) { await b.click("[data-core-ux-guide-back]"); await sleep(700); }
b.ok(/Set up your profile/.test((await card()) || "") && (await has('[data-core-ux-guide-completed="skipped"]')), "Back reaches the previous step (review, Skipped)", await card());
await shot("back-to-step1-review");
await b.click("[data-core-ux-guide-primary]"); await sleep(900);
b.ok(/Find your way/.test((await card()) || ""), "Continue returns to the tour");
for (let i = 0; i < 3; i++) { await b.click("[data-core-ux-guide-primary]"); await sleep(700); }
b.ok(/Create your first Project/.test((await card()) || ""), "tour done → Project step", await card());
const p1 = await percent();
b.ok(Number(p1) > 0, "progress increased after the tour", p1);
await shot("step3-project");
// 3. Continue later and Resume setup (same position)
await b.click("[data-core-ux-guide-close]"); await sleep(700);
b.ok((await card()) === null, "Continue later closes the guide");
b.ok(await has("[data-core-ux-resume-setup]"), "Home offers Resume setup");
const section = await b.ev(`document.querySelector('[data-home-section="get-started"]')?.innerText.replace(/\\s+/g," ")`);
b.ok(/Essential setup: 0 of 3 done · Optional: 1 done, 1 skipped/.test(section || ""), "Home separates essential and optional progress", (section || "").slice(0, 200));
b.ok(await b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].some((t)=>/Setup guide closed/.test(t.innerText)&&/Resume setup/.test(t.innerText))`), "closing shows a notice with Resume setup");
await shot("continue-later-resume");
await b.click("[data-core-ux-resume-setup]"); await sleep(900);
b.ok(/Create your first Project/.test((await card()) || ""), "Resume setup returns to the same step", await card());
await b.click("[data-core-ux-guide-close]"); await sleep(600);
await b.click('[data-home-guide-step="core-ux-project"] button'); await sleep(900);
await b.type('[role=dialog] input', "First-time demo Project");
await b.clickText('[role=dialog] button', "Create"); await sleep(1800);
b.ok(/Add knowledge/.test((await card()) || ""), "resume: Project created → Add knowledge", await card());
await shot("step4-knowledge");
// 4. Back into the completed Project step (review) and forward again
await b.click("[data-core-ux-guide-back]"); await sleep(900);
b.ok(await has('[data-core-ux-guide-completed="done"]'), "completed Project step opens in review");
await shot("review-completed-project");
await b.click("[data-core-ux-guide-primary]"); await sleep(900);
b.ok(/Add knowledge/.test((await card()) || ""), "Continue returns to the open step");
const user06Before = await keys(`k.includes("user-06")`);
// 5. Restart First-Time Demo (isolated), repeatedly
await b.click("[data-core-ux-restart-demo]"); await sleep(2000);
b.ok(/New demo user 1/.test((await userName()) || ""), "restart signs in a fresh demo user", await userName());
b.ok(await has("[data-core-ux-welcome]"), "restart: welcome again");
b.ok(await has("[data-core-ux-return-user]"), "Return to original user offered");
await shot("restart-1-welcome");
await b.click("[data-core-ux-welcome-start]"); await sleep(1000);
b.ok((await percent()) === "0", "fresh demo starts at 0%", await percent());
await b.click("[data-core-ux-restart-demo]"); await sleep(2000);
b.ok(/New demo user 2/.test((await userName()) || "") && (await has("[data-core-ux-welcome]")), "second restart: fresh again", await userName());
await shot("restart-2-welcome");
await b.click("[data-core-ux-welcome-later]"); await sleep(600);
// 6. Return to the original user: data and progress intact
await b.click("[data-core-ux-return-user]"); await sleep(2000);
b.ok(/User name 06/.test((await userName()) || ""), "returned to User name 06", await userName());
b.ok(!(await has("[data-core-ux-return-user]")), "Return action gone after returning");
b.ok((await keys(`k.includes("user-06")`)) === user06Before, "original user's stored state unchanged");
const first = b.done();
// 7. Replay as an experienced user (a second browser signed in as User 05)
const b2 = await openBrowser({ port: 9445, outDir: out, user: "user-05" });
Object.assign(b, { ev: b2.ev, go: b2.go, click: b2.click, shot: b2.shot, ok: b2.ok, done: b2.done, send: b2.send });
await b.go("/?core-ux=preview", 3000);
const layoutsBefore = await keys(`k.startsWith("luxia-home-layout")`);
b.ok(!(await has("[data-core-ux-welcome]")) && (await card()) === null, "experienced user: no automatic guide");
await b.click('[aria-label^="Account menu"]'); await sleep(500);
await shot("account-menu-replay");
await b.click("[data-core-ux-replay-setup]"); await sleep(1500);
b.ok(/Step 1 of/.test((await card()) || "") && (await has("[data-core-ux-guide-review]")), "replay starts at step 1 in review", await card());
await shot("replay-step1");
for (let i = 0; i < 12 && (await has("[data-core-ux-guide-review]")); i++) { await b.click("[data-core-ux-guide-primary]"); await sleep(600); }
b.ok((await keys(`k.startsWith("luxia-home-layout")`)) === layoutsBefore, "replay leaves saved layouts untouched");
await shot("replay-end");
// 8. Restart from an experienced user, then return
await b.click("[data-core-ux-restart-demo]"); await sleep(2000);
b.ok(await has("[data-core-ux-welcome]"), "restart from an experienced user: welcome");
await b.click("[data-core-ux-return-user]"); await sleep(2000);
b.ok(/User name 05/.test((await userName()) || ""), "returned to User name 05", await userName());
b.ok(!(await has("[data-core-ux-restart-demo]")) === false, "restart control stays visible");
// 9. Not in the original experience
await b.go("/?core-ux=original", 2500);
b.ok(!(await has("[data-core-ux-restart-demo]")) && !(await has("[data-core-ux-welcome]")), "original: no demo controls or welcome");
await b.click('[aria-label^="Account menu"]'); await sleep(500);
b.ok(!(await has("[data-core-ux-replay-setup]")), "original: no Replay item");
process.exit(first + b.done() ? 1 : 0);
