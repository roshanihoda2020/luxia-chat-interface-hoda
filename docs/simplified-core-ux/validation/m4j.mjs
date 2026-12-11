// M4j · First question with several Constellations: after the first Constellation is created the
// user adds a second one, then starts the first chat from the Project Overview. The Create Chat
// dialog is guided as one form (Galaxy or one Constellation), the chat answers from the chosen
// knowledge, and completion appears inline under the answer only after a question is sent.
// Usage: node m4j.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
import path from "node:path";
const out = process.argv[2];
const b = await openBrowser({ port: 9497, outDir: out, user: "user-05" });
const EXPERT = ["d", "e"].includes(process.env.UX || "e");
// R-O: the page under the guide is identical with the card on screen and with it hidden.
const layoutUnchanged = (selector) => b.ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(selector)})];const m=()=>els.map((e)=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.left),Math.round(r.width),Math.round(r.height)].join()}).join("|");const before=m();const cards=[...document.querySelectorAll("[data-core-ux-guide-card]")].map((c)=>c.closest("[data-radix-popper-content-wrapper]")||c);cards.forEach((c)=>c.style.setProperty("display","none"));const after=m();cards.forEach((c)=>c.style.removeProperty("display"));return els.length>0&&before===after})()`);
const cardClearOf = (selector) => b.ev(`(()=>{const c=document.querySelector("[data-core-ux-guide-card]");if(!c)return false;const r=c.getBoundingClientRect();return [...document.querySelectorAll(${JSON.stringify(selector)})].every((e)=>{const t=e.getBoundingClientRect();return !(r.left<t.right&&t.left<r.right&&r.top<t.bottom&&t.top<r.bottom)})})()`);
let n = 0; const shot = (name) => b.shot(`m4j-${String(++n).padStart(2, "0")}-${name}`);
const substep = () => b.ev(`document.querySelector("[data-core-ux-guide-substep]")?.getAttribute("data-core-ux-guide-substep")??null`);
const hint = () => b.ev(`document.querySelector("[data-core-ux-guide-hint]")?.innerText.trim()??null`);
const dismiss = () => b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`).then(() => sleep(400));
const file = (name) => path.resolve(path.dirname(new URL(import.meta.url).pathname), name);
const fileInput = async (f) => {
  const doc = await b.send("DOM.getDocument", {});
  const q = await b.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "input[type=file]" });
  await b.send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [f] }); await sleep(1000);
};
// The Project Overview from the sidebar: the open Project's row (unified sidebar) or "Overview".
const openOverview = async () => (await b.ev(`!!document.querySelector("[data-sidebar-active-project] button")`))
  ? b.click("[data-sidebar-active-project] button")
  : b.clickText("aside a, aside button", "Overview");
async function createConstellation(type, name) {
  await b.clickText('[data-guide-create-step] [role=radio]', type); await sleep(400);
  await b.type("#constellation-name", name); await sleep(300);
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(900);
  await b.type(`#ds-name-${type.toLowerCase()}`, `${name} source`); await sleep(300);
  await fileInput(file(type === "PDF" ? "sample.pdf" : "sample.csv"));
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(900);
  await b.ev(`document.querySelector('[data-guide-create-target="primary"]').click()`); await sleep(2400);
  await dismiss();
}

