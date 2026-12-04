/* 出席狀況＋任務分配（手機、大螢幕、主控台共用）
 *
 * 主控台在 pub.absent 標記缺席的單位／個人，例如 { star: true, p05: true }。
 * 這裡會把 window.GAME 裡的 units、people、npcs、rounds 換成「只有出席的人」，
 * 其他程式照常讀 GAME 就會自動隱藏缺席者；完整名單保留在 ATTEND.all。
 * 任務分配（每位玩家要找哪位 NPC、問哪一題）也依出席名單重新計算，每支手機算出來都一樣。
 *
 * 主控台也可以在 pub.npcRound 把單位換到另一輪當 NPC，例如 { grain: 1 }（好生活改到第一輪）。
 * 駐點字母照紙本印的不變；換輪後同一輪若有相同字母，主控台會提醒。
 */
(function () {
  const G = window.GAME;
  const ALL = {
    units: G.units.slice(),
    people: G.people.slice(),
    npcs: Object.assign({}, G.npcs),
    rounds: G.rounds.map(r => Object.assign({}, r, { npcs: r.npcs.slice() }))
  };
  const listeners = [];
  let absent = {}, moved = {}, key = '';

  // 每個 NPC 單位原本在哪一輪
  const homeRound = {};
  ALL.rounds.forEach(r => r.npcs.forEach(id => { homeRound[id] = r.id; }));
  const homeOrder = ALL.rounds.flatMap(r => r.npcs);
  const roundOf = (id, mv = moved) => mv[id] || homeRound[id];

  // 某一輪的 NPC：依駐點字母排序（同字母照原本順序）
  function npcsIn(roundId, abs, mv) {
    return homeOrder.filter(id => !abs[id] && roundOf(id, mv) === roundId)
      .sort((a, b) => ALL.npcs[a].station.localeCompare(ALL.npcs[b].station) || homeOrder.indexOf(a) - homeOrder.indexOf(b));
  }

  function clean(abs, mv) {
    const a = {}, m = {};
    Object.keys(abs || {}).forEach(id => { if (abs[id]) a[id] = true; });
    Object.keys(mv || {}).forEach(id => {
      const r = +mv[id];
      if (homeRound[id] && ALL.rounds.some(x => x.id === r) && r !== homeRound[id]) m[id] = r;
    });
    return { a, m };
  }

  // 套用出席狀況與換輪；有變才通知
  function apply(abs, mv) {
    const { a, m } = clean(abs, mv);
    const k = Object.keys(a).sort().join(',') + '|' + Object.keys(m).sort().map(id => id + ':' + m[id]).join(',');
    if (k === key) return false;
    absent = a; moved = m; key = k;
    const here = id => !absent[id];
    G.units = ALL.units.filter(u => here(u.id));
    G.people = ALL.people.filter(p => here(p.id));
    G.npcs = {};
    Object.keys(ALL.npcs).forEach(id => { if (here(id)) G.npcs[id] = ALL.npcs[id]; });
    G.rounds = ALL.rounds.map(r => Object.assign({}, r, { npcs: npcsIn(r.id, absent, moved) }));
    listeners.forEach(f => f());
    return true;
  }

  // 自動平衡：從 NPC 最多的那一輪移單位到最少的那一輪，直到相差不超過 1 位。
  // 優先順序：換回原本那一輪的 → 駐點字母在目標輪沒人用的 → 剛好接手缺席單位空出來的駐點 → 原本排在後面的。回傳新的 npcRound。
  function balance(abs, mv) {
    const { a, m } = clean(abs, mv);
    for (let guard = 0; guard < 20; guard++) {
      const sized = ALL.rounds.map(r => ({ id: r.id, list: npcsIn(r.id, a, m) })).sort((x, y) => x.list.length - y.list.length);
      const small = sized[0], big = sized[sized.length - 1];
      if (big.list.length - small.list.length <= 1) break;
      const used = new Set(small.list.map(id => ALL.npcs[id].station));
      const freed = new Set(homeOrder.filter(id => homeRound[id] === small.id && !small.list.includes(id)).map(id => ALL.npcs[id].station));
      const st = id => ALL.npcs[id].station;
      const score = id => (homeRound[id] === small.id ? 0 : 4) + (used.has(st(id)) ? 2 : 0) + (freed.has(st(id)) && !used.has(st(id)) ? 0 : 1);
      const pick = big.list.slice().sort((x, y) => score(x) - score(y) || homeOrder.indexOf(y) - homeOrder.indexOf(x))[0];
      if (homeRound[pick] === small.id) delete m[pick]; else m[pick] = small.id;
    }
    return m;
  }

  // 同一輪裡重複的駐點字母：[{ round, station, ids }]
  function stationClashes() {
    const out = [];
    G.rounds.forEach(r => {
      const by = {};
      r.npcs.forEach(id => { (by[G.npcs[id].station] = by[G.npcs[id].station] || []).push(id); });
      Object.keys(by).forEach(st => { if (by[st].length > 1) out.push({ round: r, station: st, ids: by[st] }); });
    });
    return out;
  }

  // ---------- 任務分配 ----------
  // 每輪替每位出席的玩家指定 1 位出席的 NPC（平均分配），同一位 NPC 的玩家各分到不同題目
  function playersOf(round) {
    return [...G.units.filter(u => !round.npcs.includes(u.id)).map(u => u.login), ...G.people.map(p => p.login)];
  }
  function targetOf(login, round) {
    if (!round.npcs.length) return null;
    const i = playersOf(round).indexOf(login);
    return i < 0 ? null : round.npcs[(i + round.id) % round.npcs.length];
  }
  function matesOf(id) {
    const round = G.rounds.find(r => r.npcs.includes(id));
    return round ? playersOf(round).filter(l => targetOf(l, round) === id) : [];
  }
  function questionFor(id, login) {
    const qs = G.npcs[id].questions;
    return qs[Math.max(0, matesOf(id).indexOf(login)) % qs.length];
  }

  window.ATTEND = {
    all: ALL,
    get absent() { return absent; },
    get moved() { return moved; },
    homeRound: id => homeRound[id],
    roundOf: id => roundOf(id),
    balance, stationClashes,
    get key() { return key; },
    isAbsent: id => !!absent[id],
    apply,
    onChange(f) { listeners.push(f); },
    playersOf, targetOf, matesOf, questionFor
  };

  // 跟著主控台同步（要比頁面自己的 SYNC.subscribe 先註冊，畫面重畫時名單才是最新的）
  SYNC.subscribe(p => apply(p.absent, p.npcRound));
})();
