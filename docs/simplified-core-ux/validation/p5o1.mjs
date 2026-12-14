// P5-O1 · Organization inline group (owner, 14 Dec 2026: replaces the Organization Secondary Sidebar). Organization
// expands in place (⌄/⌃) with the existing role-dependent entries: Users and Access Levels for every member, Pipeline
// Admin for Org Admins who may administer Pipelines. General, Usage and Analytics stay in Settings (Organization
// sections, Analytics for Org Admins only), not in the sidebar. The account footer stays fixed. Rail: a short menu.
// Phone: the group expands inside the drawer with touch-sized rows.
// Usage: node p5o1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const P = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const GROUP = `${S} [data-sidebar-organization]`;
let failed = false;
let n = 0;

const toggle = `document.querySelector("${GROUP} > button[data-sidebar-group-toggle]")`;
const entries = (b) => b.ev(`[...document.querySelectorAll("${GROUP} [role=group] button, ${GROUP} [role=group] a")].filter((e) => e.offsetParent).map((e) => e.innerText.trim())`);
const footerTop = (b) => b.ev(`(() => { const e = document.querySelector("[aria-label^='Account menu for']"); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; })()`);
const dialog = (b) => b.ev(`(() => { const d = document.querySelector("[role=dialog]"); if (!d) return null; return { title: d.querySelector("h2")?.innerText ?? "", nav: [...d.querySelectorAll("nav[aria-label='Settings sections'] button")].map((e) => e.innerText.trim()) }; })()`);
const escape = async (b) => { await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(500); };

for (const [user, expected, settings] of [
  ["user-01", "Users,Access Levels", ["General", "Usage"]],
  ["user-05", "Users,Access Levels,Pipeline Admin", ["General", "Usage", "Analytics"]],
]) {
  const b = await openBrowser({ port: user === "user-01" ? 9880 : 9881, outDir: out, user, width: 1440, height: 900 });
  const shot = (name) => b.shot(`p5o1-${String(++n).padStart(2, "0")}-${user}-${name}`);
  await b.go("/" + P, 2800);

  // 1 · One inline group (no Secondary Sidebar), closed by default, expands in place.
  b.ok(await b.ev(`${toggle}?.getAttribute("aria-expanded") === "false"`), `${user}: Organization is an inline group, closed by default`);
  const footBefore = await footerTop(b);
  await b.ev(`${toggle}.click()`); await sleep(600);
  b.ok(await b.ev(`${toggle}?.getAttribute("aria-expanded") === "true"`), `${user}: the group expands in place`);
  b.ok(!(await b.ev(`!!document.querySelector("[role=navigation][aria-label=Organization]")`)), `${user}: no Organization Secondary Sidebar`);
  const list = (await entries(b)).join(",");
  b.ok(list === expected, `${user}: role-dependent entries only`, list);
  b.ok(!/General|Usage|Analytics/.test(list), `${user}: General, Usage and Analytics are not duplicated in the sidebar`, list);
  const footAfter = await footerTop(b);
  b.ok(footBefore && footAfter && footBefore.top === footAfter.top && footAfter.bottom <= footAfter.vh, `${user}: the account footer stays fixed`, { footBefore, footAfter });
  await shot("group");

  // 2 · Settings keeps both Personal and Organization sections.
  await b.click("[aria-label^='Account menu for']"); await sleep(600);
  await b.clickText("[role=menuitem]", "Settings"); await sleep(900);
  const d = await dialog(b);
  b.ok(d && d.title === "Settings" && d.nav.includes("Profile") && settings.every((label) => d.nav.includes(label)), `${user}: Settings holds Personal and Organization sections`, d);
  if (user === "user-01") b.ok(d && !d.nav.includes("Analytics"), `${user}: Analytics stays Org Admin only`, d);
  await shot("settings");
  await escape(b);

  // 3 · Users opens the Users page; the row is selected and the group stays open on Organization pages.
  if (!(await b.ev(`${toggle}?.getAttribute("aria-expanded") === "true"`))) { await b.ev(`${toggle}.click()`); await sleep(500); }
  await b.ev(`[...document.querySelectorAll("${GROUP} [role=group] button, ${GROUP} [role=group] a")].find((e) => e.innerText.trim() === "Users").click()`); await sleep(1200);
  b.ok(/users/.test(await b.ev("location.pathname")), `${user}: Users opens the Users page`, await b.ev("location.pathname"));
  b.ok(await b.ev(`(() => { const e = [...document.querySelectorAll("${GROUP} [role=group] [data-sidebar-row]")].find((x) => x.innerText.trim() === "Users"); return Boolean(e && (e.hasAttribute("data-selected") || e.querySelector("[aria-current=page]"))); })()`), `${user}: the Users row is selected`);
  b.ok(await b.ev(`${toggle}?.getAttribute("aria-expanded") === "true"`), `${user}: the group is open on its own pages`);
  await shot("users");

  // 4 · Keyboard: Enter toggles the group.
  await b.go("/" + P, 2500);
  const wasOpen = await b.ev(`${toggle}?.getAttribute("aria-expanded") === "true"`);
  await b.ev(`${toggle}.focus()`);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(500);
  b.ok(await b.ev(`${toggle}?.getAttribute("aria-expanded") === ${JSON.stringify(String(!wasOpen))}`), `${user}: keyboard: Enter toggles Organization`);
  if (b.done()) failed = true;
}

