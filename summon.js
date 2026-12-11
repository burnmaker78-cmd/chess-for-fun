/* LAChess Chess Beta: summon any piece onto an empty square (press S on your turn). Load after polish.js. */
(function () {
  const $ = id => document.getElementById(id), G = () => window.getLAGame && window.getLAGame();
  const board = $('board');
  if (!board) return;

  const css = document.createElement('style');
  css.textContent = `#sm-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:150;background:#23232e;border:1px solid #6c8cff;border-radius:14px;padding:10px 12px;box-shadow:0 12px 40px rgba(0,0,0,.55);animation:slideIn .25s ease both}
  #sm-bar .sm-row{display:flex;gap:6px;justify-content:center;margin:4px 0} #sm-bar button{width:46px;height:46px;border-radius:9px;border:2px solid transparent;background:#2f2f3f;cursor:pointer;padding:3px}
  #sm-bar button img{width:100%;height:100%;pointer-events:none} #sm-bar button.on{border-color:#f5c542;background:#3b3b52} #sm-bar small{display:block;text-align:center;color:#9aa;margin-top:4px}
  body.sm-armed #board .square{cursor:crosshair}`;
  document.head.appendChild(css);

  let bar = null, armed = null;
  const types = ['q', 'r', 'b', 'n', 'p'];

  // is it a Chess Beta player's turn on this device?
  function allowed() {
    const g = G();
    if (!g || g.gameOver || !g.chaosAssignment || g.pendingPromotion) return false;
    if (!(g.chaosAssignment === 'both' || g.chaosAssignment === g.turn)) return false;
    if (g.type === 'online' && g.turn !== window.LA.myColor) return false;
    return !!(window.LA && window.LA.summon);
  }
  function close() { if (bar) { bar.remove(); bar = null; } armed = null; document.body.classList.remove('sm-armed'); }
  function open() {
    if (bar) return close();
    if (!allowed()) return;
    bar = document.createElement('div'); bar.id = 'sm-bar';
    ['w', 'b'].forEach(color => {
      const row = document.createElement('div'); row.className = 'sm-row';
      types.forEach(t => {
        const b = document.createElement('button');
        b.appendChild(makePieceEl(color, t));
        b.onclick = () => {
          armed = { color, type: t };
          bar.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on');
          document.body.classList.add('sm-armed');
          bar.querySelector('small').textContent = 'Now click an empty square (Esc to cancel)';
        };
        row.appendChild(b);
      });
      bar.appendChild(row);
    });
    const hint = document.createElement('small'); hint.textContent = 'Pick a piece to summon'; bar.appendChild(hint);
    document.body.appendChild(bar);
  }

  document.addEventListener('keydown', e => {
    if (/^(input|textarea|select)$/i.test(e.target.tagName)) return;
    if (e.key === 'Escape') return close();
    if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !e.altKey) open();
  });

  // intercept the click on an empty square while a piece is armed
  board.addEventListener('click', e => {
    if (!armed) return;
    const el = e.target.closest('.square');
    if (!el) return;
    e.stopPropagation(); e.preventDefault();
    const kids = [...board.children], i = kids.indexOf(el);
    if (i < 0) return;
    const lab = kids[0].querySelector('.coord-rank'), flip = !!lab && lab.textContent === '1';
    const dr = Math.floor(i / 8), dc = i % 8, r = flip ? 7 - dr : dr, c = flip ? 7 - dc : dc;
    const g = G();
    if (!g || g.board[r][c]) return;                      // only empty squares
    if (window.LA.summon(r, c, armed.color, armed.type)) close();
  }, true);

  // the other player's device places the summoned piece too
  const prev = window.LA && window.LA.onData;
  if (window.LA) window.LA.onData = d => {
    if (d.t === 'summon') {
      window.LA.remote = true;
      try { window.LA.summon(d.r, d.c, d.color, d.type); } finally { window.LA.remote = false; }
    }
    if (prev) prev(d);
  };
  if (window.LA) window.LA.openSummon = open;
})();
