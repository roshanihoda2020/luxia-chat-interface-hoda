// Concept Demo: chat-shortcut tiles on the real Home, a saved configuration started in Ask Luxia with a
// Tool run in the conversation, the shortcuts manager and the ready-to-use example preview.
// Usage: node demo-home-agents.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/home-shortcuts";
const b = await openBrowser({ port: 9794, outDir: OUT });
const before = await (async () => { await b.go("/"); return b.realKeys(); })();

await b.go("/?tools-demo=concept", 3000);
const tiles = await b.ev(`[...document.querySelectorAll("[data-agent-tile]")].map(e=>e.getAttribute("data-agent-key"))`);
b.ok(tiles.length >= 4, "shortcut tiles on concept Home", tiles);
b.ok(await b.ev(`!!document.querySelector("[data-agents-collection]")`), "shortcuts collection tile");
await b.shot("01-concept-home", true);

// Saved configuration without a Project context → Ask Luxia conversation.
b.ok(await b.click('[data-agent-key="personal:market-research"] [data-agent-start]'), "start Market Research");
await sleep(800);
await b.type("#home-ask-input", "What's the euro to dollar rate today?");
await b.enter("#home-ask-input");
let run = null;
for (let i = 0; i < 16 && !run; i++) { await sleep(500); run = await b.ev(`document.querySelector("[data-concept-run-for-answer] [data-tool-run]")?.getAttribute("data-tool-run-status") ?? null`); }
b.ok(Boolean(run), "Tool run card inside the Ask Luxia conversation", run);
await b.shot("02-ask-luxia-run");

// Shortcuts manager and ready-to-use example.
await b.go("/?tools-demo=concept", 2500);
b.ok(await b.click('[data-agents-collection] [aria-label^="Chat shortcuts"]'), "View all");
await sleep(500);
b.ok(await b.ev(`!!document.querySelector("[data-agents-manager]")`), "manager open");
await b.shot("03-shortcuts-manager");
b.ok(await b.click("[data-agents-manager-new]"), "New configuration"); await sleep(500);
b.ok(await b.click('[data-agent-template="tpl-sales"]'), "pick a ready-to-use example"); await sleep(300);
const preview = await b.ev(`document.querySelector("[data-agent-template-preview]")?.innerText`);
b.ok(/Left off/.test(preview || ""), "unavailable example Tool is left off", preview);
await b.shot("04-ready-to-use-example");

await b.go("/");
b.ok(before === (await b.realKeys()), "real (non-concept) storage unchanged");
process.exit(b.done() ? 1 : 0);
