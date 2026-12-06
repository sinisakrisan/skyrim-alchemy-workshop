# Save-import prototype testing

## Automated checks

Run `node tools/test-save-import.cjs` with Node.js 22 or later. The script generates small synthetic saves in memory and checks uncompressed, zlib and LZ4 decoding, inventory counts, negative counts, the reviewed SkyUI plugin, overhaul and unknown-plugin rejection, malformed headers, truncation and unsupported inventory extra data.

## Public save fixture

The following file was downloaded only to a temporary local directory for testing. It is not redistributed with the project.

- [Public player.ess fixture](https://github.com/bshepp/skyrim-alchemy-effect-finder/blob/main/tests/fixtures/player.ess)
- [Fixture provenance and reported in-game counts](https://github.com/bshepp/skyrim-alchemy-effect-finder/blob/main/tests/fixtures/FACTS.md)
- SHA-256 `330bed25f83db6a65e6b737ef9d1e5592ece1061fec387f2706eff647967b569`

The save header identifies Maldric Vane, level 24, format version 12 and form version 78. Its plugin list contains the base masters and bundled official Anniversary content. Filenames were cross-checked against the [Wrye Bash SSE vanilla manifest](https://github.com/wrye-bash/wrye-bash/blob/dev/Mopy/bash/game/skyrimse/__init__.py).

The source author reports Bee 12, Garlic 30 and Wheat 22 from the game. Our extraction matches these three independently reported counts. It parses 173 player inventory records and recognizes 91 ingredient types in our dataset. This includes two Steel-Blue Entoloma, identified using its UESP FormID. Two Aloe Vera Leaves are explicitly reported as excluded because this workshop does not have that ingredient. Counts for every other inventory item have not been independently checked in game.

After downloading that exact fixture, run `node tools/test-save-import.cjs /absolute/path/to/player.ess` to include the real-save assertions. The optional fixture checks are specific to that file.

## Browser checks

Check Import save, cancel, preview, replacement, brew-history clearing, preservation of alchemist settings, and error handling through the interface. Preview text must use textContent or text nodes for save-supplied character names. Replacing inventory requires explicit confirmation and must fail if inventory changes while the preview is being prepared.

## Limits

One public SE/AE save and synthetic fixtures do not establish compatibility with every game version or mod list. Additional real saves with independently confirmed ingredient counts are needed before calling the importer broadly verified. Plugin filenames cannot prove the absence of alchemy edits in a renamed plugin, a locally modified file, or a removed mod.