// 5 · 1280×720 in a Project: the account footer stays fixed with the group open.
{
  const b = await openBrowser({ port: 9882, outDir: out, user: "user-05", width: 1280, height: 720 });
  await b.go("/projects/project-03" + P, 2800);
  const before = await footerTop(b);
  await b.ev(`${toggle}?.click()`); await sleep(600);
  const after = await footerTop(b);
  b.ok(before && after && before.top === after.top && after.bottom <= after.vh, "1280×720: account footer fixed with Organization open", { before, after });
  await b.shot(`p5o1-${String(++n).padStart(2, "0")}-1280-project-org`);
  if (b.done()) failed = true;
}

// 6 · Rail (Org Member): Organization is a short menu with the same entries.
{
  const b = await openBrowser({ port: 9884, outDir: out, user: "user-01", width: 1100, height: 800 });
  await b.go("/" + P, 2800);
  const railMenu = await b.ev(`!!document.querySelector("[data-unified-sidebar=rail] [data-sidebar-rail-menu=Organization]")`);
  b.ok(railMenu, "rail: Organization menu present");
  if (railMenu) {
    await b.click("[data-unified-sidebar=rail] [data-sidebar-rail-menu=Organization]"); await sleep(600);
    const items = await b.ev(`[...document.querySelectorAll("[data-sidebar-rail-menu-content=Organization] [role=menuitem]")].map((i) => i.innerText.trim())`);
    b.ok(items.join(",") === "Users,Access Levels", "rail (Org Member): Organization menu lists Users and Access Levels", items);
    await b.shot(`p5o1-${String(++n).padStart(2, "0")}-rail-menu`);
  }
  if (b.done()) failed = true;
}

// 7 · Phone: the group expands inside the drawer; rows are touch-sized.
{
  const b = await openBrowser({ port: 9883, outDir: out, user: "user-05", width: 390, height: 844 });
  await b.go("/" + P, 2800);
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "none" }, { name: "pointer", value: "coarse" }] });
  await b.click('button[aria-label="Open navigation"]'); await sleep(900);
  await b.ev(`${toggle}?.click()`); await sleep(700);
  const phone = await b.ev(`(() => { const rows = [...document.querySelectorAll("${GROUP} [role=group] [data-sidebar-row]")].filter((e) => e.offsetParent); return { labels: rows.map((e) => e.innerText.trim()), minH: Math.min(...rows.map((e) => e.getBoundingClientRect().height)) }; })()`);
  b.ok(phone.labels.join(",") === "Users,Access Levels,Pipeline Admin", "phone: the group expands with the role's entries", phone);
  b.ok(phone.minH >= 44, "phone: rows are touch-sized", phone);
  await b.shot(`p5o1-${String(++n).padStart(2, "0")}-phone`);
  if (b.done()) failed = true;
}
process.exit(failed ? 1 : 0);