await b.go("/?core-ux=preview");
await b.click("[data-core-ux-restart-demo]"); await sleep(2200);
await b.click("[data-core-ux-start-setup]"); await sleep(900);
await b.click("[data-core-ux-guide-skip]"); await sleep(800);
await b.click('[data-guide="new-project"]'); await sleep(800);
await b.type('[data-guide-dialog="new-project"] input', "Two sources"); await sleep(200);
await b.clickText('[data-guide-dialog="new-project"] button', "Create Project"); await sleep(2200); await dismiss();
await b.click("[data-core-ux-add-constellation]"); await sleep(1400);
await createConstellation("PDF", "Policies");
b.ok((await substep()) === "question:start", "after the first Constellation: the first-question stage");
// A second Constellation, from the Project in the navigation (the guide waits on the question stage).
// In-memory prototype data: navigate inside the app, never by reloading.
await openOverview(); await sleep(1800); await dismiss();
await b.ev(`(()=>{const a=document.querySelector('[data-project-overview-tile="constellations"] button, [data-project-overview-tile="constellations"] a');const add=[...document.querySelectorAll("button")].find((x)=>/^Add Constellation/.test(x.innerText.trim()));(add||a)?.click()})()`); await sleep(1500);
await createConstellation("CSV", "Sales");
await openOverview(); await sleep(1800); await dismiss();
b.ok((await substep()) === "question:start", "Overview: start the first chat");
b.ok(/^Select New Chat/i.test((await hint()) || ""), "hint names New chat", await hint());
await shot("overview-start-chat");
await b.click("[data-core-ux-guide-target]"); await sleep(1200);
b.ok(await b.ev(`!!document.querySelector('[data-guide-dialog="create-chat"]')`), "several Constellations: the Create Chat dialog opens");
b.ok((await substep()) === "question:choose", "the dialog is guided as one form", await substep());
b.ok(/Galaxy or one Constellation.*Create Chat/.test((await hint()) || ""), "instruction names the choice and the dialog's own button", await hint());
b.ok(await b.ev(`(()=>{const d=document.querySelector('[data-guide-dialog="create-chat"]').getBoundingClientRect();const c=document.querySelector("[data-core-ux-guide-card]").getBoundingClientRect();return !(c.left<d.right&&d.left<c.right&&c.top<d.bottom&&d.top<c.bottom)})()`), "the card does not cover the dialog");
await shot("create-chat-dialog");
await b.click("#chat-type-constellation"); await sleep(500);
await b.click("#create-chat-constellation"); await sleep(600);
await b.clickText('[role=option], [data-searchable-select-option], li', "Sales"); await sleep(600);
const chosen = await b.ev(`document.querySelector("#create-chat-constellation")?.innerText.replace(/\\s+/g," ").trim().split(" ")[0]`);
await b.clickText('[data-guide-dialog="create-chat"] button', "Create Chat"); await sleep(1800);
b.ok((await substep()) === "question:capsule", "chat opens: what this chat knows", await substep());
b.ok(Boolean(chosen) && (await b.ev(`document.querySelector("[data-luxia-inspector-heading]")?.closest("aside")?.innerText ?? ""`)).includes(chosen), "the Capsule shows the Constellation chosen in the dialog", chosen);
await b.click("[data-core-ux-guide-primary]"); await sleep(700);
b.ok((await substep()) === "question:ask" && !(await b.ev(`!!document.querySelector('[data-core-ux-guide-substep="complete"]')`)), "not complete before a question is sent");
await b.type('textarea[placeholder="Ask something"]', "Which region sold most?");
await b.enter('textarea[placeholder="Ask something"]'); await sleep(2600);
if (EXPERT) {
  b.ok(await b.ev(`!!document.querySelector('[data-core-ux-guide-substep="complete"]')&&!document.querySelector('[data-core-ux-guide-substep="complete"]').closest("[data-core-ux-completion-slot]")`), "R-O: completion floats (not in the conversation)");
  b.ok(await layoutUnchanged('textarea[placeholder="Ask something"], [role="tab"]'), "R-O: the chat layout is identical with the completion on and off");
  b.ok(await cardClearOf('textarea[placeholder="Ask something"]'), "R-O: the completion does not cover the composer");
} else b.ok(await b.ev(`(()=>{const c=document.querySelector('[data-core-ux-guide-substep="complete"]');return !!c&&c.getAttribute("data-placement")==="inline"&&!!c.closest("[data-core-ux-completion-slot]")})()`), "completion inline under the answer");
await shot("complete-inline");
process.exit(b.done() ? 1 : 0);
