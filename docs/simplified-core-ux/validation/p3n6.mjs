// P3-N6 · Return to the last place (preview variant e): switching to a Project restores the last valid page or
// conversation used there (with its tabs and unsent draft); the Overview on a first visit or when the previous
// place is no longer valid or accessible. Remembered per user across a reload. The unsaved-Capsule guard runs first.
// Usage: node p3n6.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9828, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p3n6-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const PF = "[data-quick-project-switch]";
const path = () => b.ev("location.pathname");
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(400); };
// v3.1: inside a Project the PROJECT header opens the quick switch; on global pages (Home) the Projects panel
// (All Projects ›) is the way to another Project. Both resume where the user left off.
const switchTo = async (name) => {
  if (await b.ev(`!!document.querySelector("${S} [data-sidebar-switcher]")`)) {
    await b.click(`${S} [data-sidebar-switcher]`, { scroll: false }); await sleep(600);
    await b.ev(`document.querySelector("${PF} [data-finder-input]")?.focus()`); await b.send("Input.insertText", { text: name }); await sleep(400);
  } else {
    await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(600);
    await b.ev(`document.querySelector("[role=navigation][aria-label='Projects'] input[type=search]")?.focus()`); await b.send("Input.insertText", { text: name }); await sleep(400);
    await key("ArrowDown", "ArrowDown", 40);
  }
  await key("Enter", "Enter", 13); await sleep(1500);
};
const tabs = () => b.ev(`[...document.querySelectorAll("[data-chat-tab]")].map((t) => t.querySelector("[data-chat-tab-name]")?.dataset.chatTabName)`);

// 1 · A chat with an unsent draft in Project 01; Project 04 first visit → Overview.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
await b.type("textarea", "Unsent draft about supplier risk"); await sleep(400);
const tabsA = await tabs();
await shot("p01-chat-draft");
await switchTo("Project name 04");
b.ok((await path()) === "/projects/project-04", "first visit to Project 04: its Overview", await path());
await b.click(`${S} [data-sidebar-section=constellations] button`, { scroll: false }); await sleep(1300);
b.ok(/^\/projects\/project-04\/constellations/.test(await path()), "Project 04: Constellations page opened", await path());

// 2 · Back to Project 01: the chat, its tabs and the draft return.
await switchTo("Project name 01");
b.ok(/chats\/chat-01$/.test(await path()), "back to Project 01: the last chat opens", await path());
b.ok((await b.ev(`document.querySelector("textarea")?.value`)) === "Unsent draft about supplier risk", "the unsent draft is still there");
b.ok(JSON.stringify(await tabs()) === JSON.stringify(tabsA), "the Project's tabs are restored", { before: tabsA, after: await tabs() });
await shot("p01-restored");
const toasts = await b.ev(`document.querySelectorAll("[data-sonner-toast]").length`);
b.ok(toasts === 0, "no routine notification on a switch", toasts);

// 3 · Back to Project 04: the Constellations page returns; and after a reload too.
await switchTo("Project name 04");
b.ok(/^\/projects\/project-04\/constellations/.test(await path()), "back to Project 04: the last page (Constellations) opens", await path());
await b.go("/" + E, 2600);
await switchTo("Project name 01");
b.ok(/chats\/chat-01$/.test(await path()), "after a reload: the last place is still remembered", await path());

// 4 · No longer valid: a remembered chat that is not in that Project, or no longer exists → Overview.
const placesKey = "luxia-sidebar-unified:v1:user-05:project-places";
await b.ev(`(() => { const k = ${JSON.stringify(placesKey)}; const v = JSON.parse(localStorage.getItem(k) || "{}"); v["project-06"] = { kind: "chat", chatId: "chat-01" }; v["project-07"] = { kind: "chat", chatId: "chat-does-not-exist" }; v["project-12"] = { kind: "section", section: "not-a-page" }; localStorage.setItem(k, JSON.stringify(v)); })()`);
await b.go("/" + E, 2600);
await switchTo("Project name 06");
b.ok((await path()) === "/projects/project-06", "a remembered chat from another Project is ignored: Overview", await path());
await switchTo("Project name 07");
b.ok((await path()) === "/projects/project-07", "a remembered chat that no longer exists: Overview", await path());
await switchTo("Project name 12");
b.ok((await path()) === "/projects/project-12", "an unknown remembered page: Overview", await path());

// 5 · Unsaved Capsule changes: the guard runs before restoring; Keep editing stays.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 2800);
await b.click('[aria-label="Expand instruction"]'); await sleep(600);
await b.type("[data-luxia-inspector] textarea", "Unsaved instruction edit"); await sleep(600);
await switchTo("Project name 04");
const dialog = await b.ev(`document.querySelector("[role=alertdialog]")?.innerText ?? ""`);
b.ok(/Discard unsaved Constellation changes\?/.test(dialog) && /chat-01$/.test(await path()), "unsaved Capsule changes: the guard asks before the switch", { dialog: dialog.slice(0, 60), path: await path() });
await shot("guard");
await b.ev(`[...document.querySelectorAll("[role=alertdialog] button")].find((e) => e.innerText.trim() === "Keep editing")?.click()`); await sleep(600);
b.ok(/chat-01$/.test(await path()) && (await b.ev(`document.querySelector("[data-luxia-inspector] textarea")?.value`)) === "Unsaved instruction edit", "Keep editing: the page and the edit stay");
process.exit(b.done() ? 1 : 0);
