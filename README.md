# Skyrim Alchemy Workshop

A standalone, browser-based Skyrim alchemy inventory workshop.

**Live site:** [sinisakrisan.github.io/skyrim-alchemy-workshop](https://sinisakrisan.github.io/skyrim-alchemy-workshop/)

## What it does

The Workshop answers a practical question: **what can I brew with what I still have in my inventory?**

- Complete ingredient list covering base game, DLC, Fishing, Rare Curios, Saints & Seducers, and other Anniversary Edition content.
- Alphabetical ingredient inventory with source badges, +/− steppers, an "Available" view for quantities above zero and a clear-inventory confirmation.
- Search by ingredient name or effect, and combine filters for game/source, ingredient type and availability. All 188 ingredients have one of 11 types, covering plants, fungi, mosses and lichens, fish and aquatic creatures, butterflies and moths, other insects, eggs and roe, animal and creature parts, salts, magical remains, and processed substances.
- **My alchemist:** expandable settings for Alchemy skill, Alchemist perk rank, Physician, Benefactor and Poisoner, plus separate ring, necklace, headgear and gloves bonuses with an automatic Fortify Alchemy total.
- **What can be brewed:** every useful two- and three-ingredient potion and poison in your inventory, with each effect's strength and duration, the gold value, how many you can brew and the limiting ingredient. Filter by potion/poison, side effects, ingredient count or effect, and sort by value, batches or number of effects.
- **Brew specific effects:** pick up to three effects to see which ingredients carry them and the best combinations, with recipes you can brew right now first.
- Brew a chosen quantity; ingredients are deducted and recipes recalculated live. Undo up to the last 20 brews during your visit, including after manual inventory edits. Clearing the inventory clears brew history.
- Persistent inventory, settings and view saved in the browser.
- Experimental PC save import with a local preview before replacing inventory. Supports SE/AE saves, official DLC and bundled Anniversary content, and reviewed unrelated plugins. Alchemy/perk overhauls are rejected and unreviewed plugins require compatibility review.
- Plain-language tooltips for every alchemy effect and a "How to use" guide.
- Responsive static site hosted on GitHub Pages.

## Deliberate scope

The Workshop supports manual inventory tracking for console players. The save-import prototype additionally reads PC Special/Anniversary Edition `.ess` saves locally in the browser. It imports ingredient counts only. Accounts and a backend are outside the scope.

### Save-import prototype

Use **Import save** in the inventory panel, choose a PC `.ess` file, review the ingredient counts and select **Replace inventory**. Cancel leaves current counts intact. Import replaces ingredient counts and clears brew undo history. Alchemist settings are kept. The source save is read-only and is not uploaded.

The parser supports SE/AE save format 12, uncompressed, zlib and LZ4 bodies. It rejects unsupported structures instead of searching arbitrary bytes for ingredient-looking patterns. Oldrim/Legendary Edition and console save containers are unsupported.

Plugin compatibility uses exact official-content filenames, a small reviewed unrelated-plugin allowlist (currently SkyUI), and known alchemy/perk-overhaul names. Unknown plugins stop import for review. This is a compatibility gate, not an examination of installed `.esp`/`.esm` contents. Renamed, locally edited, or previously removed mods cannot be ruled out from the save's plugin list alone. Ordinary world, visual and interface mods can be reviewed without changing this workshop's alchemy rules.

Aloe Vera Leaves from the official `_ResourcePack.esl` update are included in the workshop's ingredient list and save import. Import uses the workshop's existing ingredient definitions and standard Skyrim alchemy rules.

Run the regression checks with `node tools/test-save-import.cjs`. Public real-save fixture provenance, verification and optional test instructions are in [SAVE_IMPORT_TESTING.md](SAVE_IMPORT_TESTING.md).

## Data

Ingredient effects live in `ingredient-data-*.js`. Effect strengths (base cost, magnitude, duration and the per-ingredient exceptions) are in `alchemy-effects.js`, generated from the [UESP wiki](https://en.uesp.net/wiki/Skyrim:Alchemy_Effects) by:

```sh
node tools/build-alchemy-data.mjs
```

Ingredient browsing categories are defined explicitly by ingredient ID in `ingredient-types.js`.

Strength and value use the game formulas documented on UESP; numbers can differ from the game by 1 because of rounding. Mods that change alchemy (CACO, Requiem and similar) aren't accounted for.

## Run locally

Open `index.html` directly in a modern browser, or serve the folder with any static HTTP server. No build step or dependency installation is required.

## Technology

- HTML for structure
- CSS for the compact responsive interface
- Plain JavaScript for inventory state and live recipe calculation
- Browser `localStorage` for persistence
- JSON-like JavaScript data for ingredients and effects

## Deployment

The public site is deployed from the `main` branch with GitHub Pages. Pushing a commit to `main` triggers the deployment automatically.

## Credits and license

Inspired by [GnomCGI’s Alchemy Table](https://gnomcgi.github.io/alchemy-table/). Skyrim Alchemy Workshop is independently developed, not a fork or re-skin of that tool’s source code. The GnomCGI theme pays tribute to the original tool.

Created by a Skyrim fan. This project is not affiliated with, endorsed by, or sponsored by Bethesda Softworks or ZeniMax Media. Ingredient names, effects, perks, skills and other Skyrim game content originate with Bethesda/ZeniMax. Related rights and trademarks belong to their respective owners.

Copyright (C) 2026 Skyrim Alchemy Workshop contributors.

The original source code is free software under the GNU General Public License, version 3 or (at your option) any later version, SPDX identifier `GPL-3.0-or-later`. You may use, modify and redistribute it under those terms. Distributed versions must comply with the GPL, including its applicable source availability and license requirements. This software comes without any warranty. See [LICENSE](LICENSE) for the full terms.

The code license does not grant rights to third-party game content or override source-specific licenses. UESP-derived material is attributed separately in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
