// P5-O1 · Organization Secondary Sidebar. Organization is one row that opens its own panel (no layout shift); the panel
// lists the existing destinations by the existing rules: General settings, Users, Access Levels, Usage for everyone;
// Analytics and Pipeline Admin for Org Admins only. Organization settings open from the panel; Account › Settings
// holds personal settings only. In a Project at 1280×720 all Project pages stay visible. Phone: the panel is a sheet.
// Usage: node p5o1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const P = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
const ORG = "[role=navigation][aria-label=Organization]";
let failed = false;
let n = 0;

const orgButton = `(document.querySelector("${S} [data-sidebar-organization] > button") ?? document.querySelector("${S} button[data-sidebar-organization]"))`;
const rowsOf = (b) => b.ev(`[...document.querySelectorAll("${ORG} [data-organization-row]")].map((e) => e.getAttribute("data-organization-row"))`);
const top = (b, label) => b.ev(`(() => { const e = [...document.querySelectorAll("${S} button, ${S} a")].find((x) => x.innerText.trim().startsWith(${JSON.stringify(label)})); return e ? Math.round(e.getBoundingClientRect().top) : null; })()`);
const dialog = (b) => b.ev(`(() => { const d = document.querySelector("[role=dialog]"); if (!d) return null; return { title: d.querySelector("h2")?.innerText ?? "", nav: [...d.querySelectorAll("nav[aria-label='Settings sections'] button")].map((e) => e.innerText.trim()) }; })()`);
const escape = async (b) => { await b.ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(500); };

for (const [user, expected] of [["user-05", "general,users,access-levels,usage,analytics,pipeline-admin"], ["user-01", "general,users,access-levels,usage"]]) {
  const b = await openBrowser({ port: user === "user-05" ? 9880 : 9881, outDir: out, user, width: 1440, height: 900 });
  const shot = (name) => b.shot(`p5o1-${String(++n).padStart(2, "0")}-${user}-${name}`);
  await b.go("/" + P, 2800);

  // 1 · One row with a panel; opening it does not move the rows around it.
  const before = { data: await top(b, "Data Sources"), explore: await top(b, "Explore Luxia") };
  b.ok(await b.ev(`${orgButton}?.getAttribute("aria-expanded") === "false"`), `${user}: Organization is one row that opens a panel (aria-expanded)`);
  await b.ev(`${orgButton}.click()`); await sleep(800);
  b.ok(await b.ev(`!!document.querySelector("${ORG}")`) && await b.ev(`${orgButton}?.getAttribute("aria-expanded") === "true"`), `${user}: the Organization panel opens`);
  const after = { data: await top(b, "Data Sources"), explore: await top(b, "Explore Luxia") };
  b.ok(before.data === after.data && before.explore === after.explore, `${user}: no layout shift in the Primary Sidebar`, { before, after });
  const rows = (await rowsOf(b)).join(",");
  b.ok(rows === expected, `${user}: the panel lists the destinations this role may open`, rows);
  b.ok(!(await b.ev(`!!document.querySelector("${ORG} input[type=search]")`)), `${user}: no search field for a short fixed list`);
  await shot("panel");

  // 1b · Keyboard: Enter on Organization moves focus to the panel's first row (review finding).
  await escape(b);
  await b.ev(`${orgButton}.focus()`);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(800);
  b.ok(await b.ev(`document.activeElement?.getAttribute("data-organization-row") === "general"`), `${user}: keyboard: focus moves into the Organization panel`, await b.ev(`document.activeElement?.outerHTML.slice(0, 80)`));

  // 2 · Organization settings from the panel: Organization sections only.
  await b.ev(`document.querySelector("${ORG} [data-organization-row=general]").click()`); await sleep(900);
  const org = await dialog(b);
  b.ok(org && org.title === "Organization settings" && org.nav.length === 0 && await b.ev(`/Your organization role/.test(document.querySelector("[role=dialog]")?.innerText ?? "")`), `${user}: General settings opens that section directly (the panel is its only menu, no second menu)`, org);
  b.ok(!(await b.ev(`!!document.querySelector("${ORG}")`)), `${user}: choosing a destination closes the panel`);
  await shot("org-settings");
  await escape(b);

  // 3 · Account › Settings: personal settings only.
  await b.click("[aria-label^='Account menu for']"); await sleep(600);
  await b.clickText("[role=menuitem]", "Settings"); await sleep(900);
  const personal = await dialog(b);
  b.ok(personal && personal.title === "Settings" && personal.nav.includes("Profile") && !personal.nav.includes("General") && !personal.nav.includes("Analytics"), `${user}: Account › Settings holds personal settings only`, personal);
  await escape(b);

  // 4 · Users from the panel opens the Users page; the Organization row then carries the selection.
  await b.ev(`${orgButton}.click()`); await sleep(700);
  await b.ev(`document.querySelector("${ORG} [data-organization-row=users]").click()`); await sleep(1200);
  b.ok(/users/.test(await b.ev("location.pathname")), `${user}: Users opens the Users page`, await b.ev("location.pathname"));
  b.ok(await b.ev(`${orgButton}?.hasAttribute("data-selected") || ${orgButton}?.getAttribute("aria-current") === "page"`), `${user}: on an Organization page the Organization row is selected`);
  await b.ev(`${orgButton}.click()`); await sleep(700);
  b.ok(await b.ev(`document.querySelector("${ORG} [data-organization-row=users]")?.getAttribute("aria-current") === "page"`), `${user}: the panel marks the current page`);
  await escape(b);
  if (b.done()) failed = true;
}

