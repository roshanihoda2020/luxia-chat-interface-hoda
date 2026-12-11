// M9g · Galaxy readiness on every route (P1-1, S6). Preview variant e: a Galaxy whose Project has no
// usable knowledge is never shown as a ready conversation, however it is reached (link or reload,
// Back/Forward, a new user's own Project). A ready Project's Galaxy and personal Ask Luxia still work.
// Variant b and Original keep their earlier behaviour (no readiness rule).
// Usage: node m9g.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9796, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (br, name) => br.shot(`m9g-${String(++n).padStart(2, "0")}-${name}`);
const view = (br) => br.ev(`({ path: location.pathname, h1: document.querySelector("h1")?.innerText ?? "", galaxyView: !!document.querySelector("[data-galaxy-shell]") || /Ask across your Project/.test(document.body.innerText), readyToSearch: /Ready to search/.test(document.body.innerText), composer: !![...document.querySelectorAll("textarea")].find((t) => t.offsetParent && /Ask something/i.test(t.placeholder || "")), toast: [...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.innerText).join(" | ") })`);
const notReady = (v) => !v.galaxyView && !v.readyToSearch && !v.composer;
const popTo = (br, path) => br.ev(`(()=>{history.pushState(history.state, "", ${JSON.stringify(path)}); dispatchEvent(new PopStateEvent("popstate", { state: history.state })); return true})()`);

// 1 · Direct link (the same as a reload) to a not-ready Project's Galaxy: Project 07 has no usable knowledge for user-05.
await b.go("/projects/project-07/galaxy?core-ux=preview&ux=e", 3000);
let v = await view(b);
b.ok(notReady(v), "link/reload: the not-ready Galaxy is not shown as a conversation", v);
b.ok(v.path === "/projects/project-07" && /Project name 07/.test(v.h1), "link/reload: the Project Overview is shown instead, at its own address", v);
b.ok(/Add documents or data to Project name 07 first/.test(v.toast), "link/reload: the readiness message explains why", v.toast);
await shot(b, "link-not-ready");

// 2 · A ready Project's Galaxy still opens as a conversation.
await b.go("/projects/project-01/galaxy?core-ux=preview&ux=e", 3000);
v = await view(b);
b.ok(v.galaxyView && v.composer && /\/projects\/project-01\/galaxy/.test(v.path), "ready Project: the Galaxy conversation opens normally", v);
await shot(b, "ready-galaxy");

// 3 · Back/Forward: from the ready Galaxy, history reaches the not-ready Galaxy; it is redirected, and Back is not trapped.
await popTo(b, "/projects/project-07/galaxy"); await sleep(1500);
v = await view(b);
b.ok(notReady(v) && v.path === "/projects/project-07", "history: reaching the not-ready Galaxy by Back/Forward shows the Overview", v);
await b.ev(`history.back()`); await sleep(1500);
v = await view(b);
b.ok(/\/projects\/project-01\/galaxy/.test(v.path) && v.composer, "history: Back returns to the previous page (no loop)", v);

// 4 · Personal Ask Luxia is not affected.
await b.click('[data-unified-sidebar] button[aria-label="Home"]'); await sleep(1500);
b.ok(await b.ev(`!![...document.querySelectorAll("textarea")].find((t)=>t.offsetParent && /Ask Luxia/i.test(t.placeholder||""))`), "Ask Luxia: the personal composer is available on Home");

// 5 · A first-time user's own new Project: its Galaxy address never opens a conversation.
const f = await openBrowser({ port: 9797, outDir: out, user: "user-06", width: 1440, height: 900 });
await f.go("/?core-ux=preview&ux=e", 3000);
await f.ev(`[...document.querySelectorAll("button")].find((x)=>/Explore on my own/.test(x.innerText))?.click()`); await sleep(600);
await f.ev(`(document.querySelector('[data-unified-sidebar] button[aria-label="New Project"]')||[...document.querySelectorAll("button")].find((x)=>/New Project|Create your first Project/.test(x.innerText)))?.click()`); await sleep(900);
await f.type("[role=dialog] input", "Readiness check"); await f.clickText("[role=dialog] button", "Create Project"); await sleep(2000);
const projectPath = await f.ev(`location.pathname`);
b.ok(/^\/projects\/project-/.test(projectPath), "new user: the new Project was created", projectPath);
// P1 (variant e): the empty Project explains itself; nothing offers a conversation yet.
b.ok(await f.ev(`/Add what this Project should know/.test(document.body.innerText) && !![...document.querySelectorAll("button")].find((x)=>/Add documents or data/.test(x.innerText))`), "new user, variant e: the empty Project says what to add, with Add documents or data");
b.ok(!(await f.ev(`[...document.querySelectorAll("main button, [data-project-overview-tiles] button")].some((x)=>/^(New chat|New Chat|Open Galaxy)$/.test(x.innerText.trim()))`)), "new user, variant e: no New chat or Open Galaxy before knowledge");
await popTo(f, `${projectPath}/galaxy`); await sleep(1500);
v = await view(f);
b.ok(notReady(v) && v.path === projectPath, "new user: the new Project's Galaxy address shows the Overview, not a conversation", v);
await shot(f, "new-user-project");

// 6 · Variant b and Original keep their earlier behaviour (no readiness rule there).
await b.go("/projects/project-07/galaxy?core-ux=preview&ux=b", 3000);
v = await view(b);
b.ok(v.galaxyView && /\/projects\/project-07\/galaxy/.test(v.path), "variant b: unchanged (the Galaxy opens)", v);
await b.go("/projects/project-07/galaxy?core-ux=original", 3000);
v = await view(b);
b.ok(v.galaxyView && /\/projects\/project-07\/galaxy/.test(v.path), "Original: unchanged (the Galaxy opens)", v);
process.exit(b.done() ? 1 : 0);
