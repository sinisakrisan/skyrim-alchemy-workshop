# Skyrim Alchemy Workshop

A standalone, browser-based Skyrim alchemy inventory workshop.

## Current direction

This project is built from scratch. It focuses on the practical question: **what can I brew with what I still have in my inventory?**

The first skeleton intentionally excludes save-file import, alchemy-level calculations, potion pricing, and optimization modes. The initial implementation uses a small sample dataset so the inventory and live brewing workflow can be tested before the complete ingredient data is added.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static HTTP server. No build step or dependency installation is required.

## Planned first milestones

1. Complete and verify the ingredient/effect dataset.
2. Support three-ingredient recipes and effect combinations.
3. Add brew quantities and a full brewing history.
4. Add accessible search/filtering for the ingredient inventory.
5. Add automated tests for recipe generation and inventory deduction.
