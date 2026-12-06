/* ==========================================================================
   STRIKE MART — mock data & shared interactions
   This file simulates everything a real backend would provide: inventory,
   listings, bids, chat threads. Search "BACKEND:" comments for the exact
   points where live Steam / server integration would replace the mock.
   ========================================================================== */

const RARITY = {
  consumer:      { label:'Consumer Grade',     color:'var(--r-consumer)' },
  industrial:    { label:'Industrial Grade',   color:'var(--r-industrial)' },
  milspec:       { label:'Mil-Spec',           color:'var(--r-milspec)' },
  restricted:    { label:'Restricted',         color:'var(--r-restricted)' },
  classified:    { label:'Classified',         color:'var(--r-classified)' },
  covert:        { label:'Covert',             color:'var(--r-covert)' },
  extraordinary: { label:'Extraordinary',      color:'var(--r-extraordinary)' },
};

// Deterministic "thumbnail" — a diagonal gradient keyed by rarity, standing
// in for a real skin render (BACKEND: replace with Steam CDN icon_url).
function thumbGradient(rarity, seed){
  const c = RARITY[rarity].color;
  const angle = (seed * 37) % 360;
  return `background:linear-gradient(${angle}deg, ${c}33, ${c}0d 40%, #0000 70%), linear-gradient(135deg, var(--panel-2), var(--bg-raised));`;
}

const ITEMS = [
  { id:'i1',  weapon:'AK-47',      name:'Neon Revolution', rarity:'covert',        exterior:'Factory New', price:842.30, stattrak:false, type:'rifle',  auction:false },
  { id:'i2',  weapon:'AWP',        name:'Oceanic',          rarity:'classified',    exterior:'Field-Tested', price:1210.00, stattrak:false, type:'rifle', auction:true, bid:1180, bidCount:14, endsIn:9400 },
  { id:'i3',  weapon:'Karambit',   name:'Fade',              rarity:'extraordinary', exterior:'Factory New', price:2380.00, stattrak:false, type:'knife', auction:false },
  { id:'i4',  weapon:'M4A4',       name:'Poseidon',          rarity:'classified',    exterior:'Minimal Wear', price:410.75, stattrak:true,  type:'rifle', auction:false },
  { id:'i5',  weapon:'Desert Eagle', name:'Printstream',     rarity:'classified',    exterior:'Factory New', price:198.40, stattrak:false, type:'pistol', auction:true, bid:186, bidCount:6, endsIn:3100 },
  { id:'i6',  weapon:'Specialist Gloves', name:'Crimson Kimono', rarity:'extraordinary', exterior:'Field-Tested', price:640.00, stattrak:false, type:'gloves', auction:false },
  { id:'i7',  weapon:'USP-S',      name:'Kill Confirmed',    rarity:'covert',        exterior:'Minimal Wear', price:88.20, stattrak:true,  type:'pistol', auction:false },
  { id:'i8',  weapon:'M4A1-S',     name:'Hyper Beast',       rarity:'covert',        exterior:'Factory New', price:112.60, stattrak:false, type:'rifle', auction:false },
  { id:'i9',  weapon:'Butterfly Knife', name:'Doppler',       rarity:'extraordinary', exterior:'Factory New', price:1890.00, stattrak:false, type:'knife', auction:true, bid:1820, bidCount:22, endsIn:16200 },
  { id:'i10', weapon:'Glock-18',   name:'Fade',               rarity:'restricted',    exterior:'Factory New', price:410.00, stattrak:false, type:'pistol', auction:false },
  { id:'i11', weapon:'P250',       name:'Asiimov',            rarity:'restricted',    exterior:'Field-Tested', price:24.10, stattrak:false, type:'pistol', auction:false },
  { id:'i12', weapon:'Sport Gloves', name:'Vice',              rarity:'extraordinary', exterior:'Well-Worn', price:720.00, stattrak:false, type:'gloves', auction:false },
  { id:'i13', weapon:'MAC-10',     name:'Neon Rider',          rarity:'classified',    exterior:'Factory New', price:31.40, stattrak:false, type:'smg', auction:false },
  { id:'i14', weapon:'AK-47',      name:'Bloodsport',          rarity:'covert',        exterior:'Factory New', price:158.00, stattrak:true,  type:'rifle', auction:false },
  { id:'i15', weapon:'M9 Bayonet', name:'Marble Fade',         rarity:'extraordinary', exterior:'Factory New', price:1540.00, stattrak:false, type:'knife', auction:false },
  { id:'i16', weapon:'FAMAS',      name:'Cyanospatter',        rarity:'milspec',       exterior:'Well-Worn', price:0.34, stattrak:false, type:'rifle', auction:false },
];

