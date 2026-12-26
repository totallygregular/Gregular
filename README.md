# Orb of Indecision

A browser-only Path of Exile 2 build randomiser for https://gregular.org. GitHub Pages serves this branch's docs directory. The old class draft remains on main. Exile uses its own repository and poe.gregular.org.

Use a static web server rooted at docs. No install, keys, database, login or build step is required. Run the test suite from the repository root with Node 22 or newer.

    node --test tests/roll.test.mjs

Every field may roll, lock or remain open. A locked field is fixed, Any creates no assignment and an optional exclusion set applies to the rolling field. Guided favours the authored interactions in mechanics.mjs. Unbound checks selected pairwise requirements. Corrupted can intentionally ignore them. Mechanic descriptions are suggestions and do not add extra fields. Challenges do not validate a passive route, secondary effects, trading prices or actual performance.

## Data

The checked-in catalogue was compiled with build-data.mjs from the public game metadata in totallygregular/Exile at a2b0676a7ab5f6749be63a44d60e99e9b011cf74 (PoB Community tree 1_0). To regenerate, copy public/architect-1_0.json to arch.json, public/passives-1_0.json to passives.json and src/ammunition.json to ammo.json, then run node build-data.mjs. Only the game catalogue goes into docs. See docs/data-license.txt for the original source and licence. The title typeface is Cinzel from Google Fonts, licensed under the OFL in docs/assets/Cinzel-OFL.txt. The site uses original artwork.

Local favourites, recent results and the last selection live on each device. The v1 URL fragment packs field indices and exclusions. Preserve the field and catalogue order for shared links or bump the format and retain a decoder for earlier links.

## Skill sources and filters

The main and secondary pickers include the whole active skill catalogue. The persistent picker is a subset. Each slot has an independent filter. Its optional URL suffix is a hyphen followed by a hexadecimal digit. Bits 1, 2 and 4 allow gems, ascendancies and unique grants. Bit 8 requires damage. An absent suffix means every source. Older links, exclusions and local saves keep their original indices. The picker sorts by label independently of those indices.

The catalogue records each distinct grant so a skill available as a gem and from an item can be selected either way. Standard weapon actions such as Parry are omitted as grant entries. Multiple-choice passives come from the options in the same PoB revision's src/TreeData/1_0/tree.lua. The build script includes a small set of command and item skill descriptions based on the corresponding entries at https://poe2db.tw/us/. The damage filter uses hit and damage-over-time types with explicit exceptions for damaging child effects, traps and minions. It does not evaluate whether the current build can activate a conditional effect. Expect some judgement calls around indirect effects. For the exact rule see build-data.mjs.

The picker uses search for temporary text matching. Apply filters or Apply pool saves the source mask and damage flag. A manual choice locks the skill and retains its filter. When all visible skills have been individually excluded, a manual pick still works without discarding the existing roll pool. Locked choices are not overwritten. Changing a filter on an open slot leaves it open.
