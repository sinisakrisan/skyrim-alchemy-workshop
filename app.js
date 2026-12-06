const INGREDIENTS = window.INGREDIENTS;

const STORAGE_KEY = 'skyrim-alchemy-workshop-inventory';
const ingredientById = new Map(INGREDIENTS.map((ingredient) => [ingredient.id, ingredient]));
const SORTED_INGREDIENTS = [...INGREDIENTS].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
const SOURCE_LABELS = { S: 'BASE', DG: 'DAWNGUARD', HF: 'HEARTHFIRE', DB: 'DRAGONBORN', FISH: 'FISHING', CUR: 'CURIOS', 'CUR+SS': 'CURIOS + SAINTS', SS: 'SAINTS & SEDUCERS', AE: 'AE' };
const HARMFUL_EFFECTS = new Set([
  'Damage Health', 'Damage Magicka', 'Damage Stamina', 'Damage Magicka Regen', 'Damage Stamina Regen',
  'Ravage Health', 'Ravage Magicka', 'Ravage Stamina', 'Lingering Damage Health', 'Lingering Damage Magicka',
  'Lingering Damage Stamina', 'Weakness to Fire', 'Weakness to Frost', 'Weakness to Magic',
  'Weakness to Poison', 'Weakness to Shock', 'Slow', 'Fear', 'Frenzy', 'Paralysis'
]);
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
let inventory = loadInventory();
let lastBrew = null;
let recipeKind = 'all';
let removeSideEffects = false;
let recalculating = false;

const ingredientList = document.querySelector('#ingredient-list');
const recipeList = document.querySelector('#recipe-list');
const inventorySummary = document.querySelector('#inventory-summary');
const recipeSummary = document.querySelector('#recipe-summary');
const statusMessage = document.querySelector('#status-message');
const undoButton = document.querySelector('#undo-brew');
const ingredientSearch = document.querySelector('#ingredient-search');
const sourceFilter = document.querySelector('#source-filter');
const recalcBanner = document.querySelector('#recalc-banner');
const resetModal = document.querySelector('#reset-modal');
const cancelReset = document.querySelector('#cancel-reset');
const confirmReset = document.querySelector('#confirm-reset');

function loadInventory() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && typeof stored === 'object') {
      const defaults = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
      const known = Object.fromEntries(Object.entries(stored).filter(([id, value]) => ingredientById.has(id) && Number.isFinite(Number(value))).map(([id, value]) => [id, Math.max(0, Number.parseInt(value, 10) || 0)]));
      return { ...defaults, ...known };
    }
  } catch { /* Use defaults when storage is unavailable or corrupt. */ }
  return Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
}

function saveInventory() { localStorage.setItem(STORAGE_KEY, JSON.stringify(inventory)); }
function effectTone(effect) { return HARMFUL_EFFECTS.has(effect) ? 'toxic' : 'beneficial'; }
function sourceLabel(source) { return SOURCE_LABELS[source] || source || 'BASE'; }
function renderEffect(effect) { const description = EFFECT_DESCRIPTIONS[effect] || 'An alchemical effect used by this ingredient.'; return `<span class="effect-chip ${effectTone(effect)}" title="${description}" aria-label="${effect}: ${description}" tabindex="0">${effect}</span>`; }

function getRecipes() {
  const recipes = [];
  for (let first = 0; first < INGREDIENTS.length; first += 1) {
    for (let second = first + 1; second < INGREDIENTS.length; second += 1) {
      for (let third = second + 1; third < INGREDIENTS.length; third += 1) {
        const ingredients = [INGREDIENTS[first], INGREDIENTS[second], INGREDIENTS[third]];
        const effects = ingredients[0].effects.filter((effect) => ingredients.slice(1).every((ingredient) => ingredient.effects.includes(effect)));
        if (!effects.length) continue;
        const available = Math.min(...ingredients.map((ingredient) => inventory[ingredient.id] || 0));
        if (available > 0) recipes.push({ id: ingredients.map((ingredient) => ingredient.id).join('|'), ingredients: ingredients.map((ingredient) => ingredient.id), effects, available });
      }
    }
  }
  return recipes.sort((a, b) => b.effects.length - a.effects.length || b.available - a.available);
}

