const INGREDIENTS = window.INGREDIENTS;

const STORAGE_KEY = 'skyrim-alchemy-workshop-inventory';
const ingredientById = new Map(INGREDIENTS.map((ingredient) => [ingredient.id, ingredient]));
const SORTED_INGREDIENTS = [...INGREDIENTS].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
const HARMFUL_EFFECTS = new Set([
  'Damage Health', 'Damage Magicka', 'Damage Stamina', 'Damage Magicka Regen', 'Damage Stamina Regen',
  'Ravage Health', 'Ravage Magicka', 'Ravage Stamina', 'Lingering Damage Health', 'Lingering Damage Magicka',
  'Lingering Damage Stamina', 'Weakness to Fire', 'Weakness to Frost', 'Weakness to Magic',
  'Weakness to Poison', 'Weakness to Shock', 'Slow', 'Fear', 'Frenzy', 'Paralysis'
]);
let inventory = loadInventory();
let lastBrew = null;

const ingredientList = document.querySelector('#ingredient-list');
const recipeList = document.querySelector('#recipe-list');
const inventorySummary = document.querySelector('#inventory-summary');
const recipeSummary = document.querySelector('#recipe-summary');
const statusMessage = document.querySelector('#status-message');
const undoButton = document.querySelector('#undo-brew');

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
function renderEffect(effect) { const tone = effectTone(effect); return `<span class="effect-chip ${tone}"><span class="effect-kind">${tone === 'toxic' ? 'TOXIC' : 'BENEFICIAL'}</span>${effect}</span>`; }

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
  ingredientList.innerHTML = SORTED_INGREDIENTS.map((ingredient) => `
    <label class="ingredient-row">
      <span><span class="ingredient-name">${ingredient.name}</span><span class="ingredient-effects">${ingredient.effects.map(renderEffect).join('')}</span></span>
      <span class="quantity-control"><input type="number" min="0" step="1" value="${inventory[ingredient.id] || 0}" data-ingredient="${ingredient.id}" aria-label="${ingredient.name} quantity"></span>
    </label>`).join('');

  const recipes = getRecipes();
  recipeSummary.textContent = recipes.length ? `${recipes.length} recipe${recipes.length === 1 ? '' : 's'} available right now` : 'No recipes available with the current inventory.';
  recipeList.innerHTML = recipes.length ? recipes.map((recipe) => `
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

function brew(recipeId, requestedQuantity = 1) {
  const recipe = getRecipes().find((item) => item.id === recipeId);
  if (!recipe) return;
  const quantity = Math.min(recipe.available, Math.max(1, Number.parseInt(requestedQuantity, 10) || 1));
  const previous = { ...inventory };
  recipe.ingredients.forEach((id) => { inventory[id] -= quantity; });
  lastBrew = previous;
  saveInventory();
  render();
  statusMessage.textContent = `Brewed ${quantity} × ${recipe.effects.join(' + ')}.`;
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

undoButton.addEventListener('click', () => {
  if (!lastBrew) return;
  inventory = lastBrew;
  lastBrew = null;
  saveInventory();
  render();
  statusMessage.textContent = 'Last brew undone.';
});

document.querySelector('#reset-inventory').addEventListener('click', () => {
  inventory = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
  lastBrew = null;
  saveInventory();
  render();
  statusMessage.textContent = 'Inventory reset.';
});

render();
