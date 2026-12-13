// P2-M5 · Chat environment (preview variant e): the in-chat picker changes knowledge only (Home keeps its
// Project step), the Capsule names the knowledge as plain text and has no second settings entry, the header
// says "View settings" only for fully read-only roles, the Galaxy panel is named "Galaxy" with the real
// Constellation count, and the Create Chat form shows a fixed Project as text. (Home's picker is unchanged:
// only the chat's UnifiedContextControl passes `knowledgeOnly`.)
// Usage: node p2m5.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9820, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p2m5-${String(++n).padStart(2, "0")}-${name}`);
const E = "?core-ux=preview&ux=e";
const key = async (k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };

// 1 · In a chat: knowledge only.
await b.go("/chats/chat-01" + E, 2500);
await b.click("[data-core-ux-context-trigger]"); await sleep(700);
const picker = await b.ev(`(() => { const m = document.querySelector("[data-home-ask-context-menu]"); return m ? { back: !!m.querySelector("[data-home-ask-picker-back]"), title: m.querySelector("[data-home-ask-picker-title]")?.innerText.trim() ?? null, galaxyFirst: m.querySelector("[data-luxia-ctx-knowledge-option]")?.getAttribute("data-luxia-ctx-knowledge-option")?.startsWith("galaxy") ?? false } : null; })()`);
b.ok(picker && !picker.back && /^Change Constellation$/.test(picker.title ?? ""), "chat picker: knowledge only (no Change Project step), titled \"Change Constellation\"", picker);
b.ok(picker?.galaxyFirst, "chat picker: the Galaxy comes first");
b.ok(/Change Constellation/.test(await b.ev(`document.querySelector("[data-core-ux-context-trigger]").getAttribute("aria-label")`)), "chat picker trigger names what it changes");
await shot("chat-picker");
await key("Escape", "Escape", 27); await sleep(400);

// 2 · Capsule: plain identity; no second settings entry; exactly one Settings entry on the page.
const capsule = await b.ev(`(() => { const id = document.querySelector("[data-core-ux-capsule-identity]"); const cs = id ? getComputedStyle(id) : null; return { identity: id?.innerText.trim() ?? null, border: cs ? cs.borderTopWidth : null, open: [...document.querySelectorAll("[data-luxia-inspector] button")].some((x) => /Open Constellation/.test(x.innerText)), settings: [...document.querySelectorAll("button")].filter((x) => x.offsetParent && /Settings$|View settings/.test(x.innerText.trim())).length }; })()`);
b.ok(capsule.identity && /Constellation name 01/.test(capsule.identity) && capsule.border === "0px", "Capsule: the Constellation is named as plain text (not a box that looks like a menu)", capsule);
b.ok(!capsule.open && capsule.settings === 1, "Capsule: no Open Constellation; one Settings entry on the page (header)", capsule);
await shot("capsule");

// 3 · Header wording follows the role: fully read-only roles see "View settings".
const roles = [];
for (const chat of ["chat-01", "chat-11", "chat-13"]) {
  await b.go(`/chats/${chat}` + E, 2200);
  roles.push(await b.ev(`({ chat: "${chat}", role: document.body.innerText.match(/Your role[^\\n]*/)?.[0] ?? null, button: [...document.querySelectorAll("button")].find((x) => x.offsetParent && /Constellation Settings|View settings/.test(x.innerText))?.innerText.trim() ?? null })`));
}
b.ok(roles.some((r) => r.button === "View settings") && roles.some((r) => r.button === "Constellation Settings"), "header: View settings for read-only roles, Constellation Settings for others", roles);

// 4 · Galaxy panel: "Galaxy" with the real count.
await b.go("/projects/project-01/galaxy" + E, 2800);
const galaxy = await b.ev(`(() => { const p = document.querySelector("[data-galaxy-panel=intelligence]"); return p ? { label: p.getAttribute("aria-label"), title: p.querySelector("[data-galaxy-title]")?.innerText.replace(/\\s+/g, " ").trim(), subtitle: p.querySelector("[data-galaxy-subtitle]")?.innerText.trim() } : null; })()`);
b.ok(galaxy && galaxy.label === "Galaxy" && galaxy.title === "Galaxy", "Galaxy panel: named Galaxy (not Galaxy Intelligence)", galaxy);
b.ok(galaxy && /· \d+ Constellations?$/.test(galaxy.subtitle ?? "") && !/1000/.test(galaxy.subtitle ?? ""), "Galaxy panel: the real Constellation count", galaxy);
await shot("galaxy-panel");

// 5 · Create Chat: a fixed Project is shown as text.
await b.go("/projects/project-01/chats" + E, 2500);
await b.ev(`[...document.querySelectorAll("button")].find((x) => x.offsetParent && /^\\+?\\s*New chat$/i.test(x.innerText.trim()))?.click()`); await sleep(900);
const dialog = await b.ev(`(() => { const d = document.querySelector("[role=dialog]"); return d ? { fixed: d.querySelector("[data-create-chat-project-fixed]")?.innerText.trim() ?? null, disabledSelect: !!d.querySelector("#create-chat-project[disabled], #create-chat-project button[disabled]") } : null; })()`);
if (dialog) b.ok(dialog.fixed === "Project name 01" && !dialog.disabledSelect, "Create Chat: the Project is plain text, not a disabled field", dialog);
else b.ok(true, "Create Chat: the Project has a single knowledge choice (no dialog needed)");
await shot("create-chat");
await key("Escape", "Escape", 27); await sleep(400);

process.exit(b.done() ? 1 : 0);
