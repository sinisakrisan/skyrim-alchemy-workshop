const INGREDIENTS = window.INGREDIENTS;
const EFFECTS = window.ALCHEMY_EFFECTS;
const STRENGTHS = window.INGREDIENT_STRENGTHS || {};

const STORAGE_KEY = 'skyrim-alchemy-workshop-inventory';
const SETTINGS_KEY = 'skyrim-alchemy-workshop-alchemist';
const UI_KEY = 'skyrim-alchemy-workshop-ui';
const PER_PAGE_OPTIONS = [10, 20, 30, 40, 50];
const MAX_WANTED = 3;
const RESTORE_EFFECTS = new Set(['Restore Health', 'Restore Magicka', 'Restore Stamina']);
const ingredientById = new Map(INGREDIENTS.map((ingredient) => [ingredient.id, ingredient]));
const SORTED_INGREDIENTS = [...INGREDIENTS].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
const SOURCE_LABELS = { S: 'BASE', DG: 'DAWNGUARD', HF: 'HEARTHFIRE', DB: 'DRAGONBORN', FISH: 'FISHING', CUR: 'CURIOS', 'CUR+SS': 'CURIOS + SAINTS', SS: 'SAINTS & SEDUCERS', AE: 'AE' };
const EFFECT_DESCRIPTIONS = {
  'Cure Disease': 'Removes one disease from the drinker.',
  'Cure Poison': 'Removes poison from the drinker.',
  'Damage Health': 'Reduces the target\'s Health.',
  'Damage Magicka': 'Reduces the target\'s Magicka.',
  'Damage Magicka Regen': 'Reduces the target\'s Magicka regeneration.',
  'Damage Stamina': 'Reduces the target\'s Stamina.',
  'Damage Stamina Regen': 'Reduces the target\'s Stamina regeneration.',
  'Fear': 'Makes affected targets flee from combat.',
  'Fortify Alteration': 'Improves Alteration spell effectiveness.',
  'Fortify Barter': 'Improves buying and selling prices.',
  'Fortify Block': 'Improves damage reduction while blocking.',
  'Fortify Carry Weight': 'Increases maximum carrying capacity.',
  'Fortify Conjuration': 'Reduces the Magicka cost of Conjuration spells.',
  'Fortify Destruction': 'Reduces the Magicka cost of Destruction spells.',
  'Fortify Enchanting': 'Improves the strength of enchantments made at an enchanting table.',
  'Fortify Health': 'Increases maximum Health.',
  'Fortify Heavy Armor': 'Improves Heavy Armor skill.',
  'Fortify Illusion': 'Reduces the Magicka cost of Illusion spells.',
  'Fortify Light Armor': 'Improves Light Armor skill.',
  'Fortify Lockpicking': 'Improves Lockpicking skill.',
  'Fortify Magicka': 'Increases maximum Magicka.',
  'Fortify Marksman': 'Improves bow and crossbow damage.',
  'Fortify One-handed': 'Improves One-handed weapon damage.',
  'Fortify Persuasion': 'Improves persuasion chances in dialogue.',
  'Fortify Pickpocket': 'Improves Pickpocket skill.',
  'Fortify Restoration': 'Reduces the Magicka cost of Restoration spells.',
  'Fortify Smithing': 'Improves tempering of weapons and armor.',
  'Fortify Sneak': 'Improves Sneak skill.',
  'Fortify Stamina': 'Increases maximum Stamina.',
  'Fortify Two-handed': 'Improves Two-handed weapon damage.',
  'Frenzy': 'Makes affected targets attack nearby creatures and people.',
  'Invisibility': 'Makes the drinker invisible until an action breaks the effect.',
  'Light': 'Creates temporary illumination around the drinker; this is not Light Armor.',
  'Lingering Damage Health': 'Damages Health gradually over time.',
  'Lingering Damage Magicka': 'Damages Magicka gradually over time.',
  'Lingering Damage Stamina': 'Damages Stamina gradually over time.',
  'Night Eye': 'Improves vision in dark areas.',
  'Paralysis': 'Prevents the target from moving or acting temporarily.',
  'Ravage Health': 'Permanently reduces the target\'s current maximum Health until restored.',
  'Ravage Magicka': 'Permanently reduces the target\'s current maximum Magicka until restored.',
  'Ravage Stamina': 'Permanently reduces the target\'s current maximum Stamina until restored.',
  'Regenerate Health': 'Restores Health gradually over time.',
  'Regenerate Magicka': 'Restores Magicka gradually over time.',
  'Regenerate Stamina': 'Restores Stamina gradually over time.',
  'Resist Fire': 'Reduces incoming fire damage.',
  'Resist Frost': 'Reduces incoming frost damage.',
  'Resist Magic': 'Reduces incoming magical damage.',
  'Resist Poison': 'Reduces incoming poison damage.',
  'Resist Shock': 'Reduces incoming shock damage.',
  'Restore Health': 'Restores Health immediately.',
  'Restore Magicka': 'Restores Magicka immediately.',
  'Restore Stamina': 'Restores Stamina immediately.',
  'Slow': 'Reduces the target\'s movement speed.',
  'Spell Absorption': 'Absorbs some incoming spells and converts them into Magicka.',
  'Waterbreathing': 'Allows the drinker to breathe underwater.',
  'Weakness to Fire': 'Makes the target more vulnerable to fire damage.',
  'Weakness to Frost': 'Makes the target more vulnerable to frost damage.',
  'Weakness to Magic': 'Makes the target more vulnerable to magical damage.',
  'Weakness to Poison': 'Makes the target more vulnerable to poison damage.',
  'Weakness to Shock': 'Makes the target more vulnerable to shock damage.'
};

