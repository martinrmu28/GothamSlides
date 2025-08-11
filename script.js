/* =========================
JS (CodePen panel)
README (en commentaire) — réutilisation & tests
------------------------------------------------
• Pour ajouter/éditer des produits : modifiez le tableau products[] (nom, slug, prix, couleurs, tailles/stock, rating, badges).
• Les images sont des placeholders picsum.photos (seed = slug).
• Couleurs/Thème : ajuster les variables CSS dans :root (accent, fonds, etc.).
• State persistant : localStorage keys = 'gs_cart', 'gs_filters', 'gs_coupon'.
• Coupon actif : "GOTHAM10" (-10%).
• Fonctions exposées (globales) :
  renderCatalog(), openProductModal(id), addToCart(id, size), updateQty(key, delta), applyCoupon(code),
  openCart(), closeCart(), startCheckout(), confirmOrder().
• Accessibilité : modals & drawer ont ARIA + focus trap + Esc pour fermer.
• Analytics fictif : console.log('view_product'|'add_to_cart'|'checkout_start', payload)
------------------------------------------------
JEU DE TESTS MANUELS
1) Ouvrir un produit → choisir une taille dispo → Ajouter → open cart (icone) → qty ± → total s’actualise.
2) Tester "GOTHAM10" (drawer ou checkout) → -10% sur total.
3) Essayer d’ajouter une taille indisponible → bouton taille barré et disabled.
4) Filtres : choisir taille 42 + prix max 45€ + tri prix croissant → vérifier.
5) Checkout : remplir formulaire → confirmer → voir n° de commande.
6) Mobile : réduire viewport (≤ 420px) → grille fluide, drawer plein écran, modals scrollables.
========================= */

/* -------------------------
Mock data
------------------------- */
const products = [
  {
    id: 1,
    name: "Claquettes Nocturne",
    slug: "nocturne",
    price: 39,
    colors: ["noir","gris"],
    rating: 4.6,
    heroBadge: "Nouveauté",
    promo: false,
    sizes: {36: 0, 38: 5, 40: 8, 42: 12, 44: 4, 46: 0},
    desc: "Semelle silencieuse, idéale pour patrouilles nocturnes (balcon → cuisine).",
    img: "https://picsum.photos/seed/bat1/800/600"
  },
  {
    id: 2,
    name: "Claquettes Signal",
    slug: "signal",
    price: 29,
    colors: ["jaune","noir"],
    rating: 4.2,
    heroBadge: "Promo",
    promo: true,
    sizes: {36: 7, 38: 6, 40: 2, 42: 0, 44: 1, 46: 0},
    desc: "Accents jaunes pour être vu par Alfred dans l’obscurité.",
    img: "https://picsum.photos/seed/bat2/800/600"
  },
  {
    id: 3,
    name: "Claquettes Gargouille",
    slug: "gargouille",
    price: 59,
    colors: ["noir"],
    rating: 4.9,
    heroBadge: null,
    promo: false,
    sizes: {36: 2, 38: 2, 40: 1, 42: 1, 44: 0, 46: 0},
    desc: "Grip maximal. Tient même debout sur corniches (déconseillé IRL).",
    img: "https://picsum.photos/seed/bat3/800/600"
  },
  {
    id: 4,
    name: "Claquettes Eclipse",
    slug: "eclipse",
    price: 45,
    colors: ["gris","noir"],
    rating: 4.4,
    heroBadge: null,
    promo: false,
    sizes: {36: 10, 38: 10, 40: 10, 42: 10, 44: 0, 46: 0},
    desc: "Mousse mémoire, nuages inclus (pas vraiment).",
    img: "https://picsum.photos/seed/bat4/800/600"
  },
  {
    id: 5,
    name: "Claquettes Stealth",
    slug: "stealth",
    price: 49,
    colors: ["noir","gris"],
    rating: 4.7,
    heroBadge: "Nouveauté",
    promo: false,
    sizes: {36: 3, 38: 0, 40: 0, 42: 3, 44: 3, 46: 3},
    desc: "Silence absolu pour infiltrations vers le frigo.",
    img: "https://picsum.photos/seed/bat5/800/600"
  },
  {
    id: 6,
    name: "Claquettes Canary",
    slug: "canary",
    price: 35,
    colors: ["jaune","gris"],
    rating: 3.9,
    heroBadge: null,
    promo: true,
    sizes: {36: 9, 38: 7, 40: 5, 42: 0, 44: 0, 46: 0},
    desc: "Claquettes qui chantent (dans votre tête).",
    img: "https://picsum.photos/seed/bat6/800/600"
  },
  {
    id: 7,
    name: "Claquettes Metro",
    slug: "metro",
    price: 32,
    colors: ["gris"],
    rating: 4.0,
    heroBadge: null,
    promo: false,
    sizes: {36: 6, 38: 6, 40: 2, 42: 2, 44: 2, 46: 2},
    desc: "Carreaux urbains, lignes rapides.",
    img: "https://picsum.photos/seed/bat7/800/600"
  },
  {
    id: 8,
    name: "Claquettes Oracle",
    slug: "oracle",
    price: 55,
    colors: ["noir","jaune"],
    rating: 4.8,
    heroBadge: null,
    promo: false,
    sizes: {36: 1, 38: 1, 40: 1, 42: 1, 44: 1, 46: 1},
    desc: "Vision nocturne… de votre avenir (ensuite café).",
    img: "https://picsum.photos/seed/bat8/800/600"
  }
];

