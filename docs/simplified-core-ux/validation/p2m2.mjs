// P2-M2 · Find a Project (preview variant e), updated for P3-N5 (Model C). The Phase 2 Project list (4 rows,
// insertion at the top, per-Project expansion, latest chats under Chats) is retired; its stability
// guarantees are now checked by p3n5.mjs. Kept here: Find a Project through the switcher reaches every
// Project with a count and keyboard, closes without side effects, remembers Recently opened across a
// reload, marks one current row, and is a full-height sheet on phones.
// Usage: node p2m2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9813, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m2-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const projectRows = () => b.ev(`[...document.querySelectorAll("${S} [data-guide-project-id]")].map((e) => e.getAttribute("data-guide-project-id"))`);
const current = () => b.ev(`document.querySelector("${S} [data-sidebar-active-project]")?.closest("[data-guide-project-id]")?.getAttribute("data-guide-project-id") ?? null`);
const h1 = () => b.ev(`document.querySelector("h1")?.innerText ?? ""`);
const openProjectRow = async (id) => { await b.click(`${S} [data-guide-project-id="${id}"] button`); await sleep(1300); };
const currentRows = () => b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label") || e.innerText.trim())`);
const focusInfo = () => b.ev(`(() => { const a = document.activeElement; return { body: !a || a === document.body, tag: a?.tagName, text: (a?.innerText || "").slice(0, 40) }; })()`);

// 1 · Home: the switcher opens Find a Project and states how many Projects there are.
await b.go("/" + E, 2500);
const homeOrder = await projectRows();
b.ok(homeOrder.length === 0, "Home: no Project list in the sidebar (Model C)", homeOrder);
const findLabel = await b.ev(`document.querySelector("${S} [data-sidebar-switcher]")?.innerText.replace(/\\s+/g, " ").trim()`);
b.ok(/^Choose a Project \d+ Projects Switch$/.test(findLabel ?? ""), "Home (first visit): the switcher says Choose a Project with the total count", findLabel);
await shot("home");

// 5–8 · Find a Project is the shared finder (P3-N3), opened from the switcher (P3-N5): beside the sidebar
// without moving the page, complete with a count, keyboard selection, Escape and outside press.
const PF = "[data-find-project-finder]";
const finderOpen = async () => { await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700); };
const finderType = async (text) => { await b.ev(`(() => { const i = document.querySelector("${PF} [data-finder-input]"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150); await b.send("Input.insertText", { text }); await sleep(450); };
const keyPress = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const mainLeft = () => b.ev(`document.querySelector("h1")?.getBoundingClientRect().left ?? null`);
const before = await mainLeft();
await finderOpen();
b.ok(before !== null && before === (await mainLeft()), "Find: the page does not move");
const panel = await b.ev(`(() => { const p = document.querySelector("${PF}"); if (!p) return null; return { groups: [...p.querySelectorAll("[cmdk-group-heading]")].map((g) => g.textContent.trim()), rows: p.querySelectorAll("[data-finder-item]").length, focusSearch: document.activeElement?.hasAttribute("data-finder-input"), role: p.getAttribute("role"), title: p.querySelector("h2")?.innerText }; })()`);
const total = Number(/(\d+) Projects/.exec(findLabel ?? "")?.[1] ?? 0);
b.ok(panel && panel.groups.includes(`All Projects (${total})`), "Find: All Projects (N)", panel?.groups);
b.ok(panel && panel.rows >= total, "Find: every Project is listed (no silent cap)", { rows: panel?.rows, total });
b.ok(panel?.focusSearch, "Find: focus starts in the search field");
b.ok(panel?.role === "dialog" && panel?.title === "Find a Project", "Find: a named dialog for assistive technology");
await shot("find-open");
await finderType("Project");
const search = await b.ev(`({ status: document.querySelector("${PF} [data-finder-status]")?.innerText, rows: document.querySelectorAll("${PF} [data-finder-item]").length })`);
b.ok(search.rows > 12 && search.status === `${search.rows} Projects match`, "Find: all matches with a count line (no 12-result cap)", search);
await finderType("zzzz-no-match");
b.ok(/0 Projects match/.test(await b.ev(`document.querySelector("${PF} [data-finder-status]")?.innerText`)) && /No matching Projects/.test(await b.ev(`document.querySelector("${PF}").innerText`)), "Find: no match is stated");
await shot("find-empty");
await finderType("Project name 3");
await keyPress("ArrowDown", "ArrowDown", 40);
const target = await b.ev(`document.querySelector("${PF} [data-finder-item][data-selected=true]")?.innerText.split("\\n")[0].trim()`);
b.ok(Boolean(target), "Find: ↓ moves the selection through the results", target);
await keyPress("Enter", "Enter", 13); await sleep(1100);
b.ok((await h1()).includes(target) && !(await b.ev(`!!document.querySelector("${PF}")`)), "Find: Enter opens the Project and closes the finder", { target, h1: await h1() });
const f = await focusInfo();
b.ok(!f.body, "Find: focus is not left on <body> after opening", f);
await finderOpen();
await keyPress("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${PF}")`)) && /Switch/.test((await focusInfo()).text), "Find: Escape closes and returns focus to the switcher", await focusInfo());
await finderOpen();
const pathBeforeOutside = await b.ev("location.pathname");
await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 1100, y: 500, button: "left", clickCount: 1 });
await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 1100, y: 500, button: "left", clickCount: 1 }); await sleep(900);
b.ok(!(await b.ev(`!!document.querySelector("${PF}")`)), "Find: a press outside closes the finder");
b.ok((await b.ev("location.pathname")) === pathBeforeOutside, "Find: the outside press does not activate what is underneath", { pathBeforeOutside, after: await b.ev("location.pathname") });