/* ---------- storage ---------- */

function readJson(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' ? value : null;
  } catch { return null; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage full or blocked: keep working in memory. */ }
}
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number.parseInt(value, 10) || 0));

function loadInventory() {
  const defaults = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
  const stored = readJson(STORAGE_KEY);
  if (!stored) return defaults;
  const known = Object.entries(stored).filter(([id, value]) => ingredientById.has(id) && Number.isFinite(Number(value)));
  return { ...defaults, ...Object.fromEntries(known.map(([id, value]) => [id, Math.max(0, Number.parseInt(value, 10) || 0)])) };
}
function saveInventory() { writeJson(STORAGE_KEY, inventory); }

function loadSettings() {
  const stored = readJson(SETTINGS_KEY) || {};
  return {
    skill: clamp(stored.skill ?? 15, 15, 100),
    alchemist: clamp(stored.alchemist ?? 0, 0, 5),
    fortify: clamp(stored.fortify ?? 0, 0, 500),
    physician: Boolean(stored.physician),
    benefactor: Boolean(stored.benefactor),
    poisoner: Boolean(stored.poisoner),
    purity: Boolean(stored.purity),
  };
}

function loadUi() {
  const stored = readJson(UI_KEY) || {};
  return {
    tab: stored.tab === 'find' ? 'find' : 'brew',
    kind: ['potion', 'poison'].includes(stored.kind) ? stored.kind : 'all',
    noSide: Boolean(stored.noSide),
    sort: ['count', 'effects'].includes(stored.sort) ? stored.sort : 'value',
    ownedOnly: Boolean(stored.ownedOnly),
    wanted: Array.isArray(stored.wanted) ? stored.wanted.filter((effect) => EFFECTS[effect]).slice(0, MAX_WANTED) : [],
    onlyMine: Boolean(stored.onlyMine),
    clean: stored.clean !== false,
    perPage: PER_PAGE_OPTIONS.includes(stored.perPage) ? stored.perPage : PER_PAGE_OPTIONS[0],
  };
}
function saveUi() { writeJson(UI_KEY, ui); }

let inventory = loadInventory();
let settings = loadSettings();
let ui = loadUi();
let lastBrew = null;
let recalculating = false;
let recipePage = 0;
let findPage = 0;
let findResults = [];
let visibleRecipes = [];
let renderedRecipes = new Map();

/* ---------- alchemy math (UESP: Skyrim:Alchemy_Effects) ---------- */

const isHarmful = (effect) => EFFECTS[effect].harmful;
const effectTone = (effect) => (isHarmful(effect) ? 'toxic' : 'beneficial');

// Strength multiplier from skill, Fortify Alchemy and the Alchemist perk; applies to every effect.
function powerFactor() {
  return 4 * (1 + settings.skill / 200) * (1 + settings.fortify / 100) * (1 + settings.alchemist * 0.2);
}

// Skill and perks raise an effect's magnitude, or its duration for effects whose magnitude is fixed.
function scaleStrength(effect, [mag, dur], factor) {
  return EFFECTS[effect].scales === 'dur'
    ? { mag: Math.round(mag), dur: Math.round(dur * factor) }
    : { mag: Math.round(mag * factor), dur: Math.round(dur) };
}

function effectValue(effect, { mag, dur }) {
  return Math.floor(EFFECTS[effect].cost * ((mag > 0 ? mag : 1) * (dur > 0 ? dur / 10 : 1)) ** 1.1);
}

// An ingredient's version of an effect at the current skill, before the effect-specific perks.
let strengthCache = new Map();
function ingredientEffect(id, effect) {
  const key = `${id}|${effect}`;
  let entry = strengthCache.get(key);
  if (!entry) {
    const base = STRENGTHS[id]?.[effect] || [EFFECTS[effect].mag, EFFECTS[effect].dur];
    entry = { base, value: effectValue(effect, scaleStrength(effect, base, powerFactor())) };
    strengthCache.set(key, entry);
  }
  return entry;
}

// What the cauldron makes from these ingredients, or null when they share no effect.
function brewResult(ids) {
  const holders = new Map();
  for (const id of ids) {
    for (const effect of ingredientById.get(id).effects) {
      if (!holders.has(effect)) holders.set(effect, []);
      holders.get(effect).push(id);
    }
  }
  let effects = [];
  for (const [effect, list] of holders) {
    if (list.length < 2) continue;
    // The ingredient where the effect is strongest sets its strength.
    const best = list.map((id) => ingredientEffect(id, effect)).reduce((a, b) => (b.value > a.value ? b : a));
    effects.push({ effect, base: best.base, value: best.value });
  }
  if (!effects.length) return null;
  effects.sort((a, b) => b.value - a.value);
  // The strongest effect names the brew and makes it a potion or a poison.
  const poison = isHarmful(effects[0].effect);
  if (settings.purity) effects = effects.filter((x) => isHarmful(x.effect) === poison);
  const factor = powerFactor();
  const final = effects.map((x) => {
    const harmful = isHarmful(x.effect);
    const physician = settings.physician && RESTORE_EFFECTS.has(x.effect) ? 1.25 : 1;
    const benefactor = settings.benefactor && !poison && !harmful ? 0.25 : 0;
    const poisoner = settings.poisoner && poison && harmful ? 0.25 : 0;
    const strength = scaleStrength(x.effect, x.base, factor * physician * (1 + benefactor + poisoner));
    return { effect: x.effect, ...strength, value: effectValue(x.effect, strength), side: harmful !== poison };
  });
  return {
    id: ids.join('|'), ids, poison, effects: final, main: final[0].effect,
    value: final.reduce((sum, x) => sum + x.value, 0),
    sideEffects: final.filter((x) => x.side).length,
  };
}

