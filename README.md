# Raising Hell

A Voodoo Boys / Pacifica-inspired daemon build library and analyzer.

## Current source data
The current live catalog was refreshed and checked on December 17, 2026. It contains:
- 8 daemon types: Bastion, Frost, Volt, Pyre, Swarm, Ghost, Rot, Leo
- Levels 1–10 represented for every daemon
- 240 named powers (30 per daemon), with ability descriptions and categories for every move
- 7 explicit power categories: Hit, Weaken, Guard, Heal, Wall, Boost, Control
- 10 levels × 3 choices per daemon; original power records are preserved across doctrine changes

## Build doctrines

The live catalog now has **17 doctrine paths**: the original Strong Offense, Strong Defense, Control & Debuffs, Healing & Buffs, Protection, Hybrid / Adaptive and Stealth, plus:

1. **Condition Warfare** — status application followed by a move that exploits conditions.
2. **Tempo / Initiative** — own Clock boosts, enemy Clock reductions, first-action pressure, and speed-scaled attacks.
3. **Firewall Assault** — Firewall boosting and attacks explicitly using Firewall as Force.
4. **Attrition / Leech** — damage, life-steal, integrity recovery and defensive sustain.
5. **Lockdown / Containment** — swap/recall denial, jackout prevention, move locks and forced deck returns.
6. **Blackwall Breach** — documented Blackwall-damage attacks and supporting containment.
7. **Relay / Handoff** — explicitly transferrable buffs, especially Rot and Swarm handoff moves.
8. **Execution / Finisher** — target-health thresholds, percentage damage and enemy-defense softening.
9. **Counterstrike** — reflective/reactive defenses, conditional retaliation and recovery.
10. **Momentum / Buff Stack** — self-buffs followed by attacks that explicitly gain strength per active buff.

The database contains **33 doctrine-specific category synergy rules**, and `src/power-analysis.js` now derives **named mechanic-level combinations from actual power descriptions** rather than category labels alone. A doctrine is marked provisional if its core ability is not documented for the selected daemon. Alternative supported paths and candidate two-power routes are shown under Library analysis.

The Synergy tab scores the *final four powers* on each daemon, displays named cross-daemon move combos with prerequisite warnings, and first prefilters replacements before running complete build searches.

See [Synergy Research](docs/SYNERGY_RESEARCH.md) for evidence-based examples and caveats.

## Level progression and recommendation model

Daemons advance through **levels 1–10**, gaining **one stat point at each level**, assigned to Integrity, Firewall, Force or Clock.

Every level also offers a **move decision**: learn an available move or **Skip — keep powers unchanged**. A daemon can equip **no more than four powers at any time**. A learned move fills a free slot; once all four slots are filled, choosing another move **replaces one existing slot**.

Recommended paths now search through add/skip/replace decisions as well as stat allocations. Recommendations show the final four-slot loadout and the full progression history, including replacement decisions. The heuristic weighs final equipped power categories, description cues, doctrine weights and interactions. It never counts discarded earlier moves as active in the final build analysis.

Manual mode provides a stat choice, move-or-skip decision and, when required, an explicit occupied-slot replacement selector at each level. The four final equipped powers are displayed separately from the move history, and only those active powers count toward final synergy and role coverage.

**Daemon Synergy** applies the same four-slot final-loadout optimizer to each selected daemon and optional doctrine, including Jolt/Volt naming compatibility, before comparing two- or three-daemon team synergy. Future unknown daemons remain provisional. Scores are relative heuristics, not guaranteed battle results.


### Stealth doctrine

**Stealth** is available in both the Library and Daemon Synergy doctrine selectors. It favors concealment, infiltration, silent disruption, evasive movement, trace masking and controlled disengagement. The recommendation engine emphasizes **Control** and **Weaken** powers, with Clock as its highest-priority stat. Ability text that mentions stealth, invisibility, cloaking, evasion, detection avoidance, jamming or similar effects receives additional weight.

Like every other doctrine, Stealth follows the ten-level progression and limits the final equipped loadout to **four powers**, with skip and replacement decisions. Recommendations are heuristic and depend on documented powers; stealth effects are never invented when a daemon does not have them.

## Purpose-led team recommendation

