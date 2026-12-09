// Reuse journeys (Tools Concept Demo): chat-shortcut tiles (identity, name, purpose, source, Start
// chat only), customer wording without "Agent", face-free illustration, Constellation Add to Home from
// Constellation Settings and from Constellation chat, real storage untouched.
// Usage: node demo-reuse.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/reuse";
const b = await openBrowser({ port: 9803, outDir: OUT });
const before = await (async () => { await b.go("/"); return b.realKeys(); })();
const noAgentWord = (text) => !/\bAgents?\b/.test(text || "");

await b.go("/?tools-demo=concept", 4000);
const tiles = await b.ev(`[...document.querySelectorAll("[data-agent-tile]")].map(e=>({key:e.getAttribute("data-agent-key"),text:e.innerText,chips:!!e.querySelector('[aria-label="Tools"]'),art:!!e.querySelector("[data-config-art],[data-config-mark]")}))`);
b.ok(tiles.length >= 3, "shortcut tiles on concept Home", tiles.length);
b.ok(tiles.every((t) => !t.chips), "tiles carry no Tool chips");
b.ok(tiles.every((t) => noAgentWord(t.text)), "tiles never say Agent", tiles.map((t) => t.text).join(" | "));
b.ok(tiles.every((t) => /Start chat/.test(t.text) || /No access|Archived|Deleted/.test(t.text)), "tiles offer Start chat");
b.ok(tiles.every((t) => t.art), "tiles use the face-free family");
b.ok(!(await b.ev(`!!document.querySelector("[data-agent-art]")`)), "legacy character art absent");
const collection = await b.ev(`document.querySelector("[data-agents-collection]")?.innerText`);
b.ok(collection && noAgentWord(collection), "collection wording", collection);
await b.shot("01-home-shortcuts", true);

b.ok(await b.click('[data-agents-collection] [aria-label^="Chat shortcuts"]'), "View all");
await sleep(500);
const manager = await b.ev(`document.querySelector("[data-agents-manager]")?.closest("[role=dialog]")?.innerText`);
b.ok(manager && /Your saved configurations/.test(manager) && noAgentWord(manager), "manager wording", manager?.slice(0, 300));
await b.shot("02-shortcuts-manager");
b.ok(await b.click("[data-agents-manager-new]"), "New configuration"); await sleep(500);
const editor = await b.ev(`document.querySelector("#agent-name")?.closest("[role=dialog]")?.innerText`);
b.ok(editor && /New configuration/.test(editor) && !/Illustration|Accent/.test(editor) && noAgentWord(editor), "editor: no art pickers, no Agent", editor?.slice(0, 300));
b.ok(/never saved/i.test(editor || ""), "editor says what is not saved");
await b.shot("03-configuration-editor");
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(300);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(300);

// Constellation Settings → Add to Home. Setup: remove the seeded con16 shortcut from the concept layout.
await b.ev(`(()=>{const k="luxia-home-layout:v1:tools-concept:user-05";const l=JSON.parse(localStorage.getItem(k));l.tiles=l.tiles.filter(t=>!["constellation:con15","constellation:con16"].includes(t.target?.entityId));localStorage.setItem(k,JSON.stringify(l));return l.tiles.length})()`);
await b.go("/projects/project-05/constellations/con16/settings?tools-demo=concept");
b.ok(await b.ev(`document.querySelector("[data-constellation-add-home]")?.getAttribute("data-constellation-add-home")`) === "add", "settings header offers Add to Home");
await b.shot("04-constellation-settings-add-home");
b.ok(await b.click('[data-constellation-add-home="add"]'), "click Add to Home");
b.ok(await b.ev(`document.querySelector("[data-constellation-add-home]")?.getAttribute("data-constellation-add-home")`) === "on-home", "button shows On Home");
await b.shot("05-constellation-settings-on-home");
await b.go("/?tools-demo=concept", 3000);
b.ok(await b.ev(`!!document.querySelector('[data-agent-key="constellation:con16"]')`), "Constellation shortcut on Home");
await b.shot("06-home-with-constellation-shortcut", true);

// Constellation chat ⋯ → Add to Home.
await b.go("/projects/project-05/galaxy?tools-demo=concept");
await b.clickText("button,a", "Chat name 13"); await sleep(1500);
b.ok(await b.click('[aria-label="Chat options"]'), "open chat options"); await sleep(400);
const items = await b.ev(`[...document.querySelectorAll("[role=menuitem]")].map(e=>e.innerText.trim())`);
b.ok(items.some((t) => t === "Add to Home" || t === "On Home"), "chat ⋯ has Add to Home", items);
await b.shot("07-constellation-chat-options");
await b.clickText("[role=menuitem]", "Home"); await sleep(600);
b.ok(/Added to Home/.test(await b.ev(`document.querySelector("[data-sonner-toast]")?.innerText`) || ""), "chat: Added to Home toast");
await b.shot("08-chat-added-toast");
await b.click("[data-sonner-toast] button"); await sleep(5000);
await b.click('[aria-label="Chat options"]'); await sleep(600);
const after = await b.ev(`[...document.querySelectorAll("[role=menuitem]")].map(e=>e.innerText.trim())`);
b.ok(after.includes("On Home"), "after adding: On Home", after);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });

await b.go("/");
b.ok(before === (await b.realKeys()), "real (non-concept) storage unchanged");
// Normal mode: no concept Add to Home anywhere (clear the demo session flag first).
await b.ev("sessionStorage.clear()");
await b.go("/projects/project-05/constellations/con16/settings");
b.ok(!(await b.ev(`!!document.querySelector("[data-constellation-add-home]")`)), "normal mode: no Add to Home in settings");
process.exit(b.done() ? 1 : 0);