/* ---------- combinations ---------- */

// Effect sets as 64-bit masks (two 32-bit halves) so combination checks stay fast with a full bag.
const EFFECT_BIT = new Map(Object.keys(EFFECTS).map((effect, index) => [effect, index]));
const MASKS = new Map(INGREDIENTS.map((ingredient) => {
  const mask = [0, 0];
  for (const effect of ingredient.effects) {
    const bit = EFFECT_BIT.get(effect);
    mask[bit >> 5] |= 1 << (bit & 31);
  }
  return [ingredient.id, mask];
}));
function popcount(x) {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24;
}
const shared = (a, b) => [a[0] & b[0], a[1] & b[1]];
const count = (m) => popcount(m[0]) + popcount(m[1]);
const isEmpty = (m) => !(m[0] | m[1]);

// A third ingredient is only worth adding when it brings at least one effect no pair of the
// three makes on its own (which also means every ingredient contributes).
function usefulTriple(a, b, c) {
  const ab = shared(a, b); const ac = shared(a, c); const bc = shared(b, c);
  const all = count([ab[0] | ac[0] | bc[0], ab[1] | ac[1] | bc[1]]);
  return all > count(ab) && all > count(ac) && all > count(bc);
}

let brewCache = { key: '', recipes: [] };
let inventoryVersion = 0;
let settingsVersion = 0;

function brewableRecipes() {
  const key = `${inventoryVersion}|${settingsVersion}`;
  if (brewCache.key === key) return brewCache.recipes;
  const pool = INGREDIENTS.filter((ingredient) => inventory[ingredient.id] > 0).map((ingredient) => ingredient.id);
  const masks = pool.map((id) => MASKS.get(id));
  const recipes = [];
  for (let a = 0; a < pool.length; a += 1) {
    for (let b = a + 1; b < pool.length; b += 1) {
      if (!isEmpty(shared(masks[a], masks[b]))) recipes.push(brewResult([pool[a], pool[b]]));
      for (let c = b + 1; c < pool.length; c += 1) {
        if (usefulTriple(masks[a], masks[b], masks[c])) recipes.push(brewResult([pool[a], pool[b], pool[c]]));
      }
    }
  }
  brewCache = { key, recipes: recipes.filter(Boolean) };
  return brewCache.recipes;
}

const batches = (recipe) => Math.min(...recipe.ids.map((id) => inventory[id] || 0));

/* ---------- rendering helpers ---------- */

const $ = (selector) => document.querySelector(selector);
const ingredientList = $('#ingredient-list');
const recipeList = $('#recipe-list');
const findList = $('#find-list');
const statusMessage = $('#status-message');
const undoButton = $('#undo-brew');
const ingredientSearch = $('#ingredient-search');
const sourceFilter = $('#source-filter');
const recipeSize = $('#recipe-size');
const recipeSearch = $('#recipe-search');
const recipeSort = $('#recipe-sort');
const resetModal = $('#reset-modal');

function sourceLabel(source) { return SOURCE_LABELS[source] || source || 'BASE'; }
function renderEffect(effect, extraClass = '') {
  const description = EFFECT_DESCRIPTIONS[effect] || 'An alchemical effect used by this ingredient.';
  return `<span class="effect-chip ${effectTone(effect)}${extraClass}" title="${description}" aria-label="${effect}: ${description}" tabindex="0">${effect}</span>`;
}

function formatStrength(x) {
  const { scales, text } = EFFECTS[x.effect];
  const parts = [];
  if (scales !== 'none' && text.includes('<mag>') && x.mag > 0) {
    parts.push(text.includes('<mag>%') ? `${x.mag}%` : /level <mag>/.test(text) ? `level ${x.mag}` : `${x.mag} pts`);
  }
  if (text.includes('<dur>') && x.dur > 0) parts.push(`${x.dur} s`);
  return parts.join(' · ');
}
const describeStrength = (x) => EFFECTS[x.effect].text.replace('<mag>', x.mag).replace('<dur>', x.dur);

