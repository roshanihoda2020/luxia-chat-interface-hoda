// P3-N8 · Chat environment (preview variant e): the composer names only the knowledge (the Project is named
// by the switcher, breadcrumb and Capsule); the knowledge picker says exactly what switching does (a new chat
// when the chat has messages; in place when it has none) without extra paragraphs; the active tab has a
// visible ⋯ menu; Rename everywhere opens the one heading editor; the Galaxy tab carries the Galaxy's name;
// closing a tab never deletes.
// Usage: node p3n8.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9832, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n8-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const key = async (k, code, vk, modifiers = 0) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }); await sleep(400); };
const visibleCount = (text) => b.ev(`(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let c = 0, t; while ((t = w.nextNode())) { const el = t.parentElement; if (!el || !el.offsetParent || el.closest("[aria-hidden=true], .sr-only")) continue; c += (t.textContent.match(new RegExp(${JSON.stringify(text)}, "g")) || []).length; } return c; })()`);

// 1 · Composer: knowledge only.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
const ctx = await b.ev(`(() => { const t = document.querySelector("[data-core-ux-context-trigger]"); return t ? { text: t.innerText.replace(/\\s+/g, " ").trim(), label: t.getAttribute("aria-label") } : null; })()`);
b.ok(ctx && !/Project name 01/.test(ctx.text) && /^Constellation: Constellation name 01/.test(ctx.label), "composer: the knowledge control names only the knowledge", ctx);
const projectMentions = await visibleCount("Project name 01");
b.ok(projectMentions <= 4, "the Project's name appears at most 4 times in a chat view (was 6)", projectMentions);
await shot("chat01-composer");

// 2 · Knowledge picker with messages: exact effect, no extra paragraph; Galaxy caption about accessible knowledge.
await b.click("[data-core-ux-context-trigger]"); await sleep(800);
const picker = await b.ev(`document.querySelector("[data-core-ux-context-guidance]")?.closest("[role=dialog]")?.innerText ?? document.querySelector("[data-core-ux-context-guidance]")?.innerText ?? ""`);
b.ok(/Starts a new chat\. History is kept\./.test(picker) && !/Chat name 01/.test(picker.split("\n").slice(0, 3).join(" ")), "picker (chat with messages): one short sentence, without repeating the chat name", picker.slice(0, 200));
b.ok(!/A Constellation answers only from its own data/.test(picker) && /All your knowledge · opens the Galaxy chat|All knowledge you can access in this Project/.test(picker), "picker: no second paragraph; the Galaxy option explains itself", picker.slice(0, 400));
await shot("picker-with-messages");

// 3 · Empty chat (a draft from another knowledge): the knowledge changes in place.
await b.ev(`(() => { const x = [...document.querySelectorAll("[role=dialog] button, [role=dialog] [role=option], [cmdk-item]")].find((e) => /Constellation name 02/.test(e.innerText)); x?.click(); return !!x; })()`); await sleep(1500);
await b.click("[data-core-ux-context-trigger]"); await sleep(800);
const pickerEmpty = await b.ev(`document.querySelector("[data-core-ux-context-guidance]")?.innerText ?? ""`);
b.ok(pickerEmpty === "" && !/new chat/i.test(await b.ev(`document.querySelector("[data-home-ask-context-menu]")?.innerText ?? ""`)), "picker (empty chat): changes in place, so no warning is shown", pickerEmpty);
await key("Escape", "Escape", 27);

// 4 · Active tab: a visible ⋯ opens the tab menu; no Delete in it; Escape returns focus.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
const more = await b.ev(`(() => { const m = document.querySelector("[data-chat-tab][data-active] [data-chat-tab-more]"); if (!m) return null; const r = m.getBoundingClientRect(); return { label: m.getAttribute("aria-label"), visible: r.width >= 24 && getComputedStyle(m).opacity !== "0", others: document.querySelectorAll("[data-chat-tab]:not([data-active]) [data-chat-tab-more]").length }; })()`);
b.ok(more && more.visible && /^Tab options for Chat name 01$/.test(more.label) && more.others === 0, "the active tab (only) has a visible ⋯ Tab options button", more);
await b.click("[data-chat-tab][data-active] [data-chat-tab-more]", { scroll: false }); await sleep(600);
const items = await b.ev(`[...document.querySelectorAll("[data-chat-tab-menu] [role=menuitem]")].map((e) => e.innerText.trim())`);
b.ok(/^Rename,(Pin tab|Unpin tab),Close other tabs,Close tab,Close all tabs$/.test(items.join(",")), "⋯ opens the tab menu: Rename, Pin, Close other tabs, Close tab, Close all tabs (no Delete)", items);
await shot("tab-menu-from-more");
await key("Escape", "Escape", 27);

