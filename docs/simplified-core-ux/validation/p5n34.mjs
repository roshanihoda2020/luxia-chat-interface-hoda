// P5-N34 · The Capsule's unsaved-changes guard fires only after a real edit. Expanding the Capsule (which mounts the
// Instructions section) is not an edit, at 1280×720 and at 1440×900; a real edit still asks before leaving.
// Usage: node p5n34.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const E = "?core-ux=preview&ux=e";
const S = "nav[data-unified-sidebar]";
let failed = false;

for (const [w, h] of [[1280, 720], [1440, 900]]) {
  const b = await openBrowser({ port: w === 1280 ? 9885 : 9886, outDir: out, user: "user-05", width: w, height: h });
  const dialogText = () => b.ev(`document.querySelector("[role=alertdialog], [role=dialog]")?.innerText ?? ""`);
  const path = () => b.ev("location.pathname");
  const open = async () => {
    await b.go("/projects/project-01/constellations/con1/chats/chat-01" + E, 3200);
    // Open the Capsule if it starts collapsed, then expand the Instructions section.
    if (!(await b.ev(`!!document.querySelector('[aria-label="Expand instruction"]')`))) {
      await b.ev(`document.querySelector('[data-luxia-inspector] button[aria-expanded="false"], button[aria-label*="Expand Constellation"], button[aria-label*="Show Constellation"], button[aria-label*="Open Capsule"]')?.click()`); await sleep(800);
    }
    await b.click('[aria-label="Expand instruction"]'); await sleep(800);
  };

  // 1 · Expanding only: leaving needs no confirmation.
  await open();
  b.ok(await b.ev(`!!document.querySelector("[data-luxia-inspector] textarea")`), `${w}×${h}: the Capsule's Instructions are open`);
  const before = await path();
  await b.click(`${S} button[aria-label="Home"]`, { scroll: false }); await sleep(1200);
  b.ok(!/Discard unsaved/.test(await dialogText()) && (await path()) !== before, `${w}×${h}: expanding the Capsule is not an edit (no discard warning)`, { dialog: (await dialogText()).slice(0, 60), path: await path() });

  // 2 · A real edit still asks first.
  await open();
  await b.type("[data-luxia-inspector] textarea", "Unsaved edit"); await sleep(500);
  const before2 = await path();
  await b.click(`${S} button[aria-label="Home"]`, { scroll: false }); await sleep(1200);
  b.ok(/Discard unsaved Constellation changes\?/.test(await dialogText()) && (await path()) === before2, `${w}×${h}: a real edit still asks before leaving`);
  await b.shot(`p5n34-${w}-edit-guard`);
  if (b.done()) failed = true;
}
process.exit(failed ? 1 : 0);