The **Synergy** tab includes **Create My Team**, a mission-led recommender beneath the manual three-daemon selectors. It offers **three purpose dropdowns in one row**:

1. **Team purpose** — required; defines the team's main mission.
2. **Secondary purpose** — optional; provides a supporting objective.
3. **Additional team purpose** — optional; adds a third, lower-weight objective.

**No doctrine selection is required or offered in Create My Team.** The app assigns complementary doctrines to all three suggested daemons automatically based on the selected purposes, documented move mechanics, and doctrine profiles. The primary purpose receives the most weight, followed by the secondary and additional purposes. Optional purposes may be left blank.

Recommendations use the existing 240-move catalog and verify each selected daemon's final four-slot build through the level-1-to-10 path optimizer. The **Apply to Team Analysis** action fills the existing manual daemon and doctrine selectors, where the runner can modify the team or remove a member to compare a pair.

The tool is **read-only**, with no changes to source powers, admin permissions, the Vault or Nanchon data. Future daemon types without documented moves remain excluded from firm recommendations. Results are comparative, not guaranteed combat outcomes.

## Countermeasures // Enemy build reconstruction

The former **Vault** tab is replaced by **Countermeasures**. Its original database tables and records remain intact: this release removes the Vault UI and handlers, **not the underlying inventory data**.

**Enemy observation**: all seven input fields are optional: daemon type, four free-text descriptions of observed powers, the ability focus, and observed attack damage. A runner may enter any subset. If the entire form is blank, the tool asks for a clue instead of fabricating an opponent.

**Enemy build inference**: the client compares observed text with every documented move's name and description (filtered by daemon type when known), maps likely ability categories, and identifies a tentative doctrine and up to four active power slots. Similarity percentages are text-match strength, **not** empirical identification confidence. Unobserved or low-confidence slots remain visibly unknown.

**Counter-build recommendations**: the engine compares published daemon type advantages, the enemy's documented threats, power descriptions and mechanic-level counters (e.g., removing buffs, clearing conditions, disrupting an attack, revealing vanished enemies). It proposes up to three viable legal four-power configurations. These may be different doctrines for one daemon or several daemon types, depending on evidence and effectiveness.

**Custom build evaluation**: select your daemon, up to four known power choices and/or a doctrine. The page tests that configuration against the estimated enemy and shows strengths, vulnerabilities, an illustrative percentage and a confidence-sensitive range. Unknown tactics can be noted but are not silently counted as documented abilities. Multiple powers from the same level are rejected because the game offers one move decision per level.

**Percentage disclaimer**: reported "success" figures are **heuristic comparison scores expressed as illustrative percentages**. They are not trained on measured game results, not actual statistical win probabilities, and cannot account for all encounter variables. A wide estimate range is displayed when enemy intelligence is incomplete.

**Privacy / data integrity**: Countermeasures uses the existing public, read-only power catalog in the browser. Observation text, inference results and custom tests are not submitted to Supabase or persisted. The original Vault records, power library, doctrines, manual overrides and Nanchon records are untouched.

Detailed rules and examples are in [Countermeasures methodology](docs/COUNTERMEASURES.md).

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

## Papa Legba landing page

The application opens by default on the **Papa Legba Access Protocol** splash page, based on the approved preview. The splash repeats the VDB access/use restrictions and the in-character provenance notice, including the exception that VDB members may use review-access information in character.

The shared navigation header continues to open the **Library**, **Entry**, **Data**, **Countermeasures**, and **Synergy** pages. The Raising Hell title/logo returns to the splash. Direct hash links such as `#library`, `#entry`, `#data`, `#countermeasures`, and `#synergy` work, with browser Back/Forward support.

The IP logging sentence on this page is **notice text only**; this UI update does not implement new telemetry, IP collection, login logging, or access-control policies. Existing Nanchon/Supabase authentication and permissions are unchanged.

## Deployment
The static frontend deploys to GitHub Pages from `.github/workflows/pages.yml`.

Public site target:
`https://rabbitholemalice.github.io/Raising-Hell/`

The frontend contains no service-role or secret key. Only the Supabase publishable key is used client-side; RLS and authenticated RPCs protect writes.

## Attribution
Project source/creator attribution: `jⒶ883rw0c%7C<`