// Normalizes the free-text rarity string Steam returns (e.g. "Mil-Spec
// Grade", "Covert", "Extraordinary") to one of our RARITY keys.
function normalizeRarity(steamRarity){
  const s = (steamRarity || '').toLowerCase();
  if(s.includes('consumer')) return 'consumer';
  if(s.includes('industrial')) return 'industrial';
  if(s.includes('mil-spec') || s.includes('milspec')) return 'milspec';
  if(s.includes('restricted')) return 'restricted';
  if(s.includes('classified')) return 'classified';
  if(s.includes('covert')) return 'covert';
  if(s.includes('extraordinary') || s.includes('contraband')) return 'extraordinary';
  return 'milspec';
}

// Renders either a real Steam CDN image (for items that came from a live
// inventory / listing) or a CSS gradient placeholder (for demo items).
function renderThumb(item, size='thumb'){
  if(item.iconUrl){
    return `<img class="${size}" src="${item.iconUrl}" alt="${item.name}" style="object-fit:contain;">`;
  }
  const seed = (item.id ? String(item.id).length : 0) + (item.name ? item.name.length : 0);
  return `<div class="${size}" style="${thumbGradient(item.rarity, seed)}"></div>`;
}

function fmt(n){
  return '$' + Number(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
}

function rarityColor(r){ return RARITY[r] ? RARITY[r].color.replace('var(','').replace(')','') : '--text-dim'; }

function buildItemCard(item){
  const c = RARITY[item.rarity] ? RARITY[item.rarity].color : 'var(--r-milspec)';
  // Live listings (published by a real logged-in user) don't have a full
  // detail/bidding page behind them in this prototype — route to chat
  // instead of a 404.
  const href = item.isLive ? 'chat.html' : `item.html?id=${item.id}`;
  return `
  <a class="item-card clip-sm" href="${href}" style="text-decoration:none;">
    <span class="rarity-edge" style="background:${c}"></span>
    ${item.auction ? '<span class="badge-corner badge-auction">AUCTION</span>' : '<span class="badge-corner badge-instant">BUY NOW</span>'}
    <div class="thumb-area">${renderThumb(item)}</div>
    <div class="body">
      <div class="wep">${item.weapon || ''}${item.stattrak ? ' <span class="stattrak">ST™</span>' : ''}</div>
      <div class="nm">${item.name}</div>
      <div class="meta-row">
        <span class="exterior-pill">${item.exterior || '—'}</span>
        <span class="price">${item.auction ? fmt(item.bid) : fmt(item.price)}${item.auction ? '<small> bid</small>' : ''}</span>
      </div>
      ${item.isLive ? `<div style="font-size:10px;color:var(--text-faint);margin-top:6px;">Listed by ${item.sellerName}</div>` : ''}
    </div>
  </a>`;
}

// Fetches real published listings from the server and shapes them like
// the mock ITEMS so they can share buildItemCard/mountGrid. Fails silently
// (returns []) if the server isn't running / isn't reachable — the static
// demo grid still works fine on its own.
async function fetchLiveListings(){
  try{
    const res = await fetch('/api/listings');
    if(!res.ok) return [];
    const data = await res.json();
    return (data.listings || []).map(l => ({
      id: 'live-' + l.id,
      isLive: true,
      sellerName: l.sellerName,
      weapon: l.weapon,
      name: l.name,
      iconUrl: l.iconUrl,
      rarity: normalizeRarity(l.rarity),
      exterior: l.exterior,
      stattrak: l.stattrak,
      auction: l.mode === 'auction',
      price: l.price,
      bid: l.startingBid || l.price,
    }));
  } catch(err){
    return [];
  }
}

function mountGrid(el, items){
  if(!el) return;
  el.innerHTML = items.map(buildItemCard).join('');
}

/* ---------------------------------------------------------------------- */
/* Toast                                                                   */
/* ---------------------------------------------------------------------- */
function toast(msg){
  let t = document.querySelector('.toast');
  if(!t){
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(()=> t.classList.add('show'));
  clearTimeout(t._hideTimer);
  t._hideTimer = setTimeout(()=> t.classList.remove('show'), 3200);
}

/* ---------------------------------------------------------------------- */
/* Auth — real Steam login. The "Sign in with Steam" element is a plain
   <a href="/auth/steam"> in the HTML, so it works even before this script
   runs; clicking it does a full top-level redirect to steamcommunity.com
   (Steam's OpenID flow can't happen inside a fetch() call or an iframe).
   On page load we ask the server who's logged in and render the nav
   accordingly. If the page is opened directly as a file:// (no server
   running), this fetch fails and we just show the logged-out state.      */
/* ---------------------------------------------------------------------- */
async function checkAuth(){
  const areas = document.querySelectorAll('[data-nav-auth]');
  if(!areas.length) return null;

  let me = { loggedIn:false };
  try{
    const res = await fetch('/api/me');
    if(res.ok) me = await res.json();
  } catch(err){ /* no server running — stay logged out */ }

  areas.forEach(area=>{
    const showSell = area.dataset.navAuth !== 'no-sell';
    if(me.loggedIn){
      area.innerHTML = `
        <div class="wallet-pill"><span class="dot"></span>$0.00</div>
        <a href="chat.html" class="icon-btn" aria-label="Chat">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </a>
        <a href="profile.html" class="icon-btn" style="border-radius:50%; overflow:hidden; padding:0;" title="${me.name}">
          ${me.avatar ? `<img src="${me.avatar}" style="width:100%;height:100%;object-fit:cover;">` : `<div style="width:100%;height:100%;background:var(--blue);"></div>`}
        </a>
        ${showSell ? '<a href="sell.html" class="btn btn-primary btn-sm">+ Sell</a>' : ''}`;
    } else {
      area.innerHTML = `
        <a href="/auth/steam" class="btn btn-steam">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path fill="#66c0f4" d="M12 2C6.6 2 2.2 6.1 1.7 11.3l5.6 2.3a2.9 2.9 0 0 1 1.7-.5l2.5-3.6v-.1a3.8 3.8 0 1 1 3.8 3.8h-.1l-3.5 2.5a2.9 2.9 0 0 1-5.7.7l-4-1.6C3.4 19 7.3 22 12 22c5.5 0 10-4.5 10-10S17.5 2 12 2Z"/></svg>
          Sign in with Steam
        </a>`;
    }
  });
  return me;
}

/* ---------------------------------------------------------------------- */
/* Slot machine                                                            */
/* ---------------------------------------------------------------------- */
function initSlot(){
  const track = document.getElementById('reelTrack');
  const spinBtn = document.getElementById('spinBtn');
  const resultEl = document.getElementById('slotResult');
  if(!track || !spinBtn) return;

  const ITEM_W = 106; // width + gap
  const pool = ITEMS;
  let spinning = false;

  function buildReel(finalIndex){
    const total = 46;
    let html = '';
    let landingSlot = -1;
    for(let i=0;i<total;i++){
      const it = pool[Math.floor(Math.random()*pool.length)];
      const isLanding = i === total - 8;
      if(isLanding && finalIndex !== null){
        landingSlot = i;
      }
      const chosen = isLanding && finalIndex !== null ? pool[finalIndex] : it;
      const c = RARITY[chosen.rarity].color;
      html += `<div class="reel-item">
        <div class="thumb" style="${thumbGradient(chosen.rarity, i+1)}"></div>
        <div class="nm">${chosen.weapon}</div>
        <span class="rarity-bar" style="background:${c}"></span>
      </div>`;
    }
    track.innerHTML = html;
    return landingSlot;
  }

  buildReel(null);

  spinBtn.addEventListener('click', ()=>{
    if(spinning) return;
    spinning = true;
    spinBtn.disabled = true;
    spinBtn.textContent = 'Spinning…';
    resultEl.textContent = '';
    const finalIndex = Math.floor(Math.random()*pool.length);
    const landingSlot = buildReel(finalIndex);
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    // force reflow
    void track.offsetHeight;
    const viewport = track.parentElement.getBoundingClientRect().width;
    const target = landingSlot*ITEM_W - viewport/2 + ITEM_W/2 + 48;
    track.style.transition = 'transform 4.2s cubic-bezier(.12,.75,.15,1)';
    track.style.transform = `translateX(-${target}px)`;
    setTimeout(()=>{
      const won = pool[finalIndex];
      resultEl.innerHTML = `Landed on <b style="color:${RARITY[won.rarity].color}">${won.weapon} | ${won.name}</b> — ${fmt(won.price)}`;
      spinBtn.disabled = false;
      spinBtn.textContent = 'Spin Again';
      spinning = false;
    }, 4300);
  });
}

/* ---------------------------------------------------------------------- */
/* Filter pills (visual only — demonstrates the interaction, not wired to
   a real query since there's no backend to query against)                */
/* ---------------------------------------------------------------------- */
function initPills(){
  document.querySelectorAll('.filter-pills').forEach(group=>{
    group.addEventListener('click', (e)=>{
      const p = e.target.closest('.pill');
      if(!p) return;
      group.querySelectorAll('.pill').forEach(x=>x.classList.remove('active'));
      p.classList.add('active');
    });
  });
}

/* ---------------------------------------------------------------------- */
/* Countdown (auction item page)                                           */
/* ---------------------------------------------------------------------- */
function initCountdown(seconds){
  const el = document.getElementById('countdown');
  if(!el) return;
  let remaining = seconds;
  function render(){
    const h = Math.floor(remaining/3600);
    const m = Math.floor((remaining%3600)/60);
    const s = Math.floor(remaining%60);
    el.innerHTML = `
      <div class="box"><b>${String(h).padStart(2,'0')}</b><span>HRS</span></div>
      <div class="box"><b>${String(m).padStart(2,'0')}</b><span>MIN</span></div>
      <div class="box"><b>${String(s).padStart(2,'0')}</b><span>SEC</span></div>`;
  }
  render();
  setInterval(()=>{ if(remaining>0){ remaining--; render(); } }, 1000);
}

/* ---------------------------------------------------------------------- */
/* Bidding (mock — BACKEND: a real implementation needs server-authoritative
   bid validation + a websocket broadcast so all viewers see new bids live) */
/* ---------------------------------------------------------------------- */
function initBidding(startBid){
  const form = document.getElementById('bidForm');
  if(!form) return;
  const input = document.getElementById('bidInput');
  const currentAmt = document.getElementById('bidCurrentAmt');
  const historyEl = document.getElementById('bidHistory');
  let current = startBid;
  input.placeholder = fmt(current + 5) + ' or more';

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const val = parseFloat(input.value);
    if(!val || val <= current){
      toast(`Bid must be higher than ${fmt(current)}`);
      return;
    }
    current = val;
    currentAmt.textContent = fmt(current);
    input.value = '';
    input.placeholder = fmt(current + 5) + ' or more';
    const row = document.createElement('div');
    row.className = 'bh-row';
    row.innerHTML = `<span class="bidder"><span class="av" style="background:var(--orange);border-radius:50%;"></span>you</span><span class="amt">${fmt(current)}</span>`;
    historyEl.prepend(row);
    toast('Bid placed successfully.');
  });
}

