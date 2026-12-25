# Chapter 7 — 超未来・軌道都市

## Intent
Reach the ultra-future era and identify the intelligence manipulating the time gates. Use the advanced orbital city to connect clues from earlier chapters, and make Rize, Gear, and Zelevan's combined abilities matter in the chapter's final encounter.

## Narrative constraints
- Preserve Chapters 1–6 and all save compatibility.
- The city is technologically advanced but lived-in; show civilians, transport systems, service drones, and infrastructure rather than an empty sci-fi arena.
- The antagonist remains partially hidden. The chapter reveals a designation and motive, not the final identity.
- Keep the Queen/Celia truth for the later chapters.

## Chapter flow
1. Enter the ultra-future orbital city through the village time ring.
2. Meet the city's holographic civic intelligence, ORA, which reports that three memory archives have been corrupted.
3. Recover three unique data shards across the city and reconstruct the system's last uncorrupted message.
4. Defeat the orbital sentinel drone protecting the central memory core.
5. Restore the core. ORA reveals that an unknown operator is deliberately synchronizing the eras and calls the operator 'The Conductor'.
6. Return through the time gate to the knight-era village and complete Chapter 7.

## Map and state
- Add MapId 'ultra-future' with isolated world-space bounds.
- Add `futureData` as a three-bit mask (0–7), default 0 for old saves.
- Chapter stages 45–52 represent entry, ORA, data shards, sentinel, core, revelation, return, and completion.
- No new party member in this chapter; Asha, Rize, Gear, and Zelevan remain followers.
- Preserve all previous map IDs and progress masks.

## World design
- Vertical neon skyline, glass towers, skybridges, maglev rails, holographic signage, energy gardens, starfield, and luminous transit hubs.
- Use cyan, violet, and warm gold accents; make the architecture clean and high-tech, distinct from the canal city and time rift.
- Three data shard nodes should be clearly readable and distinct.
- Orbital sentinel is a hovering drone/construct, not another humanoid.

## Combat
- Reuse existing enemy telegraphs and party skills.
- Boss has a separate HP pool and is defeated without a final retaliation.
- Ensure the battle HUD and controls remain usable on narrow iPhone screens.

## Acceptance
- Unit tests cover ultra-future map bounds, legacy defaults, map/save roundtrip, invalid map IDs, futureData clamping, and unique data-shard activation.
- Playwright covers entry, ORA, all data shards, sentinel battle, core restoration, revelation, and return.
- Typecheck, unit tests, production build, Chromium/WebKit E2E pass.
- No regression to previous maps, followers, or saves.