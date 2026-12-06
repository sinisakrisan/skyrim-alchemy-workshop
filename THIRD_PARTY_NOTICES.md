# Third-party credits and notices

## Inspiration

[GnomCGI’s Alchemy Table](https://gnomcgi.github.io/alchemy-table/) inspired this project. Skyrim Alchemy Workshop is independently developed, not a fork or re-skin of that tool’s source code. The GnomCGI theme is a tribute.

## Skyrim game content

Ingredient names, effects, perks, skills, in-game effect descriptions and other Skyrim game content originate with Bethesda/ZeniMax. All related copyrights and trademarks remain with their respective owners. The project’s GPL license does not grant rights in that content.

This is a fan-created project, not affiliated with, endorsed by, or sponsored by Bethesda Softworks or ZeniMax Media.

## UESP contributors

Alchemy reference data and formulas are sourced from UESP. The generated `alchemy-effects.js` contains effect data and ingredient exceptions, and `tools/build-alchemy-data.mjs` documents its source and transformation. Values and descriptions are adapted into JavaScript records for use by the calculator.

Sources and contributor histories include the following pages.

- [Skyrim Alchemy Effects](https://en.uesp.net/wiki/Skyrim:Alchemy_Effects) and its [contributor history](https://en.uesp.net/w/index.php?title=Skyrim:Alchemy_Effects&action=history).
- [Skyrim Ingredients](https://en.uesp.net/wiki/Skyrim:Ingredients) and its [contributor history](https://en.uesp.net/w/index.php?title=Skyrim:Ingredients&action=history).
- Individual ingredient pages linked from those lists, including Fishing and Anniversary Edition ingredients. Each page’s History tab identifies its contributors.

UESP’s original contributions are offered under [Creative Commons Attribution-ShareAlike 2.5](https://creativecommons.org/licenses/by-sa/2.5/). To the extent UESP’s copyright applies to material reproduced or adapted here, that material remains under CC BY-SA 2.5, separately from the original application code. Bethesda/ZeniMax game content retains its underlying rights.

See [UESP’s Copyright and Ownership policy](https://en.uesp.net/wiki/UESPWiki:Copyright_and_Ownership). Attribution does not imply endorsement by UESP or Bethesda/ZeniMax.

## Alembic save-parser reference and ingredient identifiers

The inventory layouts, extra-data tables and ingredient FormID mappings in `save-import.js` and `save-formids.js` are adapted from [Alembic / Skyrim Alchemy Effect Finder](https://github.com/bshepp/skyrim-alchemy-effect-finder), including its `alchemy_helper/saveparser/` modules and ingredient datasets. Supplemental official ingredient identifiers were checked against UESP pages. The public test fixture is linked in `SAVE_IMPORT_TESTING.md` and is not redistributed here.

Alembic's MIT notice is retained below. The original Workshop code remains GPL-3.0-or-later.

MIT License

Copyright (c) 2026 Snarf

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
