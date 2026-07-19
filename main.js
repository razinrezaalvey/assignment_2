const API = "https://www.thecocktaildb.com/api/json/v1/1";
const resultsArea = document.getElementById('resultsArea');
const menuLabel = document.getElementById('menuLabel');
const tabList = document.getElementById('tabList');
const countBadge = document.getElementById('countBadge');
const overlay = document.getElementById('overlay');
const modalImg = document.getElementById('modalImg');
const modalBody = document.getElementById('modalBody');
const toast = document.getElementById('toast');
const todayTag = document.getElementById('todayTag');

const MAX_DRINKS = 7;
let tab = []; // {id, name, img, qty}

function showToast(msg){
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=>toast.classList.remove('show'), 2400);
}

function totalCount(){
  return tab.reduce((s,d)=>s+d.qty, 0);
}

function truncateWords(str, n){
  if(!str) return "No instructions provided.";
  const words = str.trim().split(/\s+/);
  if(words.length <= n) return str;
  return words.slice(0,n).join(' ') + '…';
}

function drinkCardHTML(d){
  const atMax = totalCount() >= MAX_DRINKS;
  return `
    <div class="card" data-id="${d.idDrink}">
      <div class="card-media">
        <img src="${d.strDrinkThumb}/preview" alt="${d.strDrink}" loading="lazy">
        <div class="card-cat">${d.strCategory || 'Drink'}</div>
      </div>
      <div class="card-body">
        <div class="card-name">${d.strDrink}</div>
        <div class="card-instr">${truncateWords(d.strInstructions, 15)}</div>
        <div class="card-actions">
          <button class="btn btn-add ${atMax ? 'maxed':''}" data-action="add" data-id="${d.idDrink}">Add to Group</button>
          <button class="btn btn-details" data-action="details" data-id="${d.idDrink}">Details</button>
        </div>
      </div>
    </div>`;
}

function renderGrid(drinks){
  if(!drinks || drinks.length === 0){
    resultsArea.innerHTML = `<div class="status-msg notfound">No cocktail found for that search.<br><span style="font-family:'Manrope',sans-serif;font-weight:400;font-size:13px;color:var(--ink-dim);">Try a different name — e.g. "daiquiri" or "mule".</span></div>`;
    return;
  }
  resultsArea.innerHTML = `<div class="grid">${drinks.map(drinkCardHTML).join('')}</div>`;
}

function renderTab(){
  countBadge.textContent = `${totalCount()}/${MAX_DRINKS}`;
  countBadge.classList.toggle('full', totalCount() >= MAX_DRINKS);

  if(tab.length === 0){
    tabList.innerHTML = `<div class="tab-empty">Your tab is empty — add a drink to start.</div>`;
    return;
  }
  tabList.innerHTML = tab.map(d => `
    <div class="tab-item" data-id="${d.id}">
      <img src="${d.img}/preview" alt="${d.name}">
      <div class="tab-item-name">${d.name}</div>
      <div class="tab-qty">×${d.qty}</div>
      <button class="tab-remove" data-action="remove" data-id="${d.id}" title="Remove one">&minus;</button>
    </div>
  `).join('');
}

function addToGroup(id, name, img){
  if(totalCount() >= MAX_DRINKS){
    alert(`Your tab already holds ${MAX_DRINKS} drinks — that's the house limit! Remove one before adding another.`);
    return;
  }
  const existing = tab.find(d => d.id === id);
  if(existing){
    existing.qty += 1;
  } else {
    tab.push({id, name, img, qty:1});
  }
  renderTab();
  refreshAddButtons();
  showToast(`${name} added to your tab.`);
}

function refreshAddButtons(){
  const atMax = totalCount() >= MAX_DRINKS;
  document.querySelectorAll('.btn-add').forEach(btn=>{
    btn.classList.toggle('maxed', atMax);
  });
}

function removeOne(id){
  const existing = tab.find(d => d.id === id);
  if(!existing) return;
  existing.qty -= 1;
  if(existing.qty <= 0){
    tab = tab.filter(d => d.id !== id);
  }
  renderTab();
  refreshAddButtons();
}

