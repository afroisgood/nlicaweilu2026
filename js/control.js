/* 誰是我的 NPC — 主控台：遙控大螢幕換頁、揭曉、倒數計時，並讓手機切換輪次 */
(function () {
  const G = window.GAME, A = window.ART;
  document.getElementById('defs').innerHTML = A.defs;
  let slides = window.buildSlides();
  const $app = document.getElementById('app');
  const PINKEY = 'banquet-control-pin';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FULL = G.exploreMinutes * 60000;
  const VERSION = '20261204e';   // 要和 sync.js 的版本一致，不一致代表瀏覽器混用了新舊檔案

  let pin = localStorage.getItem(PINKEY) || '';
  let attendOpen = !SYNC.pub.round;   // 遊戲還沒開始時預設展開出席狀況
  let pub = SYNC.pub, status = SYNC.status, busy = false, lastErr = '';

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2000);
  }

  async function send(mut) {
    if (SYNC.mode === 'firebase' && !pin) { lastErr = '請先輸入主控 PIN'; render(); return; }
    if (busy) return;
    // 還沒讀到目前狀態就送出，會用到錯的頁碼：先直接讀一次
    if (!SYNC.ready && !(await SYNC.refresh())) { lastErr = '還連不上資料庫，請確認網路後再按一次'; render(); return; }
    const next = JSON.parse(JSON.stringify(pub));
    next.timer = Object.assign({ running: false, remainingMs: 0 }, next.timer);
    next.timer.remainingMs = SYNC.remainingMs(pub.timer); // 先把計時器換算成現在的剩餘時間
    const label = (slides[pub.slide] || {}).label;
    mut(next);
    // 出席狀況改變會增減投影片（缺席 NPC 的情報大公開頁），讓大螢幕停在同一張
    if (ATTEND.apply(next.absent, next.npcRound) && next.slide === pub.slide) {
      const j = slides.findIndex(x => x.label === label);
      if (j >= 0) next.slide = j;
    }
    next.slide = Math.max(0, Math.min(slides.length - 1, next.slide | 0));
    next.round = slides[next.slide].round;
    busy = true;
    try { await SYNC.publish(next, pin); lastErr = ''; }
    catch (e) { lastErr = e.message; toast('⚠ ' + e.message); ATTEND.apply(pub.absent, pub.npcRound); }
    busy = false; render();
  }

  const go = i => send(s => {
    s.slide = i; s.reveal = false;
    // 進入探索計時頁時，若計時器沒在跑，自動準備好 12:00
    if (slides[i] && slides[i].kind === 'timer' && !s.timer.running && slides[s.slide] !== slides[pub.slide]) s.timer.remainingMs = FULL;
  });

  const act = {
    prev: () => go(pub.slide - 1),
    next: () => go(pub.slide + 1),
    reveal: () => send(s => { s.reveal = !pub.reveal; }),
    start: () => send(s => { if (!s.timer.remainingMs) s.timer.remainingMs = FULL; s.timer.running = true; }),
    pause: () => send(s => { s.timer.running = false; }),
    plus: () => send(s => { s.timer.remainingMs += 60000; }),
    minus: () => send(s => { s.timer.remainingMs = Math.max(0, s.timer.remainingMs - 60000); }),
    reset: () => send(s => { s.timer.running = false; s.timer.remainingMs = FULL; })
  };

  // 切換出席／缺席：所有手機的任務會依出席名單重新分配
  function toggleAbsent(id) {
    const all = [...ATTEND.all.units, ...ATTEND.all.people];
    const who = all.find(x => x.id === id);
    if (!who) return;
    const nowAbsent = ATTEND.isAbsent(id);
    if (pub.round && !confirm(`遊戲已經開始了。\n把「${who.name}」改成${nowAbsent ? '出席' : '缺席'}，所有玩家的任務會重新分配，部分玩家要找的 NPC 會改變。\n\n確定要改嗎？`)) return;
    send(s => {
      s.absent = Object.assign({}, s.absent);
      if (nowAbsent) delete s.absent[id]; else s.absent[id] = true;
    });
  }

  // 把單位換到另一輪當 NPC（換回原本那一輪就清掉紀錄）
  const gameOnConfirm = what => !pub.round || confirm(`遊戲已經開始了。\n${what}，所有玩家的任務會重新分配，部分玩家要找的 NPC 會改變。\n\n確定要改嗎？`);
  function moveRound(id, rid) {
    if (ATTEND.roundOf(id) === rid) return;
    const r = G.rounds.find(x => x.id === rid);
    if (!gameOnConfirm(`把「${ATTEND.all.npcs[id].role}」換到${r.name}當 NPC`)) return;
    send(s => {
      s.npcRound = Object.assign({}, s.npcRound);
      if (ATTEND.homeRound(id) === rid) delete s.npcRound[id]; else s.npcRound[id] = rid;
    });
  }
  function autoBalance() {
    if (!gameOnConfirm('自動平衡各輪 NPC')) return;
    const before = ATTEND.key;
    send(s => { s.npcRound = ATTEND.balance(s.absent, s.npcRound); })
      .then(() => toast(ATTEND.key === before ? '已經平衡了' : '已自動平衡 ✓'));
  }
  function resetMoves() {
    if (!gameOnConfirm('把所有單位換回原本的輪次')) return;
    send(s => { s.npcRound = {}; });
  }

  // 各輪 NPC：每個出席的 NPC 單位可以切換在哪一輪
  function roundsPanel() {
    const A_ = ATTEND.all;
    const counts = G.rounds.map(r => r.npcs.length);
    const uneven = Math.max(...counts) - Math.min(...counts) > 1;
    const ids = A_.rounds.flatMap(r => r.npcs).filter(id => !ATTEND.isAbsent(id));
    const clashes = ATTEND.stationClashes();
    const movedAny = Object.keys(ATTEND.moved).length > 0;
    return `<div class="grp">各輪 NPC（點輪次可以換輪，駐點照紙本不變）</div>
      <p class="note" style="margin:0 0 6px">${G.rounds.map(r => `${r.name} <b style="color:var(--yellow)">${r.npcs.length}</b> 位`).join('｜')}</p>
      ${uneven ? `<div class="err" style="margin:0 0 6px">⚠ 各輪 NPC 數量差距較大，建議按「自動平衡」。</div>` : ''}
      ${clashes.map(c => `<div class="err" style="margin:0 0 6px">⚠ ${c.round.name}的${esc(c.station)}有 ${c.ids.length} 位 NPC（${c.ids.map(id => esc(G.npcs[id].role)).join('、')}），請安排他們在駐點附近分開站。</div>`).join('')}
      <div class="mvlist">${ids.map(id => {
        const n = A_.npcs[id], cur = ATTEND.roundOf(id), mv = cur !== ATTEND.homeRound(id);
        return `<div class="mvrow"><span class="mvname"><b>${esc(n.role)}</b><small>${esc(A_.units.find(u => u.id === id).short)}．${esc(n.station)}${mv ? '．<em>已換輪</em>' : ''}</small></span>
          <span class="seg">${A_.rounds.map(r => `<button data-move="${id}" data-r="${r.id}" class="${r.id === cur ? 'on' : ''}" ${busy ? 'disabled' : ''}>${r.name}</button>`).join('')}</span></div>`;
      }).join('')}</div>
      <div class="row" style="margin-top:8px">
        <button class="cbtn ${uneven ? 'pink' : 'ghost'}" data-a="balance" ${busy ? 'disabled' : ''} style="font-size:16px;padding:12px 8px">⚖ 自動平衡</button>
        ${movedAny ? `<button class="cbtn ghost" data-a="unmove" ${busy ? 'disabled' : ''} style="font-size:16px;padding:12px 8px">↺ 全部換回原本輪次</button>` : ''}
      </div>`;
  }

  // 出席狀況面板
  function attendPanel() {
    const A_ = ATTEND.all;
    const roleOf = id => {
      const r = G.rounds.find(x => x.id === ATTEND.roundOf(id));
      return r ? `${r.name} NPC．${A_.npcs[id].role}` : '玩家';
    };
    const chip = (id, name, sub) => {
      const off = ATTEND.isAbsent(id);
      return `<button class="att ${off ? 'off' : ''}" data-absent="${id}" ${busy ? 'disabled' : ''}>
        <b>${off ? '✕' : '✓'} ${esc(name)}</b><small>${off ? '缺席' : esc(sub)}</small></button>`;
    };
    const units = G.units.length, people = G.people.length;
    const summary = G.rounds.map(r => {
      if (!r.npcs.length) return `<div class="err" style="margin:4px 0">⚠ ${r.name}沒有出席的 NPC，玩家這一輪沒有人可以找！</div>`;
      const players = ATTEND.playersOf(r).length;
      return `<p class="note" style="margin:4px 0"><b style="color:var(--cream)">${r.name}</b>（玩家 ${players} 組）：${r.npcs.map(id => {
        const n = ATTEND.matesOf(id).length, many = n > G.npcs[id].questions.length;
        return `${esc(G.npcs[id].role)} <b style="color:${many ? '#ff8a8a' : 'var(--yellow)'}">${n}</b>`;
      }).join('｜')}</p>`;
    }).join('');
    return `<details class="panel" id="attendPanel" ${attendOpen ? 'open' : ''}>
      <summary><h2 style="display:inline">出席狀況</h2>
        <span class="note">　單位 ${units}/${A_.units.length}．旅人 ${people}/${A_.people.length}${Object.keys(ATTEND.absent).length ? '．<b style="color:var(--pink)">有人缺席</b>' : ''}</span></summary>
      <p class="note" style="margin-top:8px">點一下切換出席／缺席，請在<b>遊戲開始前</b>確認。缺席的單位和旅人會從手機、大螢幕上隱藏（不能登入），玩家要找的 NPC 會依出席名單立即重新分配。</p>
      <div class="grp">單位</div>
      <div class="attlist">${A_.units.map(u => chip(u.id, u.short, roleOf(u.id))).join('')}</div>
      ${roundsPanel()}
      <div class="grp">旅人（個人）</div>
      <div class="attlist">${A_.people.map(p => chip(p.id, p.name, '玩家')).join('')}</div>
      <div class="grp">任務分配（每位 NPC 會有幾組玩家來找）</div>
      ${summary}
      <p class="note">紅色數字代表玩家人數多過題目數，有些玩家會拿到相同的題目。</p>
    </details>`;
  }

  function render() {
    const cur = slides[pub.slide] || slides[0];
    const ms = SYNC.remainingMs(pub.timer);
    const running = pub.timer && pub.timer.running;
    const roundName = pub.round ? (G.rounds.find(r => r.id === pub.round) || {}).name : '尚未開始';
    let lastGroup = null;

    $app.innerHTML = `<div class="cwrap">
      <div class="chead">
        <h1>誰是我的 NPC｜主控台</h1>
        <span class="conn" data-s="${status}"><i></i>${{ online: '已連線', offline: '連線中斷', local: '本機測試模式', connecting: '連線中…', denied: '無權限' }[status] || status}${status === 'offline' || status === 'connecting' ? ` <button class="cbtn ghost" data-a="reconnect" style="flex:none;padding:4px 10px;font-size:13px;margin-left:6px">重新連線</button>` : ''}</span>
      </div>

      ${SYNC.mode === 'firebase' ? `
      <div class="panel" ${pin ? 'style="padding:10px 14px"' : ''}>
        ${pin
          ? `<div class="row" style="align-items:center"><span class="note" style="flex:1">主控 PIN 已設定 ✓</span><button class="cbtn ghost" style="flex:none;padding:8px 14px;font-size:14px" data-a="clearPin">變更</button></div>`
          : `<h2>主控 PIN</h2><div class="pin-row"><input id="pin" type="password" inputmode="numeric" placeholder="輸入主控 PIN"><button class="cbtn pink" style="flex:none;padding:10px 18px" data-a="savePin">確定</button></div>
             <p class="note">PIN 就是 Firebase 安全規則裡設定的那組數字。</p>`}
      </div>` : `
      <div class="panel"><p class="note" style="margin:0">⚠ 尚未設定 Firebase：目前只能遙控<b>同一台電腦、同一個瀏覽器</b>裡開啟的大螢幕（測試用）。設定方式見 README。</p></div>`}
      ${SYNC.version !== VERSION ? `<div class="err">⚠ 網頁檔案版本不一致（瀏覽器暫存了舊檔案），請關掉分頁重新打開，或強制重新整理後再操作。</div>` : ''}
      ${lastErr ? `<div class="err">⚠ ${esc(lastErr)}</div>` : ''}

      ${attendPanel()}

      <div class="panel">
        <div class="preview"><div class="pstage" id="pstage"><div class="slide">${cur.html()}</div></div></div>
        <p class="now-label">${pub.slide + 1}/${slides.length}．${esc(cur.label)}</p>
        <p class="now-sub">手機目前在：<b>${esc(roundName)}</b>${cur.kind === 'reveal' ? `｜答案${pub.reveal ? '<b>已揭曉</b>' : '未揭曉'}` : ''}</p>
        <div class="row" style="margin-top:10px">
          <button class="cbtn big ghost" data-a="prev" ${pub.slide <= 0 || busy ? 'disabled' : ''}>◀ 上一頁</button>
          <button class="cbtn big purple" data-a="next" ${pub.slide >= slides.length - 1 || busy ? 'disabled' : ''}>下一頁 ▶</button>
        </div>
        ${cur.kind === 'reveal' ? `<div class="row" style="margin-top:10px"><button class="cbtn big pink" data-a="reveal" ${busy ? 'disabled' : ''}>${pub.reveal ? '隱藏答案' : '🎉 揭曉答案'}</button></div>` : ''}
      </div>

      <div class="panel">
        <h2>探索倒數</h2>
        <div class="cclock ${running ? 'run' : ''} ${running && ms <= 0 ? 'done' : ''}" id="cclock">${SYNC.fmt(ms)}</div>
        <div class="row" style="margin-top:10px">
          ${running
            ? `<button class="cbtn big" data-a="pause" ${busy ? 'disabled' : ''}>⏸ 暫停</button>`
            : `<button class="cbtn big green" data-a="start" ${busy ? 'disabled' : ''}>▶ 開始</button>`}
        </div>
        <div class="row" style="margin-top:10px">
          <button class="cbtn ghost" data-a="minus" ${busy ? 'disabled' : ''}>−1 分</button>
          <button class="cbtn ghost" data-a="plus" ${busy ? 'disabled' : ''}>＋1 分</button>
          <button class="cbtn ghost" data-a="reset" ${busy ? 'disabled' : ''}>重設 ${G.exploreMinutes}:00</button>
        </div>
        <p class="note">倒數會同時顯示在大螢幕和大家的手機上。</p>
      </div>

      <div class="panel">
        <h2>全場大桌</h2>
        <p class="note" id="foundSummary" style="font-size:15px;color:var(--cream)"></p>
        <div class="row"><button class="cbtn pink" data-a="resetAll" ${busy ? 'disabled' : ''}>${busy === 'reset' ? '重置中…' : '🔄 全部重置（測試用）'}</button></div>
        <p class="note">會收回全場大桌上的菜、清除所有手機的任務進度與筆記、大螢幕回到封面、倒數歸零。大家的登入狀態和出席狀況會保留。</p>
      </div>

      <div class="panel">
        <h2>全部頁面（點一下直接跳過去）</h2>
        <div class="slist">
          ${slides.map((s, i) => {
            const grp = s.round ? (G.rounds.find(r => r.id === s.round) || { name: '結尾' }).name : '開場';
            const head = grp !== lastGroup ? `<div class="grp">${grp}</div>` : '';
            lastGroup = grp;
            return `${head}<button data-go="${i}" class="${i === pub.slide ? 'on' : ''}">${i + 1}. ${esc(s.label)}</button>`;
          }).join('')}
        </div>
      </div>
      <p class="note">網站版本：${VERSION}</p>
      <p class="note">大螢幕網址：<a href="screen.html" target="_blank">screen.html</a>（在投影電腦上開啟並按「全螢幕」）</p>
    </div>

    <div class="cdock">
      <div class="cdock-label"><b>${pub.slide + 1}/${slides.length}</b>．${esc(cur.label)}${cur.kind === 'reveal' ? `｜${pub.reveal ? '已揭曉' : '未揭曉'}` : ''}</div>
      <div class="cdock-row">
        <button class="cbtn ghost" data-a="prev" ${pub.slide <= 0 || busy ? 'disabled' : ''}>◀</button>
        ${cur.kind === 'reveal'
          ? `<button class="cbtn pink" data-a="reveal" ${busy ? 'disabled' : ''}>${pub.reveal ? '隱藏' : '🎉 揭曉'}</button>`
          : running
            ? `<button class="cbtn" data-a="pause" ${busy ? 'disabled' : ''}>⏸ <span id="dockClock">${SYNC.fmt(ms)}</span></button>`
            : `<button class="cbtn green" data-a="start" ${busy ? 'disabled' : ''}>▶ <span id="dockClock">${SYNC.fmt(ms)}</span></button>`}
        <button class="cbtn purple wide" data-a="next" ${pub.slide >= slides.length - 1 || busy ? 'disabled' : ''}>下一頁 ▶</button>
      </div>
    </div>`;

    const ps = document.getElementById('pstage');
    const fit = () => { ps.style.transform = `scale(${ps.parentElement.clientWidth / 1600})`; };
    fit();
    ps.querySelectorAll('.reveal-target').forEach(el => el.classList.toggle('hide', !pub.reveal));
    showFound();

    $app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'savePin') { pin = document.getElementById('pin').value.trim(); localStorage.setItem(PINKEY, pin); lastErr = ''; render(); return; }
      if (a === 'clearPin') { pin = ''; localStorage.removeItem(PINKEY); render(); return; }
      if (a === 'resetAll') { resetAll(); return; }
      if (a === 'balance') { autoBalance(); return; }
      if (a === 'unmove') { resetMoves(); return; }
      if (a === 'reconnect') { toast('重新連線中…'); SYNC.reconnect().then(ok => toast(ok ? '已連線 ✓' : '還連不上，請確認網路')); return; }
      act[a]();
    });
    $app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
    $app.querySelectorAll('[data-absent]').forEach(b => b.onclick = () => toggleAbsent(b.dataset.absent));
    $app.querySelectorAll('[data-move]').forEach(b => b.onclick = () => moveRound(b.dataset.move, +b.dataset.r));
    const ap = document.getElementById('attendPanel');
    if (ap) ap.ontoggle = () => { attendOpen = ap.open; };
  }

  addEventListener('resize', () => {
    const ps = document.getElementById('pstage');
    if (ps) ps.style.transform = `scale(${ps.parentElement.clientWidth / 1600})`;
  });

  setInterval(() => {
    const el = document.getElementById('cclock');
    if (el) {
      const ms = SYNC.remainingMs(pub.timer);
      el.textContent = SYNC.fmt(ms);
      el.classList.toggle('done', pub.timer && pub.timer.running && ms <= 0);
    }
    const dc = document.getElementById('dockClock');
    if (dc) dc.textContent = SYNC.fmt(SYNC.remainingMs(pub.timer));
    const started = pub.timer && (pub.timer.running || pub.timer.remainingMs > 0);
    document.querySelectorAll('#pstage [data-clock]').forEach(c => {
      const ms = SYNC.remainingMs(pub.timer);
      c.textContent = !started ? '--:--' : ms <= 0 ? '時間到！' : SYNC.fmt(ms);
    });
  }, 250);

  // 全部重置：先通知所有手機清掉進度，再收回全場大桌（分兩次，避免還沒收到通知的手機把舊紀錄補送回來）
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function resetAll() {
    if (SYNC.mode === 'firebase' && !pin) { lastErr = '請先輸入主控 PIN'; render(); return; }
    if (!confirm('確定全部重置？\n\n・收回全場大桌上的菜\n・清除所有手機的任務進度與筆記\n・大螢幕回到封面、倒數歸零\n\n大家的登入狀態和出席狀況會保留。')) return;
    busy = 'reset'; render();
    let step = '通知手機重置';
    try {
      if (typeof SYNC.clearFound !== 'function') throw new Error('網頁檔案版本不一致，請關掉主控台分頁重新打開');
      await SYNC.publish({ slide: 0, reveal: false, round: 0, timer: { running: false, remainingMs: 0 }, resetAt: Date.now(), absent: pub.absent || {}, npcRound: pub.npcRound || {} }, pin);   // 出席狀況、換輪保留
      step = '收回全場大桌';
      await sleep(2500); await SYNC.clearFound(pin);
      await sleep(4000); await SYNC.clearFound(pin);
      lastErr = ''; toast('已全部重置 ✓');
    } catch (e) { lastErr = `重置失敗（${step}）：${e.message}`; toast('⚠ 重置失敗'); }
    busy = false; render();
  }

  let found = {};
  function showFound() {
    const ps = document.getElementById('pstage');
    if (ps) window.renderBigTables(ps, found);
    const el = document.getElementById('foundSummary');
    if (!el) return;
    const counts = SYNC.foundCounts(found);
    const ids = G.rounds.flatMap(r => r.npcs);
    el.innerHTML = ids.map(id => `${esc(G.npcs[id].role)} <b>${counts[id] || 0}</b> 人`).join('｜') +
      `<br>全場已上 <b>${ids.filter(id => counts[id]).length} / ${ids.length}</b> 道菜．${Object.keys(found).length} 組人上過菜`;
  }
  SYNC.subscribeFound(f => { found = f; showFound(); });

  // 出席狀況改變（自己或另一台主控台改的）：重新產生投影片清單
  ATTEND.onChange(() => { slides = window.buildSlides(); if (!busy) render(); });

  SYNC.subscribe((p, s) => {
    const changed = p !== pub || s !== status;
    pub = p; status = s;
    if (changed) render();
  });
  render();
})();