function renderRecipe(recipe) {
  const can = batches(recipe);
  const kind = recipe.poison ? 'poison' : 'potion';
  // Highlight the ingredient that runs out first, unless all run out together.
  const mixed = recipe.ids.some((id) => (inventory[id] || 0) > can);
  const chips = recipe.ids.map((id) => {
    const have = inventory[id] || 0;
    const limiting = can > 0 && mixed && have === can;
    const classes = `ingredient-chip${limiting ? ' is-limiting' : ''}${have ? '' : ' is-missing'}`;
    return `<li class="${classes}"${limiting ? ' title="Limiting ingredient: runs out first"' : ''}>
      <span class="ingredient-qty">1 ×</span>
      <span>${ingredientById.get(id).name}</span>
      <span class="ingredient-stock">${have ? `${have} in bag` : 'not in bag'}${limiting ? '<span class="visually-hidden">, limiting</span>' : ''}</span>
    </li>`;
  }).join('');
  const lines = recipe.effects.map((x) => `<li class="${effectTone(x.effect)}" title="${describeStrength(x)}">
      <span>${x.effect}</span><span class="effect-strength">${formatStrength(x)}</span></li>`).join('');
  const controls = can > 0 ? `<div class="brew-controls">
      <span class="quantity-control brew-stepper">
        <button class="step-button" type="button" data-brew-step="-1" aria-label="Brew one fewer" disabled>−</button>
        <input type="number" min="1" max="${can}" value="1" data-quantity="${recipe.id}" aria-label="Quantity to brew, up to ${can}">
        <button class="step-button" type="button" data-brew-step="1" aria-label="Brew one more"${can <= 1 ? ' disabled' : ''}>+</button>
      </span>
      <button class="button button-primary brew-button" type="button" data-recipe="${recipe.id}"${recalculating ? ' disabled' : ''}>Brew</button>
    </div>` : '';
  return `<article class="recipe-card is-${kind}">
    <div class="recipe-topline">
      <span class="recipe-kind">${kind}</span>
      <h3 class="recipe-name">${recipe.main}</h3>
      <dl class="recipe-stats">
        <div class="stat"><dt>Value</dt><dd>≈ ${recipe.value}</dd></div>
        <div class="stat${can ? '' : ' is-missing'}"><dt>You can brew</dt><dd>${can || 'Missing'}</dd></div>
      </dl>
    </div>
    <ul class="recipe-ingredients" role="list" aria-label="${recipe.ids.length} ingredients">${chips}</ul>
    ${controls}
    <ul class="effect-lines" role="list">${lines}</ul>
    ${recipe.sideEffects ? `<p class="side-note">Side effect: ${recipe.poison ? 'a beneficial effect in a poison' : 'a harmful effect in a potion'}</p>` : ''}
  </article>`;
}

function remember(recipes) {
  for (const recipe of recipes) renderedRecipes.set(recipe.id, recipe);
  return recipes;
}

/* ---------- ingredient bag ---------- */

function renderBag() {
  const kinds = INGREDIENTS.filter((ingredient) => inventory[ingredient.id] > 0).length;
  const total = Object.values(inventory).reduce((sum, value) => sum + value, 0);
  $('#inventory-summary').textContent = kinds ? `${kinds} ${kinds === 1 ? 'kind' : 'kinds'} · ${total} ${total === 1 ? 'item' : 'items'}` : 'Your bag is empty';
  const query = ingredientSearch.value.trim().toLocaleLowerCase();
  const source = sourceFilter.value;
  const wanted = ui.tab === 'find' ? new Set(ui.wanted) : new Set();
  const visible = SORTED_INGREDIENTS.filter((ingredient) => {
    const matchesSource = source === 'all' || ingredient.source === source || (source === 'SS' && ingredient.source === 'CUR+SS');
    const haystack = `${ingredient.name} ${ingredient.effects.join(' ')}`.toLocaleLowerCase();
    return matchesSource && (!ui.ownedOnly || inventory[ingredient.id] > 0) && (!query || haystack.includes(query));
  });
  const empty = ui.ownedOnly && !kinds ? 'Your bag is empty. Turn off “Only mine” and add ingredients with +.' : 'No ingredients match this search and source filter.';
  ingredientList.innerHTML = visible.length ? visible.map((ingredient) => {
    const quantity = inventory[ingredient.id] || 0;
    return `
    <div class="ingredient-row${quantity > 0 ? ' is-owned' : ''}">
      <span><span class="ingredient-name">${ingredient.name}</span><span class="source-badge">${sourceLabel(ingredient.source)}</span><span class="ingredient-effects">${ingredient.effects.map((effect) => renderEffect(effect, wanted.has(effect) ? ' is-wanted' : '')).join('')}</span></span>
      <span class="quantity-control">
        <button class="step-button" type="button" data-step="-1" data-target="${ingredient.id}" aria-label="Remove one ${ingredient.name}"${quantity === 0 ? ' disabled' : ''}>−</button>
        <input type="number" min="0" step="1" value="${quantity}" data-ingredient="${ingredient.id}" aria-label="${ingredient.name} quantity">
        <button class="step-button" type="button" data-step="1" data-target="${ingredient.id}" aria-label="Add one ${ingredient.name}">+</button>
      </span>
    </div>`;
  }).join('') : `<div class="empty-state">${empty}</div>`;
}

/* ---------- What can I brew ---------- */

function renderBrewPane({ keepPage = false } = {}) {
  const size = Number(recipeSize.value);
  const query = recipeSearch.value.trim().toLocaleLowerCase();
  const all = brewableRecipes();
  visibleRecipes = all.filter((recipe) => (ui.kind === 'all' || (ui.kind === 'poison') === recipe.poison)
    && (!ui.noSide || !recipe.sideEffects)
    && (!size || recipe.ids.length === size)
    && (!query || recipe.effects.some((x) => x.effect.toLocaleLowerCase().includes(query))));
  const byValue = (a, b) => b.value - a.value;
  if (ui.sort === 'count') visibleRecipes.sort((a, b) => batches(b) - batches(a) || byValue(a, b));
  else if (ui.sort === 'effects') visibleRecipes.sort((a, b) => b.effects.length - a.effects.length || byValue(a, b));
  else visibleRecipes.sort(byValue);
  const kinds = INGREDIENTS.filter((ingredient) => inventory[ingredient.id] > 0).length;
  $('#recipe-summary').textContent = kinds < 2 ? 'Add at least two ingredients to your bag.'
    : visibleRecipes.length ? `${visibleRecipes.length} recipe${visibleRecipes.length === 1 ? '' : 's'} you can brew right now` : 'No recipes match the current filters.';
  // Brewing or editing the bag keeps your page; a new filter or sort starts again from page 1.
  recipePage = keepPage ? Math.min(recipePage, pageCount(visibleRecipes.length, ui.perPage) - 1) : 0;
  renderRecipePage();
}

