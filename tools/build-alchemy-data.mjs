// Builds alchemy-effects.js from the UESP wiki (https://en.uesp.net).
//
//   node tools/build-alchemy-data.mjs
//
// Sources: the Skyrim:Alchemy_Effects table (base cost, magnitude and duration of every
// effect, plus per-ingredient strength multipliers) and, for ingredients that table does not
// list (Fishing and some Anniversary Edition creations), each ingredient's own page.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const UA = 'skyrim-alchemy-workshop-data-builder';

async function wiki(title) {
  const url = `https://en.uesp.net/w/index.php?title=${encodeURIComponent(title.replace(/ /g, '_'))}&action=raw`;
  const response = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!response.ok) throw new Error(`${title}: HTTP ${response.status}`);
  const text = await response.text();
  const redirect = text.match(/^#REDIRECT \[\[([^\]]+)\]\]/i);
  return redirect ? wiki(redirect[1]) : text;
}

function readMultipliers(text) {
  const mult = {};
  for (const m of text.matchAll(/\{\{Effect Mult\|(mag|dur|val)\|([\d.]+)\}\}/g)) mult[m[1]] = Number(m[2]);
  const highlighted = text.match(/\{\{FC\|\w+\|'*([\d.]+)'*(?:\}\})?×?\{\{Value Icon\}\}/);
  if (highlighted) mult.val = Number(highlighted[1]);
  return mult;
}

// Effects whose magnitude is fixed in game: skill, perks and Fortify Alchemy lengthen them instead.
const DURATION_SCALED = new Set(['Invisibility', 'Light', 'Night Eye', 'Paralysis', 'Waterbreathing', 'Slow', 'Damage Magicka Regen', 'Damage Stamina Regen']);
// Effects whose strength the game doesn't show on the potion.
const NO_STRENGTH_SHOWN = new Set(['Cure Disease', 'Cure Poison']);

function parseEffectTable(text) {
  const start = text.indexOf('{| class="wikitable sortable"');
  const table = text.slice(start, text.indexOf('\n|}', start));
  return table.split(/\n\|-\s*\n/).filter((row) => row.includes('{{Anchor|')).map((row) => {
    const lines = row.split('\n');
    const name = row.match(/\{\{Anchor\|\[\[Skyrim:[^|\]]+\|([^\]]+)\]\]\}\}/)[1];
    const ingredients = [];
    for (const line of lines) {
      const m = line.match(/^'*\[\[Skyrim:([^|\]]+)(?:\|([^\]]+))?\]\]'*(.*)$/);
      if (m) ingredients.push({ name: m[2] || m[1], mult: readMultipliers(m[3]) });
    }
    const numbers = lines.find((l) => /^\|\s*[\d.]+\s*\|\|/.test(l)).replace(/class="[^"]*"\|/g, '').split('||').map((s) => Number(s.replace(/^\|/, '').trim()));
    const description = lines.find((l) => /^\|[^|{-]/.test(l) && !/^\|\s*[\d.]+\s*\|\|/.test(l));
    return {
      name, harmful: /class="EffectNeg"/.test(lines[0]),
      cost: numbers[0], mag: numbers[1], dur: numbers[2],
      description: description ? description.slice(1).trim() : '', ingredients,
    };
  });
}

function parseEffectSummary(name, text) {
  const field = (key) => text.match(new RegExp(`\\|${key}=([^\\n]*)`))?.[1].trim();
  return { name, harmful: field('type') === 'Offensive', cost: Number(field('alchcost')), mag: Number(field('alchmag')), dur: Number(field('alchdur')), description: field('alchsyntax') || '', ingredients: [] };
}

function parseIngredientPage(text) {
  const effects = {};
  for (let n = 1; n <= 4; n += 1) {
    const effect = text.match(new RegExp(`\\|eff${n}=([^\\n]*)`))?.[1].replace(/ \(effect\)$/, '').trim();
    const extra = text.match(new RegExp(`\\|extra${n}=([^\\n]*)`))?.[1] || '';
    if (effect) effects[effect] = readMultipliers(extra);
  }
  return effects;
}

