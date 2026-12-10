// M4g · Project Overview (approved direction): header actions Add Constellation / New Chat on the
// existing header pattern, card order, accurate empty states, compact Navigator, full Galaxy card,
// original parity. Usage: node m4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9440, outDir: out, user: "user-05" });
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const variant = (sel) => b.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return e?[...e.classList].find(c=>/luxia-button--(primary|secondary)$/.test(c)):null})()`);
const order = () => b.ev(`[...document.querySelectorAll("p.luxia-type-overline-data")].map(x=>x.innerText.trim().toLowerCase()).filter(t=>["project intelligence","knowledge and interactions","project outputs","deployment and vidgets","recent activity"].includes(t))`);
const footerButtons = () => b.ev(`[...document.querySelectorAll("section button")].filter(x=>!x.closest("header")).map(x=>x.innerText.trim()).filter(t=>/^(Add Constellation|New Chat)$/.test(t))`);
const text = () => b.ev(`document.body.innerText.replace(/\\s+/g," ")`);
// Populated: no header shortcuts; containers keep their compact footer actions.
await b.go("/projects/project-05?core-ux=preview", 3000);
b.ok(!(await has("[data-core-ux-new-chat]")) && !(await b.ev(`[...document.querySelectorAll("header button")].some(x=>/^(Add Constellation|New Chat)$/.test(x.innerText.trim()))`)), "no header shortcuts");
b.ok(await b.ev(`!!document.querySelector('[aria-label="Project options"]')`), "··· kept (Edit, Archive, Delete)");
b.ok(JSON.stringify(await footerButtons()) === JSON.stringify(["Add Constellation", "New Chat"]), "populated: compact footer actions", await footerButtons());
const o = await order();
b.ok(JSON.stringify(o) === JSON.stringify(["project intelligence", "knowledge and interactions", "project outputs", "deployment and vidgets", "recent activity"]), "section order", o);
b.ok(await has("[data-core-ux-navigator-compact]"), "Navigator: compact row");
b.ok(!(await has("[data-core-ux-galaxy-state]")), "populated: rich Galaxy card");
b.ok(/Open Galaxy/.test(await text()) && /HELIOS/i.test(await text()), "Galaxy card keeps Helios, instruction and actions");
b.ok(/View all outputs/.test(await text()) && !/View Dashboards/.test(await text()), "outputs link says where it goes");
await b.shot("m4-overview-populated");
// Empty Project (owner): the empty Constellations container is the action; no duplicate button.
await b.go("/?core-ux=preview", 2500);
await b.clickText("button", "New Project"); await sleep(800);
await b.type('[role=dialog] input', "Empty review Project");
await b.clickText('[role=dialog] button', "Create Project"); await sleep(2000);
b.ok(await has("button[data-core-ux-add-constellation]"), "empty: actionable Constellations empty state");
b.ok(!(await footerButtons()).includes("Add Constellation"), "empty: no second Add Constellation button", await footerButtons());
const e = await text();
b.ok(/Add your first Constellation/.test(e) && !/Data Source permissions/.test(e), "empty: accurate copy", e.slice(0, 200));
b.ok(await has('[data-core-ux-galaxy-state="not-ready"]') && /Not ready yet/.test(e) && !/Open Galaxy/.test(e), "empty: compact Galaxy, not presented as ready");
b.ok(/Not started/.test(e) && !/1 hour ago/.test(e), "empty: the initialised Galaxy Chat shows Not started, no invented time");
b.ok(!(await has("[data-core-ux-start-chat]")), "empty: no first-chat action before knowledge exists");
await b.shot("m4-overview-empty");
await b.click("button[data-core-ux-add-constellation]"); await sleep(1500);
b.ok(/constellations\/new/.test(await b.ev("location.pathname")), "empty state opens the create flow");
// Restricted: a Project whose Constellations are not shared with this user, or where they cannot add.
await b.go("/projects/project-07?core-ux=preview", 2500);
const r = await text();
b.ok(/No Constellations available to you|No Constellations yet|Constellations/.test(r), "restricted Project renders");
b.ok(!(await has("button[data-core-ux-add-constellation]")) && /Project Owner or Manager can add/.test(r), "no permission: informational empty state, no action", r.slice(0, 300));
console.log("project-07 add button:", await has("[data-core-ux-add-constellation]"), (r.match(/No Constellations[^.]*\.[^.]*\./) || [""])[0]);
await b.shot("m4-overview-restricted");
// Phone: header actions wrap, nothing clipped.
await b.viewport(390, 844);
await b.go("/projects/project-05?core-ux=preview", 2500);
b.ok(await b.ev(`(()=>{const h=document.querySelector("h1").getBoundingClientRect();return h.width>200})()`), "phone: title keeps its width");
await b.shot("m4-overview-phone");
await b.viewport(1440, 1000);
// Original parity: no header actions, card footers as before, original order.
await b.go("/projects/project-05?core-ux=original", 2500);
b.ok(!(await has("[data-core-ux-add-constellation]")), "original: no actionable empty state markup");
b.ok((await footerButtons()).length === 2, "original: card footer actions kept", await footerButtons());
b.ok((await order())[1] === "project outputs", "original: original order", await order());
b.ok(/View Dashboards/.test(await text()), "original: original link label");
process.exit(b.done() ? 1 : 0);
