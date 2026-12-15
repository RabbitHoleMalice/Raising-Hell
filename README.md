# Raising Hell

A Voodoo Boys / Pacifica-inspired daemon build library and analyzer.

## Current source data
The current seed snapshot is generated from the connected Google Sheet **Daemon Powers**. At the time of import it contains:
- 8 daemon types: Bastion, Frost, Volt, Pyre, Swarm, Ghost, Rot, Leo
- Levels 1–10 represented for every daemon
- 147 named powers currently entered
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

## Level progression and recommendation model

Daemons advance through **levels 1–10**, gaining **one stat point at each level**, assigned to Integrity, Firewall, Force or Clock.

Every level also offers a **move decision**: learn an available move or **Skip — keep powers unchanged**. A daemon can equip **no more than four powers at any time**. A learned move fills a free slot; once all four slots are filled, choosing another move **replaces one existing slot**.

Recommended paths now search through add/skip/replace decisions as well as stat allocations. Recommendations show the final four-slot loadout and the full progression history, including replacement decisions. The heuristic weighs final equipped power categories, description cues, doctrine weights and interactions. It never counts discarded earlier moves as active in the final build analysis.

Manual mode provides a stat choice, move-or-skip decision and, when required, an explicit occupied-slot replacement selector at each level. The four final equipped powers are displayed separately from the move history, and only those active powers count toward final synergy and role coverage.

**Daemon Synergy** applies the same four-slot final-loadout optimizer to each selected daemon and optional doctrine, including Jolt/Volt naming compatibility, before comparing two- or three-daemon team synergy. Future unknown daemons remain provisional. Scores are relative heuristics, not guaranteed battle results.


### Stealth doctrine

**Stealth** is available in both the Library and Daemon Synergy doctrine selectors. It favors concealment, infiltration, silent disruption, evasive movement, trace masking and controlled disengagement. The recommendation engine emphasizes **Control** and **Weaken** powers, with Clock as its highest-priority stat. Ability text that mentions stealth, invisibility, cloaking, evasion, detection avoidance, jamming or similar effects receives additional weight.

Like every other doctrine, Stealth follows the ten-level progression and limits the final equipped loadout to **four powers**, with skip and replacement decisions. Recommendations are heuristic and depend on documented powers; stealth effects are never invented when a daemon does not have them.

## Source synchronization and manual editing
The **Data** page includes authenticated actions to:
- Fetch the current `Daemon Powers` Google spreadsheet from its public CSV export through the `raising-hell-sheet-sync` Edge Function.
- Upsert its daemon/level/power choices into the isolated database, keeping intentionally blank power slots.
- Open and edit any level directly in the browser.
- Preserve manually edited power slots during subsequent spreadsheet syncs through the `manual_override` flag. Only changed slots are marked as manual.

Both operations require an authenticated user listed in `raising_hell.admins`. The live source is currently accessible through Google link sharing; if that sharing changes, the sync button reports an error instead of deleting records.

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
