// P5-M2 · Constellations and Dashboards panels: the shared ⋯ menu and Select pattern with the existing rules
// (test dataset, user-05: Analyst in project-01, Project Manager in project-03). Constellations: Delete for Owner /
// Manager only. Dashboards: Rename / Delete for Owner / Manager or the Dashboard's creator. One confirmation; the
// deleted items leave the panel; Analysts see no destructive action.
// Usage: node p5m2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9875, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p5m2-${String(++n).padStart(2, "0")}-${name}`);
const P = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const CON = "[role=navigation][aria-label=Constellations]";
const DASH = "[role=navigation][aria-label=Dashboards]";
const openPanel = async (section, sel) => { if (!(await b.ev(`!!document.querySelector("${sel}")`))) { await b.ev(`document.querySelector("${S} [data-sidebar-section='${section}'] [data-sidebar-panel-toggle]")?.click()`); await sleep(900); } };
const menuCount = (sel) => b.ev(`document.querySelectorAll("${sel} [data-panel-row-actions]").length`);

// 1 · Analyst (project-01): no Select and no Delete on Constellations.
await b.go("/projects/project-01" + P, 2800);
await openPanel("constellations", CON);
b.ok(await b.ev(`!!document.querySelector("${CON}")`), "Constellations panel opens");
b.ok(!(await b.ev(`!!document.querySelector("${CON} [data-constellations-select-start]")`)) && (await menuCount(CON)) === 0, "Analyst: no Select and no ⋯ Delete on Constellations");
await shot("analyst-constellations");

// 2 · Project Manager (project-03): Constellations Select → Select all → Delete with one confirmation.
await b.go("/projects/project-03" + P, 2800);
await openPanel("constellations", CON);
const before = await b.ev(`document.querySelectorAll("${CON} a, ${CON} button[aria-current], ${CON} .group\\\\/prow").length`);
b.ok(await b.ev(`!!document.querySelector("${CON} [data-constellations-select-start]")`) && (await menuCount(CON)) > 0, "Manager: Select and ⋯ on Constellations", before);
await b.click(`${CON} [data-constellations-select-start]`); await sleep(400);
await b.ev(`document.querySelector("${CON} [data-constellations-select-all]").click()`); await sleep(300);
const conCount = await b.ev(`document.querySelector("${CON} [data-constellations-selected-count]")?.innerText`);
b.ok(/^2 selected$/.test(conCount), "Select all: both Constellations of Project 03", conCount);
await shot("constellations-selected");
await b.ev(`document.querySelector("${CON} [data-constellations-delete-selected]").click()`); await sleep(700);
const conDlg = await b.ev(`document.querySelector("[role=alertdialog], [role=dialog]")?.innerText ?? ""`);
b.ok(/Delete 2 Constellations\?/.test(conDlg) && /Constellation name 09/.test(conDlg), "one confirmation names the Constellations", conDlg.slice(0, 200));
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(1000);
await openPanel("constellations", CON);
b.ok(!(await b.ev(`/Constellation name 09|Constellation name 10/.test(document.querySelector("${CON}")?.innerText ?? "")`)), "deleted Constellations leave the panel");
await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400);

// 3 · Dashboards (project-03, Manager): ⋯ Rename / Delete; rename updates the panel.
await openPanel("dashboard", DASH);
b.ok(await b.ev(`!!document.querySelector("${DASH}")`), "Dashboards panel opens");
await b.ev(`(() => { const t = document.querySelector("${DASH} [data-panel-row-actions]"); t.setAttribute("data-t", "1"); })()`);
await b.click(`[data-t="1"]`); await sleep(500);
const dItems = await b.ev(`[...document.querySelectorAll("[data-panel-row-menu] [data-panel-row-action]")].map((e) => e.getAttribute("data-panel-row-action"))`);
b.ok(dItems.join(",") === "rename,delete", "Manager: Dashboard ⋯ offers Rename and Delete", dItems);
await b.clickText(`[data-panel-row-menu] [data-panel-row-action]`, "Rename…"); await sleep(600);
await b.ev(`(() => { const i = document.activeElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await b.send("Input.insertText", { text: "Dashboard renamed" });
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(900);
await openPanel("dashboard", DASH);
b.ok(await b.ev(`/Dashboard renamed/.test(document.querySelector("${DASH}")?.innerText ?? "")`), "Rename Dashboard: the new name shows in the panel");
await b.click(`${DASH} [data-dashboards-select-start]`); await sleep(400);
await b.ev(`document.querySelector("${DASH} [data-dashboards-select-all]").click()`); await sleep(300);
const dCount = await b.ev(`document.querySelector("${DASH} [data-dashboards-selected-count]")?.innerText`);
b.ok(/^\d+ selected$/.test(dCount), "Dashboards: Select all", dCount);
await shot("dashboards-selected");
await b.ev(`document.querySelector("${DASH} [data-dashboards-delete-selected]").click()`); await sleep(700);
b.ok(/Delete \d+ Dashboards?\?/.test(await b.ev(`document.querySelector("[role=alertdialog], [role=dialog]")?.innerText ?? ""`)), "Dashboards: one confirmation");
await b.ev(`document.querySelector("[data-luxia-delete-confirm]").click()`); await sleep(1000);
await openPanel("dashboard", DASH);
b.ok(!(await b.ev(`/Dashboard renamed/.test(document.querySelector("${DASH}")?.innerText ?? "")`)), "deleted Dashboards leave the panel");

process.exit(b.done() ? 1 : 0);