/* Utils */
const euro = n => `${n.toFixed(2).replace('.', ',')} €`;
const genSKU = slug => `BAT-CLQ-${slug.toUpperCase().padEnd(4,'X').slice(0,4)}-${String(Math.floor(Math.random()*900+100))}`;
const qs = (sel, el=document) => el.querySelector(sel);
const qsa = (sel, el=document) => [...el.querySelectorAll(sel)];

/* Storage */
const Storage = (() => {
  const get = (k, fallback) => {
    try{ return JSON.parse(localStorage.getItem(k)) ?? fallback }catch{ return fallback }
  };
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  return { get, set };
})();

/* Analytics (fictif) */
const Analytics = (() => ({
  log(event, payload){ console.log(event, payload) }
}))();

/* State */
const state = {
  cart: Storage.get('gs_cart', []), // [{key, id, size, qty, priceAtAdd}]
  coupon: Storage.get('gs_coupon', null),
  filters: Storage.get('gs_filters', {size:"", maxPrice:"", sort:"pop"}),
  lastFocus: null,
};

/* Expose helpers globally as required */
window.applyCoupon = applyCoupon;
window.openCart = openCart;
window.closeCart = closeCart;
window.addToCart = addToCart;
window.updateQty = updateQty;
window.renderCatalog = renderCatalog;
window.openProductModal = openProductModal;
window.startCheckout = startCheckout;
window.confirmOrder = confirmOrder;

