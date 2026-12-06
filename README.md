# Skyrim Alchemy Workshop

A standalone, browser-based Skyrim alchemy inventory workshop.

**Live site:** [sinisakrisan.github.io/skyrim-alchemy-workshop](https://sinisakrisan.github.io/skyrim-alchemy-workshop/)

## What it does

The Workshop answers a practical question: **what can I brew with what I still have in my inventory?**

- Complete ingredient list covering base game, DLC, Fishing, Rare Curios, Saints & Seducers, and other Anniversary Edition content.
- Alphabetical ingredient inventory with source badges, +/− steppers, an "Only mine" view and a clear-inventory confirmation.
- Search by ingredient name or effect, and filter ingredients by game/source category.
- **My alchemist:** expandable settings for Alchemy skill, Alchemist perk rank, Physician, Benefactor and Poisoner, plus separate ring, necklace, headgear and gloves bonuses with an automatic Fortify Alchemy total.
- **What can I brew:** every useful two- and three-ingredient potion and poison in your inventory, with each effect's strength and duration, the gold value, how many you can brew and the limiting ingredient. Filter by potion/poison, side effects, ingredient count or effect, and sort by value, batches or number of effects.
- **Brew what I need:** pick up to three effects to see which ingredients carry them and the best combinations, with recipes you can brew right now first.
- Brew a chosen quantity; ingredients are deducted and recipes recalculated live. Undo up to the last 20 brews during your visit, including after manual inventory edits. Clearing the inventory clears brew history.
- Persistent inventory, settings and view saved in the browser.
- Plain-language tooltips for every alchemy effect and a "How to use" guide.
- Responsive static site hosted on GitHub Pages.

## Deliberate scope

The Workshop is made for console players, so the inventory is kept up to date by hand. It intentionally does not include save-file import, accounts, or a backend.

## Data

Ingredient effects live in `ingredient-data-*.js`. Effect strengths (base cost, magnitude, duration and the per-ingredient exceptions) are in `alchemy-effects.js`, generated from the [UESP wiki](https://en.uesp.net/wiki/Skyrim:Alchemy_Effects) by:

```sh
node tools/build-alchemy-data.mjs
```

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