// 5 · 1280×720 in a Project: every Project page row is visible; Organization does not push them out.
{
  const b = await openBrowser({ port: 9882, outDir: out, user: "user-05", width: 1280, height: 720 });
  await b.go("/projects/project-03" + P, 2800);
  const fit = await b.ev(`(() => { const mid = document.querySelector("${S} [data-sidebar-middle]"); const last = document.querySelector("${S} [data-sidebar-section=members]"); if (!mid || !last) return null; return { midBottom: Math.round(mid.getBoundingClientRect().bottom), lastBottom: Math.round(last.getBoundingClientRect().bottom), overflow: mid.scrollHeight > mid.clientHeight + 2 }; })()`);
  b.ok(fit && fit.lastBottom <= fit.midBottom && !fit.overflow, "1280×720 in a Project: all Project pages fit", fit);
  await b.ev(`${orgButton}.click()`); await sleep(700);
  const fit2 = await b.ev(`(() => { const mid = document.querySelector("${S} [data-sidebar-middle]"); const last = document.querySelector("${S} [data-sidebar-section=members]"); return { lastBottom: Math.round(last.getBoundingClientRect().bottom), overflow: mid.scrollHeight > mid.clientHeight + 2 }; })()`);
  b.ok(fit2.lastBottom === fit.lastBottom && !fit2.overflow, "1280×720: opening Organization changes nothing in the Project pages", fit2);
  await b.shot(`p5o1-${String(++n).padStart(2, "0")}-1280-project-org`);
  if (b.done()) failed = true;
}

// 6 · Phone: Organization opens as a sheet inside the drawer.
{
  const b = await openBrowser({ port: 9883, outDir: out, user: "user-05", width: 390, height: 844 });
  await b.go("/" + P, 2800);
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "none" }, { name: "pointer", value: "coarse" }] });
  await b.click('button[aria-label="Open navigation"]'); await sleep(900);
  await b.ev(`${orgButton}?.click()`); await sleep(900);
  const sheet = await b.ev(`(() => { const p = document.querySelector("${ORG}"); if (!p) return null; const r = p.getBoundingClientRect(); return { w: Math.round(r.width), rows: p.querySelectorAll("[data-organization-row]").length, minH: Math.min(...[...p.querySelectorAll("[data-organization-row]")].map((e) => e.getBoundingClientRect().height)) }; })()`);
  b.ok(sheet && sheet.rows === 6 && sheet.w >= 260, "phone: Organization opens as a sheet with every destination", sheet);
  b.ok(sheet && sheet.minH >= 44, "phone: rows are touch-sized", sheet);
  await b.shot(`p5o1-${String(++n).padStart(2, "0")}-phone`);
  if (b.done()) failed = true;
}
process.exit(failed ? 1 : 0);
