# Orb of Indecision

A browser-only Path of Exile 2 build randomiser for https://gregular.org. GitHub Pages serves this branch's docs directory. The old class draft remains on main. Exile uses its own repository and poe.gregular.org.

Use a static web server rooted at docs. No install, keys, database, login or build step is required. Run the test suite from the repository root with Node 22 or newer.

    node --test tests/roll.test.mjs

Every field may roll, lock or remain open. A locked field is fixed, Any creates no assignment and an optional exclusion set applies to the rolling field. Guided favours the authored interactions in mechanics.mjs. Unbound checks selected pairwise requirements. Corrupted can intentionally ignore them. Mechanic descriptions are suggestions and do not add extra fields. Challenges do not validate a passive route, secondary effects, trading prices or actual performance.

## Data

The checked-in catalogue was compiled with build-data.mjs from the public game metadata in totallygregular/Exile at a2b0676a7ab5f6749be63a44d60e99e9b011cf74 (PoB Community tree 1_0). To regenerate, copy public/architect-1_0.json to arch.json, public/passives-1_0.json to passives.json and src/ammunition.json to ammo.json, then run node build-data.mjs. Only the game catalogue goes into docs. See docs/data-license.txt for the original source and licence. The title typeface is Cinzel from Google Fonts, licensed under the OFL in docs/assets/Cinzel-OFL.txt. The site uses original artwork.

Local favourites, recent results and the last selection live on each device. The v1 URL fragment packs field indices and exclusions. Preserve the field and catalogue order for shared links or bump the format and retain a decoder for earlier links.