function renderRecipePage() {
  const start = recipePage * ui.perPage;
  const end = Math.min(start + ui.perPage, visibleRecipes.length);
  const page = remember(visibleRecipes.slice(start, end));
  const kinds = INGREDIENTS.filter((ingredient) => inventory[ingredient.id] > 0).length;
  recipeList.innerHTML = page.length ? page.map(renderRecipe).join('')
    : `<div class="empty-state">${kinds < 2 ? 'Add at least two ingredients to your bag, and every potion they make shows up here.' : 'No brewable recipes match your filters.'}</div>`;
  renderPagination($('#recipe-pagination'), recipePage, visibleRecipes.length, ui.perPage);
}

/* ---------- pagination ---------- */

const pageCount = (items, perPage) => Math.max(1, Math.ceil(items / perPage));

// Page numbers to show (0-based), with 'gap' for skipped runs: the first two, the last two and
// two either side of the current page. A gap of a single page shows that page instead of "…".
function pageItems(current, total) {
  const shown = new Set([0, 1, total - 2, total - 1]);
  for (let page = current - 2; page <= current + 2; page += 1) shown.add(page);
  const pages = [...shown].filter((page) => page >= 0 && page < total).sort((a, b) => a - b);
  const items = [];
  let previous = -1;
  for (const page of pages) {
    if (page - previous === 2) items.push(previous + 1);
    else if (page - previous > 2) items.push('gap');
    items.push(page);
    previous = page;
  }
  return items;
}

// [Show 10 per page] … First | Previous | 1 2 3 … 7 8 | Next | Last. Previous and Next only
// appear when there is a page to go to; First and Last stay in place, disabled at the ends.
// The bar stays while the list is longer than the smallest page size, so a larger size can
// always be turned back down.
function renderPagination(nav, current, itemCount, perPage) {
  const total = pageCount(itemCount, perPage);
  nav.hidden = itemCount <= PER_PAGE_OPTIONS[0];
  if (nav.hidden) { nav.innerHTML = ''; return; }
  const button = (page, label, { disabled = false, current: isCurrent = false, aria = '' } = {}) => `<button class="page-button${isCurrent ? ' is-current' : ''}" type="button" data-page="${page}"${disabled ? ' disabled' : ''}${isCurrent ? ' aria-current="page"' : ''}${aria ? ` aria-label="${aria}"` : ''}>${label}</button>`;
  const start = current * perPage + 1;
  const end = Math.min(itemCount, start + perPage - 1);
  const sizes = PER_PAGE_OPTIONS.map((size) => `<option value="${size}"${size === perPage ? ' selected' : ''}>${size}</option>`).join('');
  nav.innerHTML = `<div class="page-info">
      <label class="per-page">Show <select data-per-page aria-label="Recipes per page">${sizes}</select> per page</label>
      <span class="muted page-status">${start}–${end} of ${itemCount}</span>
    </div>
    <div class="pages"${total <= 1 ? ' hidden' : ''}>
      ${button(0, 'First', { disabled: current === 0 })}
      ${current > 0 ? button(current - 1, 'Previous') : ''}
      ${pageItems(current, total).map((page) => (page === 'gap' ? '<span class="page-gap" aria-hidden="true">…</span>'
        : button(page, page + 1, { current: page === current, aria: `Page ${page + 1}` }))).join('')}
      ${current < total - 1 ? button(current + 1, 'Next') : ''}
      ${button(total - 1, 'Last', { disabled: current === total - 1 })}
    </div>`;
}

// Go to a page and bring the top of its list into view. A new page size keeps the first recipe
// you were looking at on screen.
function bindPagination(nav, list, getPage, goTo) {
  nav.addEventListener('change', (event) => {
    const select = event.target.closest('[data-per-page]');
    if (!select) return;
    const firstShown = getPage() * ui.perPage;
    ui.perPage = Number(select.value);
    saveUi();
    goTo(Math.floor(firstShown / ui.perPage));
    nav.querySelector('[data-per-page]')?.focus();
  });
  nav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button || button.disabled) return;
    goTo(Number(button.dataset.page));
    list.closest('.recipes-panel').scrollIntoView({ block: 'start', behavior: 'smooth' });
    nav.querySelector('.is-current')?.focus({ preventScroll: true });
  });
}

/* ---------- Brew what I need ---------- */

function fillEffectPicker() {
  const used = new Set(INGREDIENTS.flatMap((ingredient) => ingredient.effects));
  const names = [...used].sort((a, b) => a.localeCompare(b));
  const group = (harmful, label) => `<optgroup label="${label}">${names.filter((e) => isHarmful(e) === harmful && !ui.wanted.includes(e)).map((e) => `<option value="${e}">${e}</option>`).join('')}</optgroup>`;
  const picker = $('#effect-picker');
  picker.innerHTML = `<option value="">${ui.wanted.length >= MAX_WANTED ? 'Three effects picked' : 'Add an effect…'}</option>${group(false, 'Potions')}${group(true, 'Poisons')}`;
  picker.disabled = ui.wanted.length >= MAX_WANTED;
}

