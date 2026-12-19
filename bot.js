/* ---------- Bot opponents ---------- */
/* Original bot roster with ELO-style ratings (not affiliated with chess.com).
   Strength is approximated via search depth, blunder chance, and eval noise -
   not a real rating, just tuned to feel roughly like the labeled range.
   Bots now vary their openings and avoid shuffling pieces back and forth. */

(function () {
  const R = window.ChessRules;

  const BOT_ROSTER = [
    { id: 'pebble', name: 'Pebble', elo: 400, depth: 1, blunder: 0.45, noise: 120,
      avatar: '🪨', tagline: 'Just learned how the horsey moves.' },
    { id: 'rookie', name: 'Rookie Rhea', elo: 700, depth: 1, blunder: 0.30, noise: 90,
      avatar: '🐣', tagline: 'Knows the openings exist. Mostly.' },
    { id: 'hopper', name: 'Hopper', elo: 1000, depth: 2, blunder: 0.20, noise: 70,
      avatar: '🐇', tagline: 'Will take a free pawn. Won’t say no to a trap.' },
    { id: 'challenger', name: 'Challenger Cal', elo: 1300, depth: 2, blunder: 0.12, noise: 50,
      avatar: '🧢', tagline: 'Plays club-level, occasionally overextends.' },
    { id: 'strategist', name: 'Strategist Nia', elo: 1600, depth: 2, blunder: 0.06, noise: 30,
      avatar: '🧠', tagline: 'Thinks two moves ahead, sometimes three.' },
    { id: 'vanguard', name: 'Vanguard', elo: 1900, depth: 3, blunder: 0.03, noise: 18,
      avatar: '🛡️', tagline: 'Rarely blunders material. Punishes yours.' },
    { id: 'grandbot', name: 'GrandBot', elo: 2200, depth: 3, blunder: 0.01, noise: 8,
      avatar: '🎓', tagline: 'Calculates sharply, almost never cracks.' },
    { id: 'apex', name: 'Apex', elo: 2500, depth: 4, blunder: 0, noise: 3,
      avatar: '🦅', tagline: 'Deep search, tight evaluation. Brutal endgames.' },
    { id: 'overlord', name: 'Overlord', elo: 2800, depth: 4, blunder: 0, noise: 0,
      avatar: '👑', tagline: 'No blunders, no mercy, no noise in its evaluation.' }
  ];

  const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

  // Simplified piece-square tables (white's perspective; row 0 = rank 8)
  const PST_PAWN = [
    [0,0,0,0,0,0,0,0],
    [50,50,50,50,50,50,50,50],
    [10,10,20,30,30,20,10,10],
    [5,5,10,25,25,10,5,5],
    [0,0,0,20,20,0,0,0],
    [5,-5,-10,0,0,-10,-5,5],
    [5,10,10,-20,-20,10,10,5],
    [0,0,0,0,0,0,0,0]
  ];
  const PST_KNIGHT = [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,0,0,0,0,-20,-40],
    [-30,0,10,15,15,10,0,-30],
    [-30,5,15,20,20,15,5,-30],
    [-30,0,15,20,20,15,0,-30],
    [-30,5,10,15,15,10,5,-30],
    [-40,-20,0,5,5,0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ];
  const PST_CENTER = [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,0,0,0,0,0,0,-10],
    [-10,0,5,10,10,5,0,-10],
    [-10,5,5,10,10,5,5,-10],
    [-10,0,10,10,10,10,0,-10],
    [-10,10,10,10,10,10,10,-10],
    [-10,5,0,0,0,0,5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ];

  function pstValue(type, r, c, color) {
    const row = color === 'w' ? r : 7 - r;
    if (type === 'p') return PST_PAWN[row][c];
    if (type === 'n') return PST_KNIGHT[row][c];
    if (type === 'b' || type === 'q') return PST_CENTER[row][c];
    return 0;
  }

  function evaluate(board) {
    let score = 0;
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        const val = PIECE_VALUE[p.type] + pstValue(p.type, r, c, p.color);
        score += p.color === 'w' ? val : -val;
      }
    return score;
  }

  function orderMoves(moves) {
    return moves.slice().sort((a, b) => (b.move.capture ? 1 : 0) - (a.move.capture ? 1 : 0));
  }

  function minimax(board, depth, alpha, beta, maximizing, enPassantTarget) {
    if (depth === 0) return { score: evaluate(board) };

    const color = maximizing ? 'w' : 'b';
    const moves = orderMoves(R.allLegalMoves(board, color, enPassantTarget, null));

    if (moves.length === 0) {
      if (R.isInCheck(board, color)) return { score: maximizing ? -100000 - depth : 100000 + depth };
      return { score: 0 };
    }

    let best = null;
    for (const { from, move } of moves) {
      const { board: after } = R.applyMove(board, from, { r: move.r, c: move.c }, move, 'q');
      const nextEP = move.doublePush ? { r: (from.r + move.r) / 2, c: from.c } : null;
      const result = minimax(after, depth - 1, alpha, beta, !maximizing, nextEP);
      const score = result.score;

      if (maximizing) {
        if (best === null || score > best.score) best = { score, from, move };
        alpha = Math.max(alpha, score);
      } else {
        if (best === null || score < best.score) best = { score, from, move };
        beta = Math.min(beta, score);
      }
      if (beta <= alpha) break;
    }
    return best;
  }

  /* ---------- anti-repetition: a penalty (in centipawns) for repeating positions or undoing our last move ---------- */
  const posKey = (b, turn) => b.map(r => r.map(p => p ? p.color + p.type : '.').join('')).join('/') + turn;
  function repPenalty(board, color, from, move) {
    const g = window.getLAGame && window.getLAGame();
    if (!g || !g.moves || !g.moves.length) return 0;
    const after = R.applyMove(board, from, { r: move.r, c: move.c }, move, 'q').board;
    const opp = color === 'w' ? 'b' : 'w', k = posKey(after, opp);
    let seen = 0;
    for (const m of g.moves) if (m.before && m.color === opp && posKey(m.before, m.color) === k) seen++;
    let pen = seen * 70;
    for (let i = g.moves.length - 1; i >= 0; i--) {            // our previous move: don't just take it back
      const m = g.moves[i];
      if (m.color !== color) continue;
      if (!m.summon && m.move && m.from && m.move.r === from.r && m.move.c === from.c && m.from.r === move.r && m.from.c === move.c) pen += 45;
      break;
    }
    return pen;
  }

  /* Picks a move for `color` using the given bot config. Returns {from, move} or null. */
  function pickBotMove(board, color, enPassantTarget, botConfig) {
    const legal = R.allLegalMoves(board, color, enPassantTarget, null);
    if (legal.length === 0) return null;

    // Blunder chance: just play a random legal move
    if (Math.random() < botConfig.blunder) {
      return legal[Math.floor(Math.random() * legal.length)];
    }

    const varied = botConfig.varied !== false;
    const g = varied && window.getLAGame ? window.getLAGame() : null;
    const opening = !!g && !!g.moves && g.moves.length < 10;
    const maximizing = color === 'w';
    const margin = Math.max(botConfig.noise * 1.5, 20) + (opening ? 60 : 0) + 80; // keep exact scores for near-best moves
    const ordered = orderMoves(legal);
    const cands = [];
    let bestScore = null;

    for (const { from, move } of ordered) {
      const { board: after } = R.applyMove(board, from, { r: move.r, c: move.c }, move, 'q');
      const nextEP = move.doublePush ? { r: (from.r + move.r) / 2, c: from.c } : null;
      const lo = bestScore === null || !maximizing ? -Infinity : bestScore - margin;
      const hi = bestScore === null || maximizing ? Infinity : bestScore + margin;
      const result = minimax(after, Math.max(botConfig.depth - 1, 0), lo, hi, !maximizing, nextEP);
      let score = result.score + (Math.random() * 2 - 1) * botConfig.noise;
      if (varied) { const pen = repPenalty(board, color, from, move); score += maximizing ? -pen : pen; }
      cands.push({ score, from, move });
      if (bestScore === null || (maximizing ? score > bestScore : score < bestScore)) bestScore = score;
    }

    // choose randomly among moves that are about equally good (wider in the opening)
    const v = varied ? (opening ? 35 : 10) : 0;
    const pool = cands.filter(c => maximizing ? c.score >= bestScore - v : c.score <= bestScore + v);
    const pick = pool[Math.floor(Math.random() * pool.length)] || cands[0];
    return { from: pick.from, move: pick.move };
  }

  /* Best-move hint: full-strength search regardless of bot difficulty. */
  function findBestMove(board, color, enPassantTarget, depth) {
    return pickBotMove(board, color, enPassantTarget, { depth: depth || 3, blunder: 0, noise: 0, varied: false });
  }

  window.ChessBot = { BOT_ROSTER, evaluate, pickBotMove, findBestMove, repPenalty };
})();