async function openDetails(id){
  overlay.classList.add('open');
  modalBody.innerHTML = `<div class="spinner"></div>`;
  modalImg.src = "";
  try{
    const res = await fetch(`${API}/lookup.php?i=${id}`);
    const data = await res.json();
    const d = data.drinks[0];
    modalImg.src = `${d.strDrinkThumb}/medium`;
    modalImg.alt = d.strDrink;

    const ingredients = [];
    for(let i=1; i<=15; i++){
      const ing = d[`strIngredient${i}`];
      const measure = d[`strMeasure${i}`];
      if(ing && ing.trim()){
        ingredients.push(`<li>${ing}${measure && measure.trim() ? ` <span>${measure.trim()}</span>` : ''}</li>`);
      }
    }

    modalBody.innerHTML = `
      <div class="modal-name">${d.strDrink}</div>
      <div class="modal-tags">
        <span class="tag">${d.strCategory || 'Drink'}</span>
        <span class="tag">${d.strAlcoholic || ''}</span>
        <span class="tag">${d.strGlass || ''}</span>
      </div>
      <div class="modal-row">
        <div class="modal-row-label">Instructions</div>
        <div class="modal-row-val">${d.strInstructions || 'No instructions provided.'}</div>
      </div>
      <div class="modal-row">
        <div class="modal-row-label">Ingredients</div>
        <ul class="ing-list">${ingredients.join('')}</ul>
      </div>
      <div class="modal-row">
        <div class="modal-row-label">Origin Area</div>
        <div class="modal-row-val">${d.strArea || 'Unknown'}</div>
      </div>
    `;
  }catch(e){
    modalBody.innerHTML = `<div class="modal-row-val">Couldn't load details right now. Please try again.</div>`;
  }
}

function closeModal(){
  overlay.classList.remove('open');
}

// Event delegation for card + tab actions
document.addEventListener('click', (e)=>{
  const addBtn = e.target.closest('[data-action="add"]');
  if(addBtn){
    const card = addBtn.closest('.card');
    const img = card.querySelector('.card-media img').src.replace('/preview','');
    const name = card.querySelector('.card-name').textContent;
    addToGroup(addBtn.dataset.id, name, img);
    return;
  }
  const detBtn = e.target.closest('[data-action="details"]');
  if(detBtn){
    openDetails(detBtn.dataset.id);
    return;
  }
  const remBtn = e.target.closest('[data-action="remove"]');
  if(remBtn){
    removeOne(remBtn.dataset.id);
    return;
  }
});

document.getElementById('modalClose').addEventListener('click', closeModal);
overlay.addEventListener('click', (e)=>{ if(e.target === overlay) closeModal(); });
document.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') closeModal(); });

// Search
async function doSearch(){
  const q = document.getElementById('searchInput').value.trim();
  if(!q){
    loadDefault();
    return;
  }
  menuLabel.textContent = `Results for "${q}"`;
  resultsArea.innerHTML = `<div class="spinner"></div>`;
  try{
    const res = await fetch(`${API}/search.php?s=${encodeURIComponent(q)}`);
    const data = await res.json();
    renderGrid(data.drinks);
  }catch(e){
    resultsArea.innerHTML = `<div class="status-msg notfound">Something went wrong reaching the bar. Try again.</div>`;
  }
}
document.getElementById('searchBtn').addEventListener('click', doSearch);
document.getElementById('searchInput').addEventListener('keydown', (e)=>{
  if(e.key === 'Enter') doSearch();
});

// Default: at least 10 drinks on first load
const DEFAULT_COUNT = 10;

async function fetchOneRandom(){
  const res = await fetch(`${API}/random.php`);
  const data = await res.json();
  return data.drinks[0];
}

async function loadDefault(){
  menuLabel.textContent = "Today's Picks";
  resultsArea.innerHTML = `<div class="spinner"></div>`;
  try{
    const seen = new Set();
    const picks = [];
    // keep fetching random drinks until we have DEFAULT_COUNT unique ones
    while(picks.length < DEFAULT_COUNT){
      const batch = await Promise.all(
        Array.from({length: DEFAULT_COUNT - picks.length}, fetchOneRandom)
      );
      for(const d of batch){
        if(!seen.has(d.idDrink)){
          seen.add(d.idDrink);
          picks.push(d);
        }
      }
    }
    renderGrid(picks);
    todayTag.innerHTML = `Tonight's board: <b>${picks.length} drinks</b> poured fresh each visit — search above to narrow it down.`;
  }catch(e){
    resultsArea.innerHTML = `<div class="status-msg notfound">Couldn't reach the bar right now.</div>`;
    todayTag.textContent = "";
  }
}

loadDefault();
renderTab();
