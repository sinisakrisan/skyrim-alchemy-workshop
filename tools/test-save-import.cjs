// Run with node tools/test-save-import.cjs [path/to/public/player.ess].
const assert = require('node:assert/strict');
const fs = require('node:fs');
const zlib = require('node:zlib');
global.window = {};
require('../ingredient-data-global.js');
require('../ingredient-data-source.js');
require('../save-formids.js');
require('../save-import.js');

const uint = (value, width = 4) => {
  const bytes = Buffer.alloc(width);
  bytes.writeUIntLE(value, 0, width);
  return bytes;
};
const string = value => Buffer.concat([uint(Buffer.byteLength(value), 2), Buffer.from(value)]);
const ref = value => Buffer.from([value >>> 16, value >>> 8 & 255, value & 255]);
const parse = window.SkyrimSaveImport.parse;

function literalBlock(bytes) {
  const length = bytes.length;
  const lengths = [];
  if (length >= 15) {
    let remaining = length - 15;
    while (remaining >= 255) { lengths.push(255); remaining -= 255; }
    lengths.push(remaining);
  }
  return Buffer.concat([Buffer.from([Math.min(length, 15) << 4, ...lengths]), bytes]);
}

function fixture({ compression = 0, extraPlugin, count = 22, extraType } = {}) {
  const header = Buffer.concat([
    uint(12), uint(1), string('<Test character>'), uint(24), string('Whiterun'),
    string('1.1.1'), string('NordRace'), Buffer.alloc(18), uint(0), uint(0), uint(compression, 2),
  ]);
  const prefix = Buffer.concat([Buffer.from('TESV_SAVEGAME'), uint(header.length), header]);
  const itemCount = Buffer.alloc(4);
  itemCount.writeInt32LE(count);
  const extra = extraType === undefined ? uint(0, 1) : Buffer.from([4, 4, extraType]);
  const player = Buffer.concat([Buffer.alloc(8), uint(4, 1), ref(0x400000 | 307386), itemCount, extra]);
  const change = Buffer.concat([ref(0x400014), uint(32), uint(1, 1), uint(74, 1), uint(player.length, 1), uint(0, 1), player]);
  const plugins = ['Skyrim.esm', ...(extraPlugin ? [extraPlugin] : [])];
  const pluginBlock = Buffer.concat([uint(plugins.length, 1), ...plugins.map(string), uint(0, 2)]);
  const bodyStart = Buffer.concat([uint(78, 1), uint(pluginBlock.length), pluginBlock]);
  const changeOffset = bodyStart.length + 100;
  const formOffset = changeOffset + change.length;
  const end = formOffset + 4;
  const table = Buffer.concat([
    ...[formOffset, end, changeOffset, changeOffset, changeOffset, formOffset].map(value => uint(value + prefix.length)),
    uint(0), uint(0), uint(0), uint(1), Buffer.alloc(60),
  ]);
  const body = Buffer.concat([bodyStart, table, change, uint(0)]);
  if (!compression) return Buffer.concat([prefix, body]);
  const packed = compression === 2 ? literalBlock(body) : zlib.deflateSync(body);
  return Buffer.concat([prefix, uint(body.length), uint(packed.length), packed]);
}

(async () => {
  for (const compression of [0, 1, 2]) {
    const result = await parse(fixture({ compression }));
    assert.equal(result.name, '<Test character>');
    assert.equal(result.inventory.Wheat, 22);
    assert.equal(Object.values(result.inventory).reduce((sum, value) => sum + value, 0), 22);
  }
  assert.equal((await parse(fixture({ extraPlugin: 'SkyUI_SE.esp' }))).inventory.Wheat, 22);
  await assert.rejects(() => parse(fixture({ extraPlugin: 'Complete Alchemy & Cooking Overhaul.esp' })), /Import stopped/);
  await assert.rejects(() => parse(fixture({ extraPlugin: 'Ordinator - Perks of Skyrim.esp' })), /Import stopped/);
  await assert.rejects(() => parse(fixture({ extraPlugin: 'Unreviewed.esp' })), /Compatibility review/);
  await assert.rejects(() => parse(fixture({ extraType: 255 })), /extra-data type 255/);
  assert.equal((await parse(fixture({ count: -4 }))).inventory.Wheat, 0);
  await assert.rejects(() => parse(Buffer.from('not a save')), /truncated|Choose a Skyrim/);
  const good = fixture();
  for (const size of [0, 12, 25, good.length - 1]) await assert.rejects(() => parse(good.subarray(0, size)));
  const invalidVersion = Buffer.from(good);
  invalidVersion.writeUInt32LE(9, 17);
  await assert.rejects(() => parse(invalidVersion), /format 12/);

  if (process.argv[2]) {
    const bytes = fs.readFileSync(process.argv[2]);
    const result = await parse(bytes);
    assert.equal(result.name, 'Maldric Vane');
    assert.equal(result.level, 24);
    assert.equal(result.itemRecords, 173);
    assert.equal(result.inventory.CritterBeeIngredient, 12);
    assert.equal(result.inventory.Garlic, 30);
    assert.equal(result.inventory.Wheat, 22);
    assert.equal(result.inventory.ccBGSSSE040_Mushroom01, 2);
    assert.equal(result.inventory.AloeVeraLeaves, 2);
    assert.equal(Object.values(result.inventory).filter(count => count > 0).length, 92);
    assert.deepEqual(result.skippedIngredients, []);
    console.log('PASS public SE/AE fixture: 173 inventory records, 92 recognized ingredient types, Bee 12, Garlic 30, Wheat 22, Aloe Vera Leaves 2.');
  }
  console.log('PASS raw/zlib/LZ4 saves, reviewed UI plugin, overhaul/unknown plugin rejection, malformed/truncated files, negative counts, and unsupported extra data.');
})().catch(error => { console.error(error); process.exitCode = 1; });
