# Preserved implementation versions

| ID | What | How to restore |
|---|---|---|
| V0 | `50f096c`, the first expert audit's baseline | `git checkout 50f096c` (read-only inspection) |
| V1 | `9b41053`, the reviewed checkpoint after the final expert validation | `git checkout 9b41053` |
| V2 | V1 plus the late Tile Agent's changes, which were never committed or reviewed | see below |

## V2: late Tile Agent changes (preserved, not applied)
`V2-late-tile-agent.patch` is the exact working-tree diff against `9b41053`, as found on 11 Dec 2026
(sha1 of `git diff 9b41053`: `aa269af6c37d7e9358b1378eb8b4d751885de8b9`). It is byte-identical to the copy in
`Luxia_UX_Expert_Layout_and_Onboarding_Audit.zip`, at `10_Implementation_Versions/B_Late_Tile_Agent_uncommitted/`.

It touches three files:
- `ProjectOverviewTiles.tsx`: the ready-state composition, fixed 370 / 136 px card heights, and the Galaxy instruction hidden.
- `HomePage.tsx`: Ask Luxia's introduction is hidden for any user who has a Project.
- `validation/m4.mjs`: five checks.

To recover V2 on its own:
```
git checkout 9b41053 -- src/app/features/project-overview/ProjectOverviewTiles.tsx \
  src/app/features/home/HomePage.tsx docs/simplified-core-ux/validation/m4.mjs
git apply docs/simplified-core-ux/versions/V2-late-tile-agent.patch
```

The Refined Architecture R work does **not** apply V2. The owner rejected:
- the fixed pixel heights;
- the readiness rule based on Project existence;
- artificial empty space and clipping;
- hard-coded layout rules that bypass the tile catalog.

Its useful idea, a ready-state geometry that keeps the Galaxy in a predictable place, is reconsidered in M3 using catalog presets.
