# Skyrim Alchemy Workshop

A standalone, browser-based Skyrim alchemy inventory workshop.

**Live site:** [sinisakrisan.github.io/skyrim-alchemy-workshop](https://sinisakrisan.github.io/skyrim-alchemy-workshop/)

## What it does

The Workshop answers a practical question: **what can I brew with what I still have in my inventory?**

- Complete ingredient list covering base game, DLC, Fishing, Rare Curios, Saints & Seducers, and other Anniversary Edition content.
- Alphabetical ingredient inventory with source badges.
- Search by ingredient name or effect.
- Filter ingredients by game/source category.
- Live recipe calculation using two- and three-ingredient combinations.
- Potion, poison, and remove-side-effects recipe filters.
- Brew a chosen quantity without refreshing the page.
- Automatic ingredient deduction and recipe recalculation.
- One-step undo for the most recent brew.
- Persistent quantities saved in the browser.
- Plain-language tooltips for every alchemy effect.
- Custom reset confirmation modal.
- Responsive static site hosted on GitHub Pages.

## Deliberate scope

The Workshop is focused on ingredients and usable combinations. It intentionally does not include save-file import, alchemy-level calculations, potion pricing, profit optimization, accounts, or a backend.

The initial inventory is seeded with sample quantities so the recipe interface can be previewed. A later release can start all quantities at zero for normal use.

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
