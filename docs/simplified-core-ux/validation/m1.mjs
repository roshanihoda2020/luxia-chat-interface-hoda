import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9433, outDir: out });
const TA = `textarea[placeholder="Ask something"]`;
const trig = () => b.ev(`document.querySelector("[data-core-ux-context-trigger]")?.innerText.replace(/\\s+/g," ").trim()`);
const draft = () => b.ev(`document.querySelector('${TA}')?.value`);
await b.go("/projects/project-05/chats?core-ux=preview");
await b.clickText("button:not([data-core-ux-workspace-nav] button)", "Chat name 13"); await sleep(1500);
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-context-trigger]")`), "unified control shown");
b.ok(!(await b.ev(`!!document.querySelector("[data-luxia-ctx-project]")`)), "old project selector gone");
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-capsule-identity]")`), "capsule identity read-only");
b.ok(await b.ev(`!document.querySelector("button[data-luxia-inspector-knowledge]")`), "no capsule switcher");
b.ok(await b.ev(`!!document.querySelector("[data-luxia-inspector-project-name]")`), "capsule project identity kept");
const before = await trig(); console.log("trigger:", before);
await b.shot("m1-chat-preview");
await b.type(TA, "draft A");
await b.click("[data-core-ux-context-trigger]"); await sleep(600);
b.ok(await b.ev(`document.querySelector("[data-home-ask-context-menu]")?.dataset.step`) === "knowledge", "opens at knowledge step");
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-context-guidance]")`), "guidance text");
await b.shot("m1-picker-knowledge");
const msgCount = await b.ev(`document.querySelectorAll("[data-luxia-ctx-knowledge-option]").length`);
console.log("options", msgCount);
await b.click(`[data-luxia-ctx-knowledge-option]:not([data-selected])`); await sleep(1200);
const after = await trig(); console.log("after same-project change:", after);
b.ok(after !== before, "knowledge changed", after);
b.ok((await draft()) === "draft A", "draft moved with knowledge change (same Project)", await draft());
// another Project
const refinedPicker = (process.env.UX || "e") !== "b";
if (refinedPicker) {
  // Phase 2 (D16): in a chat the picker changes knowledge only; another Project is opened from the sidebar,
  // and an unsent draft stays with its own chat.
  await b.type(TA, "draft B");
  await b.click("[data-core-ux-context-trigger]"); await sleep(500);
  b.ok(!(await b.ev(`!!document.querySelector("[data-home-ask-picker-back]")`)), "in-chat picker: no Change Project step (D16)");
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
  // v3.1: in a chat at 1440 the sidebar is the rail with the Chats panel (original default layout), so the
  // other Project's chat is opened from the sidebar's Find a chat panel (Recent rows are in the expanded sidebar).
  await b.click('[data-unified-sidebar] [data-sidebar-find-chat]'); await sleep(600);
  await b.ev(`(() => { const i = document.querySelector('[role=navigation][aria-label="Find a chat"] input[type=search]'); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: "Chat name 01 Project name 01" }); await sleep(450);
  await b.ev(`document.querySelector('[role=navigation][aria-label="Find a chat"] [data-find-chat-row]')?.click()`); await sleep(1500);
  // P3-N8: the composer names only the knowledge; the Project is named by the switcher (its accessible name on the rail).
  const sw = await b.ev(`(() => { const e = document.querySelector("[data-unified-sidebar] [data-sidebar-switcher]"); return e ? (e.innerText.trim() || e.getAttribute("aria-label") || "") : ""; })()`);
  b.ok(/Project name 01/.test(sw) && (await draft()) !== "draft B", "switched to Project 01 from the sidebar; the draft is not carried", { switcher: sw, ctx: await trig(), draft: await draft() });
  await b.ev("history.back()"); await sleep(1500);
  b.ok((await draft()) === "draft B", "draft B still in its original Project chat", await draft());
} else {
await b.type(TA, "draft B");
await b.click("[data-core-ux-context-trigger]"); await sleep(500);
await b.click("[data-home-ask-picker-back]"); await sleep(400);
await b.shot("m1-picker-projects");
await b.click(`[data-home-ask-context-option="project-01"]`); await sleep(500);
await b.click(`[data-luxia-ctx-knowledge-option]`); await sleep(1500);
const other = await trig(); console.log("after other project:", other);
b.ok(/Project name 01/.test(other || ""), "switched to Project 01", other);
b.ok((await draft()) !== "draft B", "draft not carried to other Project", await draft());
// back to Project 05, same knowledge as the "after" chat
await b.click("[data-core-ux-context-trigger]"); await sleep(500);
await b.click("[data-home-ask-picker-back]"); await sleep(400);
await b.click(`[data-home-ask-context-option="project-05"]`); await sleep(500);
const label = after.split("/")[1].trim().replace(/ (PDF|CSV|DB)$/, "");
await b.clickText("[data-luxia-ctx-knowledge-option]", label); await sleep(1500);
console.log("returned:", await trig(), "draft:", await draft());
b.ok((await draft()) === "draft B", "draft B still in its original Project chat", await draft());
}
// original mode
await b.go("/projects/project-05/chats?core-ux=original");
await b.clickText("button:not([data-core-ux-workspace-nav] button)", "Chat name 13"); await sleep(1500);
b.ok(await b.ev(`!!document.querySelector("[data-luxia-ctx-project]") || !!document.querySelector("[data-luxia-ctx-knowledge]")`), "original selectors back");
b.ok(await b.ev(`!!document.querySelector("button[data-luxia-inspector-knowledge]")`), "original capsule switcher back");
b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-banner]")`)), "no banner in original");
await b.shot("m1-chat-original");
// Home
await b.go("/?core-ux=preview");
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-home-context]")`), "home context pill");
await b.click("[data-home-ask-plus]"); await sleep(400);
b.ok(!(await b.ev(`!!document.querySelector('[data-home-ask-plus-item="ask-project"]')`)), "no Ask Project in +");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
await b.click("[data-core-ux-home-context]"); await sleep(600);
b.ok(await b.ev(`!!document.querySelector('[data-home-ask-context-option="general"]')`), "Luxia help option");
await b.shot("m1-home-picker");
await b.click(`[data-home-ask-context-option="project-05"]`); await sleep(500);
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-context-guidance]")`), "home guidance");
await b.click(`[data-luxia-ctx-knowledge-option]`); await sleep(900);
b.ok(await b.ev(`!!document.querySelector("[data-home-ask-context-indicator]")`), "home context chosen");
await b.shot("m1-home-context");
await b.click("[data-home-ask-context-change]"); await sleep(500);
await b.click("[data-home-ask-picker-back]"); await sleep(400);
await b.click(`[data-home-ask-context-option="general"]`); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[data-core-ux-home-context]") && !document.querySelector("[data-home-ask-context-indicator]")`), "back to Luxia help");
await b.go("/?core-ux=original");
await b.click("[data-home-ask-plus]"); await sleep(400);
b.ok(await b.ev(`!!document.querySelector('[data-home-ask-plus-item="ask-project"]')`), "original keeps Ask Project");
b.ok(!(await b.ev(`!!document.querySelector("[data-core-ux-home-context]")`)), "original no pill");
process.exit(b.done());
