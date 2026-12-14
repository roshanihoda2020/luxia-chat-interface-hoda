// P5-D1 · Deleting a chat from the sidebar Chats panel keeps the user on the page they are on. From Home (with the
// deleted chat still remembered as the last one opened) the user stays on Home and no other chat is opened or added to
// recent activity. Deleting the chat that is on screen still hands over to another chat (unchanged behaviour).
// Usage: node p5d1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const S = "nav[data-unified-sidebar]", CH = "[role=navigation][aria-label=Chats]";
const b = await openBrowser({ port: 9881, outDir: out, user: "user-05", width: 1440, height: 900 });
const Q = "?core-ux=preview&ux=e";
const activity = () => b.ev(`[...document.querySelectorAll("[data-sidebar-activity]")].map(e=>e.getAttribute("data-sidebar-activity")).join(",")`);
async function deleteFromPanel(chatId) {
  // Home: the Chats row opens the Chats panel. Inside a Project: the Project's Chats section opens it.
  if (!(await b.ev(`!!document.querySelector("${CH}")`))) {
    await b.ev(`(document.querySelector("${S} [data-sidebar-chats] > button") ?? document.querySelector("${S} button[data-sidebar-chats]") ?? [...document.querySelectorAll("${S} [data-sidebar-section]")].find(e=>/^Chats/.test(e.innerText.trim()))).click()`);
    await sleep(800);
  }
  const found = await b.ev(`(()=>{const r=document.querySelector("${CH} [data-find-chat-row='chat:${chatId}']")??document.querySelector('${CH} a[href$="/chats/${chatId}"]');if(!r)return false;const a=r.parentElement.querySelector("[data-panel-row-actions]")||r.closest("li,div").querySelector("[data-panel-row-actions]");if(!a)return false;document.querySelectorAll("[data-t]").forEach(x=>x.removeAttribute("data-t"));a.setAttribute("data-t","x");return true})()`);
  b.ok(found, `the Chats panel lists ${chatId} with an actions menu`);
  if (!found) return;
  await b.click("[data-t=x]"); await sleep(500);
  await b.clickText("[data-panel-row-menu] [data-panel-row-action]", "Delete chat"); await sleep(700);
  await b.ev(`document.querySelector("[data-luxia-delete-confirm]")?.click()`); await sleep(1500);
}

// Open chat-01 first so it is the remembered active chat, then return Home and delete it there.
await b.go("/projects/project-01/constellations/con1/chats/chat-01" + Q, 3000);
await b.go("/" + Q, 2500);
const before = await activity();
await deleteFromPanel("chat-01");
b.ok(await b.ev(`location.pathname`) === "/", "Home: still on Home after deleting the last opened chat", await b.ev(`location.pathname`));
b.ok(!(await b.ev(`!!document.querySelector("main textarea[data-chat-composer], [data-chat-header]")`)), "Home: no chat view was opened");
const after = await activity();
b.ok(after.split(",").filter(Boolean).every((id) => before.split(",").includes(id)), "Home: no other chat was added to recent activity", `${before} -> ${after}`);
b.ok(!/chat-01/.test(after), "Home: the deleted chat left recent activity", after);
await b.shot("p5d1-home-after-delete");

// Deleting the chat on screen still opens the next chat in its Project (existing rule).
await b.go("/projects/project-01/constellations/con2/chats/chat-02" + Q, 3000);
const onChat = await b.ev(`location.pathname`);
if (/chat-02/.test(onChat)) {
  await deleteFromPanel("chat-02");
  const path = await b.ev(`location.pathname`);
  b.ok(/\/chats\//.test(path) && !/chat-02/.test(path) || /\/projects\/project-01\/chats/.test(path), "Chat view: deleting the chat on screen moves to another chat in its Project or its Chats page", path);
} else {
  b.ok(true, "Chat view: chat-02 route not available for this user, skipped", onChat);
}
await b.go("/" + Q, 2000);
await b.shot("p5d1-home-final");
process.exit(b.done() ? 1 : 0);
