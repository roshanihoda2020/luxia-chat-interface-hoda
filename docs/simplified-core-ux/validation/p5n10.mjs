// P5-N10 · A chat answer never names a private Data Source the user can't access. Constellation name 01 (project-01)
// connects "Data source name 04", user-03's private source. user-05 (Analyst in project-01, no grant) must see
// "Private Data Source"; the organizational source keeps its name. Using the Constellation still needs only Project
// membership (unchanged rule). Runs in the preview and in Original mode.
// Usage: node p5n10.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
const b = await openBrowser({ port: 9879, outDir: out, user: "user-05", width: 1440, height: 900 });

for (const [mode, query] of [["preview", "?core-ux=preview&ux=e"], ["original", "?core-ux=original"]]) {
  await b.go("/projects/project-01/constellations/con1/chats/chat-01" + query, 3200);
  const box = "textarea";
  b.ok(await b.ev(`!!document.querySelector("${box}")`), `${mode}: the chat composer is available (membership is enough to use the Constellation)`);
  await b.ev(`document.querySelector("${box}").focus()`);
  await b.send("Input.insertText", { text: "Sample question about revenue" });
  await sleep(300);
  await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await sleep(2500);
  const text = await b.ev(`document.querySelector("main")?.innerText ?? document.body.innerText`);
  const answer = (text.match(/Sources considered:[^\n]*/g) ?? []).pop() ?? "";
  b.ok(/Sources considered/.test(answer), `${mode}: the answer lists its sources`, answer);
  b.ok(!/Data source name 04/.test(answer) && /Private Data Source/.test(answer), `${mode}: user-03's private source is not named`, answer);
  b.ok(/Data source name 0[1-35-9]|Data Source Name/.test(answer), `${mode}: the organizational source keeps its name`, answer);
  await b.shot(`p5n10-${mode}`);
}
// Constellation Settings (Data Sources and Access): the same rule for the connected source list and access rows.
for (const tab of ["connected-data-sources", "access"]) {
  await b.go(`/projects/project-01/constellations/con1/settings?tab=${tab}&core-ux=preview&ux=e`, 3200);
  const page = await b.ev(`document.body.innerText`);
  b.ok(!/Data source name 04/.test(page), `Constellation Settings (${tab}): user-03's private source is not named`);
  b.ok(/Private Data Source/.test(page), `Constellation Settings (${tab}): it reads "Private Data Source"`);
  await b.shot(`p5n10-settings-${tab}`);
}
process.exit(b.done() ? 1 : 0);