// Turn wiki multipliers into the ingredient's own base magnitude and duration. A potion's gold
// value is cost × (mag × dur/10)^1.1, so when the wiki only gives the value factor, the
// missing magnitude or duration factor follows from it.
function resolve(effect, mult) {
  const exact = (x) => Math.round(x * 100) / 100;
  // The wiki rounds its factors to two decimals, so a computed figure lands near, not on, the
  // game's number (298 for 300): snap it to a multiple of 5 or a whole number when within 5%.
  const derived = (x) => {
    const near = (step) => Math.round(x / step) * step;
    for (const step of [5, 1]) if (x >= step * 0.9 && Math.abs(x - near(step)) / x <= 0.05) return near(step);
    return exact(x);
  };
  // Given multipliers are rounded too (1.33 for 4/3), so they get the same snapping.
  const result = { mag: derived(effect.mag * (mult.mag ?? 1)), dur: derived(effect.dur * (mult.dur ?? 1)) };
  if (mult.val != null) {
    const combined = mult.val ** (1 / 1.1);
    if (mult.mag == null && mult.dur == null) {
      if (effect.dur > 0) result.dur = derived(effect.dur * combined); else result.mag = derived(effect.mag * combined);
    } else if (mult.mag == null) result.mag = derived(effect.mag * combined / mult.dur);
    else if (mult.dur == null) result.dur = derived(effect.dur * combined / mult.mag);
  }
  return result;
}

const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

const globalThisWindow = {};
new Function('window', readFileSync(path.join(root, 'ingredient-data-source.js'), 'utf8'))(globalThisWindow);
const INGREDIENTS = globalThisWindow.INGREDIENTS;

const effects = parseEffectTable(await wiki('Skyrim:Alchemy_Effects'));
const effectByName = new Map(effects.map((e) => [e.name, e]));
for (const name of new Set(INGREDIENTS.flatMap((i) => i.effects))) {
  if (!effectByName.has(name)) {
    const extra = parseEffectSummary(name, await wiki(`Skyrim:${name}`));
    effects.push(extra);
    effectByName.set(name, extra);
  }
}

const strengths = {};
const unresolved = [];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
for (const ingredient of INGREDIENTS) {
  const tableEntries = ingredient.effects.map((name) => effectByName.get(name).ingredients.find((x) => norm(x.name) === norm(ingredient.name)));
  // The ingredient's own page is the most specific source (the big table has a few stale
  // multipliers), so read it whenever the ingredient is missing from the table or is non-standard.
  let pageEffects = null;
  if (tableEntries.some((entry) => !entry || Object.keys(entry.mult).length)) {
    pageEffects = parseIngredientPage(await wiki(`Skyrim:${ingredient.name}`));
    await sleep(250);
  }
  for (const [index, effectName] of ingredient.effects.entries()) {
    const effect = effectByName.get(effectName);
    const mult = pageEffects?.[effectName] ?? tableEntries[index]?.mult;
    if (!mult) { unresolved.push(`${ingredient.name} → ${effectName}`); continue; }
    const own = resolve(effect, mult);
    if (own.mag !== effect.mag || own.dur !== effect.dur) {
      (strengths[ingredient.id] ??= {})[effectName] = [own.mag, own.dur];
    }
  }
}

const effectData = Object.fromEntries(effects.sort((a, b) => a.name.localeCompare(b.name)).map((e) => [e.name, {
  harmful: e.harmful, cost: e.cost, mag: e.mag, dur: e.dur,
  scales: NO_STRENGTH_SHOWN.has(e.name) ? 'none' : DURATION_SCALED.has(e.name) ? 'dur' : 'mag',
  text: e.description || (e.name === 'Restore Stamina' ? 'Restore <mag> points of Stamina.' : ''),
}]));

const header = `// Generated by tools/build-alchemy-data.mjs from the UESP wiki (en.uesp.net). Do not edit by hand.
// ALCHEMY_EFFECTS: base cost, magnitude and duration of each effect; scales says whether skill
// and perks raise its magnitude or its duration; text is the in-game description.
// INGREDIENT_STRENGTHS: [magnitude, duration] for ingredient effects that differ from the base.
`;
writeFileSync(path.join(root, 'alchemy-effects.js'), `${header}window.ALCHEMY_EFFECTS = ${JSON.stringify(effectData, null, 1)};\nwindow.INGREDIENT_STRENGTHS = ${JSON.stringify(strengths, null, 1)};\n`);
console.log(`${effects.length} effects, ${Object.keys(strengths).length} ingredients with non-standard strengths.`);
if (unresolved.length) console.log('Unresolved (treated as standard):', unresolved.join('; '));
