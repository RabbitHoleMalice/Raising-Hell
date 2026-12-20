# Countermeasures // Shadow Intelligence

**Creator / source attribution:** `jⒶ883rw0c%7C<`

## How to use

1. Open **Countermeasures** in Raising Hell. Enter any information witnessed in the Net. Every observation field is optional.
2. Enter the type if known, and up to four descriptions of observed powers. Describing a visual effect, status, damage number or named move helps match it to the catalog.
3. Optionally describe the daemon's focus and the damage seen.
4. Select **Decode Enemy & Find Counters**. The upper result displays a tentative enemy type, likely doctrine, actual catalog move matches and still-unknown slots.
5. Review up to three countermeasure builds, each containing no more than four documented powers from different levels.
6. Under **Evaluate Your Own Build**, select your daemon type. Choose up to four power slots, or leave them unselected and choose a doctrine to generate a legal recommended build. Compare the custom build to the estimated enemy.

## Evidence and uncertainties

- Every move match is derived from the live documented power name and ability description.
- Descriptions are normalized for common wording such as burning vs. fire, shock vs. electricity, cloak vs. invisibility, etc.
- The text-match strength is not a probability that the move was actually seen.
- Unknown enemy type: the engine compares each recorded daemon's moves and only identifies a tentative species if evidence separates it sufficiently from alternatives.
- A reported attack amount can narrow moves with documented numeric power, but alone does not conclusively identify one.
- Unobserved slots and insufficiently supported descriptions are left unknown. Low-confidence contextual possibilities are labeled as such.
- The enemy is constrained to four active powers and one move acquisition per level, but the opponent's actual stat allocations or past replacement choices cannot be recovered without further evidence.
- Any unlisted move or unpopulated future daemon remains unverified, not fabricated.
- Empty input results in a request for a clue, not a bogus profile.

## Countermeasure methodology

The engine compares all documented daemon types and active doctrine profiles. For each combination it constructs a legal four-power preview with power choices at distinct unlock levels, then scores the preview against:

- **Known type matchups** from the published daemon weakness and strength matrix.
- **Counter roles** suggested by observed Hit, Weaken, Guard, Heal, Wall, Boost and Control effects.
- **Mechanism-specific answers** grounded in descriptions: condition cleansing, buff removal, exposing vanished enemies, move locks, speed debuffs, defence scaling, healing and finishing.
- **Within-build mechanic synergies** that the library already documents.

The top-ranked distinct four-slot builds are proposed, including builds on the same species when the chosen powers genuinely differ. A custom selected build is evaluated with the same framework; a doctrine-only custom test generates the library's recommended four-slot path.

### The percentages

The **illustrative success estimate** is a bounded heuristic scoring index presented as a percentage for comparison, not measured battle odds or a trained predictive model.

The calculation starts from a neutral baseline and adjusts for documented type advantage, defensive answers, relevant countermoves, internal combinations, gaps, and observed damage. The displayed lower/upper range widens when the enemy is unidentified or only partially observed. Values should not be interpreted as statistically calibrated winning probabilities. Actual combat can differ because of gear, timing, swaps, cooldowns, rules interpretation, unknown moves and decision-making.

### Constraints

- Three counter suggestions maximum.
- Final four equipped power slots per build, from different unlock levels.
- User-selected duplicate powers or two powers from the same unlock level are rejected.
- Unknown or undescribed custom tactics can be noted but are not treated as documented mechanics.
- All observations and results stay in client-side memory and are cleared when the page is refreshed or the observations are reset.

## Preservation and attribution

The original **Vault** interface is replaced, but the underlying `raising_hell.vault_entries` table and its historical entries are preserved without modification. Power records, doctrines, synergy rules, manual overrides and other Nanchon data also remain unchanged.

No extra database permissions, data tables, network endpoints, submissions, analytics or tracking were introduced for Countermeasures.

**Source and creator:** `jⒶ883rw0c%7C<`.
