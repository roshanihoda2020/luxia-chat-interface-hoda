// P4-P1 · Presentation dataset smoke test (review M6). With ?dataset=presentation (development build, preview on):
// 8 purposeful Projects with realistic fictional names, no placeholder names on the main pages, counts that agree
// across Home, the sidebar and the Projects panel, chats whose Project and Constellation exist, browser storage in
// its own namespace (the test dataset's saved state is never touched), and Original mode always on the test data.
// Usage: node p4p1.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const out = process.argv[2];
let n = 0;
const b = await openBrowser({ port: 9861, outDir: out, user: "user-05", width: 1440, height: 900 });
const shot = (name) => b.shot(`p4p1-${String(++n).padStart(2, "0")}-${name}`);
const P = "?core-ux=preview&ux=e";
const S = "[data-unified-sidebar]";
const placeholders = () => b.ev(`(document.body.innerText.match(/\\b(Project|Chat|Galaxy|Constellation|Output|Dashboard|Vidget|Pipeline|Data source|User) name \\d+/g) || []).slice(0, 8)`);

// 1 · Test dataset by default (no parameter): placeholder names and 48 Projects.
await b.go("/" + P, 2600);
b.ok(/All Projects\s*48/.test(await b.ev(`document.querySelector("${S} [data-sidebar-all-projects]")?.innerText.replace(/\\n/g, " ")`)), "default: the test dataset (48 Projects)");
await b.ev(`localStorage.setItem("luxia-sidebar-unified:v1:user-05:project-visits", JSON.stringify(["project-31"]))`);

// 2 · Presentation dataset.
await b.go("/" + P + "&dataset=presentation", 3000);
await shot("home");
b.ok(/All Projects\s*8/.test(await b.ev(`document.querySelector("${S} [data-sidebar-all-projects]")?.innerText.replace(/\\n/g, " ")`)), "presentation: 8 Projects");
b.ok((await placeholders()).length === 0, "Home: no placeholder names", await placeholders());
b.ok(await b.ev(`/Elena Novak/.test(document.querySelector("aside")?.innerText || "")`), "the presenter has a realistic fictional name");
await b.click(`${S} [data-sidebar-all-projects] [data-sidebar-panel-toggle]`, { scroll: false }); await sleep(700);
const panel = await b.ev(`({ count: document.querySelector("[role=navigation][aria-label=Projects] [data-panel-count]")?.innerText, az: [...document.querySelectorAll("[role=navigation][aria-label=Projects] [role=group]")].find((g) => /All Projects/i.test(g.getAttribute("aria-label")))?.querySelectorAll("[data-switcher-row]").length })`);
b.ok(panel.count === "· 8" && panel.az === 8, "Projects panel: count and list agree (8)", panel);
await shot("projects-panel");
const visits = await b.ev(`({ test: localStorage.getItem("luxia-sidebar-unified:v1:user-05:project-visits"), keys: Object.keys(localStorage).filter((k) => k.startsWith("luxia-pres:")).length })`);
b.ok(visits.keys > 0, "presentation storage lives in its own namespace (luxia-pres:)", visits);

for (const [name, route] of [["overview", "/projects/project-01"], ["chat", "/projects/project-01/constellations/con1/chats/chat-01"], ["empty-project", "/projects/project-08"], ["data-sources", "/data-sources"], ["dashboards", "/projects/project-01/dashboard"], ["pipelines", "/projects/project-01/pipelines"], ["vidgets", "/projects/project-01/vidgets"], ["conversations", "/conversations"], ["org-users", "/organization/users"]]) {
  await b.go(route + P, 3000);
  b.ok((await placeholders()).length === 0, `${name}: no placeholder names`, await placeholders());
  await shot(name);
}
// Every conversation listed belongs to an existing Project (no orphans).
await b.go("/projects/project-01" + P, 2600);
await b.click(`${S} [data-sidebar-find-chat] > button`, { scroll: false }); await sleep(700);
const rows = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label='Find a chat'] [data-find-chat-row]")].map((r) => (r.innerText.split("\\n")[1] || "").split(" · ")[1] || "")`);
const projects = ["Supplier Risk Review — EMEA", "Customer Support Insights", "Policy Library Refresh", "Market Research Q3 2026", "Market Research Q4 2026", "Field Service Knowledge Base", "Customer Feedback 2026", "Vendor Onboarding 2027", "Ask Luxia"];
b.ok(rows.length >= 20 && rows.every((p) => projects.includes(p)), "every conversation belongs to one of the 8 Projects (or Ask Luxia)", rows.filter((p) => !projects.includes(p)).slice(0, 5));

// 3 · Original mode keeps the test dataset even while the presentation dataset is selected for the tab.
await b.go("/?core-ux=original", 3000);
b.ok(!(await b.ev(`/Elena Novak|Supplier Risk Review/.test(document.body.innerText)`)) && /Project name|User name/.test(await b.ev(`document.body.innerText`)), "Original mode stays on the test dataset");
await shot("original");
// 4 · ?dataset=test returns to the test dataset.
await b.go("/" + P + "&dataset=test", 3000);
b.ok(/All Projects\s*48/.test(await b.ev(`document.querySelector("${S} [data-sidebar-all-projects]")?.innerText.replace(/\\n/g, " ")`)) && (await b.ev(`localStorage.getItem("luxia-sidebar-unified:v1:user-05:project-visits")`)) === JSON.stringify(["project-31"]), "?dataset=test returns to the test dataset; its saved state is untouched");
process.exit(b.done() ? 1 : 0);
