# Tools & Agents validation scripts

Headless Chrome checks for the Tools Concept Demo and normal-mode parity. Node 20+ (built-in
`fetch` / `WebSocket`), Google Chrome, no npm dependencies. Each run uses a fresh temporary Chrome
profile. Screenshots go to the output folder you pass (keep it outside the repo).

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `CHROME_PATH` | `C:/Program Files/Google/Chrome/Application/chrome.exe` | Chrome executable |
| `BASE_URL` | `http://127.0.0.1:5241` | Feature branch dev server |
| `ROUTES` | all | `normal-vs-baseline` only: comma-separated route names to compare (e.g. `home,tools`) |
| `WIDTHS` | `1440,390` | `normal-vs-baseline` only: viewport widths |

Feature branch server (demo flag on): `.env.development.local` with `VITE_TOOLS_CONCEPT_DEMO=true`, then
`npx vite --host 127.0.0.1 --port 5241 --strictPort`.

Baseline server for parity (`f1ce174`, separate worktree, never the working tree):

```bash
git worktree add ../luxia-baseline f1ce174
cd ../luxia-baseline && npm ci && npx vite --host 127.0.0.1 --port 5781 --strictPort
```

## Scripts

| Script | Checks |
|---|---|
| `normal-vs-baseline.mjs <out> <branchUrl> <baselineUrl>` | Normal mode (no `?tools-demo`) vs `f1ce174`: 13 screens × 1440/390, waits for render; text, navigation, pixels; no concept keys |
| `demo-composer.mjs <out>` | Universal composer on Constellation, Galaxy and Home Ask Luxia; "+" items; instructions chip; "@" one-time invocation; header ⋯ unchanged; Exit returns the baseline composer; real storage unchanged |
| `demo-home-agents.mjs <out>` | Chat shortcut tiles on the demo Home, start from a saved configuration, Tool run in Ask Luxia, manager, ready-to-use preview, real Home keys unchanged |
| `demo-galaxy-activity.mjs <out>` | Simulated Helios steps inside the existing Galaxy Activity card |
| `demo-reuse.mjs <out>` | Shortcut tiles (no Tool chips, no "Agent" wording, face-free art), manager and editor wording, Constellation Add to Home from Settings and chat ⋯, normal mode without it |
| `demo-settings.mjs <out>` | Organization management list (setup request → simulate ready, background pause, removal impact, member read-only), unified Catalog + filters, Galaxy Helios & Tools, Constellation Tools + guidance, Capsule details, one details drawer everywhere, execution mode in the Galaxy panel |
| `demo-visuals.mjs <out>` | Illustration studies A/B/C (3 surfaces × 4 tiles), no art/text overlap at every tile size and surface, Search in the Home header at 1440/1024/768/390/320 without horizontal overflow, normal Home unchanged |
| `demo-outputs.mjs <out>` | Output types with progressive preview (no modal), Save output / Not now in a Project chat, Add to a Dashboard for compatible types only, "Saved in this demo" on the Project Dashboards page, Ask Luxia preview-only, 390 px fit, normal mode unchanged, real storage untouched |

Ports used: 9791–9808.

**Parity tip:** run parity on a warm dev server. The first capture right after source edits can show
small anti-aliasing differences while Vite recompiles; re-run the affected route with `ROUTES=` (text and
navigation must still be identical). Remove the baseline worktree afterwards: `git worktree remove ../luxia-baseline`.