function render() {
  const total = Object.values(inventory).reduce((sum, value) => sum + value, 0);
  inventorySummary.textContent = `${total} ingredient${total === 1 ? '' : 's'} available`;
  const query = ingredientSearch.value.trim().toLocaleLowerCase();
  const source = sourceFilter.value;
  const visibleIngredients = SORTED_INGREDIENTS.filter((ingredient) => {
    const matchesSource = source === 'all' || ingredient.source === source || (source === 'SS' && ingredient.source === 'CUR+SS');
    const haystack = `${ingredient.name} ${ingredient.effects.join(' ')}`.toLocaleLowerCase();
    return matchesSource && (!query || haystack.includes(query));
  });
  ingredientList.innerHTML = visibleIngredients.length ? visibleIngredients.map((ingredient) => `
    <label class="ingredient-row">
      <span><span class="ingredient-name">${ingredient.name}</span><span class="source-badge">${sourceLabel(ingredient.source)}</span><span class="ingredient-effects">${ingredient.effects.map(renderEffect).join('')}</span></span>
      <span class="quantity-control"><input type="number" min="0" step="1" value="${inventory[ingredient.id] || 0}" data-ingredient="${ingredient.id}" aria-label="${ingredient.name} quantity"></span>
    </label>`).join('') : '<div class="empty-state">No ingredients match this search and source filter.</div>';

  const recipes = getRecipes();
  const visibleRecipes = recipes.filter((recipe) => {
    const isPoison = recipe.effects.some((effect) => effectTone(effect) === 'toxic');
    const matchesKind = recipeKind === 'all' || (recipeKind === 'poison' ? isPoison : !isPoison);
    const matchesPurity = !removeSideEffects || recipe.effects.length === 1;
    return matchesKind && matchesPurity;
  });
  recipeSummary.textContent = visibleRecipes.length ? `${visibleRecipes.length} recipe${visibleRecipes.length === 1 ? '' : 's'} available right now` : 'No recipes match the current filters.';
  recipeList.innerHTML = visibleRecipes.length ? visibleRecipes.map((recipe) => `
    <article class="recipe-card">
      <div class="recipe-topline"><span class="recipe-name">${recipe.effects.join(' + ')}</span><span class="recipe-count">${recipe.available} possible</span></div>
      <p class="recipe-effects">Shared effects: ${recipe.effects.map(renderEffect).join('')}</p>
      <div class="recipe-ingredients">${recipe.ingredients.map((id) => `<span class="ingredient-chip">${ingredientById.get(id).name}</span>`).join('')}</div>
      <div class="brew-controls">
        <label class="brew-quantity">Quantity <input type="number" min="1" max="${recipe.available}" value="1" data-quantity="${recipe.id}" aria-label="Quantity to brew"></label>
        <button class="button button-primary brew-button" type="button" data-recipe="${recipe.id}">Brew</button>
      </div>
    </article>`).join('') : '<div class="empty-state">Add at least two compatible ingredients to discover a recipe.</div>';
  undoButton.disabled = !lastBrew;
}

function setRecalculating(value) {
  recalculating = value;
  recalcBanner.hidden = !value;
  recipeList.classList.toggle('is-recalculating', value);
  document.querySelectorAll('.brew-button, #undo-brew').forEach((button) => { button.disabled = value || (button.id === 'undo-brew' && !lastBrew); });
}

function brew(recipeId, requestedQuantity = 1) {
  if (recalculating) return;
  const recipe = getRecipes().find((item) => item.id === recipeId);
  if (!recipe) return;
  const quantity = Math.min(recipe.available, Math.max(1, Number.parseInt(requestedQuantity, 10) || 1));
  setRecalculating(true);
  statusMessage.textContent = 'Recalculating recipes…';
  window.setTimeout(() => {
    const previous = { ...inventory };
    recipe.ingredients.forEach((id) => { inventory[id] -= quantity; });
    lastBrew = previous;
    saveInventory();
    render();
    setRecalculating(false);
    statusMessage.textContent = `Brewed ${quantity} × ${recipe.effects.join(' + ')}.`;
  }, 280);
}

ingredientList.addEventListener('change', (event) => {
  const input = event.target.closest('[data-ingredient]');
  if (!input) return;
  inventory[input.dataset.ingredient] = Math.max(0, Number.parseInt(input.value, 10) || 0);
  lastBrew = null;
  saveInventory();
  render();
  statusMessage.textContent = 'Inventory updated.';
});

recipeList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-recipe]');
  if (button) {
    const quantityInput = recipeList.querySelector(`[data-quantity="${button.dataset.recipe}"]`);
    brew(button.dataset.recipe, quantityInput?.value);
  }
});

document.querySelectorAll('[data-recipe-kind]').forEach((button) => {
  button.addEventListener('click', () => {
    recipeKind = button.dataset.recipeKind;
    document.querySelectorAll('[data-recipe-kind]').forEach((item) => item.classList.toggle('active', item === button));
    render();
  });
});
document.querySelector('#toggle-side-effects').addEventListener('click', (event) => {
  removeSideEffects = !removeSideEffects;
  event.currentTarget.classList.toggle('active', removeSideEffects);
  event.currentTarget.setAttribute('aria-pressed', String(removeSideEffects));
  render();
});

undoButton.addEventListener('click', () => {
  if (!lastBrew || recalculating) return;
  setRecalculating(true);
  statusMessage.textContent = 'Recalculating recipes…';
  window.setTimeout(() => {
    inventory = lastBrew;
    lastBrew = null;
    saveInventory();
    render();
    setRecalculating(false);
    statusMessage.textContent = 'Last brew undone.';
  }, 280);
});

function resetInventory() {
  inventory = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
  lastBrew = null;
  ingredientSearch.value = '';
  sourceFilter.value = 'all';
  saveInventory();
  render();
  statusMessage.textContent = 'Inventory reset.';
}

document.querySelector('#reset-inventory').addEventListener('click', () => {
  resetModal.hidden = false;
  confirmReset.focus();
});
cancelReset.addEventListener('click', () => { resetModal.hidden = true; });
confirmReset.addEventListener('click', () => { resetInventory(); resetModal.hidden = true; });
resetModal.addEventListener('click', (event) => { if (event.target === resetModal) resetModal.hidden = true; });

ingredientSearch.addEventListener('input', render);
sourceFilter.addEventListener('change', render);

render();