/* -------------------------
Catalog module
------------------------- */
const Catalog = (() => {
  const grid = qs('#productGrid');
  function starHTML(v){
    const full = Math.round(v);
    return `<span class="stars" role="img" aria-label="${v} sur 5">` +
      '★★★★★'.split('').map((s,i)=> `<span>${i<full?'★':'☆'}</span>`).join('') +
    `</span>`;
  }
  function card(p){
    const badges = [
      p.heroBadge ? `<span class="badge ${p.heroBadge==='Promo'?'promo':'new'}">${p.heroBadge}</span>` : '',
      p.promo ? `<span class="badge promo">Promo</span>` : ''
    ].join('');
    const sku = genSKU(p.slug);
    return `<article class="product-card" data-id="${p.id}">
      <img class="product-img" loading="lazy" src="${p.img}" alt="${p.name}">
      <div class="product-body">
        <div class="product-meta stacked">
          <div>${badges}</div>
          <h3 class="product-title">${p.name}</h3>
          <div>${starHTML(p.rating)}</div>
          <div class="price">${euro(p.price)}</div>
        </div>
        <div class="stacked">
          <small>SKU: ${sku}</small>
          <div>
            <button class="btn btn-ghost" data-open="${p.id}">Voir détails</button>
          </div>
        </div>
      </div>
      <div class="product-foot">
        <div>
          <label class="sr-only" for="size-${p.id}">Taille</label>
          <select id="size-${p.id}" class="sizeSelect">
            <option value="">Taille…</option>
            ${Object.entries(p.sizes).map(([t,qty])=> `<option value="${t}" ${qty===0?'disabled':''}>${t}${qty===0?' (indisp.)':''}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" data-add="${p.id}">Ajouter</button>
      </div>
    </article>`;
  }
  function applyFilters(list){
    const {size, maxPrice, sort} = state.filters;
    let res = [...list];
    if(size){
      res = res.filter(p => (p.sizes[size] ?? 0) > 0);
    }
    if(maxPrice){
      const m = Number(maxPrice);
      res = res.filter(p => p.price <= m);
    }
    if(sort==='asc') res.sort((a,b)=> a.price - b.price);
    else if(sort==='desc') res.sort((a,b)=> b.price - a.price);
    else res.sort((a,b)=> b.rating - a.rating);
    return res;
  }
  function render(){
    const items = applyFilters(products).map(card).join('');
    grid.innerHTML = items || `<p>Aucun produit ne correspond aux filtres.</p>`;
  }
  return { render };
})();

/* -------------------------
Modal (Product)
------------------------- */
const Modal = (() => {
  const modal = qs('#productModal');
  const panel = qs('#productModal .modal-panel');
  const content = qs('#productContent');
  let currentProduct = null;
  let selected = { size: "", color: "" };

  function open(p){
    currentProduct = p;
    selected = { size:"", color:p.colors[0] ?? "" };
    qs('#productTitle').textContent = p.name;
    content.innerHTML = `
      <div class="pd-wrap">
        <img class="pd-img" src="${p.img}" alt="${p.name}">
        <div>
          <div class="stacked">
            <div class="price">${euro(p.price)}</div>
            <div aria-live="polite">${'★'.repeat(Math.round(p.rating))} (${p.rating})</div>
            <p>${p.desc}</p>
            <div>
              <div>Couleur</div>
              <div class="option-row" role="group" aria-label="Couleur">
                ${p.colors.map(c=> `<button type="button" class="swatch" data-color="${c}" aria-pressed="${c===selected.color}">${c}</button>`).join('')}
              </div>
            </div>
            <div>
              <div>Taille</div>
              <div class="option-row" role="group" aria-label="Taille">
                ${Object.entries(p.sizes).map(([t,qty])=> 
                  `<button type="button" class="size-btn" data-size="${t}" ${qty===0?'disabled':''} aria-pressed="false">${t}${qty===0?' (ind.)':''}</button>`
                ).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    qs('#productAddBtn').disabled = true;
    show(modal, panel);
    trapFocus(modal);
    Analytics.log('view_product', {id:p.id, name:p.name});
  }

  function show(container, focusEl){
    container.setAttribute('aria-hidden','false');
    state.lastFocus = document.activeElement;
    setTimeout(()=> focusEl.focus(), 10);
    document.addEventListener('keydown', onKey);
  }
  function hide(container){
    container.setAttribute('aria-hidden','true');
    document.removeEventListener('keydown', onKey);
    releaseFocus();
  }
  function onKey(e){
    if(e.key==='Escape'){
      if(!qs('#productModal[aria-hidden="true"]')) closeProductModal();
      else if(!qs('#checkoutModal[aria-hidden="true"]')) closeCheckout();
      else if(!qs('#cartDrawer[aria-hidden="true"]')) closeCart();
    }
  }

  function closeProductModal(){ hide(qs('#productModal')) }

  // focus trap
  function trapFocus(root){
    const selectors = 'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
    function handler(e){
      if(e.key!=='Tab') return;
      const f = qsa(selectors, root).filter(el=> !el.hasAttribute('disabled') && el.offsetParent !== null);
      if(!f.length) return;
      const first = f[0], last = f[f.length-1];
      if(e.shiftKey && document.activeElement === first){ last.focus(); e.preventDefault(); }
      else if(!e.shiftKey && document.activeElement === last){ first.focus(); e.preventDefault(); }
    }
    root.addEventListener('keydown', handler, {capture:true});
    root._trapHandler = handler;
  }
  function releaseFocus(){
    ['#productModal','#checkoutModal','#cartDrawer'].forEach(sel=>{
      const r = qs(sel); if(r && r._trapHandler){ r.removeEventListener('keydown', r._trapHandler, {capture:true}); r._trapHandler = null; }
    });
    if(state.lastFocus) state.lastFocus.focus();
  }

  // events inside modal
  content.addEventListener('click', (e)=>{
    const btn = e.target.closest('.swatch, .size-btn');
    if(!btn) return;
    if(btn.matches('.swatch')){
      selected.color = btn.dataset.color;
      qsa('.swatch', content).forEach(b=> b.setAttribute('aria-pressed', b===btn));
    }else if(btn.matches('.size-btn')){
      if(btn.disabled) return;
      selected.size = btn.dataset.size;
      qsa('.size-btn', content).forEach(b=> b.setAttribute('aria-pressed', b===btn));
      qs('#productAddBtn').disabled = false;
    }
  });

  qs('[data-close-modal]').addEventListener('click', closeProductModal);
  qsa('[data-close-modal]').forEach(el=> el.addEventListener('click', closeProductModal));
  qs('#productAddBtn').addEventListener('click', ()=>{
    if(!currentProduct || !selected.size) return;
    addToCart(currentProduct.id, selected.size);
    closeProductModal();
    openCart();
  });

  return { open, closeProductModal, trapFocus, releaseFocus, show, hide };
})();

/* -------------------------
Cart (Drawer)
------------------------- */
const Cart = (() => {
  const drawer = qs('#cartDrawer');
  const panel = qs('#cartDrawer .drawer-panel');
  const list = qs('#cartList');
  const totalEl = qs('#cartTotal');
  const countEl = qs('#cartCount');

  function open(){ show(drawer, panel); Modal.trapFocus(drawer); qs('#openCartBtn').setAttribute('aria-expanded','true'); }
  function close(){ hide(drawer); qs('#openCartBtn').setAttribute('aria-expanded','false'); }

  function show(container, focusEl){
    container.setAttribute('aria-hidden','false');
    state.lastFocus = document.activeElement;
    setTimeout(()=> focusEl.focus(), 10);
    document.addEventListener('keydown', onKey);
  }
  function hide(container){
    container.setAttribute('aria-hidden','true');
    document.removeEventListener('keydown', onKey);
    Modal.releaseFocus();
  }
  function onKey(e){ if(e.key==='Escape') close() }

  function key(id, size){ return `${id}@${size}` }

  function render(){
    if(!state.cart.length){
      list.innerHTML = `<p>Votre panier est vide.</p>`;
      totalEl.textContent = euro(total());
      countEl.textContent = '0';
      return;
    }
    list.innerHTML = state.cart.map(it=>{
      const p = products.find(x=> x.id===it.id);
      return `<div class="cart-item" data-key="${it.key}">
        <img class="cart-thumb" src="${p.img}" alt="${p.name}">
        <div>
          <div style="display:flex; justify-content:space-between; gap:.6rem">
            <strong>${p.name}</strong>
            <button class="icon-btn" data-remove="${it.key}" aria-label="Supprimer">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7zm3-3h6l1 2H8l1-2z" fill="currentColor"/></svg>
            </button>
          </div>
          <div class="muted">Taille ${it.size} — ${euro(it.priceAtAdd)}</div>
          <div class="qty">
            <button data-delta="-1" data-key="${it.key}" aria-label="Diminuer">−</button>
            <output aria-live="polite">${it.qty}</output>
            <button data-delta="1" data-key="${it.key}" aria-label="Augmenter">+</button>
          </div>
        </div>
        <div><strong>${euro(it.priceAtAdd * it.qty)}</strong></div>
      </div>`;
    }).join('');
    totalEl.textContent = euro(total());
    countEl.textContent = String(state.cart.reduce((n,i)=> n+i.qty,0));
  }

  function total(){
    const subtotal = state.cart.reduce((sum,it)=> sum + it.priceAtAdd*it.qty, 0);
    const discount = state.coupon==='GOTHAM10' ? subtotal * .10 : 0;
    return Math.max(0, subtotal - discount);
  }

  // events (delegation)
  list.addEventListener('click', e=>{
    const rm = e.target.closest('[data-remove]');
    if(rm){
      const k = rm.dataset.remove;
      state.cart = state.cart.filter(x => x.key!==k);
      Storage.set('gs_cart', state.cart);
      render();
      return;
    }
    const qtyBtn = e.target.closest('[data-delta]');
    if(qtyBtn){
      const k = qtyBtn.dataset.key;
      const d = Number(qtyBtn.dataset.delta);
      updateQty(k, d);
    }
  });

  return { open, close, render, total, key };
})();

/* -------------------------
Filters
------------------------- */
const Filters = (() => {
  const sizeSel = qs('#filterSize');
  const priceIn = qs('#filterPrice');
  const sortSel = qs('#sortSelect');
  const resetBtn = qs('#resetFilters');

  function load(){
    sizeSel.value = state.filters.size;
    priceIn.value = state.filters.maxPrice;
    sortSel.value = state.filters.sort;
  }
  function save(){ Storage.set('gs_filters', state.filters) }

  function bind(){
    sizeSel.addEventListener('change', ()=> { state.filters.size = sizeSel.value; save(); renderCatalog() });
    priceIn.addEventListener('input', ()=> { state.filters.maxPrice = priceIn.value; save(); renderCatalog() });
    sortSel.addEventListener('change', ()=> { state.filters.sort = sortSel.value; save(); renderCatalog() });
    resetBtn.addEventListener('click', ()=> {
      state.filters = {size:"", maxPrice:"", sort:"pop"}; load(); save(); renderCatalog();
    });
  }

  return { load, bind };
})();

/* -------------------------
Checkout
------------------------- */
const Checkout = (() => {
  const checkoutBtn = qs('#checkoutBtn');
  const modal = qs('#checkoutModal');
  const panel = qs('#checkoutModal .modal-panel');
  const summary = qs('#checkoutSummary');
  const form = qs('#checkoutForm');
  const confirmation = qs('#checkoutConfirmation');

  function start(){
    if(!state.cart.length){ alert('Votre panier est vide.'); return }
    summary.innerHTML = `
      <div><strong>Articles</strong>: ${state.cart.reduce((n,i)=> n+i.qty,0)}</div>
      <div><strong>Total</strong>: ${euro(Cart.total())}</div>
      ${state.coupon==='GOTHAM10' ? `<div>Coupon: GOTHAM10 (−10%)</div>` : ``}
    `;
    Modal.show(modal, panel);
    Modal.trapFocus(modal);
    Analytics.log('checkout_start', {items: state.cart.length, total: Cart.total()});
  }

  function applyCouponFromCheckout(){
    const code = form.coupon.value.trim();
    applyCoupon(code);
    summary.innerHTML = `
      <div><strong>Articles</strong>: ${state.cart.reduce((n,i)=> n+i.qty,0)}</div>
      <div><strong>Total</strong>: ${euro(Cart.total())}</div>
      ${state.coupon==='GOTHAM10' ? `<div>Coupon: GOTHAM10 (−10%)</div>` : `<div>Aucun coupon</div>`}
    `;
  }

  function confirm(e){
    e.preventDefault();
    const data = new FormData(form);
    const required = ['fullname','email','address','city','zip'];
    for(const r of required){
      if(!String(data.get(r)||'').trim()){ alert('Merci de compléter tous les champs.'); return }
    }
    // trivial email/zip check
    if(!/^\S+@\S+\.\S+$/.test(data.get('email'))){ alert('Email invalide.'); return }
    if(!/^\d{4,5}$/.test(data.get('zip'))){ alert('Code postal invalide.'); return }

    const orderNo = `GTH-${Math.floor(Math.random()*900000+100000)}`;
    confirmation.innerHTML = `
      <h4>Merci !</h4>
      <p>Votre commande <strong>${orderNo}</strong> a été enregistrée (simulation).</p>
      <div class="summary">
        <div><strong>Nom</strong>: ${data.get('fullname')}</div>
        <div><strong>Email</strong>: ${data.get('email')}</div>
        <div><strong>Adresse</strong>: ${data.get('address')}, ${data.get('zip')} ${data.get('city')}</div>
        <div><strong>Livraison</strong>: ${data.get('ship')}</div>
        <div><strong>Total payé</strong>: ${euro(Cart.total())}</div>
      </div>
    `;
    confirmation.hidden = false;
    form.hidden = true;

    // Reset simulated order
    state.cart = [];
    Storage.set('gs_cart', state.cart);
    Cart.render();
  }

  // bindings
  qs('[data-close-checkout]').addEventListener('click', closeCheckout);
  qs('#checkoutApplyCoupon').addEventListener('click', applyCouponFromCheckout);
  form.addEventListener('submit', confirm);
  checkoutBtn.addEventListener('click', start);

  return { start, confirm };
})();

/* -------------------------
Event wiring & Global actions
------------------------- */

// Catalog interactions (delegated)
document.addEventListener('click', e=>{
  // open product modal
  const openBtn = e.target.closest('[data-open]');
  if(openBtn){
    const id = Number(openBtn.dataset.open);
    const p = products.find(x=> x.id===id);
    Modal.open(p);
    return;
  }
  // add from card quick add
  const addBtn = e.target.closest('[data-add]');
  if(addBtn){
    const id = Number(addBtn.dataset.add);
    const select = qs(`#size-${id}`);
    const size = select?.value || "";
    if(!size) { alert('Choisissez une taille disponible.'); return }
    addToCart(id, size);
    openCart();
    return;
  }
  // cart open/close
  if(e.target.closest('#openCartBtn')) { openCart(); return }
  if(e.target.closest('[data-close-drawer]')) { closeCart(); return }
});

// Close modals on backdrop click
qsa('.modal-backdrop').forEach(b=> b.addEventListener('click', ()=>{
  const wrap = b.closest('.modal');
  wrap.id==='productModal' ? Modal.closeProductModal() :
  wrap.id==='checkoutModal' ? closeCheckout() : null;
}));

function openProductModal(id){ const p = products.find(x=> x.id===id); if(p) Modal.open(p) }
function openCart(){ Cart.open() }
function closeCart(){ Cart.close() }
function startCheckout(){ Checkout.start() }
function confirmOrder(){ /* handled by form submit */ }

/* Add/Update cart */
function addToCart(id, size){
  const p = products.find(x=> x.id===id);
  if(!p) return;
  if((p.sizes[size]??0) <= 0){ alert('Taille indisponible.'); return }
  const k = `${id}@${size}`;
  const ex = state.cart.find(x=> x.key===k);
  if(ex){ ex.qty += 1 }
  else{
    state.cart.push({ key: k, id, size, qty: 1, priceAtAdd: p.price });
  }
  Storage.set('gs_cart', state.cart);
  Cart.render();
  Analytics.log('add_to_cart', {id, size});
}

function updateQty(k, delta){
  const it = state.cart.find(x=> x.key===k);
  if(!it) return;
  it.qty += delta;
  if(it.qty <= 0){
    state.cart = state.cart.filter(x => x.key!==k);
  }
  Storage.set('gs_cart', state.cart);
  Cart.render();
}

/* Coupon */
function applyCoupon(code){
  const up = (code||'').trim().toUpperCase();
  state.coupon = (up === 'GOTHAM10') ? 'GOTHAM10' : null;
  Storage.set('gs_coupon', state.coupon);
  Cart.render();
}

/* Close dialogs helpers */
function closeCheckout(){
  const modal = qs('#checkoutModal');
  modal.setAttribute('aria-hidden','true');
  Modal.releaseFocus();
}

/* -------------------------
Initial render & Filters
------------------------- */
function renderCatalog(){ Catalog.render() }

(function init(){
  Filters.load(); Filters.bind();
  renderCatalog();
  Cart.render();
  // apply coupon input in drawer
  qs('#applyCouponBtn').addEventListener('click', ()=>{
    const code = qs('#couponInput').value;
    applyCoupon(code);
  });
  // Contact form (fake)
  qs('#contactForm').addEventListener('submit', e=>{
    e.preventDefault();
    alert('Message envoyé (simulation).');
    e.target.reset();
  });
})();