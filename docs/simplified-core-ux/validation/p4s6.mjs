// P4-S6 · Preservation (preview variant e): every contextual sidebar entry point (Search, the Chats panel, the
// Projects panel from the Project identity, Home) opens chats through the existing path, so the Project-scoped
// Chat Tabs, unsent drafts, the unsaved-Capsule guard, New chat and the Home Continue tile behave exactly as
// before. The sidebar adds no tab, deletes nothing and moves no draft.
// Usage: node p4s6.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9857, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4s6-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const CF = "[role=navigation][aria-label='Search']", CH = "[role=navigation][aria-label='Chats']";
const path = () => b.ev("location.pathname");
const tabs = () => b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName)`);
const active = () => b.ev(`document.querySelector("[data-chat-tab][data-active] [data-chat-tab-name]")?.dataset.chatTabName ?? null`);
const dialogText = () => b.ev(`document.querySelector("[role=alertdialog]")?.innerText ?? ""`);
const keepEditing = () => b.ev(`[...document.querySelectorAll("[role=alertdialog] button")].find((e) => e.innerText.trim() === "Keep editing")?.click()`);
const findChat = async (q) => { if (!(await b.ev(`!!document.querySelector("${CF}")`))) { await b.click(`${S} [data-sidebar-search]`, { scroll: false }); await sleep(600); } await b.ev(`(() => { const i = document.querySelector("${CF} input[type=search]"); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text: q }); await sleep(450); };

// 1 · Tabs: opening chats from the Chats panel and Search adds their tabs (existing rule); nothing else.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3000);
const t0 = await tabs();
await b.type(`${CH} input[type=search]`, "Chat name 02"); await sleep(400);
await b.click(`${CH} [data-luxia-chat-row]`, { scroll: false }); await sleep(1400);
const t1 = await tabs();
b.ok(/chat-02$/.test(await path()) && t1.includes("Chat name 02") && t1.length === t0.length + (t0.includes("Chat name 02") ? 0 : 1) && (await active()) === "Chat name 02", "Chats panel: the chat opens as its tab (one tab added at most)", { t0, t1 });
await findChat("Chat name 03 Project name 01");
await b.click(`${CF} [data-find-chat-row]`, { scroll: false }); await sleep(1400);
const t2 = await tabs();
b.ok(/chat-03$/.test(await path()) && t2.includes("Chat name 03") && t1.every((t) => t2.includes(t)) && (await active()) === "Chat name 03", "Search: the chat opens as its tab; existing tabs stay", { t1, t2 });
await shot("tabs");

// 2 · Drafts stay with their own chat across sidebar navigation.
await b.type("textarea", "Draft kept in chat 03"); await sleep(500);
await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].find((t) => t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName === "Chat name 02")?.querySelector("button")?.click()`); await sleep(1200);
b.ok((await b.ev(`document.querySelector("textarea")?.value`)) !== "Draft kept in chat 03", "another chat does not carry the draft");
// Home through the sidebar (no reload: prototype drafts live in the session).
await b.click(`${S} button[aria-label="Home"]`, { scroll: false }); await sleep(1500);
await findChat("Chat name 03 Project name 01");
const draftRow = await b.ev(`document.querySelector("${CF} [data-find-chat-row='chat:chat-03']")?.innerText.replace(/\\n/g, " | ") ?? null`);
b.ok(draftRow !== null && /Draft/.test(draftRow), "Search marks the unsent draft", draftRow);
await b.click(`${CF} [data-find-chat-row]`, { scroll: false }); await sleep(1500);
b.ok((await b.ev(`document.querySelector("textarea")?.value`)) === "Draft kept in chat 03", "returning to the chat restores its draft");

// 3 · The unsaved-Capsule guard runs before every sidebar entry point (Search, Chats panel, Projects panel, Home).
const dirty = async () => { await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3000); await b.click('[aria-label="Expand instruction"]'); await sleep(600); await b.type("[data-luxia-inspector] textarea", "Unsaved edit"); await sleep(500); };
for (const [label, act] of [
  ["Search", async () => { await findChat("Chat name 04 Project name 01"); await b.click(`${CF} [data-find-chat-row]`, { scroll: false }); }],
  ["Chats panel", async () => { await b.ev(`[...document.querySelectorAll("${CH} [data-luxia-chat-row]")].find((r) => /^Chat name 02/.test(r.innerText))?.click()`); }],
  ["Projects panel", async () => { await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600); await b.send("Input.insertText", { text: "Project name 04" }); await sleep(400); for (const [k, vk] of [["ArrowDown", 40], ["Enter", 13]]) { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: vk }); await sleep(300); } }],
  ["Home", async () => { await b.click(`${S} button[aria-label="Home"]`, { scroll: false }); }],
]) {
  await dirty();
  const before = await path();
  await act(); await sleep(1000);
  b.ok(/Discard unsaved Constellation changes\?/.test(await dialogText()) && (await path()) === before, `guard: ${label} asks first and nothing has moved`, { d: (await dialogText()).slice(0, 50), path: await path() });
  await keepEditing(); await sleep(500);
  b.ok((await b.ev(`document.querySelector("[data-luxia-inspector] textarea")?.value`)) === "Unsaved edit", `guard: ${label} + Keep editing keeps the edit`);
}

// 4 · New chat: inside a Project it stays in the Project (existing flow); on Home it is Ask Luxia.
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-guide=sidebar-new-chat] button, ${S} [data-guide=sidebar-new-chat]`, { scroll: false }); await sleep(1500);
b.ok(/^\/projects\/project-01/.test(await path()) || (await b.ev(`!!document.querySelector("[role=dialog]")`)), "New chat in a Project uses the existing Project flow", await path());
await b.go("/" + E, 2600);
await b.click(`${S} [data-guide=sidebar-new-chat] button, ${S} [data-guide=sidebar-new-chat]`, { scroll: false }); await sleep(1200);
b.ok((await path()) === "/" && (await b.ev(`!!document.activeElement?.closest("[data-home-ask-composer]")`)), "New chat on Home focuses Ask Luxia");

// 5 · Home's approved Continue / Ask Luxia history region is still rendered (the sidebar does not replace it).
const cont = await b.ev(`({ region: !!document.querySelector("[data-home-continue]"), title: document.getElementById("home-continue-title")?.textContent.trim() ?? null })`);
b.ok(cont.region && Boolean(cont.title), "Home: the Continue / history region is present", cont);
await shot("home");

// 6 · Closing a tab never deletes: the chat can still be found (Search).
await b.go("/projects/project-01/constellations/con1/chats/chat-02" + E, 3000);
await b.ev(`[...document.querySelectorAll("[data-chat-tab]")].find((t) => t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName === "Chat name 02")?.querySelector("[data-chat-tab-close]")?.click()`); await sleep(1000);
await findChat("Chat name 02 Project name 01");
b.ok(await b.ev(`[...document.querySelectorAll("${CF} [data-find-chat-row]")].some((r) => /^Chat name 02\\n/.test(r.innerText))`), "a closed tab's chat still exists (Search)");
process.exit(b.done() ? 1 : 0);
