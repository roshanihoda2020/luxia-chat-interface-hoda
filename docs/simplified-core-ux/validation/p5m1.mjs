// P5-M1 · Sidebar resource management (Simplified Core UX, test dataset, user-05 = Org Admin with mixed Project roles:
// Analyst in project-01, Manager in project-03, Owner in project-05). Every resource row offers a ⋯ menu with only the
// actions this user may take (existing Project-role rules; Org Admin is not Owner); Rename opens one compact dialog
// (Enter saves, Escape cancels) and the new name shows everywhere; Pin / Unpin act at once; Delete uses the existing
// confirmation. Secondary panels offer the existing Select pattern (Select all within the filter, count, hidden
// selections shown, bulk Pin / Unpin / Delete, Cancel). Ask Luxia conversations are managed from the sidebar too.
// Usage: node p5m1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9874, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p5m1-${String(++n).padStart(2, "0")}-${name}`);
const P = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const PROJECTS = "[role=navigation][aria-label=Projects]";
const CHATS = "[role=navigation][aria-label=Chats]";
const esc = () => b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
const openPanel = async (attr, panelSel) => { if (!(await b.ev(`!!document.querySelector("${panelSel}")`))) { await b.ev(`document.querySelector("${S} [${attr}] > button")?.click()`); await sleep(800); } };
const menuOf = async (rowSel) => {
  await b.ev(`(() => { const r = document.querySelector(${JSON.stringify(rowSel)}); r.scrollIntoView({ block: "center" }); r.closest(".group\\\\/prow").querySelector("[data-panel-row-actions]").setAttribute("data-t", "1"); })()`);
  await b.click(`[data-t="1"]`); await sleep(500);
  const items = await b.ev(`[...document.querySelectorAll("[data-panel-row-menu] [data-panel-row-action]")].map((e) => e.getAttribute("data-panel-row-action"))`);
  await b.ev(`document.querySelector("[data-t]")?.removeAttribute("data-t")`);
  return items;
};
const closeMenu = async () => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(300); };
const projectRow = (name) => `${PROJECTS} [data-switcher-row][aria-label^="${name},"], ${PROJECTS} [data-switcher-row][aria-label="${name}"]`;

// 1 · Ask Luxia: start a conversation on Home, then manage it from Recent Activity without going to Home History.
await b.go("/" + P, 2800);
await b.ev(`(() => { const t = document.querySelector("[data-home-ask-composer] textarea"); t.focus(); })()`);
await b.send("Input.insertText", { text: "Sample question for the sidebar" }); await sleep(200);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(2500);
const askKey = await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-activity^='ask:']")][0]?.getAttribute("data-sidebar-activity") ?? null`);
b.ok(Boolean(askKey), "a new Ask Luxia conversation appears in Recent Activity", askKey);
const askMenu = askKey ? await menuOf(`${S} [data-sidebar-activity='${askKey}']`) : [];
b.ok(/^rename,(pin|unpin),delete$/.test(askMenu.join(",")), "Recent Activity ⋯ on an Ask Luxia chat: Rename, Pin, Delete", askMenu);
await shot("ask-menu");
if (askMenu.includes("delete")) {
  await b.clickText(`[data-panel-row-menu] [data-panel-row-action]`, "Delete conversation…"); await sleep(700);
  b.ok(await b.ev(`!!document.activeElement?.closest("[role=alertdialog], [role=dialog]")`), "Delete: focus moves into the existing confirmation");
  await b.ev(`document.querySelector("[data-luxia-delete-confirm]")?.click()`); await sleep(900);
  b.ok(!(await b.ev(`!!document.querySelector("${S} [data-sidebar-activity='${askKey}']")`)), "deleted from Recent Activity at once");
  await openPanel("data-sidebar-chats", CHATS);
  b.ok(!(await b.ev(`!!document.querySelector("${CHATS} [data-find-chat-row='${askKey}']")`)), "… and from the Chats panel");
  await esc(); await sleep(300);
} else { b.ok(false, "Ask Luxia delete reachable from the sidebar"); }
await closeMenu();

// 2 · Project ⋯ menus follow the real Project role (Org Admin is not Owner).
await openPanel("data-sidebar-projects", PROJECTS);
const analyst = await menuOf(projectRow("Project name 01")); await closeMenu();
const manager = await menuOf(projectRow("Project name 03")); await closeMenu();
const owner = await menuOf(projectRow("Project name 05")); await closeMenu();
b.ok(/^(pin|unpin)$/.test(analyst.join(",")), "Analyst: Pin only (no Rename, Archive or Delete)", analyst);
b.ok(/^rename,(pin|unpin),archive$/.test(manager.join(",")), "Project Manager: Rename, Pin, Archive (no Delete)", manager);
b.ok(/^rename,(pin|unpin),archive,delete$/.test(owner.join(",")), "Project Owner: Rename, Pin, Archive, Delete", owner);
await shot("project-menus");