/* ---------------------------------------------------------------------- */
/* Chat (mock conversation switch + send)                                  */
/* ---------------------------------------------------------------------- */
const CHAT_THREADS = {
  t1: {
    name:'Ayan_trades', online:true,
    messages:[
      {me:false, text:'Hey! Saw your AK Neon Revolution listing, is the price negotiable?', time:'10:41 AM'},
      {me:true,  text:'Hi, I can do $810 if you go instant.', time:'10:43 AM'},
      {me:false, text:'Deal, sending the offer now', time:'10:44 AM'},
      {offer:true, weapon:'AK-47', name:'Neon Revolution', price:'$810.00', time:'10:44 AM'},
    ]
  },
  t2: {
    name:'Bashar Bhai', online:false,
    messages:[
      {me:false, text:'is the karambit fade still available', time:'Yesterday'},
      {me:true,  text:'Yep, still up', time:'Yesterday'},
    ]
  },
  t3: {
    name:'Drak', online:true,
    messages:[
      {me:false, text:'thanks for the quick trade!', time:'Oct 16'},
      {me:true,  text:'anytime, gg', time:'Oct 16'},
    ]
  },
};

function initChat(){
  const list = document.querySelectorAll('.conv-item');
  const body = document.getElementById('chatBody');
  const headName = document.getElementById('chatHeadName');
  const headStatus = document.getElementById('chatHeadStatus');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  if(!list.length || !body) return;

  function renderThread(id){
    const t = CHAT_THREADS[id];
    if(!t) return;
    headName.textContent = t.name;
    headStatus.innerHTML = t.online
      ? '<span class="dot"></span> Online'
      : '<span class="dot" style="background:var(--text-faint)"></span> Offline';
    body.innerHTML = t.messages.map(m=>{
      if(m.offer){
        return `<div class="msg-row me"><div class="offer-card" style="width:100%">
          <div class="thumb" style="${thumbGradient('covert', 5)}"></div>
          <div class="info"><b>${m.weapon} | ${m.name}</b><span>Trade offer sent · ${m.price}</span></div>
          <span class="btn btn-primary btn-sm">View</span>
        </div></div>`;
      }
      return `<div class="msg-row ${m.me?'me':''}">
        <div class="av" style="background:${m.me?'var(--orange)':'var(--blue)'};border-radius:50%"></div>
        <div class="bubble">${m.text}<span class="time">${m.time}</span></div>
      </div>`;
    }).join('');
    body.scrollTop = body.scrollHeight;
  }

  list.forEach(item=>{
    item.addEventListener('click', ()=>{
      list.forEach(x=>x.classList.remove('active'));
      item.classList.add('active');
      const id = item.dataset.thread;
      renderThread(id);
    });
  });

  if(form){
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const val = input.value.trim();
      if(!val) return;
      const active = document.querySelector('.conv-item.active');
      const id = active ? active.dataset.thread : 't1';
      CHAT_THREADS[id].messages.push({me:true, text:val, time:'Just now'});
      renderThread(id);
      input.value = '';
      setTimeout(()=>{
        CHAT_THREADS[id].messages.push({me:false, text:'sounds good', time:'Just now'});
        renderThread(id);
      }, 1100);
    });
  }

  const first = document.querySelector('.conv-item');
  if(first){ first.classList.add('active'); renderThread(first.dataset.thread); }
}

