/* app.js
   Pure HTML/CSS/JS frontend for TIK Mess Menu.
   - Single page app with hash routing: #/, #/menu, #/about
   - Default API base tries: https://tikm.coolstuff.work/api/menu
   - If fetch fails, it falls back to sample data for UI testing.
*/

(() => {
  const root = document.getElementById('app');
  const DEFAULT_API = 'https://tikm.coolstuff.work/api/menu';

  // Sample fallback data (structure used by the UI if API is unreachable)
  const sampleMenu = {
    week_start: "2025-09-28",
    days: {
      Sunday: {
        breakfast: ["Poha", "Tea"],
        lunch: ["Steamed Rice", "Dal Tadka", "Mixed Veg"],
        dinner: ["Chapati", "Paneer Butter Masala"]
      },
      Monday: {
        breakfast: ["Upma", "Milk"],
        lunch: ["Curd Rice", "Fried Beans", "Papad"],
        dinner: ["Naan", "Chole"]
      },
      Tuesday: {
        breakfast: ["Paratha", "Pickle"],
        lunch: ["Sambar Rice", "Beans Poriyal"],
        dinner: ["Fried Rice", "Veg Manchurian"]
      },
      Wednesday: {
        breakfast: ["Idli", "Coconut Chutney"],
        lunch: ["Roti", "Paneer Bhurji"],
        dinner: ["Veg Pulao", "Raita"]
      },
      Thursday: {
        breakfast: ["Dosa", "Sambar"],
        lunch: ["Lemon Rice", "Veg Kurma"],
        dinner: ["Kadhi Chawal"]
      },
      Friday: {
        breakfast: ["Bread Butter", "Jam"],
        lunch: ["Mixed Biryani", "Boondi Raita"],
        dinner: ["Kadai Paneer", "Tawa Roti"]
      },
      Saturday: {
        breakfast: ["Vada", "Filter Coffee"],
        lunch: ["Jeera Rice", "Rajma"],
        dinner: ["Masala Dosa", "Sambar"]
      }
    }
  };

  /* Helper: return day name for a date */
  function dayNameFromDate(d) {
    return ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d.getDay()];
  }

  /* Router */
  function router(){
    renderHeaderActive();
    const hash = location.hash || '#/';
    if(hash === '#/menu') renderMenuPage();
    else if(hash === '#/about') renderAbout();
    else renderHome();
  }

  function renderHeaderActive(){
    document.querySelectorAll('.nav a').forEach(a => a.classList.remove('active'));
    const h = location.hash || '#/';
    if(h === '#/menu') document.getElementById('nav-menu').classList.add('active');
    else if(h === '#/about') document.getElementById('nav-about').classList.add('active');
    else document.getElementById('nav-home').classList.add('active');
  }

  /* HOME */
  function renderHome(){
    root.innerHTML = `
      <section class="card">
        <h2>Welcome — TIK Mess Menu (frontend)</h2>
        <p class="hint">This is a frontend-only site that fetches menu data from the TIK API at <code>tikm.coolstuff.work</code>. If the API is unreachable (CORS or network), the UI will show fallback sample data so you can iterate quickly.</p>
        <div class="grid" style="margin-top:12px">
          <div class="card">
            <h3>Quick start</h3>
            <ol>
              <li>Go to the <a href="#/menu">Menu</a> page.</li>
              <li>Click <strong>Fetch</strong> to fetch from the API or use the sample data.</li>
            </ol>
                      </div>
          <div class="card">
            <h3>Features</h3>
            <ul>
              <li>Hash routing (three virtual pages)</li>
              <li>Live fetch from the API (with graceful fallback)</li>
              <li>Search dish names, date selector, and highlight for today</li>
            </ul>
          </div>
        </div>
      </section>
    `;
  }

  /* MENU page */
  async function renderMenuPage(){
    root.innerHTML = `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h2>Menu</h2>
          <div class="hint">API docs: <a target="_blank" rel="noreferrer" href="https://tikm.coolstuff.work/docs/reference">tikm.coolstuff.work/docs/reference</a></div>
        </div>

        <div class="menu-controls" style="margin-top:12px">
          <input id="apiBase" class="input" style="min-width:320px" value="${DEFAULT_API}" />
          <button id="fetchBtn" class="btn">Fetch</button>
          <button id="sampleBtn" class="btn secondary">Use sample data</button>
          <input id="datePick" type="date" class="input" />
          <input id="searchDish" placeholder="Search dish..." class="input" />
        </div>

        <div id="status" class="hint" style="margin-top:12px"></div>

        <div id="menuContainer" style="margin-top:14px"></div>
      </section>
    `;

    document.getElementById('fetchBtn').addEventListener('click', async () => {
      const base = document.getElementById('apiBase').value.trim();
      await loadAndRenderMenu(base);
    });

    document.getElementById('sampleBtn').addEventListener('click', async () => {
      renderMenuData(sampleMenu);
      document.getElementById('status').textContent = 'Using sample data (local fallback).';
    });

    document.getElementById('searchDish').addEventListener('input', () => {
      const term = document.getElementById('searchDish').value.trim();
      const stored = window.__lastMenuData;
      renderMenuData(stored || sampleMenu, document.getElementById('datePick').value, term);
    });

    document.getElementById('datePick').addEventListener('change', () => {
      const stored = window.__lastMenuData;
      renderMenuData(stored || sampleMenu, document.getElementById('datePick').value, document.getElementById('searchDish').value.trim());
    });

    // set date pick to today by default
    const today = new Date();
    document.getElementById('datePick').value = today.toISOString().slice(0,10);

    // initial attempt to fetch
    await loadAndRenderMenu(DEFAULT_API);
  }

  /* Attempt fetch; graceful fallback */
  async function loadAndRenderMenu(apiBase){
    const statusEl = document.getElementById('status');
    const menuContainer = document.getElementById('menuContainer');
    statusEl.innerHTML = '<span class="spinner"></span> Fetching...';

    try {
      const resp = await fetch(apiBase, { method:'GET', headers: { 'Accept':'application/json' }, mode: 'cors' });
      if(!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      console.log('API menu response:', data);   // <-- debug: logs raw API response
      window.__lastMenuData = data;
      statusEl.textContent = 'Fetched from API successfully.';
      renderMenuData(data, document.getElementById('datePick').value, document.getElementById('searchDish').value.trim());
    } catch (err) {
      console.warn('Fetch failed:', err);
      statusEl.textContent = `Could not fetch API (${err.message}). Showing sample fallback.`;
      window.__lastMenuData = sampleMenu;
      renderMenuData(sampleMenu, document.getElementById('datePick')?.value, document.getElementById('searchDish')?.value.trim());
    }
  }

  /* render menu data (robust-ish parser for multiple JSON shapes) */
  function renderMenuData(menuData, selectedDateIso, searchTerm='') {
    const container = document.getElementById('menuContainer');
    if(!container) return;
    container.innerHTML = '';

    // Helper: flatten/normalize many possible shapes into { dayName: {section: [items] } }
    function normalize(data) {
      if(!data) return {};

      // If data already has a days object
      if(data && data.days && typeof data.days === 'object') return data.days;

      const out = {};

      // If it's an array, try to treat entries as day objects
      if(Array.isArray(data)) {
        data.forEach(entry => {
          const dayKey = entry.day || entry.date || entry.name || 'Unknown';
          out[dayKey] = out[dayKey] || {};
          const candidate = entry.meals || entry.menu || entry.items || entry;
          if(typeof candidate === 'object') {
            Object.keys(candidate).forEach(k => {
              const arr = Array.isArray(candidate[k]) ? candidate[k] : [candidate[k]];
              out[dayKey][k] = (out[dayKey][k] || []).concat(arr);
            });
          }
        });
        return out;
      }

      // If it's an object, iterate keys and try to detect day-like values
      if(typeof data === 'object') {
        Object.keys(data).forEach(k => {
          const val = data[k];
          if(typeof val === 'object') {
            // if value has meal arrays, treat key as day
            out[k] = out[k] || {};
            Object.keys(val).forEach(inner => {
              const arr = Array.isArray(val[inner]) ? val[inner] : [val[inner]];
              out[k][inner] = (out[k][inner] || []).concat(arr);
            });
          } else {
            // primitive metadata - store under Meta
            out['Meta'] = out['Meta'] || {};
            out['Meta'][k] = (out['Meta'][k] || []).concat(String(val));
          }
        });
        return out;
      }

      return {};
    }

    const days = normalize(menuData);

    if(!days || Object.keys(days).length === 0) {
      container.innerHTML = '<div class="hint">No structured days found in the menu data. Showing raw JSON below for debugging.</div><pre style="margin-top:12px;">' + JSON.stringify(menuData, null, 2) + '</pre>';
      return;
    }

    const todayName = dayNameFromDate(new Date());
    const selectedDayName = selectedDateIso ? dayNameFromDate(new Date(selectedDateIso)) : todayName;

    // Top summary
    const todayCard = document.createElement('div');
    todayCard.className = 'card';
    todayCard.innerHTML = `<h3>Highlight — ${selectedDayName}</h3><p class="hint">Showing meals for <strong>${selectedDayName}</strong>. Search filters dish names.</p>`;
    container.appendChild(todayCard);

    // Days grid
    const grid = document.createElement('div');
    grid.className = 'days-grid';

    const weekdayOrder = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    let keys = Object.keys(days);
    if(keys.some(k => weekdayOrder.includes(k))) {
      keys = weekdayOrder.filter(k => keys.includes(k));
    }

    keys.forEach(d => {
      const dayMeals = days[d] || {};
      const card = document.createElement('div');
      card.className = 'day-card';
      if(d === selectedDayName) card.classList.add('today');

      card.innerHTML = `<h3>${d}</h3>`;
      const itemsWrap = document.createElement('div');
      itemsWrap.className = 'items';

      const mealTypes = Object.keys(dayMeals);
      if(mealTypes.length === 0){
        itemsWrap.innerHTML = `<div class="item">No data</div>`;
      } else {
        mealTypes.forEach(mt => {
          const raw = dayMeals[mt];
          const arr = Array.isArray(raw) ? raw : [raw];
          const processed = arr.map(x => {
            if(typeof x === 'object') return JSON.stringify(x);
            return String(x);
          }).filter(x => searchTerm ? x.toLowerCase().includes(searchTerm.toLowerCase()) : true);

          if(processed.length === 0) return;
          const mealHeader = document.createElement('div');
          mealHeader.style.fontWeight = 600;
          mealHeader.style.marginTop = '8px';
          mealHeader.textContent = mt.charAt(0).toUpperCase() + mt.slice(1);
          itemsWrap.appendChild(mealHeader);

          processed.forEach(item => {
            const iel = document.createElement('div');
            iel.className = 'item';
            iel.textContent = item;
            itemsWrap.appendChild(iel);
          });
        });
      }

      card.appendChild(itemsWrap);
      grid.appendChild(card);
    });

    container.appendChild(grid);

    // Search results
    if(searchTerm){
      const matches = [];
      Object.keys(days).forEach(day => {
        const dm = days[day];
        Object.keys(dm).forEach(meal => {
          const arr = Array.isArray(dm[meal]) ? dm[meal] : [dm[meal]];
          arr.forEach(it => {
            const text = (typeof it === 'object') ? JSON.stringify(it) : String(it);
            if(text.toLowerCase().includes(searchTerm.toLowerCase())) matches.push({day, meal, name: text});
          });
        });
      });

      const results = document.createElement('div');
      results.className = 'results';
      if(matches.length === 0){
        results.innerHTML = `<div class="hint">No matches for "${searchTerm}".</div>`;
      } else {
        results.innerHTML = `<h3>Search results (${matches.length})</h3>`;
        matches.forEach(m => {
          const el = document.createElement('div');
          el.className = 'result-item';
          el.innerHTML = `<div><strong>${m.name}</strong><div class="hint">${m.day} • ${m.meal}</div></div>
                          <div><button class="small" data-fav='${m.name}'>Favorite</button></div>`;
          results.appendChild(el);
        });
      }
      container.appendChild(results);

      // favorite handlers
      results.querySelectorAll('button[data-fav]').forEach(btn => btn.addEventListener('click', (e) => {
        const name = e.currentTarget.getAttribute('data-fav');
        const favs = JSON.parse(localStorage.getItem('tik_favs') || '[]');
        if(!favs.includes(name)) favs.push(name);
        localStorage.setItem('tik_favs', JSON.stringify(favs));
        e.currentTarget.textContent = 'Saved ✓';
      }));
    }

    // Favorites
    const favs = JSON.parse(localStorage.getItem('tik_favs') || '[]');
    if(favs.length){
      const favCard = document.createElement('div');
      favCard.className = 'card';
      favCard.innerHTML = `<h3>Favorites</h3><div class="hint">Your saved dishes</div>`;
      const list = document.createElement('div');
      list.style.marginTop = '10px';
      favs.forEach(f => {
        const it = document.createElement('div');
        it.className = 'item';
        it.textContent = f;
        list.appendChild(it);
      });
      favCard.appendChild(list);
      container.appendChild(favCard);
    }
  }

  /* ABOUT page */
  function renderAbout(){
    root.innerHTML = `
      <section class="card">
        <h2>About this frontend</h2>
        <p class="hint">This frontend is intentionally simple and minimal. It fetches menu data from the public TIK API and displays weekly menus. The authoritative API docs are at <a target="_blank" rel="noreferrer" href="https://tikm.coolstuff.work/docs/reference">tikm.coolstuff.work/docs/reference</a>. (Use this link to check real endpoints and formats.)</p>

        <h3 style="margin-top:14px">Notes</h3>
        <ul>
          <li>If the API blocks cross-origin requests, run a local dev proxy or use server-side proxy during production.</li>
          <li>The UI includes a fallback sample dataset so styling and logic can be iterated without network access.</li>
        </ul>

        <h3 style="margin-top:12px">Credits</h3>
        <p class="hint">Made for MIT Manipal's Food Court 2 menu (The Indian Kitchen). More info: <a target="_blank" rel="noreferrer" href="https://www.coolstuff.work">coolstuff.work</a>.</p>
      </section>
    `;
  }

  // Boot
  window.addEventListener('hashchange', router);
  document.addEventListener('DOMContentLoaded', router);

})();