function findRecipes() {
  const wanted = ui.wanted;
  const pool = INGREDIENTS.filter((ingredient) => !ui.onlyMine || inventory[ingredient.id] > 0).map((ingredient) => ingredient.id);
  const holders = pool.filter((id) => ingredientById.get(id).effects.some((effect) => wanted.includes(effect)));
  const seen = new Set();
  const results = [];
  const consider = (ids) => {
    const key = [...ids].sort().join('|');
    if (seen.has(key)) return;
    seen.add(key);
    const recipe = brewResult(ids);
    if (recipe && wanted.every((effect) => recipe.effects.some((x) => x.effect === effect))) results.push(recipe);
  };
  for (let a = 0; a < holders.length; a += 1) {
    for (let b = a + 1; b < holders.length; b += 1) {
      const ma = MASKS.get(holders[a]); const mb = MASKS.get(holders[b]);
      if (!isEmpty(shared(ma, mb))) consider([holders[a], holders[b]]);
      for (const c of pool) {
        if (c === holders[a] || c === holders[b]) continue;
        if (usefulTriple(ma, mb, MASKS.get(c))) consider([holders[a], holders[b], c]);
      }
    }
  }
  const wantPoison = isHarmful(wanted[0]);
  let list = results.filter((recipe) => recipe.poison === wantPoison);
  if (ui.clean) list = list.filter((recipe) => wanted.includes(recipe.main));
  const owned = (recipe) => recipe.ids.filter((id) => inventory[id] > 0).length;
  const ready = (recipe) => (batches(recipe) > 0 ? 1 : 0);
  return list.sort((a, b) => ready(b) - ready(a) || a.sideEffects - b.sideEffects || owned(b) - owned(a) || a.ids.length - b.ids.length || b.value - a.value);
}

function renderFindPane({ keepPage = false } = {}) {
  fillEffectPicker();
  const wanted = ui.wanted;
  $('#wanted').innerHTML = wanted.map((effect) => `<span class="wanted-chip ${effectTone(effect)}">${effect}<button type="button" data-unwant="${effect}" aria-label="Remove ${effect}">×</button></span>`).join('');
  if (!wanted.length) {
    $('#find-summary').textContent = 'Pick up to three effects the potion should have.';
    $('#holders').innerHTML = '';
    findList.innerHTML = '<div class="empty-state">For example, pick “Restore Health” to see which ingredients have it and the best combinations.</div>';
    findResults = [];
    renderPagination($('#find-pagination'), 0, 0, ui.perPage);
    return;
  }
  $('#holders').innerHTML = wanted.map((effect) => {
    const holders = SORTED_INGREDIENTS.filter((ingredient) => ingredient.effects.includes(effect))
      .sort((a, b) => (inventory[b.id] || 0) - (inventory[a.id] || 0));
    return `<div class="holder-group"><h3><span class="${effectTone(effect)}">${effect}</span> · ${holders.length} ingredient${holders.length === 1 ? '' : 's'}</h3>
      <ul class="recipe-ingredients" role="list">${holders.map((ingredient) => {
        const have = inventory[ingredient.id] || 0;
        return `<li class="ingredient-chip${have ? '' : ' is-missing'}"><span>${ingredient.name}</span><span class="ingredient-stock">${have ? `${have} in bag` : 'not in bag'}</span></li>`;
      }).join('')}</ul></div>`;
  }).join('');
  findResults = findRecipes();
  const ready = findResults.filter((recipe) => batches(recipe) > 0).length;
  $('#find-summary').textContent = findResults.length ? `${findResults.length} recipe${findResults.length === 1 ? '' : 's'} · ${ready} you can brew right now` : 'No recipes found.';
  findPage = keepPage ? Math.min(findPage, pageCount(findResults.length, ui.perPage) - 1) : 0;
  renderFindPage();
}

function renderFindPage() {
  const start = findPage * ui.perPage;
  const shown = remember(findResults.slice(start, start + ui.perPage));
  findList.innerHTML = shown.length ? shown.map(renderRecipe).join('')
    : `<div class="empty-state">${ui.onlyMine ? 'You can’t brew this from what’s in your bag. Turn off “Only my ingredients” to see what’s missing.' : 'These effects can’t be combined in one potion.'}</div>`;
  renderPagination($('#find-pagination'), findPage, findResults.length, ui.perPage);
}

/* ---------- top-level render ---------- */

function renderActivePane() {
  renderedRecipes = new Map();
  if (ui.tab === 'find') renderFindPane({ keepPage: true }); else renderBrewPane({ keepPage: true });
  undoButton.disabled = recalculating || !lastBrew;
}
function render() {
  renderBag();
  renderActivePane();
}

let pending = null;
function scheduleRender() {
  clearTimeout(pending);
  pending = setTimeout(renderActivePane, 120);
}

function setRecalculating(value) {
  recalculating = value;
  $('#recalc-banner').hidden = !value || ui.tab !== 'brew';
  recipeList.classList.toggle('is-recalculating', value);
  findList.classList.toggle('is-recalculating', value);
  document.querySelectorAll('.brew-button').forEach((button) => { button.disabled = value; });
  undoButton.disabled = value || !lastBrew;
}

