// P3-N7 · Rail and phone parity (preview variant e): the collapsed rail (< 1280 px) and the phone drawer show
// the same places in the same order as the full sidebar (Model C). The rail's Project tile names the Project
// (tooltip, accessible name) and opens the same Find a Project finder; switching moves nothing.
// Usage: node p3n7.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9831, outDir: out, user: "user-05", width: 1024, height: 768 });
const shot = (name) => b.shot(`p3n7-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const order = () => b.ev(`[...document.querySelectorAll("${S} button")].filter((e) => e.offsetParent !== null && !e.closest("[data-sidebar-conversation]") && !e.hasAttribute("data-sidebar-new-project") && !/^Actions for/.test(e.getAttribute("aria-label") || "")).map((e) => (e.getAttribute("aria-label") || e.innerText).replace(/ (of|in) Project name \\d+/, "").replace(/^(Current|Last) Project: .*/, "SWITCHER").replace(/^New chat .*/, "New chat").replace(/^More .* pages$/, "More").split(",")[0].trim())`);
const tops = () => b.ev(`[...document.querySelectorAll("${S} button")].filter((e) => e.offsetParent !== null).map((e) => Math.round(e.getBoundingClientRect().top))`);
const EXPECTED = ["New chat", "Find a chat", "Home", "SWITCHER", "Overview", "Galaxy", "Constellations", "Chats", "Dashboards", "More"];

// 1 · Rail at 1024: same places, same order; one current row.
await b.go("/projects/project-01" + E, 2600);
b.ok(await b.ev(`document.querySelector("${S}")?.getAttribute("data-unified-sidebar") === "rail"`), "1024: the rail is shown");
const railOrder = await order();
b.ok(JSON.stringify(railOrder.slice(0, 10)) === JSON.stringify(EXPECTED), "rail: New chat, Find a chat, Home, Project tile, then the Project pages in order", railOrder);
b.ok(railOrder.includes("Recent chats") && railOrder.indexOf("Recent chats") > railOrder.indexOf("More") && railOrder.indexOf("Organization") === railOrder.length - 1, "rail: Recent chats after the pages; Organization last", railOrder);
const tile = await b.ev(`document.querySelector("${S} [data-sidebar-switcher]")?.getAttribute("aria-label")`);
b.ok(/^Current Project: Project name 01, Analyst\. Switch Project$/.test(tile ?? ""), "rail: the Project tile names the Project and role and says it switches", tile);
const railCur = await b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label"))`);
b.ok(railCur.length === 1 && /^Overview, Project name 01$/.test(railCur[0]), "rail: Overview (named with its Project) is the one current row", railCur);
const deco = await b.ev(`getComputedStyle(document.querySelector("${S} [data-selected]")).boxShadow`);
b.ok(deco === "none", "rail: the selected row has no edge accent", deco);
// Tooltip names the Project.
const t = await b.ev(`(() => { const r = document.querySelector("${S} [data-sidebar-switcher]").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: t.x, y: t.y }); await sleep(900);
b.ok(/Project name 01/.test(await b.ev(`document.querySelector("[data-sidebar-tooltip]")?.innerText ?? ""`)), "rail: hovering the tile shows the Project's name");
await shot("rail-project01");

// 2 · The tile opens Find a Project beside the rail; switching moves nothing.
const before = await tops();
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(700);
const pop = await b.ev(`(() => { const p = document.querySelector("[data-find-project-finder]"); return p ? { left: Math.round(p.getBoundingClientRect().left), focus: document.activeElement?.hasAttribute("data-finder-input") } : null; })()`);
b.ok(pop && pop.left >= 76 && pop.focus, "rail: Find a Project opens beside the rail with focus in search", pop);
await shot("rail-find-project");
await b.send("Input.insertText", { text: "Project name 04" }); await sleep(400); await key("Enter", "Enter", 13); await sleep(1500);
b.ok(/^\/projects\/project-04/.test(await b.ev("location.pathname")) && JSON.stringify(await tops()) === JSON.stringify(before), "rail: switching to Project 04 moves no control", { before, after: await tops() });

// 3 · Find a chat from the rail; Recent as a menu ending in All conversations.
await b.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(700);
b.ok(await b.ev(`!!document.querySelector("[data-find-chat-finder]")`), "rail: Find a chat opens the same finder");
await key("Escape", "Escape", 27);
await b.click(`${S} button[aria-label="Recent chats"]`, { scroll: false }); await sleep(700);
const menu = await b.ev(`[...document.querySelectorAll("[data-sidebar-rail-menu-content='Recent chats'] [role=menuitem]")].map((e) => e.innerText.split("\\n")[0])`);
b.ok(menu.length >= 2 && menu.length <= 5 && menu[menu.length - 1] === "All conversations", "rail: Recent chats menu (up to 4) ends with All conversations", menu);
await shot("rail-recent-menu");
await key("Escape", "Escape", 27);

// 4 · In a chat on the rail: Chats is the one current row.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
b.ok(JSON.stringify(await b.ev(`[...document.querySelectorAll("${S} [aria-current=page]")].map((e) => e.getAttribute("aria-label"))`)) === JSON.stringify(["Chats"]), "rail chat: Chats is the one current row");

// 5 · Full sidebar (1440) and phone drawer (390): the same order.
await b.viewport(1440, 900); await b.go("/projects/project-01" + E, 2600);
const fullOrder = await order();
b.ok(JSON.stringify(fullOrder.slice(0, 10)) === JSON.stringify(EXPECTED), "full sidebar: the same order", fullOrder);
await b.viewport(390, 844); await b.go("/projects/project-01" + E, 2600);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: 34, y: 38, button: "left", clickCount: 1 });
await sleep(900);
const phoneOrder = await order();
b.ok(JSON.stringify(phoneOrder.slice(0, 10)) === JSON.stringify(EXPECTED), "phone drawer: the same order", phoneOrder);
await shot("phone-drawer");
process.exit(b.done() ? 1 : 0);
