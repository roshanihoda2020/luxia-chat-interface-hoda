// Universal composer (Tools Concept Demo): "+" and active-state row on every chat surface, "@" as a
// one-time invocation, Chat instructions chip, and no composer change in normal mode.
// Usage: node demo-composer.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/composer";
const b = await openBrowser({ port: 9801, outDir: OUT });
const before = await (async () => { await b.go("/"); return b.realKeys(); })();

// Constellation chat (sidebar "Chat name 13").
await b.go("/projects/project-05/galaxy?tools-demo=concept");
await b.clickText("button,a", "Chat name 13"); await sleep(1500);
const composer = () => b.ev(`(()=>{const c=document.querySelector(".luxia-composer"); return c?{plus:!!c.querySelector("[data-concept-plus]"),assistantGroup:!!c.querySelector("[data-luxia-ctx-group=assistant]"),tools:!!c.querySelector("[data-chat-tools-control]"),mic:!!c.querySelector(".luxia-composer__voice"),lang:!!c.querySelector(".luxia-composer__main button")}:null})()`);
let c = await composer();
b.ok(c && c.plus && c.tools && c.mic && !c.assistantGroup, "constellation chat: plus, tools, mic; assistant moved", c);
await b.shot("01-constellation-composer");
b.ok(await b.click("[data-concept-plus]"), "open plus");
const items = await b.ev(`[...document.querySelectorAll("[data-concept-plus-item]")].map(e=>e.getAttribute("data-concept-plus-item"))`);
b.ok(["attach", "verifai", "writing-assistant", "tools", "instructions", "assistant", "save-for-reuse"].every((x) => items?.includes(x)), "plus items", items);
await b.shot("02-plus-menu");
await b.click('[data-concept-plus-item="instructions"]'); await sleep(600);
b.ok(await b.ev(`!!document.querySelector("[data-chat-instructions-dialog]")`), "instructions dialog from plus");
await b.type("#chat-instructions", "Answer in short bullet points.");
await b.click("[data-chat-instructions-save]"); await sleep(500);
b.ok(await b.ev(`!!document.querySelector('[data-concept-chip="instructions"]')`), "instructions chip visible");
await b.shot("03-instructions-chip");
// Header ⋯ no longer carries chat configuration.
const headerItems = await (async () => { await b.click('button[aria-label="Chat options"]'); const r = await b.ev(`[...document.querySelectorAll('[role="menuitem"]')].map(e=>e.innerText.trim())`); await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))`); await sleep(300); return r; })();
b.ok(!(headerItems || []).some((t) => /instructions|reuse|agent/i.test(t)), "header ⋯ has chat management only", headerItems);
// "@" one-time invocation.
const activeBefore = await b.ev(`JSON.stringify(JSON.parse(localStorage.getItem("luxia-tools-concept:v2:org-default:state")||"{}").activation?.chat||{})`);
await b.type(".luxia-chat-composer__input", "@exchange-rates what is the euro to dollar rate today?");
await b.enter(".luxia-chat-composer__input"); await sleep(2500);
const activeAfter = await b.ev(`JSON.stringify(JSON.parse(localStorage.getItem("luxia-tools-concept:v2:org-default:state")||"{}").activation?.chat||{})`);
const runs = await b.ev(`document.querySelectorAll("[data-tool-run]").length`);
b.ok(runs > 0, "@ ran a Tool in this message", runs);
b.ok(activeBefore === activeAfter, "@ did not add the Tool to the chat", { activeBefore, activeAfter });
await b.shot("04-at-invocation");
// Galaxy chat.
await b.go("/projects/project-05/galaxy?tools-demo=concept");
c = await composer();
b.ok(c && c.plus && c.tools, "galaxy composer", c);
b.ok(!(await b.ev(`!!document.querySelector('button[aria-label="Galaxy chat options"]')`)), "no galaxy header ⋯ in demo either");
await b.shot("05-galaxy-composer");
// Home Ask Luxia.
await b.go("/?tools-demo=concept");
b.ok(await b.ev(`!!document.querySelector("[data-home-start-panel] [data-concept-plus]") || !!document.querySelector("[data-concept-plus]")`), "home ask plus");
b.ok(await b.ev(`!!document.querySelector("[data-home-ask-tools] [data-chat-tools-control]")`), "home ask tools row");
await b.shot("06-home-ask-composer");
// Luxia AI workspace: inactive in the approved baseline (LUXIA_AI_WORKSPACE_AVAILABLE = false), so /luxia-ai
// opens Home Ask Luxia; the workspace is wired for the demo but not reachable. Verify the redirect only.
await b.go("/luxia-ai?tools-demo=concept");
b.ok(await b.ev(`!!document.querySelector("[data-home-ask-tools] [data-chat-tools-control]")`), "luxia-ai link lands on Home Ask Luxia with the demo composer");
// Exit → normal mode: composer as in the baseline, real keys untouched.
await b.click("[data-tools-concept-exit]"); await sleep(4000);
await b.go("/projects/project-05/galaxy");
c = await composer();
b.ok(c && !c.plus && !c.tools && c.assistantGroup, "normal composer unchanged after exit", c);
const after = await b.realKeys();
b.ok(before === after, "real storage unchanged by the demo session", { before: before?.length, after: after?.length });
process.exitCode = b.done();
