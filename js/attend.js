/* 出席狀況＋任務分配（手機、大螢幕、主控台共用）
 *
 * 主控台在 pub.absent 標記缺席的單位／個人，例如 { star: true, p05: true }。
 * 這裡會把 window.GAME 裡的 units、people、npcs、rounds 換成「只有出席的人」，
 * 其他程式照常讀 GAME 就會自動隱藏缺席者；完整名單保留在 ATTEND.all。
 * 任務分配（每位玩家要找哪位 NPC、問哪一題）也依出席名單重新計算，每支手機算出來都一樣。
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
  let absent = {}, key = '';

  // 套用出席狀況；名單有變才通知
  function apply(abs) {
    const next = {};
    Object.keys(abs || {}).forEach(id => { if (abs[id]) next[id] = true; });
    const k = Object.keys(next).sort().join(',');
    if (k === key) return false;
    absent = next; key = k;
    const here = id => !absent[id];
    G.units = ALL.units.filter(u => here(u.id));
    G.people = ALL.people.filter(p => here(p.id));
    G.npcs = {};
    Object.keys(ALL.npcs).forEach(id => { if (here(id)) G.npcs[id] = ALL.npcs[id]; });
    G.rounds = ALL.rounds.map(r => Object.assign({}, r, { npcs: r.npcs.filter(here) }));
    listeners.forEach(f => f());
    return true;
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
    get key() { return key; },
    isAbsent: id => !!absent[id],
    apply,
    onChange(f) { listeners.push(f); },
    playersOf, targetOf, matesOf, questionFor
  };

  // 跟著主控台同步（要比頁面自己的 SYNC.subscribe 先註冊，畫面重畫時名單才是最新的）
  SYNC.subscribe(p => apply(p.absent));
})();
