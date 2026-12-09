// Visual refinement (Tools Concept Demo): illustration studies A/B/C (real tiles × sizes × surfaces),
// no art/text overlap, no faces, Search in the Home header (field on wide screens, button ≤767px),
// normal Home unchanged.
// Usage: node demo-visuals.mjs <outDir>
import { openBrowser, sleep } from "./lib.mjs";
const OUT = process.argv[2] || "out/visuals";
const b = await openBrowser({ port: 9807, outDir: OUT });
const before = await (async () => { await b.go("/"); return b.realKeys(); })();

// Art never overlaps text inside a shortcut tile.
const overlaps = () => b.ev(`(()=>{const hit=[];for(const tile of document.querySelectorAll("[data-agent-tile],[data-agents-collection]")){const arts=[...tile.querySelectorAll("svg[data-config-art],svg[data-config-mark],svg[data-config-cluster]")].map(e=>e.getBoundingClientRect());const texts=[...tile.querySelectorAll("span,p,button,h3")].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>({r:e.getBoundingClientRect(),t:e.textContent.trim().slice(0,20)}));for(const a of arts)for(const x of texts){const r=x.r;if(r.width&&a.width&&r.left<a.right-1&&r.right>a.left+1&&r.top<a.bottom-1&&r.bottom>a.top+1)hit.push(x.t)}}return hit})()`);

await b.go("/?tools-demo=concept", 3000);
b.ok((await overlaps()).length === 0, "Home: no art/text overlap", await overlaps());

// ── Illustration studies ──
b.ok(await b.click("[data-tools-concept-studies]"), "open studies");
await sleep(1200);
const studies = await b.ev(`[...document.querySelectorAll("[data-study]")].map(e=>e.getAttribute("data-study")+":"+e.querySelectorAll("[data-study-row]").length+":"+e.querySelectorAll("[data-agent-tile],[data-agents-collection]").length)`);
b.ok(JSON.stringify(studies) === JSON.stringify(["A:3:12", "B:3:12", "C:3:12"]), "3 studies × 3 surfaces × 4 tiles", studies);
const surfaces = await b.ev(`[...new Set([...document.querySelectorAll("[data-illustration-studies] [data-home-tile-surface]")].map(e=>e.getAttribute("data-home-tile-surface")))].sort()`);
b.ok(JSON.stringify(surfaces) === JSON.stringify(["default", "featured", "soft"]), "Default, Soft and Featured", surfaces);
b.ok((await overlaps()).length === 0, "studies: no art/text overlap", await overlaps());
b.ok(!(await b.ev(`!!document.querySelector("[data-illustration-studies] [data-agent-art]")`)), "no legacy character art");
await b.shot("01-studies-overview");
for (const id of ["A", "B", "C"]) {
  await b.ev(`document.querySelector('[data-study="${id}"]').scrollIntoView({block:"start"})`); await sleep(400);
  await b.shot(`02-study-${id}-default`);
  await b.ev(`document.querySelector('[data-study-row="${id}-featured"]').scrollIntoView({block:"center"})`); await sleep(400);
  await b.shot(`03-study-${id}-soft-featured`);
}
b.ok(await b.click("[data-illustration-studies-close]"), "close studies");
b.ok(!(await b.ev(`!!document.querySelector("[data-illustration-studies]")`)), "studies closed");

// ── Search in the Home header ──
const searchTop = () => b.ev(`(()=>{const s=document.querySelector("[data-home-header-search] input");const hero=document.querySelector("#home-ask-input");if(!s||!s.offsetParent||!hero)return null;return {search:Math.round(s.getBoundingClientRect().top),hero:Math.round(hero.getBoundingClientRect().top)}})()`);
const pos = await searchTop();
b.ok(pos && pos.search < pos.hero && pos.search < 120, "1440: Search in the header, above Ask Luxia", pos);
b.ok(!(await b.ev(`!!document.querySelector("[data-home-search]:not([data-home-search=header])")`)), "no second search section below the hero");
await b.type("[data-home-header-search] input", "Project");
await sleep(500);
b.ok(await b.ev(`document.querySelectorAll("#luxia-home-search-results [role=option], [id^=luxia-home-search-option]").length > 0`), "search results open");
await b.shot("04-home-search-header-1440");
await b.type("[data-home-header-search] input", "");
for (const width of [1024, 768, 390, 320]) {
  await b.viewport(width, width < 600 ? 844 : 1000); await sleep(700);
  const state = await b.ev(`({field:!!document.querySelector("[data-home-header-search] input")?.offsetParent,toggle:!!document.querySelector("[data-home-header-search-toggle]")?.offsetParent,overflow:document.documentElement.scrollWidth>innerWidth})`);
  if (width >= 768) b.ok(state.field && !state.toggle, `${width}: field visible`, state);
  else {
    b.ok(!state.field && state.toggle, `${width}: Search button instead of the field`, state);
    await b.click("[data-home-header-search-toggle]"); await sleep(400);
    b.ok(await b.ev(`document.activeElement===document.querySelector("[data-home-header-search-mobile] input")`), `${width}: expanded field focused`);
  }
  b.ok(!state.overflow, `${width}: no horizontal overflow`);
  await b.shot(`05-home-header-${width}`);
  if (width < 768) { await b.click("[data-home-header-search-toggle]"); await sleep(300); }
}
await b.viewport(1440, 1000);

await b.go("/");
b.ok(before === (await b.realKeys()), "real (non-concept) storage unchanged");
await b.ev("sessionStorage.clear()");
await b.go("/", 2500);
b.ok(!(await b.ev(`!!document.querySelector("[data-home-header-search],[data-tools-concept-studies]")`)) && (await b.ev(`!!document.querySelector("input[aria-label='Search Projects, Galaxies, Chats, and Constellations']")`)), "normal Home: Search unchanged below the hero");
process.exit(b.done() ? 1 : 0);