/* ---------- tabs ---------- */

function setTab(tab) {
  ui.tab = tab;
  saveUi();
  $('#tab-brew').setAttribute('aria-selected', String(tab === 'brew'));
  $('#tab-find').setAttribute('aria-selected', String(tab === 'find'));
  $('#pane-brew').hidden = tab !== 'brew';
  $('#pane-find').hidden = tab !== 'find';
  render();
}
$('#tab-brew').addEventListener('click', () => setTab('brew'));
$('#tab-find').addEventListener('click', () => setTab('find'));

/* ---------- My alchemist ---------- */

const settingInputs = {
  skill: $('#set-skill'), alchemist: $('#set-alchemist'), fortify: $('#set-fortify'),
  physician: $('#set-physician'), benefactor: $('#set-benefactor'), poisoner: $('#set-poisoner'), purity: $('#set-purity'),
};
function alchemistSummary() {
  const perks = ['physician', 'benefactor', 'poisoner', 'purity'].filter((key) => settings[key]).map((key) => key[0].toUpperCase() + key.slice(1));
  return [`skill ${settings.skill}`, `Alchemist ${settings.alchemist}/5`, ...perks, settings.fortify ? `+${settings.fortify}% Fortify Alchemy` : ''].filter(Boolean).join(', ');
}
function syncSettingInputs() {
  settingInputs.skill.value = settings.skill;
  settingInputs.alchemist.value = settings.alchemist;
  settingInputs.fortify.value = settings.fortify;
  for (const key of ['physician', 'benefactor', 'poisoner', 'purity']) settingInputs[key].checked = settings[key];
  $('#set-skill-value').textContent = settings.skill;
  $('#alchemist-summary').textContent = alchemistSummary();
}
function readSettingInputs() {
  settings = {
    skill: clamp(settingInputs.skill.value, 15, 100),
    alchemist: clamp(settingInputs.alchemist.value, 0, 5),
    fortify: clamp(settingInputs.fortify.value, 0, 500),
    physician: settingInputs.physician.checked,
    benefactor: settingInputs.benefactor.checked,
    poisoner: settingInputs.poisoner.checked,
    purity: settingInputs.purity.checked,
  };
  writeJson(SETTINGS_KEY, settings);
  $('#set-skill-value').textContent = settings.skill;
  $('#alchemist-summary').textContent = alchemistSummary();
  strengthCache = new Map();
  settingsVersion += 1;
  scheduleRender();
}
Object.values(settingInputs).forEach((input) => input.addEventListener('input', readSettingInputs));
settingInputs.fortify.addEventListener('change', () => { settingInputs.fortify.value = settings.fortify; });

/* ---------- bag events ---------- */

function setIngredientQuantity(id, value, refocus) {
  inventory[id] = Math.max(0, Number.parseInt(value, 10) || 0);
  inventoryVersion += 1;
  lastBrew = null;
  saveInventory();
  const scroll = ingredientList.scrollTop;
  renderBag();
  ingredientList.scrollTop = scroll;
  if (refocus) ingredientList.querySelector(refocus.replace('{id}', CSS.escape(id)))?.focus();
  scheduleRender();
  statusMessage.textContent = 'Inventory updated.';
}

ingredientList.addEventListener('change', (event) => {
  const input = event.target.closest('[data-ingredient]');
  if (input) setIngredientQuantity(input.dataset.ingredient, input.value);
});
ingredientList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-step]');
  if (!button) return;
  const id = button.dataset.target;
  const next = (inventory[id] || 0) + Number(button.dataset.step);
  // Keep keyboard focus on the same button after the list re-renders; fall back to "+" once "−" disables at 0.
  const selector = next > 0 ? `[data-target="{id}"][data-step="${button.dataset.step}"]` : '[data-target="{id}"][data-step="1"]';
  setIngredientQuantity(id, next, selector);
});
ingredientSearch.addEventListener('input', renderBag);
sourceFilter.addEventListener('change', renderBag);

function bindToggle(button, key, after) {
  const sync = () => {
    button.setAttribute('aria-pressed', String(ui[key]));
    button.classList.toggle('active', ui[key]);
  };
  sync();
  button.addEventListener('click', () => { ui[key] = !ui[key]; sync(); saveUi(); after(); });
}
bindToggle($('#toggle-owned'), 'ownedOnly', renderBag);
bindToggle($('#toggle-side-effects'), 'noSide', () => renderBrewPane());
bindToggle($('#toggle-only-mine'), 'onlyMine', () => renderFindPane());
bindToggle($('#toggle-clean'), 'clean', () => renderFindPane());

/* ---------- brew pane events ---------- */

function syncKindButtons() {
  document.querySelectorAll('[data-recipe-kind]').forEach((item) => item.classList.toggle('active', item.dataset.recipeKind === ui.kind));
}
document.querySelectorAll('[data-recipe-kind]').forEach((button) => {
  button.addEventListener('click', () => {
    ui.kind = button.dataset.recipeKind;
    syncKindButtons();
    saveUi();
    renderBrewPane();
  });
});
recipeSize.addEventListener('change', () => renderBrewPane());
recipeSearch.addEventListener('input', () => renderBrewPane());
recipeSort.addEventListener('change', () => { ui.sort = recipeSort.value; saveUi(); renderBrewPane(); });
bindPagination($('#recipe-pagination'), recipeList, () => recipePage, (page) => { recipePage = page; renderRecipePage(); });