// 10b · The Galaxy page marks the Project's Galaxy row (one rule for every Project page).
await b.go("/projects/project-01/galaxy" + E, 2500);
const gcur = await currentRows();
b.ok(gcur.length === 1 && await b.ev(`!!document.querySelector("${S} [data-sidebar-section=galaxy] [aria-current=page]")`), "Galaxy page: the Project's Galaxy row is the one current row", gcur);
// 10c · P3-N5: no section search buttons at all (Find a chat and each page's own search replace them).
b.ok(await b.ev(`document.querySelectorAll("${S} [data-sidebar-browse]").length === 0`), "no section search buttons in the sidebar");

// 10d · Back/Forward: the switcher follows the page; no Project rows appear.
await b.go("/" + E, 2500);
await finderOpen(); await finderType("Project name 41"); await keyPress("Enter", "Enter", 13); await sleep(1300);
await b.ev("history.back()"); await sleep(1500);
await b.ev("history.forward()"); await sleep(1500);
b.ok((await projectRows()).length === 0 && /Project name 41/.test(await b.ev(`document.querySelector("${S} [data-sidebar-switcher]")?.innerText ?? ""`)), "Back/Forward: the switcher names the page's Project; no rows inserted");

// 11 · Recently opened (Find) follows the visit order across a reload.
await b.go("/" + E, 2500);
await finderOpen();
const firstRecent = await b.ev(`(() => { const g = [...document.querySelectorAll("${PF} [cmdk-group]")].find((x) => /Recently opened/.test(x.querySelector("[cmdk-group-heading]")?.textContent || "")); return g?.querySelector("[data-finder-item]")?.innerText.split("\\n")[0].trim() ?? null; })()`);
await keyPress("Escape", "Escape", 27);
b.ok(/Project name 41/.test(firstRecent ?? ""), "Recently opened: the last visited Project is first (persisted)", firstRecent);

// 12 · Phone drawer: Find is a full-screen sheet with the same groups.
await b.viewport(390, 844); await sleep(800);
await b.go("/" + E, 2500);
await b.click("[data-luxia-nav-opener]"); await sleep(700);
await b.click(`${S} [data-sidebar-find-project] button`); await sleep(700);
const sheet = await b.ev(`(() => { const p = document.querySelector("${PF}"); if (!p) return null; const r = p.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), groups: [...p.querySelectorAll("[cmdk-group-heading]")].map((g) => g.textContent.trim()) }; })()`);
b.ok(sheet && sheet.groups.length >= 1 && sheet.w === 390 && sheet.h === 844, "phone: Find a Project is a full-height sheet with the same groups", sheet);
await shot("phone-find");

process.exit(b.done() ? 1 : 0);
