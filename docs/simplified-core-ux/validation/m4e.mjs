// M4e · Task-driven guided setup, end to end, for one knowledge type (TYPE=PDF|CSV|Database).
// Starts from "Restart First-Time Demo" (isolated demo user), and checks that the spotlight guide
// stays with the user inside dialogs (profile, New Project) and through every contextual substep of
// Create Constellation (Basics → Add data → Review → Create), advancing only on real actions, with
// validation recovery, Back/Next inside the substeps, close + resume, and the first conversation.
// Usage: TYPE=PDF node m4e.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
import path from "node:path";
const out = process.argv[2];
const TYPE = process.env.TYPE || "PDF";
const tag = TYPE.toLowerCase();
const port = { pdf: 9461, csv: 9462, database: 9463 }[tag];
const b = await openBrowser({ port, outDir: out, user: "user-05" });
let n = 0; const shot = (name) => b.shot(`m4e-${tag}-${String(++n).padStart(2, "0")}-${name}`);
const card = () => b.ev(`(()=>{const c=[...document.querySelectorAll("[data-core-ux-guide-card]")].pop();return c?c.innerText.replace(/\\s+/g," ").slice(0,220):null})()`);
const target = () => b.ev(`(()=>{const t=document.querySelector("[data-core-ux-guide-target]");return t?(t.getAttribute("data-guide-create-target")||t.tagName+":"+(t.innerText||"").trim().slice(0,30)):null})()`);
const spot = () => b.ev(`!!document.querySelector("[data-core-ux-spotlight]")`);
const blur = () => b.ev(`document.activeElement&&document.activeElement.blur()`).then(() => sleep(500));
const fileInput = async (file) => {
  const doc = await b.send("DOM.getDocument", {});
  const q = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "input[type=file]" });
  await b.send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [file] }); await sleep(1000);
};
const expect = async (re, label) => { const c = await card(); b.ok(re.test(c || ""), label, c); return c; };

// 1 · Restart First-Time Demo → welcome → start
await b.go("/?core-ux=preview");
await b.click("[data-core-ux-restart-demo]"); await sleep(2000);
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-welcome]")`), "restart opens the welcome");
await b.click("[data-core-ux-welcome-start]"); await sleep(900);

// 2 · Profile, led inside the Settings dialog (the button that opens the form, then the whole form)
await expect(/Set up your profile/, "profile mark");
await b.click("[data-core-ux-guide-primary]"); await sleep(900);
await expect(/Edit your profile/, "guide stays inside Settings: Edit profile");
b.ok(await spot(), "spotlight inside the dialog");
await shot("profile-dialog-edit");
await b.clickText('[role=dialog]:not([data-core-ux-guide-card]) button', "Edit profile"); await sleep(700);
await expect(/Add your name and job title/, "one mark for the whole profile form");
await b.type("#settings-profile-job-title", "Analyst"); await sleep(500);
await expect(/Add your name and job title/, "no extra marks while filling in the form");
await shot("profile-dialog-form");
await b.clickText('[role=dialog]:not([data-core-ux-guide-card]) button', "Save changes"); await sleep(900);
await expect(/Close Settings to continue/, "after saving: guide waits for Settings to close");
b.ok(await b.ev(`!!document.querySelector('[role=dialog][data-state=open]:not([data-core-ux-guide-card])')`), "dialog still open (not closed by the guide)");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(900);
await expect(/Find your way/, "tour after profile");
await b.click("[data-core-ux-guide-skip]"); await sleep(800);

// 3 · Project: one mark on the whole New Project form
await expect(/Create your first Project/, "project mark");
b.ok((await target()) === "BUTTON:New Project" && !(await b.ev(`!!document.querySelector("[data-core-ux-guide-primary]")`)), "project: spotlight on the real New Project, no duplicate", await target());
await b.click("[data-core-ux-guide-target]"); await sleep(900);
await expect(/Name your Project/, "guide inside New Project: the whole form");
b.ok(/^DIV/.test((await target()) || ""), "spotlight frames the dialog, not a single field", await target());
await shot("new-project-form");
await b.type('[role=dialog]:not([data-core-ux-guide-card]) input', `Onboarding Project ${tag.length}`); await sleep(400);
await expect(/Name your Project/, "no extra mark after typing");
await b.click("[data-core-ux-guide-card] h2"); await sleep(400);
b.ok(await b.ev(`!!document.querySelector('[role=dialog][data-state=open]:not([data-core-ux-guide-card])')`), "clicking the card keeps the dialog open");
await b.clickText('[role=dialog]:not([data-core-ux-guide-card]) button', "Create Project"); await sleep(1600);
await expect(/How to add knowledge/, "knowledge: spotlight on the Constellations container's empty state");
b.ok(/^BUTTON:Add your first Constellation/.test((await target()) || ""), "spotlight on the real Add Constellation action", await target());
b.ok(await b.ev(`(()=>{const t=document.querySelector("[data-core-ux-guide-target]").getBoundingClientRect();return t.top>=0&&t.bottom<=innerHeight})()`), "the container is brought into view");
b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-guide-primary]")`)), "no duplicate action in the card");
await shot("project-add-knowledge");
await b.click("[data-core-ux-add-constellation]"); await sleep(1500);

