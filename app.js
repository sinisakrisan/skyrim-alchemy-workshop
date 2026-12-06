const INGREDIENTS = [
  { id: 'blue-mountain-flower', name: 'Blue Mountain Flower', effects: ['Restore Health', 'Fortify Health', 'Fortify Conjuration'], quantity: 3 },
  { id: 'wheat', name: 'Wheat', effects: ['Restore Health', 'Fortify Health', 'Damage Stamina Regen'], quantity: 3 },
  { id: 'butterfly-wing', name: 'Butterfly Wing', effects: ['Restore Health', 'Damage Magicka'], quantity: 2 },
  { id: 'swamp-fungal-pod', name: 'Swamp Fungal Pod', effects: ['Resist Shock', 'Restore Health', 'Paralyze'], quantity: 2 },
  { id: 'deathbell', name: 'Deathbell', effects: ['Damage Health', 'Damage Stamina', 'Slow'], quantity: 2 },
  { id: 'salt-pile', name: 'Salt Pile', effects: ['Restore Magicka', 'Resist Magic', 'Slow'], quantity: 2 },
];

const STORAGE_KEY = 'skyrim-alchemy-workshop-inventory';
const ingredientById = new Map(INGREDIENTS.map((ingredient) => [ingredient.id, ingredient]));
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
    if (stored && typeof stored === 'object') return { ...Object.fromEntries(INGREDIENTS.map((item) => [item.id, 0])), ...stored };
  } catch { /* Use defaults when storage is unavailable or corrupt. */ }
  return Object.fromEntries(INGREDIENTS.map((item) => [item.id, item.quantity]));
}

function saveInventory() { localStorage.setItem(STORAGE_KEY, JSON.stringify(inventory)); }

function getRecipes() {
  const recipes = [];
  for (let first = 0; first < INGREDIENTS.length; first += 1) {
    for (let second = first + 1; second < INGREDIENTS.length; second += 1) {
      const a = INGREDIENTS[first];
      const b = INGREDIENTS[second];
      const effects = a.effects.filter((effect) => b.effects.includes(effect));
      if (!effects.length) continue;
      const available = Math.min(inventory[a.id] || 0, inventory[b.id] || 0);
      if (available > 0) recipes.push({ id: `${a.id}+${b.id}`, ingredients: [a.id, b.id], effects, available });
    }
  }
  return recipes.sort((a, b) => b.effects.length - a.effects.length || b.available - a.available);
}

function render() {
  const total = Object.values(inventory).reduce((sum, value) => sum + value, 0);
  inventorySummary.textContent = `${total} ingredient${total === 1 ? '' : 's'} available`;
  ingredientList.innerHTML = INGREDIENTS.map((ingredient) => `
    <label class="ingredient-row">
      <span><span class="ingredient-name">${ingredient.name}</span><span class="ingredient-effects">${ingredient.effects.join(' · ')}</span></span>
      <span class="quantity-control"><input type="number" min="0" step="1" value="${inventory[ingredient.id] || 0}" data-ingredient="${ingredient.id}" aria-label="${ingredient.name} quantity"></span>
    </label>`).join('');

  const recipes = getRecipes();
  recipeSummary.textContent = recipes.length ? `${recipes.length} recipe${recipes.length === 1 ? '' : 's'} available right now` : 'No recipes available with the current inventory.';
  recipeList.innerHTML = recipes.length ? recipes.map((recipe) => `
    <article class="recipe-card">
      <div class="recipe-topline"><span class="recipe-name">${recipe.effects.join(' + ')}</span><span class="recipe-count">${recipe.available} possible</span></div>
      <p class="recipe-effects">Shared effects: ${recipe.effects.join(', ')}</p>
      <div class="recipe-ingredients">${recipe.ingredients.map((id) => `<span class="ingredient-chip">${ingredientById.get(id).name}</span>`).join('')}</div>
      <button class="button button-primary brew-button" type="button" data-recipe="${recipe.id}">Brew one</button>
    </article>`).join('') : '<div class="empty-state">Add at least two compatible ingredients to discover a recipe.</div>';
  undoButton.disabled = !lastBrew;
}

function brew(recipeId) {
  const recipe = getRecipes().find((item) => item.id === recipeId);
  if (!recipe) return;
  const previous = { ...inventory };
  recipe.ingredients.forEach((id) => { inventory[id] -= 1; });
  lastBrew = previous;
  saveInventory();
  render();
  statusMessage.textContent = `Brewed ${recipe.effects.join(' + ')}.`;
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
  if (button) brew(button.dataset.recipe);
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
