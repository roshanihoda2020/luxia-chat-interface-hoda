// P2-M2 · Sidebar behaviour and Find a Project (preview variant e). The Project list keeps one order
// while the user moves between listed Projects (the current one opens in place), the current row stays
// in view, Find a Project opens over the page and reaches every Project with a count, keyboard and
// Recently opened, expansion is remembered per user and Project, and the current Project's latest chats
// sit under its Chats row with exactly one current row in the sidebar.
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

// 1 · Home: a fixed number of Project rows and Find a Project with the full count.
await b.go("/" + E, 2500);
const homeOrder = await projectRows();
b.ok(homeOrder.length === 4, "Home: 4 Project rows", homeOrder);
const findLabel = await b.ev(`document.querySelector("${S} [data-sidebar-find-project] button")?.innerText.trim()`);
b.ok(/^Find a Project\s+\d+$/.test(findLabel), "Home: Find a Project shows the total count", findLabel);
await shot("home");

// 2 · Opening a listed Project: same rows, same order; the Project opens in place on its Overview.
const [pA, pB] = homeOrder;
await openProjectRow(pB);
let order = await projectRows();
b.ok(JSON.stringify(order) === JSON.stringify(homeOrder) && (await current()) === pB, "open a listed Project: the list keeps its order, the Project opens in place", { homeOrder, order });
b.ok(/Project name/.test(await h1()), "open a listed Project: its Overview is shown", await h1());
await shot("project-in-place");

// 3 · A → B → A several times: no row moves.
let stable = true;
for (let i = 0; i < 3; i++) {
  await openProjectRow(pA); if (JSON.stringify(await projectRows()) !== JSON.stringify(homeOrder)) stable = false;
  await openProjectRow(pB); if (JSON.stringify(await projectRows()) !== JSON.stringify(homeOrder)) stable = false;
}
b.ok(stable, "switching between listed Projects never reorders the list");

// 4 · 1280×720: the current Project row is in view after switching.
await b.viewport(1280, 720); await sleep(600);
await openProjectRow(pA);
const inView = await b.ev(`(() => { const r = document.querySelector("${S} [data-sidebar-active-project]")?.getBoundingClientRect(); return r ? r.top >= 0 && r.bottom <= innerHeight : false; })()`);
b.ok(inView, "1280×720: the current Project row is visible after switching");
await shot("1280x720-current-in-view");
await b.viewport(1440, 900); await sleep(600);

// 5–8 · Find a Project is the shared finder (P3-N3): opens beside the sidebar without moving the page,
// complete with a count, keyboard selection; a Project from outside the rows is inserted (until P3-N5).
const PF = "[data-find-project-finder]";
const finderOpen = async () => { await b.click(`${S} [data-sidebar-find-project] button`, { scroll: false }); await sleep(700); };
const finderType = async (text) => { await b.ev(`(() => { const i = document.querySelector("${PF} [data-finder-input]"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150); await b.send("Input.insertText", { text }); await sleep(450); };
const keyPress = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const mainLeft = () => b.ev(`document.querySelector("h1")?.getBoundingClientRect().left ?? null`);
const before = await mainLeft();
await finderOpen();
b.ok(before !== null && before === (await mainLeft()), "Find: the page does not move");
const panel = await b.ev(`(() => { const p = document.querySelector("${PF}"); if (!p) return null; return { groups: [...p.querySelectorAll("[cmdk-group-heading]")].map((g) => g.textContent.trim()), rows: p.querySelectorAll("[data-finder-item]").length, focusSearch: document.activeElement?.hasAttribute("data-finder-input"), role: p.getAttribute("role"), title: p.querySelector("h2")?.innerText }; })()`);
const total = Number(/(\d+)$/.exec(findLabel)?.[1] ?? 0);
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
order = await projectRows();
const found = await current();
b.ok(order.length === 4 && order[0] === found && !homeOrder.includes(found), "Find: the opened Project is inserted at the top; 4 rows remain", { order, found });
const afterInsert = order;
await openProjectRow(afterInsert[2]);
b.ok(JSON.stringify(await projectRows()) === JSON.stringify(afterInsert), "after inserting: moving between listed Projects keeps the order");
await shot("find-inserted");
await finderOpen();
await keyPress("Escape", "Escape", 27);
b.ok(!(await b.ev(`!!document.querySelector("${PF}")`)) && /Find a Project/.test((await focusInfo()).text), "Find: Escape closes and returns focus", await focusInfo());
await finderOpen();
const pathBeforeOutside = await b.ev("location.pathname");
await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 1100, y: 500, button: "left", clickCount: 1 });
await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 1100, y: 500, button: "left", clickCount: 1 }); await sleep(900);
b.ok(!(await b.ev(`!!document.querySelector("${PF}")`)), "Find: a press outside closes the finder");
b.ok((await b.ev("location.pathname")) === pathBeforeOutside, "Find: the outside press does not activate what is underneath", { pathBeforeOutside, after: await b.ev("location.pathname") });

// 9 · Expansion per Project and per user; survives a reload.
await openProjectRow(pA);
await b.click(`${S} [data-sidebar-active-project] [data-sidebar-disclosure]`); await sleep(400);
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-active-project] [data-sidebar-disclosure]").getAttribute("aria-expanded") === "false"`), "collapse: the current Project's pages are hidden");
b.ok(await b.ev(`Object.keys(localStorage).some((k) => k.includes(":user-05:project-open:${pA}"))`), "collapse: remembered for this user and this Project");
await openProjectRow(pB);
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-active-project] [data-sidebar-disclosure]").getAttribute("aria-expanded") === "true"`), "another Project keeps its own (expanded) state");
await openProjectRow(pA);
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-active-project] [data-sidebar-disclosure]").getAttribute("aria-expanded") === "false"`), "back to the collapsed Project: still collapsed");
await b.go(`/projects/${pA}` + E, 2500);
b.ok(await b.ev(`document.querySelector("${S} [data-sidebar-active-project] [data-sidebar-disclosure]")?.getAttribute("aria-expanded") === "false"`), "reload: the collapsed state is kept");
await b.click(`${S} [data-sidebar-active-project] [data-sidebar-disclosure]`); await sleep(400);
b.ok(/Project name/.test(await h1()) && (await current()) === pA, "expanding does not navigate or change the current Project");

