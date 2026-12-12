# Raising Hell

A Voodoo Boys / Pacifica-inspired daemon build library and analyzer.

## Current source data
The current seed snapshot is generated from the connected Google Sheet **Daemon Powers**. At the time of import it contains:
- 8 daemon types: Bastion, Frost, Volt, Pyre, Swarm, Ghost, Rot, Leo
- Levels 2–10 represented for every daemon
- 102 named powers currently entered
- 7 explicit power categories: Hit, Weaken, Guard, Heal, Wall, Boost, Control
- Many intentionally incomplete ability/category fields; blank level rows are preserved so they can be completed later

## Build doctrines
The present power taxonomy supports six high-level build doctrines:
1. **Strong Offense** — Hit + Boost with Weaken setup
2. **Strong Defense** — Guard + Heal + Wall
3. **Control & Debuffs** — Control + Weaken with space denial
4. **Healing & Buffs** — Heal + Boost with defensive sustain
5. **Protection** — Wall + Guard + Control/Heal
6. **Hybrid / Adaptive** — balanced multi-role coverage

## Recommendation engine
Recommended builds use a bounded path search across all populated levels. It scores doctrine weights, ability-description cues, and cross-level synergies such as Boost→Hit, Weaken→Hit, Guard+Wall, Guard+Heal, Control+Weaken, Heal+Boost, and Wall+Control.

Manual mode lets a user choose powers per level and reports primary/secondary build identity, category distribution, detected synergy, missing role coverage, specialization vs. hybridization, and confidence warnings when source data is incomplete.

## Database architecture
Raising Hell shares the Nanchon Supabase project without sharing application tables.

Physical Raising Hell data is stored only in the `raising_hell` schema:
- `raising_hell.daemons`
- `raising_hell.daemon_levels`
- `raising_hell.powers`
- `raising_hell.build_profiles`
- `raising_hell.synergy_rules`
- `raising_hell.admins`

The browser uses narrowly scoped `public.raising_hell_*` views/RPCs. Nanchon ledger tables keep their existing RLS and are never referenced by Raising Hell.

Public users are read-only. Writes require Supabase authentication plus explicit membership in `raising_hell.admins`. Nanchon ledger membership is not inherited.

## Admin entry
The Entry page uses the same username/password login as Nanchon and accepts:
- Level
- Daemon
- Power 1 / Abilities / Category
- Power 2 / Abilities / Category
- Power 3 / Abilities / Category

## Deployment
The static frontend deploys to GitHub Pages from `.github/workflows/pages.yml`.

Public site target:
`https://rabbitholemalice.github.io/Raising-Hell/`

The frontend contains no service-role or secret key. Only the Supabase publishable key is used client-side; RLS and authenticated RPCs protect writes.

## Attribution
Project source/creator attribution: `jⒶ883rw0c%7C<`
