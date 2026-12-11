// SUPERSEDED by m6n.mjs (Refined Architecture R, M1): variants c and e now use the unified sidebar,
// so the checks below (selector + appended tree) no longer apply there. Kept for the history of M5a.
// M5s · Workspace sidebar (preview variants c and e): Projects with their conversations and one
// recent list across Ask Luxia, Galaxy and Constellation chats, inside the existing navigation.
// Gating, open vs expand, Chat Tabs sync without duplicates, drafts kept, Ask Luxia reopen,
// first-time Project appearing at once, collapsed rail, phone drawer, keyboard.
// Usage: node m5s.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9781, outDir: out, user: "user-05", width: 1440, height: 900 });
let n = 0; const shot = (name) => b.shot(`m5s-${String(++n).padStart(2, "0")}-${name}`);
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const tabs = () => b.ev(`[...document.querySelectorAll('[role="tab"]')].map((t)=>t.innerText.replace(/\\s+/g," ").trim()).filter(Boolean)`);
const dismiss = () => b.ev(`document.querySelectorAll("[data-sonner-toast] [data-close-button]").forEach((x)=>x.click())`).then(() => sleep(300));

// 1 · Gating: variant b keeps the sidebar unchanged; c adds the workspace sections.
await b.go("/?core-ux=preview&ux=b", 2500);
b.ok(!(await has("[data-core-ux-workspace-nav]")), "variant b: sidebar unchanged");
await b.go("/?core-ux=original", 2500);
b.ok(!(await has("[data-core-ux-workspace-nav]")), "original experience: sidebar unchanged");
await b.go("/?core-ux=preview&ux=c", 2500);
b.ok(await has("[data-core-ux-workspace-nav]") && await has('[data-guide="sidebar-projects"]') && await has('[data-guide="sidebar-chats"]') && await has('[data-guide="sidebar-new-chat"]'), "variant c: New chat, Projects, Recent chats");
await shot("home");

// 2 · Expand is not open: the chevron shows conversations; the name opens the Overview.
const firstProject = await b.ev(`document.querySelector("[data-guide-project-id]").getAttribute("data-guide-project-id")`);
const toggle = `[data-guide-project-id="${firstProject}"] button[aria-expanded]`;
await b.ev(`document.querySelector(${JSON.stringify(toggle)}).focus()`);
await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(400);
b.ok((await b.ev(`document.querySelector(${JSON.stringify(toggle)}).getAttribute("aria-expanded")`)) === "true", "keyboard expands a Project");
b.ok((await b.ev("location.pathname")) === "/", "expanding does not navigate");
const projectChats = await b.ev(`[...document.querySelectorAll('[data-guide-project-id="${firstProject}"] [aria-current], [data-guide-project-id="${firstProject}"] div[id] button')].map((x)=>x.innerText.trim())`);
b.ok(projectChats.length > 0, "the Project's conversations are listed", projectChats);
await b.ev(`document.querySelector('[data-guide-project-id="${firstProject}"] button[title^="Open "]').click()`); await sleep(1800);
b.ok((await b.ev("location.pathname")).startsWith(`/projects/${firstProject}`), "the name opens the Project Overview", await b.ev("location.pathname"));

