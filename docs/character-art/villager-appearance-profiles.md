# Village resident appearance profiles

The village currently has eight resident slots. Their appearance data lives in
`src/game/villager-appearances.ts` rather than being inferred from array indexes
inside the GLTF loading routine.

Each profile defines:

- head rig selection (`isFemale`) and profession model (`isGuard`)
- an individual body scale
- the hair and facial-hair asset names and hair tint
- a distinct outfit tint
- optional profession-specific headgear

The array order intentionally maps to the eight resident spawn slots created in
`src/main.ts`. If the spawn order changes, update the profiles and the
`villager-appearances.test.ts` assertions together.

The profile tests protect against accidental duplicate outfit palettes, invalid
hair rig selection, and loss of the guard and scholar headgear distinctions.