/* ---------- find pane events ---------- */

$('#effect-picker').addEventListener('change', (event) => {
  const effect = event.target.value;
  if (!effect || ui.wanted.includes(effect) || ui.wanted.length >= MAX_WANTED) return;
  ui.wanted.push(effect);
  findPage = 0;
  saveUi();
  render();
});
$('#wanted').addEventListener('click', (event) => {
  const button = event.target.closest('[data-unwant]');
  if (!button) return;
  ui.wanted = ui.wanted.filter((effect) => effect !== button.dataset.unwant);
  findPage = 0;
  saveUi();
  render();
});
bindPagination($('#find-pagination'), findList, () => findPage, (page) => { findPage = page; renderFindPage(); });

/* ---------- brewing ---------- */

// Clamp a recipe's brew quantity to 1..what the bag can make, and sync the stepper buttons.
function setBrewQuantity(input, value) {
  const max = Number(input.max) || 1;
  const quantity = Math.min(max, Math.max(1, Number.parseInt(value, 10) || 1));
  input.value = quantity;
  const stepper = input.closest('.brew-stepper');
  stepper.querySelector('[data-brew-step="-1"]').disabled = quantity <= 1;
  stepper.querySelector('[data-brew-step="1"]').disabled = quantity >= max;
}

function brew(recipeId, requestedQuantity = 1) {
  if (recalculating) return;
  const recipe = renderedRecipes.get(recipeId);
  if (!recipe) return;
  const requested = Math.max(1, Number.parseInt(requestedQuantity, 10) || 1);
  setRecalculating(true);
  statusMessage.textContent = 'Recalculating recipes…';
  window.setTimeout(() => {
    const quantity = Math.min(requested, batches(recipe));
    if (quantity < 1) {
      setRecalculating(false);
      statusMessage.textContent = 'This recipe is no longer brewable.';
      return;
    }
    const previous = { ...inventory };
    recipe.ids.forEach((id) => { inventory[id] -= quantity; });
    lastBrew = previous;
    inventoryVersion += 1;
    saveInventory();
    render();
    setRecalculating(false);
    statusMessage.textContent = `Brewed ${quantity} × ${recipe.poison ? 'Poison' : 'Potion'} of ${recipe.main}.`;
  }, 280);
}

function onRecipeClick(event) {
  const step = event.target.closest('[data-brew-step]');
  if (step) {
    const input = step.closest('.brew-stepper').querySelector('[data-quantity]');
    setBrewQuantity(input, Number(input.value) + Number(step.dataset.brewStep));
    if (step.disabled) step.closest('.brew-stepper').querySelector('.step-button:not(:disabled)')?.focus();
    return;
  }
  const button = event.target.closest('[data-recipe]');
  if (button) brew(button.dataset.recipe, button.closest('.recipe-card').querySelector('[data-quantity]')?.value);
}
function onRecipeChange(event) {
  const input = event.target.closest('[data-quantity]');
  if (input) setBrewQuantity(input, input.value);
}
[recipeList, findList].forEach((list) => {
  list.addEventListener('click', onRecipeClick);
  list.addEventListener('change', onRecipeChange);
});

undoButton.addEventListener('click', () => {
  if (!lastBrew || recalculating) return;
  const previous = lastBrew;
  setRecalculating(true);
  statusMessage.textContent = 'Recalculating recipes…';
  window.setTimeout(() => {
    if (lastBrew !== previous) {
      setRecalculating(false);
      return;
    }
    inventory = previous;
    lastBrew = null;
    inventoryVersion += 1;
    saveInventory();
    render();
    setRecalculating(false);
    statusMessage.textContent = 'Last brew undone.';
  }, 280);
});

/* ---------- clear bag ---------- */

function resetInventory() {
  inventory = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
  inventoryVersion += 1;
  lastBrew = null;
  ingredientSearch.value = '';
  sourceFilter.value = 'all';
  saveInventory();
  render();
  statusMessage.textContent = 'Bag cleared.';
}
$('#reset-inventory').addEventListener('click', () => {
  resetModal.hidden = false;
  $('#confirm-reset').focus();
});
$('#cancel-reset').addEventListener('click', () => { resetModal.hidden = true; });
$('#confirm-reset').addEventListener('click', () => { resetInventory(); resetModal.hidden = true; });
resetModal.addEventListener('click', (event) => { if (event.target === resetModal) resetModal.hidden = true; });

/* ---------- help ---------- */

const help = $('#help');
$('#help-open').addEventListener('click', () => help.showModal());
$('#help-close').addEventListener('click', () => help.close());
help.addEventListener('click', (event) => { if (event.target === help) help.close(); });

/* ---------- theme ---------- */

const THEME_KEY = 'skyrim-alchemy-workshop-theme';
const themeSelect = $('#theme-select');
themeSelect.value = document.documentElement.dataset.theme || 'toxic';
themeSelect.addEventListener('change', () => {
  document.documentElement.dataset.theme = themeSelect.value;
  try { localStorage.setItem(THEME_KEY, themeSelect.value); } catch { /* Storage blocked: theme lasts this visit. */ }
});

/* ---------- start ---------- */

recipeSort.value = ui.sort;
syncKindButtons();
syncSettingInputs();
setTab(ui.tab);
