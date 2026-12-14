// P5-D2 · Chat links follow Project access. A chat link (/chats/<id> or the full Project path) to a Project the user is
// not a member of, or to a deleted Project, never opens that chat or any other chat: Home with "This chat isn't
// available." Browser Back/Forward to a chat of a deleted Project behaves the same. A member's valid link still opens.
// Usage: node p5d2.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const Q = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]", PR = "[role=navigation][aria-label=Projects]";
const NOTICE = "This chat isn't available.";
let failed = 0;
const state = (b) => b.ev(`({ path: location.pathname, notice: [...document.querySelectorAll("[data-sonner-toast]")].map(t=>t.innerText).join(" | "), chat: !!document.querySelector("[data-luxia-inspector], [data-chat-tabs-menu]") || /\\/chats\\//.test(location.pathname), unknown: /Unknown Project/.test(document.body.innerText) })`);
// In-app navigation (no reload), like a link inside the app or a restored history entry.
const nav = async (b, route) => { await b.ev(`history.pushState({}, "", ${JSON.stringify(route)}); dispatchEvent(new PopStateEvent("popstate",{state:{}}))`); await sleep(1800); };

// 1 · user-01 is not a member of project-04 or project-06.
{
  const b = await openBrowser({ port: 9901, outDir: out, user: "user-01", width: 1440, height: 900 });
  await b.go("/" + Q, 2500);
  for (const route of ["/chats/chat-11", "/projects/project-04/constellations/con11/chats/chat-11", "/chats/chat-14", "/chats/galaxy-04"]) {
    await b.go(route, 2600);
    const s = await state(b);
    b.ok(s.path === "/", `non-member ${route}: lands on Home`, s);
    b.ok(!s.chat, `non-member ${route}: no chat is opened`, s);
    b.ok(s.notice.includes(NOTICE) || /isn't available/.test(s.notice), `non-member ${route}: shows that the chat isn't available`, s);
    await nav(b, route);
    const n = await state(b);
    b.ok(n.path === "/" && !n.chat, `non-member ${route} (in-app): Home, no chat opened`, n);
  }
  await b.shot("p5d2-non-member");
  await b.go("/chats/chat-01" + Q, 2600);
  const ok = await state(b);
  b.ok(/chat-01/.test(ok.path), "member: /chats/chat-01 still opens the chat", ok);
  failed += b.done();
}

// 2 · user-05 deletes project-05 while chat-13 is in history; Back/Forward and links never reopen it.
{
  const b = await openBrowser({ port: 9902, outDir: out, user: "user-05", width: 1440, height: 900 });
  await b.go("/" + Q, 2500);
  await b.go("/projects/project-05/constellations/con15/chats/chat-13", 2800);
  b.ok(/chat-13/.test(await b.ev("location.pathname")), "user-05 opens chat-13 in project-05");
  await b.ev(`document.querySelector("${S} button[aria-label=Home], ${S} a[aria-label=Home]")?.click()`); await sleep(1800);
  b.ok(await b.ev("location.pathname") === "/", "user-05 is on Home");
  await b.ev(`(document.querySelector("${S} [data-sidebar-projects] > button") ?? document.querySelector("${S} button[data-sidebar-projects]")).click()`); await sleep(800);
  const hasActions = await b.ev(`(()=>{const a=document.querySelector('${PR} [data-panel-row-actions][aria-label="Actions for Project name 05"]');if(!a)return false;a.setAttribute("data-t","p5");return true})()`);
  b.ok(hasActions, "the Projects panel offers actions for Project name 05");
  await b.click("[data-t=p5]"); await sleep(500);
  await b.clickText("[data-panel-row-menu] [data-panel-row-action]", "Delete Project"); await sleep(800);
  await b.ev(`(()=>{const d=document.querySelector("[role=alertdialog],[role=dialog]");const i=d?.querySelector("input");if(i){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,"Project name 05");i.dispatchEvent(new Event("input",{bubbles:true}))}})()`); await sleep(400);
  await b.ev(`[...document.querySelector("[role=alertdialog],[role=dialog]").querySelectorAll("button")].find(x=>/^Delete/.test(x.innerText.trim()))?.click()`); await sleep(1800);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(400);
  b.ok(!(await b.ev(`/Project name 05/.test(document.querySelector("${S}")?.parentElement.innerText ?? "")`)), "project-05 is gone from the sidebar");
  // Back: the history entry of chat-13 (deleted Project).
  await b.ev("history.back()"); await sleep(1800);
  const back = await state(b);
  b.ok(!/chat-13/.test(back.path) && !back.unknown, "Back to the deleted Project's chat: it is not shown", back);
  b.ok(/isn't available/.test(back.notice), "Back: shows that the chat isn't available", back);
  await b.shot("p5d2-back-deleted-project");
  await b.ev("history.forward()"); await sleep(1800);
  const fwd = await state(b);
  b.ok(!/chat-13/.test(fwd.path) && !fwd.unknown, "Forward: the deleted Project's chat is not shown", fwd);
  for (const route of ["/chats/chat-13", "/projects/project-05/constellations/con15/chats/chat-13", "/chats/galaxy-05"]) {
    await nav(b, route);
    const s = await state(b);
    b.ok(s.path === "/" && !s.unknown, `deleted Project ${route}: Home, nothing from the deleted Project`, s);
  }
  failed += b.done();
}
process.exit(failed ? 1 : 0);
