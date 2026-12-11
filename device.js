/* LAChess device picker + mobile layout. Load as the very last script. */
(function () {
  const $ = id => document.getElementById(id);
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  const css = document.createElement('style');
  css.textContent = `
  html{-webkit-tap-highlight-color:transparent} button,.square{touch-action:manipulation}
  #dev-screen{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;
    background:radial-gradient(circle at 20% 10%,#2b2b4a 0%,#1a1a22 55%,#121217 100%);transition:opacity .4s}
  #dev-screen.out{opacity:0;pointer-events:none}
  #dev-screen .dv-logo{font-size:3.4rem;animation:bob 3s ease-in-out infinite} #dev-screen h1{margin:6px 0 4px;font-size:2rem}
  #dev-screen p{color:#9aa;margin:0 0 22px}
  .dv-cards{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;max-width:760px}
  .dv-card{width:200px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);border-radius:16px;padding:24px 14px;color:#fff;cursor:pointer;transition:transform .18s,box-shadow .18s,border-color .18s;animation:slideIn .5s ease both}
  .dv-card:hover{transform:translateY(-6px);border-color:#6c8cff;box-shadow:0 14px 34px rgba(108,140,255,.3)}
  .dv-card.rec{border-color:#f5c542} .dv-card span{display:block;font-size:2.8rem;margin-bottom:8px} .dv-card b{display:block;font-size:1.1rem} .dv-card small{color:#9aa}
  /* mobile / small-tablet layout */
  body.lay-mobile{padding-left:0!important;padding-bottom:78px}
  body.lay-mobile .lac-side{display:flex!important;top:auto;left:0;right:0;bottom:0;width:auto;height:68px;flex-direction:row;align-items:center;gap:2px;padding:4px 6px;overflow-x:auto;border-right:0;border-top:1px solid rgba(255,255,255,.1)}
  body.lay-mobile .lac-side .sb-brand{display:none}
  body.lay-mobile .lac-side button{flex-direction:column;gap:2px;font-size:.62rem;padding:6px 8px;min-width:64px;flex-shrink:0;text-align:center;transform:none!important}
  body.lay-mobile .wrap{max-width:100%!important;padding-left:10px;padding-right:10px;padding-top:44px}
  body.lay-mobile #board{width:min(100vw - 20px,560px)!important;height:min(100vw - 20px,560px)!important}
  body.lay-mobile #an-wrap{width:calc(100vw - 70px)!important} body.lay-mobile #co-wrap{width:calc(100vw - 30px)!important}
  body.lay-mobile .lac-corner{top:8px;right:8px;padding:7px 12px;font-size:.85rem}
  body.lay-mobile .hm-tiles{grid-template-columns:repeat(2,1fr)} body.lay-mobile .controls{flex-wrap:wrap;justify-content:center}
  body.lay-mobile .pbar{padding:6px 8px} body.lay-mobile #sm-bar{bottom:80px}
  body.lay-mobile .lac-toast{bottom:84px}`;
  document.head.appendChild(css);

  /* ---------- layout from the chosen device ---------- */
  let choice = get('lac-device');
  function layout() {
    const mobile = choice === 'mobile' || (choice === 'tablet' && window.innerWidth < 900);
    document.body.classList.toggle('lay-mobile', !!mobile);
    ['laptop', 'tablet', 'mobile'].forEach(d => document.body.classList.toggle('dev-' + d, choice === d));
  }
  window.addEventListener('resize', layout);

  /* ---------- the picker ---------- */
  function pick() {
    const scr = document.createElement('div');
    scr.id = 'dev-screen';
    const guess = window.matchMedia('(pointer:coarse)').matches ? (window.innerWidth < 700 ? 'mobile' : 'tablet') : 'laptop';
    const card = (id, ico, t, d) => `<button class="dv-card ${id === guess ? 'rec' : ''}" data-d="${id}"><span>${ico}</span><b>${t}</b><small>${d}${id === guess ? ' · suggested' : ''}</small></button>`;
    scr.innerHTML = `<div class="dv-logo">♞</div><h1>Welcome to LAChess</h1><p>Choose your device</p>
      <div class="dv-cards">${card('laptop', '💻', 'Laptop / Chromebook', 'Mouse or touchpad')}${card('tablet', '📟', 'Tablet', 'iPad or Android tablet')}${card('mobile', '📱', 'Mobile', 'Phone')}</div>`;
    document.body.appendChild(scr);
    scr.querySelectorAll('.dv-card').forEach(b => b.onclick = () => {
      choice = b.dataset.d; put('lac-device', choice); layout();
      scr.classList.add('out'); setTimeout(() => scr.remove(), 450);
    });
  }
  layout();
  if (!choice) pick();

  /* ---------- "Change device" in Settings ---------- */
  const list = document.querySelector('#screen-settings .settings-list');
  if (list) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    row.innerHTML = '<div><div class="setting-title">Device</div><div class="setting-desc">Switch between laptop, tablet and mobile layouts.</div></div><button class="secondary-btn" style="width:auto;padding:8px 14px">Change</button>';
    row.querySelector('button').onclick = () => { if (!$('dev-screen')) pick(); };
    list.appendChild(row);
  }

  /* ---------- touch: long-press the turn text to open the Chess Beta picker ---------- */
  const ti = $('turn-indicator');
  if (ti) {
    let t = null;
    const stop = () => { clearTimeout(t); t = null; };
    ti.addEventListener('touchstart', () => { t = setTimeout(() => { if (window.LA && window.LA.openSummon) window.LA.openSummon(); }, 700); }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(ev => ti.addEventListener(ev, stop, { passive: true }));
  }
})();
