// P3-N6 · Project selection opens the Overview (preview variant e). Rewritten for the owner decision of 13 Dec 2026,
// which supersedes the former "return to the last place" rule: selecting a Project as a destination always opens
// its Overview, from every entry point (Your Projects, the Projects panel, the quick switch). Work resumes only
// from an explicit chat or resource (Recent chats, Find a chat, the Chats panel, chat tabs, direct links).
// Chat Tabs and unsent drafts are kept; Back/Forward work; the unsaved-Capsule guard still runs first.
// Usage: node p3n6.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9828, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n6-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]", PP = "[role=navigation][aria-label='Projects']", Q = "[data-quick-project-switch]", FIND = "[role=navigation][aria-label='Find a chat']";
const path = () => b.ev("location.pathname");
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
const typeIn = async (sel, text) => { await b.ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); })()`); await b.send("Input.insertText", { text }); await sleep(500); };
const tabs = () => b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName)`);
const home = async () => { await b.click(`${S} button[aria-label="Home"]`, { scroll: false }); await sleep(1300); };
const via = {
  "Your Projects": async (id) => { await home(); await b.click(`${S} [data-sidebar-shortlist-project="${id}"] > button`, { scroll: false }); },
  "Projects panel": async (id) => { await home(); await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(500); await typeIn(`${PP} input[type=search]`, "Project name " + id.slice(-2)); await b.click(`${PP} [data-switcher-row]`, { scroll: false }); },
  "quick switch": async (id) => { await b.go("/projects/project-06" + E, 2400); await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(500); await typeIn(`${Q} [data-finder-input]`, "Project name " + id.slice(-2)); await key("Enter", "Enter", 13); },
};

// 1 · The owner's case: Project 02 left in a chat (with an unsent draft); Home › Your Projects › Project name 02.
await b.go("/projects/project-02/constellations/con6/chats/chat-06" + E, 3000);
await b.type("textarea", "Unsent draft in chat 06"); await sleep(400);
await home();
await b.click(`${S} [data-sidebar-shortlist-project="project-02"] > button`, { scroll: false }); await sleep(1500);
b.ok((await path()) === "/projects/project-02" && /Project name 02/.test(await b.ev(`document.querySelector("h1")?.innerText`)), "owner case: Home › Your Projects › Project name 02 opens the Project 02 Overview (not Chat name 06)", await path());
await shot("owner-case-overview");
// Explicit resume from Find a chat (no reload: prototype drafts live in the session): tab and draft intact.
await b.click(`${S} [data-sidebar-find-chat] > button`, { scroll: false }); await sleep(600);
await typeIn(`${FIND} input[type=search]`, "Chat name 06 Project name 02"); await b.click(`${FIND} [data-find-chat-row]`, { scroll: false }); await sleep(1500);
b.ok(/chats\/chat-06$/.test(await path()), "Find a chat opens the exact chat", await path());
b.ok((await tabs()).includes("Chat name 06"), "Project 02's chat tab is kept", await tabs());
b.ok((await b.ev(`document.querySelector("textarea")?.value`)) === "Unsent draft in chat 06", "the unsent draft is still there");

// 2 · Projects left in different places (chat, Galaxy, Dashboards, Constellations): every entry opens the Overview.
await b.go("/projects/project-03/galaxy" + E, 2800);
await b.go("/projects/project-04/dashboard" + E, 2600);
await b.go("/projects/project-05/constellations" + E, 2600);
for (const [entry, run] of Object.entries(via)) {
  for (const id of ["project-02", "project-03", "project-04", "project-05"]) {
    await run(id); await sleep(1500);
    b.ok((await path()) === `/projects/${id}`, `${entry} → ${id}: the Overview`, await path());
  }
}
await b.go("/projects/project-04/dashboard" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(500); await typeIn(`${Q} [data-finder-input]`, "Project name 04"); await key("Enter", "Enter", 13); await sleep(1400);
b.ok((await path()) === "/projects/project-04", "picking the current Project opens its Overview", await path());

// 3 · No last-place captions.
await b.go("/" + E, 2600);
await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(600);
b.ok(!(await b.ev(`/resumes in/.test(document.body.innerText)`)), "the Projects panel shows no 'resumes in' captions");
await key("Escape", "Escape", 27);
await b.go("/projects/project-01" + E, 2600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
const details = await b.ev(`[...document.querySelectorAll("${Q} [data-finder-item]")].map((e) => e.innerText.split("\\n")[1] || "")`);
b.ok(details.every((d) => !d.includes("·")), "the quick switch shows the role only", details);
await key("Escape", "Escape", 27);

// 4 · Direct links.
await b.go("/projects/project-02/constellations/con6/chats/chat-06" + E, 2800);
b.ok(/chats\/chat-06$/.test(await path()), "a direct chat link opens that chat");
await b.go("/projects/project-02" + E, 2600);
b.ok((await path()) === "/projects/project-02", "a direct Project link opens the Overview");

// 5 · Back and Forward.
await home();
await b.click(`${S} [data-sidebar-shortlist-project="project-02"] > button`, { scroll: false }); await sleep(1400);
await b.ev("history.back()"); await sleep(1300);
b.ok((await path()) === "/", "Back returns to the previous page (Home)", await path());
await b.ev("history.forward()"); await sleep(1300);
b.ok((await path()) === "/projects/project-02", "Forward returns to the Overview", await path());

// 6 · Unsaved Capsule changes: the guard asks before the Project switch.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
await b.click('[aria-label="Expand instruction"]'); await sleep(600);
await b.type("[data-luxia-inspector] textarea", "Unsaved instruction edit"); await sleep(600);
await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(500); await typeIn(`${Q} [data-finder-input]`, "Project name 04"); await key("Enter", "Enter", 13); await sleep(900);
const dialog = await b.ev(`document.querySelector("[role=alertdialog]")?.innerText ?? ""`);
b.ok(/Discard unsaved Constellation changes\?/.test(dialog) && /chat-01$/.test(await path()), "unsaved Capsule changes: the guard asks before the switch", { dialog: dialog.slice(0, 60), path: await path() });
await shot("guard");
await b.ev(`[...document.querySelectorAll("[role=alertdialog] button")].find((e) => e.innerText.trim() === "Keep editing")?.click()`); await sleep(600);
b.ok(/chat-01$/.test(await path()) && (await b.ev(`document.querySelector("[data-luxia-inspector] textarea")?.value`)) === "Unsaved instruction edit", "Keep editing: the page and the edit stay");
process.exit(b.done() ? 1 : 0);