// 3 · Open a Chat from the Project row; Chat Tabs follow; opening it again adds no duplicate.
const firstChat = `[data-guide-project-id="${firstProject}"] div[id] button`;
const chatTitle = await b.ev(`document.querySelector(${JSON.stringify(firstChat)}).innerText.split("\\n")[0].trim()`);
await b.ev(`document.querySelector(${JSON.stringify(firstChat)}).click()`); await sleep(2000);
b.ok(/\/chats\//.test(await b.ev("location.pathname")), "a Chat opens from the sidebar", await b.ev("location.pathname"));
const tabsOnce = await tabs();
b.ok(await b.ev(`!!document.querySelector('[data-core-ux-workspace-nav] [aria-current="page"]')`), "the open Chat is selected in the sidebar");
await b.ev(`document.querySelector(${JSON.stringify(firstChat)}).click()`); await sleep(1200);
const tabsTwice = await tabs();
b.ok(tabsTwice.length === tabsOnce.length, "opening the same Chat again adds no tab", { tabsOnce, tabsTwice });
await shot("chat-from-sidebar");

// 4 · Draft kept when switching to another conversation from Recent chats and back.
await b.type('textarea[placeholder="Ask something"]', "Unsent draft text"); await sleep(300);
const recentOther = await b.ev(`(()=>{const rows=[...document.querySelectorAll('[data-guide="sidebar-chats"] button[title]')].filter((x)=>!x.hasAttribute("aria-current"));const r=rows.find((x)=>!x.title.startsWith(${JSON.stringify(chatTitle)}));if(!r)return null;r.setAttribute("data-val-other","1");return r.title})()`);
b.ok(Boolean(recentOther), "another conversation in Recent chats", recentOther);
await b.click("[data-val-other]"); await sleep(1800);
await b.ev(`document.querySelector(${JSON.stringify(firstChat)}).click()`); await sleep(1500);
b.ok((await b.ev(`document.querySelector('textarea[placeholder="Ask something"]')?.value`)) === "Unsent draft text", "the unsent draft is kept");
await b.type('textarea[placeholder="Ask something"]', ""); await sleep(200);

// 5 · Ask Luxia conversations are reachable from Recent chats.
await b.click('[data-guide="sidebar-new-chat"]'); await sleep(1500);
b.ok((await b.ev("location.pathname")) === "/" && (await b.ev(`document.activeElement?.closest("[data-home-ask-composer]") ? true : false`)), "New chat opens a fresh Ask Luxia box with its context selector");
await b.type("[data-home-ask-composer] textarea", "How do I add knowledge?");
await b.enter("[data-home-ask-composer] textarea"); await sleep(2500);
b.ok(await b.ev(`[...document.querySelectorAll('[data-guide="sidebar-chats"] button[title]')].some((x)=>/How do I add knowledge/.test(x.title)&&/Ask Luxia/.test(x.title))`), "the Ask Luxia conversation appears in Recent chats");
await b.clickText("[data-guide-project-id] button", (await b.ev(`document.querySelector('[data-guide-project-id] button[title^="Open "]').innerText.trim()`))); await sleep(1500);
await b.ev(`[...document.querySelectorAll('[data-guide="sidebar-chats"] button[title]')].find((x)=>/How do I add knowledge/.test(x.title)).click()`); await sleep(1800);
b.ok((await b.ev("location.pathname")) === "/" && /How do I add knowledge/.test(await b.ev(`document.querySelector("[data-home-start-panel]")?.innerText ?? ""`)), "reopening it from the sidebar shows the conversation");

// 5b · Expert delta review fixes: inside a Project its own sections first, the open Project expanded,
// Recent chats collapsed, one aria-current, aria-controls targets exist, skip link.
await b.go("/?core-ux=preview&ux=c", 2500);
const lastProject = await b.ev(`[...document.querySelectorAll("[data-guide-project-id]")][3].getAttribute("data-guide-project-id")`);
const orderBefore = await b.ev(`[...document.querySelectorAll("[data-guide-project-id]")].map((x)=>x.getAttribute("data-guide-project-id")).join()`);
await b.ev(`document.querySelector('[data-guide-project-id="${lastProject}"] button[title^="Open "]').click()`); await sleep(1800);
b.ok((await b.ev(`[...document.querySelectorAll("[data-guide-project-id]")].map((x)=>x.getAttribute("data-guide-project-id")).join()`)) === orderBefore, "opening a Project keeps the list order");
b.ok((await b.ev(`document.querySelector('[data-guide-project-id="${lastProject}"] button[aria-expanded]').getAttribute("aria-expanded")`)) === "true", "the open Project is expanded");
b.ok(await b.ev(`(()=>{const p=document.querySelector('nav[aria-label="Current project"]');const w=document.querySelector("[data-core-ux-workspace-nav]");return !!p&&!!w&&p.getBoundingClientRect().top<w.getBoundingClientRect().top&&p.getBoundingClientRect().top<innerHeight})()`), "inside a Project its own sections come first, above the fold");
b.ok((await b.ev(`document.querySelector('[data-guide="sidebar-chats"] button[aria-expanded]').getAttribute("aria-expanded")`)) === "false", "Recent chats starts collapsed inside a Project");
b.ok((await b.ev(`document.querySelectorAll('[data-guide="navigation"] [aria-current="page"]').length`)) === 1, "one aria-current page in the sidebar (the breadcrumb keeps its own)");
b.ok(await b.ev(`[...document.querySelectorAll("[data-core-ux-workspace-nav] [aria-controls]")].every((x)=>document.getElementById(x.getAttribute("aria-controls")))`), "every aria-controls target exists");
await b.ev(`document.querySelector("[data-sidebar-skip-link]").click()`); await sleep(300);
b.ok(await b.ev(`document.activeElement?.tagName==="H1"`), "Skip to content moves focus to the page heading");

// 6 · Collapsed rail and narrow screens.
await b.ev(`document.querySelector('[aria-controls][aria-label*="sidebar" i], button[aria-label^="Collapse"]')?.click()`); await sleep(600);
if (await has('[data-core-ux-workspace-nav="rail"]')) {
  b.ok(await b.ev(`[...document.querySelectorAll('[data-core-ux-workspace-nav="rail"] button')].every((x)=>x.getAttribute("aria-label"))`), "collapsed rail: labelled icon entries");
  await shot("rail");
  await b.ev(`document.querySelector('button[aria-label^="Expand"]')?.click()`); await sleep(500);
}
await b.viewport(1280, 720); await sleep(600);
b.ok(await b.ev(`(()=>{const s=document.querySelector('[data-guide="navigation"] .overflow-y-auto');return !!s&&s.scrollHeight>s.clientHeight})()`), "1280×720: the sidebar scrolls internally");
b.ok(await b.ev(`document.documentElement.scrollWidth<=innerWidth`), "no horizontal overflow");
await b.viewport(390, 844); await sleep(700);
await b.ev(`document.querySelector("[data-luxia-nav-opener]").click()`); await sleep(900);
b.ok(await has("[data-core-ux-workspace-nav]"), "phone: the drawer has the workspace sections");
await shot("phone-drawer");
await b.viewport(1440, 900); await sleep(600);

// 7 · First-time user: no Projects, then a Project created from the sidebar appears at once.
await b.go("/?core-ux=preview&ux=c", 2500);
await b.click("[data-core-ux-restart-demo]"); await sleep(2200);
b.ok(/No Projects yet/.test(await b.ev(`document.querySelector('[data-guide="sidebar-projects"]').innerText`)), "first time: empty Projects explained");
await b.click("[data-sidebar-new-project]"); await sleep(900);
b.ok(await has('[data-guide-dialog="new-project"]'), "sidebar + opens the existing New Project dialog");
await b.type('[data-guide-dialog="new-project"] input', "Sidebar Project"); await sleep(200);
await b.clickText('[data-guide-dialog="new-project"] button', "Create Project"); await sleep(2200); await dismiss();
b.ok(await b.ev(`[...document.querySelectorAll("[data-guide-project-id] button[title]")].some((x)=>x.title==="Open Sidebar Project")`), "the new Project appears in the sidebar at once");
await shot("first-project");
process.exit(b.done() ? 1 : 0);