// 10 · Latest chats under the current Project's Chats row; exactly one current row.
await b.go("/" + E, 2500);
await b.click('[aria-label^="Chat name 01, "]'); await sleep(1400);
const nested = await b.ev(`(() => { const g = document.querySelector("${S} [data-sidebar-project-chats]"); return g ? { hidden: g.hidden, rows: g.querySelectorAll("[data-sidebar-project-chat]").length, current: g.querySelector("[aria-current=page]")?.getAttribute("aria-label") } : null; })()`);
b.ok(nested && !nested.hidden && nested.rows >= 1 && nested.rows <= 4, "chat: up to 4 latest chats show under the Project's Chats row", nested);
b.ok(/Chat name 01, latest chat in Project name 01/.test(nested?.current ?? ""), "chat: the open chat is the current row under Chats", nested);
b.ok(!(await b.ev(`!!document.querySelector('${S} [aria-label="Chat name 01, in Project name 01"]')`)), "chat: a chat listed under the open Project is not repeated in Recent");
const cur = await currentRows();
b.ok(cur.length === 1, "exactly one current row in the sidebar", cur);
b.ok(await b.ev(`/Chats, all \\d+ in Project name 01/.test(document.querySelector("${S} [data-sidebar-section=chats] button")?.getAttribute("aria-label") ?? "")`), "the Chats row is the way to all chats (with its count)");
await shot("chat-latest-chats");
// 10a · Clicking a latest chat does not move the rows under the pointer (order applied after leaving the sidebar).
const nestedOrder = () => b.ev(`[...document.querySelectorAll("${S} [data-sidebar-project-chat]")].map((r) => r.getAttribute("data-sidebar-project-chat"))`);
const beforeClick = await nestedOrder();
await b.click(`${S} [data-sidebar-project-chat="${beforeClick[beforeClick.length - 1]}"] button`); await sleep(1300);
b.ok(JSON.stringify(await nestedOrder()) === JSON.stringify(beforeClick), "latest chats: clicking a row does not reorder the list under the pointer", { beforeClick, after: await nestedOrder() });
b.ok(await b.ev(`(() => { const f = document.querySelector("${S} [data-sidebar-find-project]"); const p = document.querySelector("${S} [data-guide-project-id]"); return !!f && !!p && (f.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; })()`), "Find a Project comes first in the Projects group (always in view)");

// 10b · The Galaxy page marks the Project's Galaxy row (one rule for every Project page).
await b.go("/projects/project-01/galaxy" + E, 2500);
const gcur = await currentRows();
b.ok(gcur.length === 1 && await b.ev(`!!document.querySelector("${S} [data-sidebar-section=galaxy] [aria-current=page]")`), "Galaxy page: the Project's Galaxy row is the one current row", gcur);
// 10c · Section search buttons appear only on hover or focus (no clutter at rest).
b.ok(await b.ev(`[...document.querySelectorAll("${S} [data-sidebar-browse]")].every((x) => getComputedStyle(x).opacity === "0")`), "section search buttons are hidden at rest");

// 10d · Back/Forward never inserts a Project into the 4 rows.
{
  await b.go("/" + E, 2500);
  const home = await projectRows();
  await finderOpen(); await finderType("Project name 41"); await keyPress("Enter", "Enter", 13); await sleep(1300);
  const withFound = await projectRows();
  await b.ev("history.back()"); await sleep(1500);
  await b.ev("history.forward()"); await sleep(1500);
  b.ok(JSON.stringify(await projectRows()) === JSON.stringify(withFound) && withFound[0] !== home[0], "Back/Forward does not change the Project rows", { home, withFound, after: await projectRows() });
}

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
