/* Experimental read-only Skyrim SE save importer. GPL-3.0-or-later.
 * Inventory layouts and extra-data tables adapted from Alembic (MIT).
 * See THIRD_PARTY_NOTICES.md and UESP's Tes5Mod:Save File Format.
 */
(() => {
  'use strict';
  const MAX_BYTES = 128 * 1024 * 1024;
  // Exact bundled filenames cross-checked against Wrye Bash's SSE vanilla manifest.
  const OFFICIAL_PLUGINS = new Set([
    'skyrim.esm', 'update.esm', 'dawnguard.esm', 'hearthfires.esm', 'dragonborn.esm',
    '_resourcepack.esl',
    'ccafdsse001-dwesanctuary.esm',
    'ccasvsse001-almsivi.esm',
    'ccbgssse001-fish.esm',
    'ccbgssse002-exoticarrows.esl',
    'ccbgssse003-zombies.esl',
    'ccbgssse004-ruinsedge.esl',
    'ccbgssse005-goldbrand.esl',
    'ccbgssse006-stendarshammer.esl',
    'ccbgssse007-chrysamere.esl',
    'ccbgssse008-wraithguard.esl',
    'ccbgssse010-petdwarvenarmoredmudcrab.esl',
    'ccbgssse011-hrsarmrelvn.esl',
    'ccbgssse012-hrsarmrstl.esl',
    'ccbgssse013-dawnfang.esl',
    'ccbgssse014-spellpack01.esl',
    'ccbgssse016-umbra.esm',
    'ccbgssse018-shadowrend.esl',
    'ccbgssse019-staffofsheogorath.esl',
    'ccbgssse020-graycowl.esl',
    'ccbgssse021-lordsmail.esl',
    'ccbgssse025-advdsgs.esm',
    'ccbgssse031-advcyrus.esm',
    'ccbgssse034-mntuni.esl',
    'ccbgssse035-petnhound.esl',
    'ccbgssse036-petbwolf.esl',
    'ccbgssse037-curios.esl',
    'ccbgssse038-bowofshadows.esl',
    'ccbgssse040-advobgobs.esl',
    'ccbgssse041-netchleather.esl',
    'ccbgssse043-crosselv.esl',
    'ccbgssse045-hasedoki.esl',
    'ccbgssse050-ba_daedric.esl',
    'ccbgssse051-ba_daedricmail.esl',
    'ccbgssse052-ba_iron.esl',
    'ccbgssse053-ba_leather.esl',
    'ccbgssse054-ba_orcish.esl',
    'ccbgssse055-ba_orcishscaled.esl',
    'ccbgssse056-ba_silver.esl',
    'ccbgssse057-ba_stalhrim.esl',
    'ccbgssse058-ba_steel.esl',
    'ccbgssse059-ba_dragonplate.esl',
    'ccbgssse060-ba_dragonscale.esl',
    'ccbgssse061-ba_dwarven.esl',
    'ccbgssse062-ba_dwarvenmail.esl',
    'ccbgssse063-ba_ebony.esl',
    'ccbgssse064-ba_elven.esl',
    'ccbgssse066-staves.esl',
    'ccbgssse067-daedinv.esm',
    'ccbgssse068-bloodfall.esl',
    'ccbgssse069-contest.esl',
    'cccbhsse001-gaunt.esl',
    'ccedhsse001-norjewel.esl',
    'ccedhsse002-splkntset.esl',
    'ccedhsse003-redguard.esl',
    'cceejsse001-hstead.esm',
    'cceejsse002-tower.esl',
    'cceejsse003-hollow.esl',
    'cceejsse004-hall.esl',
    'cceejsse005-cave.esm',
    'ccffbsse001-imperialdragon.esl',
    'ccffbsse002-crossbowpack.esl',
    'ccfsvsse001-backpacks.esl',
    'cckrtsse001_altar.esl',
    'ccmtysse001-knightsofthenine.esl',
    'ccmtysse002-ve.esl',
    'ccpewsse002-armsofchaos.esl',
    'ccqdrsse001-survivalmode.esl',
    'ccqdrsse002-firewood.esl',
    'ccrmssse001-necrohouse.esl',
    'cctwbsse001-puzzledungeon.esm',
    'ccvsvsse001-winter.esl',
    'ccvsvsse002-pets.esl',
    'ccvsvsse003-necroarts.esl',
    'ccvsvsse004-beafarmer.esl',
  ]);
  const COMPATIBLE_PLUGINS = new Set(['skyui_se.esp']);
  const ALCHEMY_CHANGES = /alchemy|alchemist|apothecary|caco|requiem|ordinator|vokrii|adamant/i;
  const decoder = new TextDecoder();
  function requireFormat(condition, message) {
    if (!condition) throw new Error(message);
  }

  class Reader {
    constructor(bytes, position = 0) {
      this.bytes = bytes;
      this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      this.position = position;
    }
    take(length) {
      requireFormat(Number.isSafeInteger(length) && length >= 0 && this.position + length <= this.bytes.length,
        'The save is truncated or contains an unsupported record.');
      const result = this.bytes.subarray(this.position, this.position + length);
      this.position += length;
      return result;
    }
    uint(width) {
      const start = this.position;
      this.take(width);
      if (width === 1) return this.view.getUint8(start);
      if (width === 2) return this.view.getUint16(start, true);
      return this.view.getUint32(start, true);
    }
    signed() {
      const start = this.position;
      this.take(4);
      return this.view.getInt32(start, true);
    }
    string() { return decoder.decode(this.take(this.uint(2))); }
    ref() {
      const bytes = this.take(3);
      return bytes[0] * 65536 + bytes[1] * 256 + bytes[2];
    }
    variable() {
      const first = this.uint(1);
      const width = first & 3;
      requireFormat(width < 3, 'Unsupported variable-length value in the save.');
      let value = first;
      for (let index = 1; index <= width; index += 1) value += this.uint(1) * 256 ** index;
      return value >>> 2;
    }
    count(maximum = 100000) {
      const count = this.variable();
      requireFormat(count <= maximum, 'The save contains an unsupported record count.');
      return count;
    }
  }

  function lz4Block(bytes, length) {
    const output = new Uint8Array(length);
    const reader = new Reader(bytes);
    let position = 0;
    function readLength(initial) {
      let total = initial;
      if (initial === 15) {
        let part;
        do { part = reader.uint(1); total += part; } while (part === 255);
      }
      return total;
    }
    while (reader.position < bytes.length) {
      const token = reader.uint(1);
      const literals = readLength(token >>> 4);
      requireFormat(position + literals <= length, 'Invalid compressed save length.');
      output.set(reader.take(literals), position);
      position += literals;
      if (reader.position === bytes.length) break;
      const offset = reader.uint(2);
      const matches = readLength(token & 15) + 4;
      requireFormat(offset > 0 && offset <= position && position + matches <= length, 'Invalid compressed save reference.');
      for (let index = 0; index < matches; index += 1) {
        output[position] = output[position - offset];
        position += 1;
      }
    }
    requireFormat(position === length, 'The decompressed save length does not match its header.');
    return output;
  }

  async function inflate(bytes, expected) {
    requireFormat(expected > 0 && expected <= MAX_BYTES, 'The decompressed save record is too large.');
    requireFormat(typeof DecompressionStream !== 'undefined', 'Save import needs a browser with DecompressionStream support.');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    const reader = stream.getReader();
    const output = new Uint8Array(expected);
    let position = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        requireFormat(position + value.length <= expected, 'Invalid decompressed save size.');
        output.set(value, position);
        position += value.length;
      }
    } finally { await reader.cancel(); }
    requireFormat(position === expected, 'The decompressed save length does not match its header.');
    return output;
  }

  async function readContainer(buffer) {
    const bytes = new Uint8Array(buffer);
    requireFormat(bytes.length <= MAX_BYTES, 'Choose a save smaller than 128 MB.');
    const reader = new Reader(bytes);
    requireFormat(decoder.decode(reader.take(13)) === 'TESV_SAVEGAME', 'Choose a Skyrim PC .ess save file.');
    const headerSize = reader.uint(4);
    const headerStart = reader.position;
    requireFormat(reader.uint(4) === 12, 'This prototype supports Skyrim Special/Anniversary Edition PC saves (format 12).');
    reader.uint(4);
    const name = reader.string();
    const level = reader.uint(4);
    const location = reader.string();
    const date = reader.string();
    reader.string();
    reader.take(18);
    const width = reader.uint(4);
    const height = reader.uint(4);
    const compression = reader.uint(2);
    requireFormat(reader.position - headerStart === headerSize, 'Unsupported save header layout.');
    reader.take(width * height * 4);
    const bodyOffset = reader.position;
    let body;
    if (compression === 0) {
      body = reader.take(bytes.length - reader.position);
    } else {
      const length = reader.uint(4);
      const packed = reader.take(reader.uint(4));
      requireFormat(length > 0 && length <= MAX_BYTES, 'The decompressed save is too large.');
      requireFormat(reader.position === bytes.length, 'Unexpected data after the compressed save.');
      if (compression === 2) body = lz4Block(packed, length);
      else if (compression === 1) body = await inflate(packed, length);
      else throw new Error('Unsupported save compression.');
    }
    const data = new Reader(body);
    const formVersion = data.uint(1);
    const pluginsEnd = data.uint(4) + data.position;
    const plugins = Array.from({ length: data.uint(1) }, () => data.string());
    const light = data.position < pluginsEnd ? Array.from({ length: data.uint(2) }, () => data.string()) : [];
    requireFormat(data.position === pluginsEnd, 'Unsupported plugin list layout.');
    requireFormat(plugins[0]?.toLowerCase() === 'skyrim.esm', 'The save does not start with Skyrim.esm.');
    const offsets = Array.from({ length: 6 }, () => data.uint(4) - bodyOffset);
    const counts = Array.from({ length: 4 }, () => data.uint(4));
    data.take(60);
    requireFormat(offsets.every(offset => offset >= data.position && offset <= body.length), 'Invalid save section offsets.');
    requireFormat(offsets[2] === data.position, 'Unsupported save section layout.');
    return { name, level, location, date, formVersion, plugins, light, body, offsets, counts };
  }

  function resolveRef(packed, forms) {
    const type = packed >>> 22;
    const value = packed & 0x3fffff;
    if (type === 1) return value;
    if (type === 2) return (0xff000000 + value) >>> 0;
    requireFormat(type === 0 && value <= forms.length, 'Invalid item reference in the save.');
    return value ? forms[value - 1] : 0;
  }

  const EXTRA_FIXED = new Map(Object.entries({
    0:0, 6:56, 22:0, 23:0, 24:19, 25:13, 26:3, 28:3, 29:0, 30:4, 31:1, 32:0,
    33:3, 34:3, 35:3, 36:2, 37:4, 39:4, 40:4, 42:13, 43:28, 44:1, 46:5,
    47:4, 53:0, 56:3, 61:0, 62:7, 69:3, 72:3, 73:1, 77:1, 79:2, 83:4,
    84:1, 85:4, 88:7, 89:4, 93:4, 101:3, 102:6, 104:3, 106:7, 112:3,
    133:3, 135:12, 142:3, 146:3, 149:7, 150:1, 155:5, 156:1, 157:3,
    159:6, 160:4, 161:88, 164:3, 169:11, 176:8,
  }).map(([key, value]) => [Number(key), value]));
  const EXTRA_ARRAY = new Map([[27,4], [52,8], [68,4], [136,7], [140,3]]);
  function skipExtra(reader) {
    const count = reader.count(1024);
    for (let index = 0; index < count; index += 1) {
      const type = reader.uint(1);
      if (EXTRA_FIXED.has(type)) reader.take(EXTRA_FIXED.get(type));
      else if (EXTRA_ARRAY.has(type)) reader.take(reader.count() * EXTRA_ARRAY.get(type));
      else if (type === 153) {
        const first = reader.ref();
        const second = reader.ref();
        const value = reader.signed();
        if (!first && !second && value === -2) reader.string();
      } else if (type === 152) {
        const arrows = reader.count();
        for (let arrow = 0; arrow < arrows; arrow += 1) {
          if (reader.ref() && reader.uint(2) !== 0xffff) reader.take(36);
        }
        reader.take(4);
      } else throw new Error(`Unsupported inventory extra-data type ${type}. Inventory has not been imported.`);
    }
  }

  function readInventory(bytes, flags, forms) {
    const reader = new Reader(bytes);
    if (flags & ((1 << 25) | (1 << 3))) reader.take(34);
    else if (flags & 6) reader.take(27);
    if (flags & 4) reader.take(reader.variable());
    reader.take(8);
    if (flags & 1) reader.take(6);
    if (flags & 128) reader.take(3);
    if (flags & 16) reader.take(4);
    const extraMask = [6,9,11,17,18,25,26,29,30,31].reduce((mask, bit) => mask | (1 << bit), 0);
    if (flags & extraMask) skipExtra(reader);
    requireFormat(flags & ((1 << 5) | (1 << 27)), 'No inventory record was found for the player.');
    const count = reader.count();
    const items = [];
    for (let index = 0; index < count; index += 1) {
      const form = resolveRef(reader.ref(), forms);
      const quantity = reader.signed();
      const stacks = reader.count(1024);
      for (let stack = 0; stack < stacks; stack += 1) skipExtra(reader);
      items.push({ form, quantity });
    }
    if (flags & (1 << 28)) reader.take(reader.variable());
    return items;
  }

  async function parse(buffer) {
    const save = await readContainer(buffer);
    const mods = [...save.plugins, ...save.light].filter(name => !OFFICIAL_PLUGINS.has(name.toLowerCase()));
    const changingAlchemy = mods.filter(name => ALCHEMY_CHANGES.test(name));
    requireFormat(!changingAlchemy.length, `Import stopped: these plugins change alchemy or perks: ${changingAlchemy.join(', ')}. This workshop uses the standard Skyrim alchemy rules.`);
    const unreviewed = mods.filter(name => !COMPATIBLE_PLUGINS.has(name.toLowerCase()));
    requireFormat(!unreviewed.length, `Compatibility review needed for: ${unreviewed.join(', ')}. A save lists plugin names, but cannot show whether they alter ingredients, effects, or perks.`);
    const formReader = new Reader(save.body, save.offsets[0]);
    const formCount = formReader.uint(4);
    requireFormat(formCount <= (save.body.length - formReader.position) / 4, 'Invalid FormID array length.');
    const forms = Array.from({ length: formCount }, () => formReader.uint(4));
    const reader = new Reader(save.body, save.offsets[4]);
    let player;
    requireFormat(save.counts[3] <= save.body.length / 11, 'Invalid change record count.');
    for (let index = 0; index < save.counts[3]; index += 1) {
      const ref = reader.ref();
      const flags = reader.uint(4);
      const type = reader.uint(1);
      reader.uint(1);
      const width = type >>> 6;
      requireFormat(width < 3, 'Unsupported change record length.');
      const length = reader.uint(2 ** width);
      const unpacked = reader.uint(2 ** width);
      const bytes = reader.take(length);
      if ((type & 63) === 1 && resolveRef(ref, forms) === 0x14) {
        requireFormat(!player, 'Multiple player records found.');
        player = { flags, bytes: unpacked ? await inflate(bytes, unpacked) : bytes };
      }
    }
    requireFormat(reader.position === save.offsets[5], 'Change records do not match the save section boundaries.');
    requireFormat(player, 'No player inventory record was found.');
    const lookup = new Map(window.SAVE_INGREDIENT_FORMS.map(([plugin, form, id]) => [`${plugin}:${form}`, id]));
    const inventory = Object.fromEntries(window.INGREDIENTS.map(ingredient => [ingredient.id, 0]));
    const skippedIngredients = [];
    const items = readInventory(player.bytes, player.flags, forms);
    for (const { form, quantity } of items) {
      if (quantity <= 0 || form >>> 24 === 0xff) continue;
      const light = form >>> 24 === 0xfe;
      const plugin = light ? save.light[(form >>> 12) & 0xfff] : save.plugins[form >>> 24];
      requireFormat(plugin, 'An inventory item references an unknown plugin.');
      const id = lookup.get(`${plugin.toLowerCase()}:${form & (light ? 0xfff : 0xffffff)}`);
      if (id) inventory[id] += quantity;
      else if (plugin.toLowerCase() === '_resourcepack.esl' && (form & 0xfff) === 208) {
        skippedIngredients.push(`Aloe Vera Leaves (${quantity})`);
      }
    }
    return { name: save.name, level: save.level, location: save.location, inventory,
      plugins: save.plugins, itemRecords: items.length, skippedIngredients };
  }
  window.SkyrimSaveImport = { parse, inspect: readContainer };
})();