// 3 · Rename: compact dialog, Enter saves, the name updates in the panel; Escape cancels.
await menuOf(projectRow("Project name 03"));
await b.clickText(`[data-panel-row-menu] [data-panel-row-action]`, "Rename…"); await sleep(600);
b.ok(await b.ev(`document.activeElement?.hasAttribute("data-luxia-ai-rename-input") && /Rename Project/.test(document.querySelector("[role=dialog]")?.innerText ?? "")`), "Rename Project: the dialog opens with the name field focused");
await b.ev(`(() => { const i = document.activeElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await b.send("Input.insertText", { text: "Project name 03 renamed" });
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(800);
await openPanel("data-sidebar-projects", PROJECTS);
b.ok(await b.ev(`!!document.querySelector('${PROJECTS} [data-switcher-row][aria-label^="Project name 03 renamed"]')`), "Enter saves: the renamed Project shows in the Projects panel");
await menuOf(projectRow("Project name 05"));
await b.clickText(`[data-panel-row-menu] [data-panel-row-action]`, "Rename…"); await sleep(600);
await b.send("Input.insertText", { text: " x" });
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(600);
await openPanel("data-sidebar-projects", PROJECTS);
b.ok(await b.ev(`!!document.querySelector('${PROJECTS} [data-switcher-row][aria-label^="Project name 05,"]') && !document.querySelector("[role=dialog] [data-luxia-ai-rename-input]")`), "Escape cancels: the name is unchanged");

// 4 · Projects panel: Select is visible at once; Select all within the filter; mixed permissions on Delete.
b.ok(await b.ev(`!!document.querySelector("${PROJECTS} [data-projects-select-start]")`), "Projects panel: Select is beside the search when the panel opens");
await b.click(`${PROJECTS} [data-projects-select-start]`); await sleep(500);
await b.type(`${PROJECTS} input[type=search]`, "Project name 0"); await sleep(500);
await b.ev(`document.querySelector("${PROJECTS} [data-projects-select-all]").click()`); await sleep(300);
const sel = await b.ev(`({ count: document.querySelector("${PROJECTS} [data-projects-selected-count]")?.innerText, label: document.querySelector("${PROJECTS} [data-projects-select-all]")?.getAttribute("aria-label") })`);
b.ok(/^9 selected$/.test(sel.count) && sel.label === "Select all matching Projects", "Select all acts on the 9 matching Projects (scope stated)", sel);
await shot("projects-selected");
await b.ev(`document.querySelector("${PROJECTS} [data-projects-bulk-pin]")?.click()`); await sleep(500);
await b.ev(`(() => { const i = document.querySelector("${PROJECTS} input[type=search]"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Project name 05"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(400);
const hidden = await b.ev(`document.querySelector("${PROJECTS} [data-projects-deselect-all]")?.innerText.trim() ?? ""`);
b.ok(/^8 hidden/.test(hidden), "selections hidden by the search are shown (never acted on silently)", hidden);
// Keep only Project 01 (Analyst) and Project 05 (Owner) selected.
await b.ev(`document.querySelector("${PROJECTS} [data-projects-deselect-all]").click()`); await sleep(300);
await b.ev(`(() => { const i = document.querySelector("${PROJECTS} input[type=search]"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(400);
await b.ev(`document.querySelector('${PROJECTS} [data-projects-select-row="project-01"]').click()`);
await b.ev(`document.querySelector('${PROJECTS} [data-projects-select-row="project-05"]').click()`); await sleep(300);
await b.ev(`document.querySelector("${PROJECTS} [data-projects-delete-selected]").click()`); await sleep(700);
const dlg = await b.ev(`document.querySelector("[role=alertdialog], [role=dialog]")?.innerText ?? ""`);
b.ok(/Delete 1 Project\?/.test(dlg) && /Project name 05/.test(dlg) && /1 selected Project stays/.test(dlg), "bulk Delete: one confirmation naming only the Project this user owns; the other stays", dlg.slice(0, 300));
await shot("projects-delete-confirm");
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(900);
const afterDel = await b.ev(`({ gone: !document.querySelector('${PROJECTS} [data-projects-select-row="project-05"]'), kept: document.querySelector('${PROJECTS} [data-projects-select-row="project-01"]')?.hasAttribute("data-selected") })`);
b.ok(afterDel.gone && afterDel.kept, "the owned Project is deleted; the one this user may not delete stays selected", afterDel);
await b.click(`${PROJECTS} [data-projects-select-cancel]`); await sleep(300);
b.ok(await b.ev(`!document.querySelector("${PROJECTS} [data-projects-selection]") && !!document.querySelector("${PROJECTS} [data-projects-select-start]")`), "Cancel returns to normal browsing");
await esc(); await sleep(300);

// 5 · Global Chats: Select, filter, Select all matches, bulk Pin then Unpin, bulk Delete with one confirmation.
await openPanel("data-sidebar-chats", CHATS);
b.ok(await b.ev(`!!document.querySelector("${CHATS} [data-allchats-select-start]")`), "Chats panel: Select is beside the search");
await b.click(`${CHATS} [data-allchats-select-start]`); await sleep(400);
await b.type(`${CHATS} input[type=search]`, "Chat name 1"); await sleep(500);
await b.ev(`document.querySelector("${CHATS} [data-allchats-select-all]").click()`); await sleep(300);
const chatSel = await b.ev(`document.querySelector("${CHATS} [data-allchats-selected-count]")?.innerText`);
b.ok(/^\d+ selected$/.test(chatSel), "chats: Select all matching", chatSel);
await b.ev(`document.querySelector("${CHATS} [data-allchats-bulk-pin]")?.click()`); await sleep(500);
b.ok(await b.ev(`!!document.querySelector("${CHATS} [data-allchats-bulk-unpin]") && !document.querySelector("${CHATS} [data-allchats-bulk-pin]")`), "bulk Pin applies at once (Unpin offered next, no confirmation)");
await b.ev(`document.querySelector("${CHATS} [data-allchats-bulk-unpin]")?.click()`); await sleep(500);
await shot("chats-selected");
await b.ev(`document.querySelector("${CHATS} [data-allchats-delete-selected]").click()`); await sleep(700);
const cdlg = await b.ev(`document.querySelector("[role=alertdialog], [role=dialog]")?.innerText ?? ""`);
b.ok(/Delete \d+ conversations?\?/.test(cdlg), "bulk Delete: one confirmation for the selection", cdlg.slice(0, 120));
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(900);
b.ok(await b.ev(`![...document.querySelectorAll("${CHATS} [data-allchats-select-row]")].length || !document.querySelector("${CHATS} [data-allchats-selection]")`), "after deleting, the panel returns to browsing");
await esc(); await sleep(300);

// 6 · Project Chats keeps its existing Select; it gains Pin / Unpin. The Galaxy is never selectable.
await b.go("/projects/project-06/constellations/con17/chats/chat-14" + P, 3000);
await b.ev(`document.querySelector("${S} [data-sidebar-section='chats'] button, ${S} [data-sidebar-page='chats'] button")?.click()`); await sleep(800);
if (!(await b.ev(`!!document.querySelector("${CHATS} [data-chats-select-start]")`))) await b.ev(`[...document.querySelectorAll("${S} button")].find((x) => /^Chats/.test(x.getAttribute("aria-label") || ""))?.click()`), await sleep(800);
await b.click(`${CHATS} [data-chats-select-start]`); await sleep(400);
await b.ev(`document.querySelector("${CHATS} [data-chats-select-all]").click()`); await sleep(300);
b.ok(await b.ev(`!!document.querySelector("${CHATS} [data-chats-bulk-pin], ${CHATS} [data-chats-bulk-unpin]") && !!document.querySelector('${CHATS} [data-chats-select-row][data-ineligible]')`), "Project Chats: bulk Pin / Unpin; the Galaxy row stays unselectable");
await shot("project-chats-selected");
await esc(); await sleep(300);

// 7 · Phone: the ⋯ trigger is visible without hover and at least 44 px; Select is reachable.
await b.viewport(390, 844);
await b.send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "none" }, { name: "pointer", value: "coarse" }] });
await b.go("/" + P, 2600);
await b.click('button[aria-label="Open navigation"]'); await sleep(900);
const phone = await b.ev(`(() => { const t = [...document.querySelectorAll("[data-panel-row-actions]")].find((e) => e.getClientRects().length && e.closest("[data-unified-drawer], nav[data-unified-sidebar]")); if (!t) return null; const r = t.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), opacity: getComputedStyle(t).opacity }; })()`);
b.ok(Boolean(phone) && (phone.w >= 44 && phone.h >= 44 && phone.opacity === "1"), "phone: ⋯ is visible without hover with a 44 px target", phone);
await shot("phone");

process.exit(b.done() ? 1 : 0);
