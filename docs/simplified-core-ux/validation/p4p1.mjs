// P4-P1 · Presentation dataset smoke test. With ?dataset=presentation (development build, preview on): a small,
// generic dataset for developer presentations: 4 Projects with numbered names ("Project Name 01", "Chat Name 01",
// "Constellation Name 01", …) and Lorem ipsum descriptions, no placeholder names on the main pages, counts that agree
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

// The number of Projects the Projects panel offers (each listed once).
const projectCount = async () => { await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(700); const c = await b.ev(`new Set([...document.querySelectorAll("[role=navigation][aria-label=Projects] [data-switcher-row]")].map((e) => e.getAttribute("aria-label").split(",")[0])).size`); await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(400); return c; };

// 1 · Test dataset by default (no parameter): placeholder names and 48 Projects.
await b.go("/" + P, 2600);
b.ok((await projectCount()) === 48, "default: the test dataset (48 Projects)");
await b.ev(`localStorage.setItem("luxia-sidebar-unified:v1:user-05:project-visits", JSON.stringify(["project-31"]))`);

// 2 · Presentation dataset.
await b.go("/" + P + "&dataset=presentation", 3000);
await shot("home");
b.ok((await projectCount()) === 4, "presentation: 4 Projects");
b.ok((await placeholders()).length === 0, "Home: no placeholder names", await placeholders());
b.ok(await b.ev(`/\\bUser Name 05\\b/.test(document.querySelector("aside")?.innerText || "")`), "the presenter has a generic numbered name (User Name 05)");
b.ok(await b.ev(`/\\bProject Name 01\\b/.test(document.body.innerText) && !/Supplier|Market Research|Elena Novak/.test(document.body.innerText)`), "Home uses numbered sample names, no business scenarios");
await b.click(`${S} [data-sidebar-projects] > button`, { scroll: false }); await sleep(700);
const panel = await b.ev(`({ rows: document.querySelectorAll("[role=navigation][aria-label=Projects] [data-switcher-row]").length, unique: new Set([...document.querySelectorAll("[role=navigation][aria-label=Projects] [data-switcher-row]")].map((e) => e.getAttribute("aria-label").split(",")[0])).size })`);
b.ok(panel.rows === 4 && panel.unique === 4, "Projects panel: each of the 4 Projects listed once", panel);
await shot("projects-panel");
const visits = await b.ev(`({ test: localStorage.getItem("luxia-sidebar-unified:v1:user-05:project-visits"), keys: Object.keys(localStorage).filter((k) => k.startsWith("luxia-pres:")).length })`);
b.ok(visits.keys > 0, "presentation storage lives in its own namespace (luxia-pres:)", visits);

for (const [name, route] of [["overview", "/projects/project-01"], ["chat", "/projects/project-01/constellations/con1/chats/chat-01"], ["empty-project", "/projects/project-04"], ["data-sources", "/data-sources"], ["dashboards", "/projects/project-01/dashboard"], ["pipelines", "/projects/project-01/pipelines"], ["vidgets", "/projects/project-01/vidgets"], ["conversations", "/conversations"], ["org-users", "/organization/users"]]) {
  await b.go(route + P, 3000);
  b.ok((await placeholders()).length === 0, `${name}: no placeholder names`, await placeholders());
  await shot(name);
}
// Neutral descriptions; Project 04 is the new, empty Project; Project 01 keeps only a few Constellations.
await b.go("/projects/project-01" + P, 2600);
b.ok(await b.ev(`/Lorem ipsum dolor sit amet/.test(document.body.innerText)`), "Overview: the sample description is Lorem ipsum");
await b.go("/projects/project-04" + P, 2600);
b.ok(await b.ev(`!/Constellation Name \\d{2}/.test(document.querySelector("main")?.innerText || "")`), "Project 04 starts empty (no Constellations)");
// Every conversation listed belongs to an existing Project (no orphans).
await b.go("/projects/project-01" + P, 2600);
await b.click(`${S} [data-sidebar-search] > button`, { scroll: false }); await sleep(700);
const rows = await b.ev(`[...document.querySelectorAll("[role=navigation][aria-label='Search'] [data-find-chat-row]")].map((r) => (r.innerText.split("\\n")[1] || "").split(" · ")[0].trim())`);
const projects = ["Project Name 01", "Project Name 02", "Project Name 03", "Ask Luxia"];
b.ok(rows.length >= 6 && rows.length <= 20 && rows.every((p) => projects.includes(p)), "a few conversations, each in Project 01–03 (or Ask Luxia)", { n: rows.length, odd: rows.filter((p) => !projects.includes(p)).slice(0, 5) });

// 3 · Original mode keeps the test dataset even while the presentation dataset is selected for the tab.
await b.go("/?core-ux=original", 3000);
b.ok(!(await b.ev(`/\\bUser Name 05\\b|Lorem ipsum/.test(document.body.innerText)`)) && /Project name|User name/.test(await b.ev(`document.body.innerText`)), "Original mode stays on the test dataset");
await shot("original");
// 4 · ?dataset=test returns to the test dataset.
await b.go("/" + P + "&dataset=test", 3000);
b.ok((await projectCount()) === 48 && (await b.ev(`localStorage.getItem("luxia-sidebar-unified:v1:user-05:project-visits")`)) === JSON.stringify(["project-31"]), "?dataset=test returns to the test dataset; its saved state is untouched");
process.exit(b.done() ? 1 : 0);
