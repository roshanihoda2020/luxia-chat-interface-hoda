// P5-G1 · Galaxy chat header: the settings button reads "Galaxy settings" (settings icon kept) for every role and
// Project, opens that Project's Galaxy Settings page, and Back returns to the Galaxy chat. Constellation chats keep
// their own button ("Constellation Settings" or "View settings" for read-only roles).
// Usage: node p5g1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const Q = "?core-ux=preview&ux=e";
const button = (re) => `[...document.querySelectorAll("button")].find((x) => x.offsetParent && ${re}.test(x.innerText.trim()))`;
let port = 9895, failed = 0;
for (const user of ["user-01", "user-05"]) {
  const b = await openBrowser({ port: port++, outDir: out, user, width: 1440, height: 900 });
  let checked = 0;
  for (const p of ["01", "02", "03", "05"]) {
    await b.go(`/projects/project-${p}/galaxy${Q}`, 2800);
    const path = await b.ev("location.pathname");
    if (!/\/galaxy\/?$/.test(path)) continue; // not a member, or no Galaxy chat yet
    checked++;
    const info = await b.ev(`(() => { const x = ${button("/settings$/i")}; return x ? { text: x.innerText.trim(), aria: x.getAttribute("aria-label"), icon: !!x.querySelector("svg, img, [aria-hidden=true]") } : null; })()`);
    b.ok(info?.text === "Galaxy settings" && info.aria === "Galaxy settings", `${user} project-${p}: the Galaxy chat button reads "Galaxy settings"`, info);
    b.ok(info?.icon, `${user} project-${p}: the settings icon is kept`);
    b.ok(!(await b.ev(`!!${button("/^View settings$/")}`)), `${user} project-${p}: no "View settings" on the Galaxy chat`);
    await b.ev(`${button("/^Galaxy settings$/")}?.click()`); await sleep(1500);
    const dest = await b.ev("location.pathname");
    b.ok(dest.startsWith(`/projects/project-${p}/galaxy/settings`), `${user} project-${p}: it opens this Project's Galaxy Settings`, dest);
    const page = await b.ev(`document.body.innerText`);
    b.ok(/Galaxy\s*\/\s*Settings/.test(page) && /Constellation Routing/.test(page), `${user} project-${p}: the Galaxy Settings page is shown`);
    if (user === "user-05" && p === "01") b.ok(/Read only/.test(page), "user-05 (Analyst in project-01): Galaxy Settings stays read-only");
    if (p === "01") await b.shot(`p5g1-${user}-settings`);
    await b.ev("history.back()"); await sleep(1500);
    b.ok(/\/projects\/project-\d+\/galaxy\/?$/.test(await b.ev("location.pathname")) && !!(await b.ev(`!!${button("/^Galaxy settings$/")}`)), `${user} project-${p}: Back returns to the Galaxy chat`, await b.ev("location.pathname"));
  }
  b.ok(checked > 0, `${user}: at least one Galaxy chat was checked`, checked);
  // Constellation chat buttons are unchanged.
  await b.go(`/projects/project-01/constellations/con1/chats/chat-01${Q}`, 2800);
  const con = await b.ev(`${button("/^(Constellation Settings|View settings)$/")}?.innerText.trim() ?? null`);
  b.ok(con === "Constellation Settings" || con === "View settings", `${user}: the Constellation chat keeps its settings button`, con);
  await b.go(`/projects/project-01/galaxy${Q}`, 2500);
  await b.shot(`p5g1-${user}-galaxy`);
  failed += b.done();
}
process.exit(failed ? 1 : 0);