/* ---------------------------------------------------------------------- */
/* Sell / listing flow — loads the real Steam inventory via /api/inventory
   and publishes real listings via POST /api/listings.                    */
/* ---------------------------------------------------------------------- */
async function initSellFlow(me){
  const grid = document.getElementById('invGrid');
  if(!grid) return;

  const previewThumb = document.getElementById('prevThumb');
  const previewName = document.getElementById('prevName');
  const previewWep = document.getElementById('prevWep');
  const priceInput = document.getElementById('priceInput');
  const modeToggle = document.getElementById('modeToggle');
  const youGet = document.getElementById('youGet');
  const totalEl = document.getElementById('feeTotal');
  const form = document.getElementById('sellForm');
  const publishBtn = form ? form.querySelector('button[type=submit]') : null;
  let mode = 'instant';
  let inventory = [];
  let selected = null;

  if(!me || !me.loggedIn){
    grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--text-dim);border:1px dashed var(--border);">
      Sign in with Steam to load your inventory.
      <div style="margin-top:12px;"><a href="/auth/steam" class="btn btn-steam btn-sm">Sign in with Steam</a></div>
    </div>`;
    if(publishBtn) publishBtn.disabled = true;
    return;
  }

  grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--text-faint);">Loading your CS2 inventory…</div>`;

  let res, data;
  try{
    res = await fetch('/api/inventory');
    data = await res.json();
  } catch(err){
    grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--text-dim);">
      Couldn't reach the server to load your inventory.</div>`;
    if(publishBtn) publishBtn.disabled = true;
    return;
  }

  if(res.status === 403 || data.error === 'inventory_private'){
    grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--text-dim);border:1px dashed var(--border);">
      Your Steam inventory is set to private, so we can't read it.<br>
      Set it to Public in <a href="https://steamcommunity.com/my/edit/settings" target="_blank" style="color:var(--blue)">Steam &gt; Privacy Settings</a> and reload this page.
    </div>`;
    if(publishBtn) publishBtn.disabled = true;
    return;
  }
  if(!res.ok){
    grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--text-dim);">
      Steam didn't return your inventory (error ${data.status || res.status}). Try again in a moment.</div>`;
    if(publishBtn) publishBtn.disabled = true;
    return;
  }

  inventory = (data.items || []).filter(it => it.marketable);
  const tabLabel = document.querySelector('.inv-tab.active');
  if(tabLabel) tabLabel.textContent = `CS2 Inventory (${inventory.length})`;

  if(!inventory.length){
    grid.innerHTML = `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--text-dim);">
      No marketable CS2 items found in this Steam inventory.</div>`;
    if(publishBtn) publishBtn.disabled = true;
    return;
  }

  grid.innerHTML = inventory.map(it => `
    <div class="inv-slot clip-sm" data-asset="${it.assetId}">
      ${it.stattrak ? '<span class="st">ST</span>' : ''}
      ${renderThumb(it)}
    </div>`).join('');

  function selectItem(el){
    grid.querySelectorAll('.inv-slot').forEach(s=>s.classList.remove('selected'));
    el.classList.add('selected');
    const item = inventory.find(i=>i.assetId === el.dataset.asset);
    selected = item;
    previewThumb.innerHTML = renderThumb(item);
    previewName.textContent = item.name;
    previewWep.textContent = [item.weapon, item.exterior].filter(Boolean).join(' · ') || item.type || '';
    priceInput.value = '';
    recalc();
  }

  grid.addEventListener('click', (e)=>{
    const el = e.target.closest('.inv-slot');
    if(el) selectItem(el);
  });
  selectItem(grid.querySelector('.inv-slot'));

  function recalc(){
    const price = parseFloat(priceInput.value) || 0;
    const fee = price * 0.05;
    youGet.textContent = fmt(price - fee);
    totalEl.textContent = fmt(price - fee);
  }
  priceInput.addEventListener('input', recalc);

  if(modeToggle){
    modeToggle.addEventListener('click', (e)=>{
      const btn = e.target.closest('button');
      if(!btn) return;
      modeToggle.querySelectorAll('button').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      document.querySelectorAll('.mode-only').forEach(el=>{
        el.style.display = el.dataset.mode === mode ? '' : 'none';
      });
    });
  }

  if(form){
    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      if(!selected){ toast('Pick an item from your inventory first.'); return; }
      const price = parseFloat(priceInput.value);
      if(!price || price <= 0){ toast('Enter a price.'); return; }

      publishBtn.disabled = true;
      publishBtn.textContent = 'Publishing…';
      try{
        const body = {
          assetId: selected.assetId,
          name: selected.name,
          iconUrl: selected.iconUrl,
          weapon: selected.weapon,
          exterior: selected.exterior,
          rarity: selected.rarity,
          stattrak: selected.stattrak,
          mode,
          price,
        };
        const r = await fetch('/api/listings', {
          method:'POST',
          headers:{ 'Content-Type':'application/json' },
          body: JSON.stringify(body),
        });
        if(r.ok){
          toast(mode === 'auction' ? 'Auction listing created.' : 'Listing published to the marketplace.');
          setTimeout(()=> location.href = 'market.html', 900);
        } else {
          toast('Could not publish the listing — try again.');
        }
      } catch(err){
        toast('Could not reach the server.');
      } finally {
        publishBtn.disabled = false;
        publishBtn.textContent = 'Publish Listing';
      }
    });
  }
}

/* ---------------------------------------------------------------------- */
/* Mobile nav toggle                                                       */
/* ---------------------------------------------------------------------- */
function initMobileNav(){
  const btn = document.querySelector('.mobile-toggle');
  const links = document.querySelector('.nav-links');
  if(!btn || !links) return;
  btn.addEventListener('click', ()=>{
    links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
  });
}

document.addEventListener('DOMContentLoaded', async ()=>{
  initSlot();
  initPills();
  initMobileNav();
  initChat();

  const me = await checkAuth();
  await initSellFlow(me);

  const live = await fetchLiveListings();
  const grids = document.querySelectorAll('[data-item-grid]');
  grids.forEach(g=>{
    const filter = g.dataset.itemGrid;
    let items = live.concat(ITEMS);
    if(filter === 'auctions') items = items.filter(i=>i.auction);
    if(filter === 'trending') items = items.slice(0,8);
    mountGrid(g, items);
  });
});
