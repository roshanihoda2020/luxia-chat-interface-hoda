// P3-N4 · All conversations is complete within the accessible data (preview variant e): conversations never
// opened (e.g. Chat name 11 in Project 04) are listed and searchable, and open at their own Project route.
// Find a chat and All conversations agree. The Home "Continue" tile keeps its recent subset.
// Inaccessible chats (Projects without membership) are never listed.
// Usage: node p3n4.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9824, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n4-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
// The All conversations page container: the nearest ancestor holding both the heading and the search field.
const PAGE = `(() => { let e = document.querySelector('input[placeholder="Search conversations"]'); while (e && !e.querySelector("h1")) e = e.parentElement; return e; })()`;
const count = () => b.ev(`Number((document.body.innerText.match(/(\\d+) results?/) || [])[1] ?? -1)`);
const search = async (text) => { await b.type('input[placeholder="Search conversations"]', text); await sleep(600); };

await b.go("/" + E, 2600);
const continueTitles = await b.ev(`document.querySelectorAll("[data-home-continue] [data-continue-item], [data-home-continue-item]").length`);
await b.click(`${S} [data-sidebar-all-chats]`, { scroll: false }); await sleep(1500);
const all = await count();
b.ok(/All conversations/.test(await b.ev(`document.querySelector("h1")?.innerText`)) && all > 9, "All conversations lists more than the recent work (complete)", all);
await shot("all-conversations");
await search("Chat name 11");
b.ok((await count()) === 1, "a never-opened chat in another Project is listed and found", await count());
await shot("search-chat-11");
const mainText = await b.ev(`${PAGE}?.innerText ?? ""`);
b.ok(/Chat name 11[\s\S]*Project name 04/.test(mainText), "the result names its Project", mainText.slice(0, 300));
await b.ev(`(() => { const x = [...${PAGE}.querySelectorAll("button")].find((e) => e.innerText.trim() === "Continue"); x?.click(); return !!x; })()`); await sleep(1600);
b.ok(/^\/projects\/project-04\/.*chat/.test(await b.ev("location.pathname")), "Continue opens it at its own Project route", await b.ev("location.pathname"));

// Find a chat and All conversations agree on Project chats.
await b.go("/" + E, 2600);
await b.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(600);
// v3.1: Find a chat is a Secondary Sidebar panel.
const CF = "[role=navigation][aria-label='Find a chat']";
await b.ev(`document.querySelector("${CF} input[type=search]")?.focus()`); await b.send("Input.insertText", { text: "Chat name" }); await sleep(500);
const finderChats = await b.ev(`document.querySelectorAll("${CF} [data-find-chat-row]").length`);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
await b.click(`${S} [data-sidebar-all-chats]`, { scroll: false }); await sleep(1500);
await search("Chat name");
const pageChats = await count();
b.ok(finderChats > 9 && finderChats === pageChats, "Find a chat and All conversations list the same Project chats", { finderChats, pageChats });

// Access: a Project the user is not a member of contributes nothing (user-04 has 5 Projects).
const b4 = await openBrowser({ port: 9826, outDir: out, user: "user-04", width: 1440, height: 900 });
await b4.go("/" + E, 2600);
const projects4 = true;
await b4.click(`${S} [data-sidebar-all-chats]`, { scroll: false }); await sleep(1500);
const names4 = await b4.ev(`[...new Set((${PAGE}?.innerText.match(/Project name \\d+/g) || []))]`);
await b4.click(`${S} [data-sidebar-find-chat] button`, { scroll: false }); await sleep(600);
const finderProjects4 = await b4.ev(`[...new Set([...document.querySelectorAll("${CF} [data-find-chat-row]")].flatMap((e) => (e.innerText.split("\\n")[1] || "").split(" · ")).filter((t) => /^Project name/.test(t)))]`);
await b4.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(300);
await b4.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(600);
const member4 = await b4.ev(`[...document.querySelectorAll("[role=navigation][aria-label='Projects'] [data-switcher-row]")].map((e) => e.innerText.split("\\n")[0])`);
b.ok(projects4 && names4.length > 0 && names4.every((p) => member4.includes(p)) && finderProjects4.length > 0 && finderProjects4.every((p) => member4.includes(p)), "user-04: every listed conversation belongs to a Project they are a member of", { names4, finderProjects4, member4 });
b4.done();

// Home Continue tile unchanged (recent subset).
await b.go("/" + E, 2600);
const continueAfter = await b.ev(`document.querySelectorAll("[data-home-continue] [data-continue-item], [data-home-continue-item]").length`);
b.ok(continueAfter === continueTitles, "Home Continue keeps its recent subset", { continueTitles, continueAfter });
process.exit(b.done() ? 1 : 0);
