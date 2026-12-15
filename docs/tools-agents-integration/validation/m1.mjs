// M1 validation: foundation, scopes, permissions and feature gate.
// Needs three dev servers: the approved baseline (main 944d173) on BASELINE_URL, this branch without
// the flag on OFF_URL, and this branch with VITE_TOOLS_CONCEPT_DEMO=true on ON_URL.
//   node m1.mjs <screenshots folder>
import { openBrowser, sleep } from "../../simplified-core-ux/validation/lib.mjs";

const BASELINE = process.env.BASELINE_URL || "http://127.0.0.1:5300";
const OFF = process.env.OFF_URL || "http://127.0.0.1:5311";
const ON = process.env.ON_URL || "http://127.0.0.1:5312";
const b = await openBrowser({ port: 9451, outDir: process.argv[2], user: "user-05" });

async function open(url, wait = 2500) {
  await b.send("Page.navigate", { url });
  for (let i = 0; i < 60; i++) { if ((await b.ev(`document.body ? document.body.innerText.trim().length : 0`)) > 50) break; await sleep(500); }
  await sleep(wait);
}
const homeText = () => b.ev(`document.querySelector("main")?.innerText ?? document.body.innerText`);
const banner = () => b.ev(`!!document.querySelector("[data-tools-concept-banner]")`);
const conceptKeys = () => b.ev(`Object.keys(localStorage).filter(k=>k.includes("tools-concept")).length`);

// 1. Normal mode is identical to the approved baseline.
await open(`${BASELINE}/`);
const baseline = await homeText();
await open(`${OFF}/`);
b.ok((await homeText()) === baseline, "flag off: Home identical to 944d173");
await b.shot("m1-home-flag-off");
await open(`${OFF}/?tools-demo=concept`);
b.ok(!(await banner()), "flag off: ?tools-demo=concept does nothing");
b.ok((await conceptKeys()) === 0, "flag off: no Tools state written");
await open(`${ON}/`);
b.ok((await homeText()) === baseline, "flag on, not activated: Home identical to 944d173");
b.ok(!(await banner()), "flag on, not activated: no banner");

// 2. Gate activation and exit.
await open(`${ON}/?tools-demo=concept`);
b.ok(await banner(), "gate on: banner shown");
await b.shot("m1-gate-on");
const state = await b.ev(`(async()=>{const m=await import("/src/app/features/tools-concept/conceptStore.ts"); const s=m.getConceptState(); return s?{version:s.version,saved:s.savedConfigurations.length,hasAgents:"agents" in s}:null})()`);
b.ok(state && state.version === 3 && state.saved > 0 && !state.hasAgents, "store seeded with saved configurations (no Agent objects)", state);

// 3. Scope model, narrowing and permissions (approved decisions 3, 8, 9, 10).
const r = await b.ev(`(async()=>{
  const s = await import("/src/app/features/tools/scope.ts");
  const R = (c) => s.resolveToolSetting(c).setting;
  return {
    offTopWins: R({ organization: "off", project: "on", chat: "on" }),
    widenBlocked: s.resolveToolSetting({ organization: "off", project: "on" }).blockedWidening,
    optionalThenOn: R({ organization: "optional", constellation: "on" }),
    onThenNarrow: R({ organization: "on", project: "off", chat: "on" }),
    unset: R({}),
    labels: [s.TOOL_SETTING_LABEL.on("project"), s.TOOL_SETTING_LABEL.on("chat"), s.TOOL_SETTING_LABEL.optional("project"), s.TOOL_SETTING_LABEL.off("project")],
    levels: ["reads","creates","changes","sends","deletes"].map(s.confirmationLevelOf),
    levelStatus: s.TOOL_CONFIRMATION_MODEL_STATUS,
    categories: Object.values(s.TOOL_CATEGORY_LABEL),
    verifai: [s.canonicalToolId("verification"), s.canonicalToolId("verifai"), s.canonicalToolId("writing-assistant")],
    adminOrg: s.canAssignToolsAt("organization", { userId: "user-05" }),
    adminNoRoleProject: s.canAssignToolsAt("project", { userId: "user-05", projectRole: null }),
    owner: s.canAssignToolsAt("project", { projectRole: "Project Owner" }),
    manager: s.canAssignToolsAt("constellation", { projectRole: "Project Manager" }),
    analyst: s.canAssignToolsAt("constellation", { projectRole: "Analyst" }),
    member: s.canAssignToolsAt("project", { projectRole: "Member" }),
    memberOrg: s.canAssignToolsAt("organization", { userId: "user-04" }),
    ownChat: s.canAssignToolsAt("chat", { ownsChat: true }),
    otherChat: s.canAssignToolsAt("chat", { ownsChat: false }),
  };
})()`);
b.ok(r.offTopWins === "off" && r.widenBlocked === true, "narrowing: an Off above can't be widened", r);
b.ok(r.optionalThenOn === "on" && r.onThenNarrow === "off" && r.unset === "off", "narrowing: Optional can be turned on, lower scopes narrow, unset is Off", r);
b.ok(JSON.stringify(r.labels) === JSON.stringify(["On for this Project", "On for this chat", "Can be turned on", "Not available"]), "decision 3 labels", r.labels);
b.ok(JSON.stringify(r.levels) === JSON.stringify(["read", "write", "write", "write", "destructive"]) && r.levelStatus === "proposed", "decision 8 confirmation levels (proposed)", r.levels);
b.ok(JSON.stringify(r.categories) === JSON.stringify(["Connector", "Integration", "Extension"]), "decision 8 categories", r.categories);
b.ok(JSON.stringify(r.verifai) === JSON.stringify(["verifai", "verifai", "writing-assistant"]), "decision 9 provisional id mapping", r.verifai);
b.ok(r.adminOrg && !r.adminNoRoleProject, "Org Admin manages Organization Tools but not Project Tools without a Project role", r);
b.ok(r.owner && r.manager && !r.analyst && !r.member && !r.memberOrg, "Owner/Manager assign; Analyst and Member can't", r);
b.ok(r.ownChat && !r.otherChat, "any user assigns Tools in their own chat only", r);

// 4. Exit returns to the normal product.
await b.click("[data-tools-concept-exit]"); await sleep(2500);
b.ok(!(await banner()) && !(await b.ev(`location.search.includes("tools-demo")`)), "Exit: gate off, URL switch removed");
b.ok((await homeText()) === baseline, "after Exit: Home identical to 944d173");
process.exit(b.done());
