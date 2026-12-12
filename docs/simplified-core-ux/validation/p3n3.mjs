// P3-N3 · Shared finders (preview variant e): Find a Project and Find a chat use one light, anchored,
// modal surface with a title, a scope line, complete results with a count, keyboard selection, and
// dismissal that never activates the page. Find a chat reaches conversations never opened before and
// can be scoped to the current Project. Phone: a full-height sheet.
// Usage: node p3n3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9823, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n3-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PF = "[data-find-project-finder]", CF = "[data-find-chat-finder]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(350); };
const typeIn = async (sel, text) => { await b.ev(`document.querySelector(${JSON.stringify(sel)})?.focus()`); await b.send("Input.insertText", { text }); await sleep(450); };
const info = (sel) => b.ev(`(() => { const p = document.querySelector(${JSON.stringify(sel)}); if (!p) return null; return {
  role: p.getAttribute("role"), title: p.querySelector("h2")?.innerText, scope: p.querySelector("[data-finder-scope-line]")?.innerText,
  groups: [...p.querySelectorAll("[cmdk-group-heading]")].map((g) => g.textContent.trim()), items: p.querySelectorAll("[data-finder-item]").length,
  status: p.querySelector("[data-finder-status]")?.innerText ?? null, focusInInput: document.activeElement?.hasAttribute("data-finder-input"),
  left: Math.round(p.getBoundingClientRect().left), bg: getComputedStyle(p).backgroundColor }; })()`);
const press = async (x, y) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) { await b.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); await sleep(60); } await sleep(900); };

// 1 · Labelled entry points.
await b.go("/" + E, 2600);
const labels = await b.ev(`({ chat: document.querySelector("${S} [data-sidebar-find-chat] button")?.innerText.trim(), project: document.querySelector("${S} [data-sidebar-find-project] button")?.innerText.replace(/\\s+/g, " ").trim() })`);
b.ok(labels.chat === "Find a chat", "Find a chat is a labelled sidebar row", labels);
b.ok(/Choose a Project 48 Projects Switch|Switch$/.test(labels.project ?? ""), "the Project switcher (Find a Project) is labelled and reads as a control", labels);

// 2 · Find a Project: complete, grouped, light, focus in the search field.
await b.click(`${S} [data-sidebar-find-project] button`, { scroll: false }); await sleep(700);
let p = await info(PF);
b.ok(p && p.role === "dialog" && p.title === "Find a Project" && p.scope === "48 Projects you're a member of", "Find a Project: a titled dialog with its scope", p);
b.ok(p && p.groups.includes("All Projects (48)") && p.items >= 48, "Find a Project: every accessible Project is listed", p);
b.ok(p && p.focusInInput && p.bg === "rgb(255, 255, 255)" && p.left >= 282, "Find a Project: light surface beside the sidebar, focus in search", p);
await shot("find-project-open");
await typeIn(`${PF} [data-finder-input]`, "Project name 3");
p = await info(PF);
b.ok(p && p.status === `${p.items} Projects match` && p.items >= 10, "Find a Project: every match with a count line", p);
await typeIn(`${PF} [data-finder-input]`, "zzzz");
b.ok(/No matching Projects/.test(await b.ev(`document.querySelector("${PF}")?.innerText`)), "Find a Project: no match is stated");
await b.ev(`(() => { const i = document.querySelector("${PF} [data-finder-input]"); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(300);
await typeIn(`${PF} [data-finder-input]`, "Project name 23");
await key("Enter", "Enter", 13); await sleep(1300);
b.ok(/^\/projects\/project-23/.test(await b.ev("location.pathname")) && !(await info(PF)), "Find a Project: Enter opens the match and closes the finder", await b.ev("location.pathname"));
b.ok(await b.ev(`document.activeElement && document.activeElement !== document.body`), "Find a Project: focus is not left on <body>");

// 3 · Dismissal: Escape returns focus to the trigger; an outside press never reaches the page.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-project] button`, { scroll: false }); await sleep(600);
await key("Escape", "Escape", 27);
b.ok(!(await info(PF)) && (await b.ev(`document.activeElement?.closest("[data-sidebar-find-project]") !== null`)), "Escape closes and returns focus to Find a Project");
const linkUnder = await b.ev(`/Chat name 01/.test(document.elementFromPoint(1000, 380)?.closest("li,a,button,[role=button]")?.innerText || "")`);
for (const [label, sel, row] of [["Find a Project", PF, "[data-sidebar-find-project]"], ["Find a chat", CF, "[data-sidebar-find-chat]"]]) {
  await b.click(`${S} ${row} button`, { scroll: false }); await sleep(600);
  await press(1000, 380);
  b.ok(linkUnder && !(await info(sel)) && (await b.ev("location.pathname")) === "/projects/project-01", `${label}: an outside press on a Chat link only closes the finder`, await b.ev("location.pathname"));
}
await press(1000, 380);
b.ok(/chat-01/.test(await b.ev("location.pathname")), "after closing, the next press on the link works", await b.ev("location.pathname"));

