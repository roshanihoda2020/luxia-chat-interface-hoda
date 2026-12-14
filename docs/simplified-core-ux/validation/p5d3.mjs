// P5-D3 · Replay guided setup (Account menu) walks the tips once each: no tip is shown twice in a row (the first tip
// used to appear read-only with "Back to current step", then again live). Checked after "Explore on my own" and after
// starting setup and closing it, on desktop and phone.
// Usage: node p5d3.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const Q = "?core-ux=preview&ux=e";
let failed = 0, port = 9905;
const key = async (b, k, code, vk) => { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
for (const [W, H, MODE] of [[1440, 900, "alone"], [1440, 900, "started"], [390, 844, "alone"]]) {
  const b = await openBrowser({ port: port++, outDir: out, user: "user-06", width: W, height: H });
  const substep = () => b.ev(`document.querySelector("[data-core-ux-guide-substep]")?.getAttribute("data-core-ux-guide-substep") ?? null`);
  const primary = () => b.ev(`document.querySelector("[data-core-ux-guide-primary]")?.innerText.trim() ?? null`);
  const review = () => b.ev(`!!document.querySelector("[data-core-ux-guide-review]")`);
  await b.go("/" + Q, 3000);
  if (MODE === "alone") { await b.click("[data-core-ux-explore-alone]"); await sleep(1000); }
  else {
    await b.click("[data-core-ux-start-setup]"); await sleep(900);
    await b.click("[data-core-ux-guide-close]"); await sleep(600);
  }
  if (W < 600) { await b.ev(`document.querySelector("[data-luxia-nav-opener]")?.click()`); await sleep(900); }
  await b.click('[aria-label^="Account menu"]'); await sleep(600);
  await b.click("[data-core-ux-replay-setup]"); await sleep(1200);
  const seen = [];
  for (let i = 0; i < 8; i++) {
    const s = await substep();
    if (!s) break;
    seen.push(`${s}${(await review()) ? "(review)" : ""}`);
    const p = await primary();
    if (!p) break;
    await b.click("[data-core-ux-guide-primary]"); await sleep(900);
  }
  const ids = seen.map((x) => x.replace("(review)", ""));
  const repeats = ids.filter((id, i) => i > 0 && id === ids[i - 1]);
  b.ok(seen.length > 0, `${W} ${MODE}: Replay shows the guide`, seen);
  b.ok(repeats.length === 0, `${W} ${MODE}: no tip is shown twice in a row`, seen);
  b.ok(!/\(review\)/.test(seen[0] ?? "") || ids.indexOf(ids[0], 1) === -1, `${W} ${MODE}: the first tip is not shown read-only and then again live`, seen);
  await b.shot(`p5d3-${W}-${MODE}`);
  failed += b.done();
}

// A fresh first-time user (tour not finished), desktop: review of an earlier tip, then (new profile) Skip tour.
for (const CASE of ["review", "skip"]) {
  const W = 1440;
  const b = await openBrowser({ port: port++, outDir: out, user: "user-06", width: W, height: 900 });
  const substep = () => b.ev(`document.querySelector("[data-core-ux-guide-substep]")?.getAttribute("data-core-ux-guide-substep") ?? null`);
  const review = () => b.ev(`!!document.querySelector("[data-core-ux-guide-review]")`);
  await b.go("/" + Q, 3000);
  await b.click("[data-core-ux-explore-alone]"); await sleep(1000);
  await b.click('[aria-label^="Account menu"]'); await sleep(600);
  await b.click("[data-core-ux-replay-setup]"); await sleep(1200);
  const first = { id: await substep(), review: await review() };
  b.ok(first.id === "orientation:navigation" && !first.review, `${CASE}: Replay opens the first tip live`, first);
  if (CASE === "review") {
    // From the second live tip, Back shows the first tip read-only, and Next returns to the live one.
    await b.click("[data-core-ux-guide-primary]"); await sleep(900);
    const second = await substep();
    await b.ev(`document.querySelector("[data-core-ux-guide-back]")?.click()`); await sleep(900);
    const earlier = { id: await substep(), review: await review() };
    b.ok(earlier.id === first.id && earlier.review, `review: Back from ${second} shows the first tip read-only`, earlier);
    await b.click("[data-core-ux-guide-primary]"); await sleep(900);
    const live = { id: await substep(), review: await review() };
    b.ok(live.id === second && !live.review, "review: Next returns to the live tip", live);
  } else {
    // Skip tour right after Replay: the tour never comes back as an "earlier" tip.
    b.ok(await b.ev(`!!document.querySelector("[data-core-ux-guide-skip]")`), "skip: the first tip after Replay offers Skip tour");
    await b.ev(`document.querySelector("[data-core-ux-guide-skip]")?.click()`); await sleep(1500);
    const afterSkip = { id: await substep(), review: await review() };
    b.ok(Boolean(afterSkip.id) && !afterSkip.id.startsWith("orientation") && !afterSkip.review, "skip: after Skip tour the next live step is shown, not a tour tip", afterSkip);
    await b.shot("p5d3-1440-after-skip");
  }
  failed += b.done();
}
process.exit(failed ? 1 : 0);