// 5 · Rename from the tab menu opens the heading editor (the one Rename editor); the name updates everywhere.
await b.click("[data-chat-tab][data-active] [data-chat-tab-more]", { scroll: false }); await sleep(500);
await b.ev(`document.querySelector('[data-chat-tab-menu-item="rename"]')?.click()`); await sleep(700);
const editor = await b.ev(`(() => { const a = document.activeElement; return a && a.tagName === "INPUT" ? { inHeader: !a.closest("[data-chat-tab]"), value: a.value } : null; })()`);
b.ok(editor && editor.inHeader && editor.value === "Chat name 01", "tab menu Rename opens the heading's editor (not a separate tab field)", editor);
await b.ev(`(() => { const a = document.activeElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(a, "Supplier risk review"); a.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(200);
await key("Enter", "Enter", 13); await sleep(800);
const named = await b.ev(`({ h1: document.querySelector("h1")?.innerText, tab: document.querySelector("[data-chat-tab][data-active] [data-chat-tab-name]")?.dataset.chatTabName, sidebar: !!document.querySelector('[data-unified-sidebar] [aria-label^="Supplier risk review, "], [role=navigation][aria-label=Chats] [aria-label^="Supplier risk review"]') })`); // v3.1: in a chat at 1440 the Chats panel beside the rail lists it
b.ok(/Supplier risk review/.test(named.h1) && named.tab === "Supplier risk review" && named.sidebar, "the new name shows in the heading, the tab and the sidebar", named);
await shot("renamed");

// 6 · Galaxy tab: the Galaxy's name and Project in its accessible name and tooltip.
await b.go("/projects/project-01/galaxy" + E, 2800);
const gtab = await b.ev(`(() => { const t = [...document.querySelectorAll("[data-chat-tab] button[aria-label^='Galaxy: ']")][0]; return t ? { label: t.getAttribute("aria-label"), title: t.getAttribute("title") } : null; })()`);
b.ok(gtab && /^Galaxy: Galaxy name \d+, Project name 01$/.test(gtab.label) && /^Galaxy · Galaxy name \d+ · Project name 01$/.test(gtab.title), "the Galaxy tab names the Galaxy and its Project", gtab);

// 7 · Close is never delete: the tab's × only closes; the heading menu holds "Delete chat…".
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
const close = await b.ev(`document.querySelector("[data-chat-tab][data-active] [data-chat-tab-close]")?.getAttribute("title")`);
b.ok(close === "Close tab (the chat is kept)", "the tab's × says it only closes the tab", close);

// 8 · Original mode keeps its own knowledge-menu wording (the preview copy is gated).
await b.go("/projects/project-01/constellations/con1/chats/chat-01?core-ux=original", 3000);
await b.ev(`(() => { const x = [...document.querySelectorAll("[data-luxia-ctx-group] button")].find((e) => /Constellation name 01/.test(e.innerText)); x?.click(); return !!x; })()`); await sleep(900);
const orig = await b.ev(`document.body.innerText`);
b.ok(/Choosing other knowledge starts a new chat\. "Chat name 01" keeps its knowledge and messages\./.test(orig) && !/Switching starts a new chat|changes in place/.test(orig), "Original mode: the knowledge menu keeps its original wording", (orig.match(/(Choosing other knowledge[^\n]*|Switching starts[^\n]*|This chat answers from:)/) || [null])[0]);
await shot("original-knowledge-menu");

// 9 · Create Chat (preview): Galaxy refers to the knowledge this user can access.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
await b.ev(`document.querySelector("[data-chat-tab-bar] button[aria-label^='New'], button[title='New chat']")?.click()`); await sleep(900);
const create = await b.ev(`document.body.innerText`);
b.ok(!/Whole project knowledge/.test(create), "Create Chat (preview): no 'Whole project knowledge'", /All knowledge you can access in this Project/.test(create));
process.exit(b.done() ? 1 : 0);