// 4 · Find a chat: complete (never-opened chats), scoped, Ask Luxia included, opens at the Project route.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(700);
let c = await info(CF);
b.ok(c && c.title === "Find a chat" && c.scope === "Every conversation you can open" && c.groups[0] === "Recent" && c.focusInInput, "Find a chat: titled, scoped, recent first, focus in search", c);
b.ok(await b.ev(`document.querySelector("${CF} [data-finder-scope=all]")?.getAttribute("aria-checked") === "true" && /Project name 01/.test(document.querySelector("${CF} [data-finder-scope=project]")?.innerText || "")`), "Find a chat: scope All Projects by default; This Project available");
await shot("find-chat-open");
await typeIn(`${CF} [data-finder-input]`, "Chat name 11");
c = await info(CF);
const first = await b.ev(`document.querySelector("${CF} [data-finder-item]")?.innerText.replace(/\\n/g, " | ")`);
b.ok(c && c.items >= 1 && /Chat name 11 \| Project name 04/.test(first ?? ""), "Find a chat: a never-opened chat in another Project is found", { c, first });
await shot("find-chat-other-project");
await key("Enter", "Enter", 13); await sleep(1500);
b.ok(/^\/projects\/project-04\/.*chat/.test(await b.ev("location.pathname")), "Find a chat: opens at its own Project route", await b.ev("location.pathname"));
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(600);
await b.ev(`document.querySelector("${CF} [data-finder-scope=project]")?.click()`); await sleep(400);
const scoped = await b.ev(`[...document.querySelectorAll("${CF} [data-finder-item]")].map((e) => e.innerText)`);
b.ok(scoped.length > 0 && scoped.every((t) => /Project name 01/.test(t)) && /in Project name 01/.test((await info(CF)).scope), "Find a chat: This Project shows only this Project's conversations", scoped);
await b.ev(`document.querySelector("${CF} [data-finder-scope=all]")?.click()`); await sleep(300);
await typeIn(`${CF} [data-finder-input]`, "zzzz-none");
b.ok(/No matching conversations/.test(await b.ev(`document.querySelector("${CF}")?.innerText`)), "Find a chat: no match is stated");
await b.ev(`document.querySelector("${CF} [data-finder-footer]")?.click()`); await sleep(1400);
b.ok(/All conversations/.test(await b.ev(`document.querySelector("h1")?.innerText`)) && !(await info(CF)), "Find a chat: footer opens All conversations");

// 5 · Phone: full-height sheet inside the drawer flow; choosing closes the drawer.
await b.viewport(390, 844); await b.go("/" + E, 2600);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: 34, y: 38, button: "left", clickCount: 1 });
await sleep(900);
await b.ev(`document.querySelector("${S} [data-sidebar-find-chat] button")?.click()`); await sleep(800);
const sheet = await b.ev(`(() => { const p = document.querySelector("${CF}"); if (!p) return null; const r = p.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), back: !!p.querySelector("button[aria-label=Back]") }; })()`);
b.ok(sheet && sheet.w === 390 && sheet.h === 844 && sheet.back, "phone: Find a chat is a full-height sheet with Back", sheet);
await shot("phone-find-chat-sheet");
await typeIn(`${CF} [data-finder-input]`, "Chat name 06");
await key("Enter", "Enter", 13); await sleep(1500);
const drawerOpen = await b.ev(`(document.querySelector("${S}")?.getBoundingClientRect().left ?? -1) >= 0`);
b.ok(/chat/.test(await b.ev("location.pathname")) && !(await info(CF)) && !drawerOpen, "phone: choosing opens the chat and closes the sheet and the drawer", await b.ev("location.pathname"));
await shot("phone-chat-opened");
process.exit(b.done() ? 1 : 0);