// 4 · Create Constellation: meaningful sections inside Step 4
b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-guide-inline]")`)), "no static banner during setup");
let c = await expect(/What kind of knowledge/, "basics: type, with the Constellation intro");
b.ok(/Step 4 of 5/.test(c || ""), "still Step 4 of 5", c);
b.ok(/Add knowledge later/.test(c || ""), "a way to defer knowledge is offered", c);
b.ok((await target()) === "type" && (await spot()), "spotlight on the type choice", await target());
await shot("create-type");
await b.clickText('[data-guide-create-target="type"] [role=radio]', TYPE); await sleep(600);
await expect(/Name it, then Continue/, "moves to the details after choosing the type");
b.ok((await target()) === "name", "spotlight on the name", await target());
await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(600);
await expect(/Check the name.*Enter a Constellation name/, "validation error explained");
await shot("create-name-error");
await b.type("#constellation-name", `${TYPE} knowledge`); await sleep(500);
await expect(/Name it, then Continue/, "error cleared once fixed");
await b.click("[data-core-ux-guide-back]"); await sleep(500);
await expect(/What kind of knowledge/, "Back shows the previous substep");
b.ok(await b.ev(`document.querySelector("#constellation-name").value`) === `${TYPE} knowledge`, "Back keeps the entered name");
b.ok(await b.ev(`location.pathname`).then((p) => /constellations\/new/.test(p)), "Back never leaves the form");
await b.click("[data-core-ux-guide-primary]"); await sleep(500);
await expect(/Name it, then Continue/, "Next returns to the current substep");
b.ok(!(await b.ev(`[...document.querySelectorAll("[data-core-ux-guide-card] button")].some((x)=>/^Continue$/.test(x.innerText.trim()))`)), "no competing Continue in the guide");
await b.click('[data-guide-create-target="primary"]'); await sleep(1000);

// Add data
const dsId = tag === "database" ? "ds-name-db" : `ds-name-${tag}`;
await expect(/Name the Data Source/, `${tag}: Data Source`);
b.ok((await target()) === "data-source", "spotlight on the Data Source details", await target());
await shot("create-data-source");
await b.type(`#${dsId}`, `${TYPE} source`); await blur();
if (tag === "database") {
  await expect(/Choose the tables/, "database: tables");
  b.ok((await target()) === "tables", "spotlight on the tables", await target());
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(600);
  await expect(/Select at least one table/, "database: validation on tables");
  await shot("create-tables-error");
  await b.click('[data-guide-create-target="tables"] [role=checkbox]'); await sleep(600);
  await expect(/Choose the tables/, "error cleared once a table is selected");
} else {
  await expect(tag === "pdf" ? /Upload your PDFs/ : /Upload a CSV file/, `${tag}: upload`);
  b.ok((await target()) === "upload", "spotlight on the upload", await target());
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(600);
  await expect(/Add a file first/, `${tag}: validation without a file`);
  await shot("create-upload-error");
  await fileInput(path.resolve(path.dirname(new URL(import.meta.url).pathname), tag === "pdf" ? "sample.pdf" : "sample.csv"));
  await expect(tag === "pdf" ? /Upload your PDFs/ : /Upload a CSV file/, "upload done: same mark, pointing on to Continue");
}
await shot("create-data-done");
// Close mid-form: guide and spotlight go, notice offers Resume; the form keeps everything.
await b.click("[data-core-ux-guide-close]"); await sleep(600);
b.ok((await card()) === null && !(await spot()), "× removes guide and spotlight");
b.ok(await b.ev(`[...document.querySelectorAll("[data-sonner-toast]")].some((t)=>/Resume setup/.test(t.innerText))`), "notice with Resume setup");
await shot("closed-notice");
await b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`); await sleep(400);
await b.click('[data-guide-create-target="primary"]'); await sleep(1000);
b.ok((await card()) === null, "closed guide stays closed while the user works");
// Resume from the account menu, in place: the guide reconciles with the form (now on Review).
await b.click('[aria-label^="Account menu"]'); await sleep(600);
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-resume-setup-menu]")`), "account menu offers Resume guided setup");
await shot("account-menu-resume");
await b.click("[data-core-ux-resume-setup-menu]"); await sleep(900);
await expect(/Create your Constellation/, "resumed at the current substep: Create");
b.ok((await target()) === "primary", "spotlight on Create", await target());
await shot("create-review");
await b.click('[data-guide-create-target="primary"]'); await sleep(2200);
await expect(/knowledge is ready/, "after create: knowledge ready");
await shot("knowledge-ready");
await b.click("[data-core-ux-guide-primary]"); await sleep(1600);
await expect(/The knowledge in this chat/, "first conversation marks");
await shot("first-chat");
process.exit(b.done() ? 1 : 0);
