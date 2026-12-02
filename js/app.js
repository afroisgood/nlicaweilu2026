/* 誰是我的 NPC — 手機端 */
(function () {
  const G = window.GAME, A = window.ART;
  const KEY = 'npc-banquet-v1';
  const $app = document.getElementById('app');

  document.getElementById('defs').innerHTML = A.defs;
  document.getElementById('deco').innerHTML = [
    A.leaf(A.C.lime, 'deco', 'width:46px;left:-10px;top:120px;transform:rotate(-30deg)'),
    A.burst(A.C.pink, 'deco', 'width:110px;right:-40px;top:60px'),
    A.arc(A.C.red, 'deco', 'width:120px;left:-50px;top:-10px;transform:rotate(30deg)'),
    A.leaf(A.C.green, 'deco', 'width:40px;right:-6px;bottom:160px;transform:rotate(40deg)'),
    A.bird('deco', 'width:120px;right:-30px;bottom:30px;transform:scaleX(-1)', A.C.yellow)
  ].join('');

  // ---------- 狀態 ----------
  const params = new URLSearchParams(location.search);
  if (params.has('reset')) { localStorage.removeItem(KEY); history.replaceState(null, '', location.pathname); }

  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
  S.unlocked = S.unlocked || {};
  S.progress = S.progress || {};
  S.view = S.view || 'home';
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  const team = () => G.teams.find(t => t.id === S.team);
  const P = () => (S.progress[S.team] = S.progress[S.team] || { found: {}, quiz: {} });
  const npc = id => Object.assign({ id }, G.npcs[id]);
  const roundOf = id => G.rounds.find(r => r.npcs.includes(id));
  const curRound = () => {
    const ids = G.rounds.filter(r => S.unlocked[r.id]).map(r => r.id);
    return ids.length ? G.rounds.find(r => r.id === Math.max(...ids)) : null;
  };
  const isNpc = (teamId, round) => round.npcs.includes(teamId);
  const allNpcIds = () => G.rounds.flatMap(r => r.npcs);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let freshDish = null;

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // 這一桌已上的菜
  function tableDishes() {
    const p = P();
    return allNpcIds().map(id => {
      const r = roundOf(id);
      const own = id === S.team && S.unlocked[r.id];
      const found = !!p.found[id];
      const q = G.npcs[id].quiz;
      return {
        npc: npc(id), own,
        hidden: !(found || own),
        star: found && p.quiz[id] === q.answer,
        fresh: freshDish === id
      };
    });
  }

  function elapsedMin(round) {
    const t = S.unlocked[round.id];
    return t ? (Date.now() - t) / 60000 : 0;
  }
  function tiersVisible(round) {
    const m = elapsedMin(round);
    return G.clueUnlockAt.filter(x => m >= x).length;
  }
  function timerText(round) {
    const left = Math.max(0, G.exploreMinutes * 60 - Math.floor(elapsedMin(round) * 60));
    if (!left) return '探索時間到！';
    return `探索倒數 ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  }

  // ---------- 畫面：選隊伍 ----------
  function renderJoin() {
    const units = G.teams.filter(t => !t.squad);
    const squads = G.teams.filter(t => t.squad);
    $app.innerHTML = `
      <div class="wrap">
        <div class="hero">
          <div class="vlabel" style="position:absolute;right:0;top:0">地方實踐大圍爐</div>
          ${A.zigzag('deco', 'width:200px;left:110px;top:160px')}
          ${A.dash(A.C.purple, 'deco', 'width:14px;left:6px;top:20px;transform:rotate(-40deg)')}
          <h1 class="title" style="font-size:58px">誰是<br>我的 NPC</h1>
          <p class="sub"><b>12.4 FRI.</b>　豐田大同戲院．辦桌互動遊戲</p>
        </div>

        <div class="card">
          <span class="tag">怎麼玩</span>
          <ol class="steps">
            <li>先選好你們這一桌。每一隊都有一張<b>辦桌圓桌</b>。</li>
            <li>每一輪，有些團隊會變成 <b>NPC</b> 守在駐點，其他人當<b>玩家</b>。</li>
            <li>玩家看<b>線索</b>找出對的 NPC，聽他們說故事，拿到<b>暗號</b>。</li>
            <li>輸入暗號就<b>上一道菜</b>！答對情報題，還能升級成<b>招牌菜</b>。</li>
          </ol>
        </div>

        <h2 class="title" style="font-size:30px;margin:34px 0 6px">選擇你們這一桌</h2>
        <p class="muted" style="margin:14px 0 12px">一隊用一支手機就可以，同隊的人也可以都選同一桌。</p>
        <div class="team-grid">
          ${units.map(t => `<button class="team-btn" data-team="${t.id}">${esc(t.short)}<small>${esc(t.name)}</small></button>`).join('')}
        </div>
        <p class="muted" style="margin:22px 0 10px">個人報名的夥伴，請找你的「散客桌」：</p>
        <div class="team-grid">
          ${squads.map(t => `<button class="team-btn squad" data-team="${t.id}">${esc(t.short)}<small>${esc(t.roster.join('、'))}</small></button>`).join('')}
        </div>
        ${footer()}
      </div>`;
    $app.querySelectorAll('[data-team]').forEach(b => b.onclick = () => {
      const t = G.teams.find(x => x.id === b.dataset.team);
      if (!confirm(`確定你們是「${t.name}」嗎？`)) return;
      S.team = t.id; S.view = 'home'; save(); render(); scrollTo(0, 0);
    });
  }

  function footer() {
    return `<div class="footer-logos">
      <div><b>指導單位</b>文化部</div>
      <div><b>主辦單位</b>花蓮縣政府、花蓮縣文化局</div>
      <div><b>承辦單位</b>社團法人花蓮縣牛犁社區交流協會</div>
    </div>`;
  }

  // ---------- 畫面：主頁 ----------
  function topbar() {
    return `<div class="topbar">
      <span class="brand">誰是我的 NPC</span>
      <button class="chip" id="switchTeam">${esc(team().short)} ▾</button>
    </div>`;
  }

  function passwordCard(round, first) {
    return `<div class="card ${first ? 'purple' : ''}" id="pwCard">
      ${first
        ? `<span class="tag pink">總鋪師準備中……</span>
           <h2>等主持人開桌</h2>
           <p>主持人宣布開始時，大螢幕會出現<b>${round.name}密碼</b>，輸入後就開桌！</p>`
        : `<span class="tag green">下一輪</span>
           <h3>${round.name}．${round.theme}</h3>
           <p class="muted">主持人宣布${round.name}開始時，再輸入大螢幕上的密碼。</p>`}
      <div class="code-row">
        <input class="code-input" id="pwInput" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="密碼">
        <button class="btn pink" id="pwBtn">開桌</button>
      </div>
      <div class="msg" id="pwMsg"></div>
    </div>`;
  }

  function foundCard(id, label) {
    const n = npc(id), p = P();
    const answered = id in p.quiz;
    const q = n.quiz;
    return `<div class="card" id="found-${id}">
      <span class="tag ${label === '主線目標' ? 'pink' : label === '支線目標' ? 'purple' : 'green'}">${label}．已上菜</span>
      <div class="found-head">
        ${A.plate(n, { star: answered && p.quiz[id] === q.answer })}
        <div>
          <div class="role">${esc(n.role)}</div>
          <div class="dishname">🍽 ${esc(n.dish)}</div>
          <div class="unit">${esc(n.unit)}</div>
        </div>
      </div>
      <h3 style="margin-top:14px">情報任務：當面問問他們</h3>
      <ul class="tasks">${n.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="quiz" data-quiz="${id}">
        <h3>聊完了嗎？情報確認</h3>
        <p style="font-weight:700">${esc(q.q)}</p>
        <div class="opts">
          ${q.options.map((o, i) => {
            let cls = '';
            if (answered) { if (i === q.answer) cls = 'right'; else if (i === p.quiz[id]) cls = 'wrong'; }
            return `<button class="opt ${cls}" data-i="${i}" ${answered ? 'disabled' : ''}>${esc(o)}</button>`;
          }).join('')}
        </div>
        ${answered ? `<p class="msg ${p.quiz[id] === q.answer ? 'ok' : 'err'}">${p.quiz[id] === q.answer ? '答對了！升級成招牌菜 ⭐' : '差一點！這道菜還是很好吃。'}</p>` : ''}
      </div>
      ${intelBlock(n)}
    </div>`;
  }

  function intelBlock(n, open) {
    const I = n.intel;
    const rows = [
      ['他們在做什麼', I.summary], ['今年最得意', I.proud], ['今年最血淚', I.pain],
      ['代表作品', I.works], ['他們的口號', I.motto], ['想對大家說', I.wish],
      ['想合作的對象', I.partner], ['去哪裡認識他們', I.contact]
    ].filter(r => r[1]);
    return `<details class="intel" ${open ? 'open' : ''} style="margin-top:12px">
      <summary style="font-weight:900;cursor:pointer">📜 情報卡（情報大公開時可以念）</summary>
      <dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
    </details>`;
  }

  function clueCard(id, label, round) {
    const n = npc(id), tv = tiersVisible(round);
    return `<div class="card">
      <span class="tag ${label === '主線目標' ? 'pink' : 'purple'}">${label}</span>
      <h2>？？？是哪一位 NPC？</h2>
      <p class="muted">照著線索，在場內找出對的 NPC 駐點，聊完後跟他們要暗號。</p>
      <ul class="clues" data-clues="${id}">
        ${n.clues.map((c, i) => i < tv
          ? `<li class="${i === tv - 1 && i > 0 ? 'new' : ''}"><span class="n">${i + 1}</span>${esc(c)}</li>`
          : `<li class="locked"><span class="n">${i + 1}</span>第 ${G.clueUnlockAt[i]} 分鐘上菜……</li>`).join('')}
      </ul>
    </div>`;
  }

  function codeCard() {
    return `<div class="card" id="codeCard" style="background:var(--lime)">
      <h2 style="color:var(--black)">輸入 NPC 給的暗號</h2>
      <p style="font-size:14px">找到其他 NPC 也可以輸入他們的暗號，多<b>加一道菜</b>！</p>
      <div class="code-row">
        <input class="code-input" id="codeInput" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="••••">
        <button class="btn" id="codeBtn">上菜！</button>
      </div>
      <div class="msg" id="codeMsg"></div>
    </div>`;
  }

  function playerPanel(round) {
    const p = P();
    const [main, side] = round.targets[S.team] || [];
    const out = [];
    out.push(p.found[main] ? foundCard(main, '主線目標') : clueCard(main, '主線目標', round));
    out.push(codeCard());
    if (side) {
      if (!p.found[main] && !p.found[side]) {
        out.push(`<div class="card" style="opacity:.75"><span class="tag purple">支線目標</span><h3>🔒 找到主線目標後解鎖</h3><p class="muted">先上完第一道菜，總鋪師才會給你下一道的線索。</p></div>`);
      } else {
        out.push(p.found[side] ? foundCard(side, '支線目標') : clueCard(side, '支線目標', round));
      }
    }
    round.npcs.filter(id => id !== main && id !== side && p.found[id]).forEach(id => out.push(foundCard(id, '加菜')));
    return out.join('');
  }

  function npcPanel(round) {
    const n = npc(S.team);
    return `
      <div class="card green npc-hero">
        <span class="tag pink">這一輪，你們是 NPC！</span>
        <div>${A.plate(n)}</div>
        <div class="role">${esc(n.role)}</div>
        <p>你們這道菜：<b>${esc(n.dish)}</b>（${esc(n.dishNote)}）</p>
        <p><span class="tag" style="font-size:16px">請到 ${esc(n.station)} 就位</span></p>
      </div>
      <div class="card">
        <h2>你們的暗號</h2>
        <div class="big-code">${esc(n.code)}</div>
        <p>玩家找到你們、聊完天之後，就把這組暗號告訴他們。<br><b>找錯人的玩家也可以聊！</b>聊完一樣可以給暗號，讓他們加菜。</p>
      </div>
      <div class="card">
        <h2>玩家拿到的線索</h2>
        <ul class="clues">${n.clues.map((c, i) => `<li><span class="n">${i + 1}</span>${esc(c)}</li>`).join('')}</ul>
      </div>
      <div class="card">
        <h2>玩家會問你們</h2>
        <ul class="tasks">${n.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="muted">玩家聊完要回答這題：「${esc(n.quiz.q)}」——記得讓他們聽到答案喔！</p>
      </div>
      <div class="card">
        <h2>你們的小抄</h2>
        <p class="muted">整理自報名表，可以照著分享，也歡迎說更多！</p>
        ${intelBlock(n, true)}
      </div>`;
  }

  function renderHome() {
    const round = curRound();
    const parts = [topbar(), '<div class="wrap">'];
    if (!round) {
      parts.push(`<div class="hero" style="min-height:180px">
        <h1 class="title" style="font-size:44px;margin-top:20px">${esc(team().short)}<br>入席！</h1>
      </div>`);
      parts.push(passwordCard(G.rounds[0], true));
    } else {
      const npcMode = isNpc(S.team, round);
      parts.push(`<div class="hero" style="min-height:120px;padding-top:10px">
        <div class="vlabel" style="position:absolute;right:0;top:6px">${round.name}</div>
        <h1 class="title" style="font-size:52px;margin-top:30px">${round.theme}！</h1>
        <p class="sub" style="margin-top:22px">${npcMode ? '<b>NPC 陣營</b>' : '<b>玩家陣營</b>'}　<span class="timer-pill" id="timer">${timerText(round)}</span></p>
      </div>`);
      parts.push(npcMode ? npcPanel(round) : playerPanel(round));
      const next = G.rounds.find(r => r.id === round.id + 1);
      if (next) parts.push(passwordCard(next, false));
    }

    // 我們這桌
    const dishes = tableDishes();
    const served = dishes.filter(d => !d.hidden).length;
    const stars = dishes.filter(d => d.star).length;
    parts.push(`<h2 class="title" style="font-size:30px;margin:40px 0 0">我們這桌</h2>
      ${A.table(dishes, { size: Math.min(380, innerWidth - 24), center: `${esc(team().short)}<br><small style="font-size:.7em;color:var(--black)">${served}/${dishes.length} 道</small>` })}
      <p class="count-line">已上 <b>${served}</b> 道菜${stars ? `，其中 <b>${stars}</b> 道招牌菜 ⭐` : ''}</p>
      <div class="center" style="margin-top:14px"><button class="btn pink" id="toMenu">📜 看菜單．打包菜尾</button></div>
      ${footer()}
      <div class="center" style="margin-top:20px"><button class="linkish" id="resetLink">清除這支手機的紀錄</button></div>
    </div>`);
    $app.innerHTML = parts.join('');
    bindHome();
    freshDish = null;
  }

  function bindHome() {
    const sw = document.getElementById('switchTeam');
    if (sw) sw.onclick = () => {
      if (confirm('要換成別的隊伍嗎？（這一隊的紀錄會保留在這支手機）')) { S.team = null; save(); render(); }
    };
    document.getElementById('toMenu').onclick = () => { S.view = 'menu'; save(); render(); scrollTo(0, 0); };
    document.getElementById('resetLink').onclick = () => {
      if (confirm('確定清除所有紀錄？（測試用，活動中請勿按）')) { localStorage.removeItem(KEY); location.reload(); }
    };

    const pwBtn = document.getElementById('pwBtn');
    if (pwBtn) {
      const go = () => {
        const v = document.getElementById('pwInput').value.trim();
        const r = G.rounds.find(x => x.password === v);
        const msg = document.getElementById('pwMsg');
        const cur = curRound();
        const expect = cur ? G.rounds.find(x => x.id === cur.id + 1) : G.rounds[0];
        if (!r || r.id !== expect.id) {
          msg.className = 'msg err'; msg.textContent = '密碼不對喔，看一下大螢幕！';
          document.getElementById('pwCard').classList.remove('shake'); void document.getElementById('pwCard').offsetWidth;
          document.getElementById('pwCard').classList.add('shake');
          return;
        }
        S.unlocked[r.id] = Date.now();
        if (isNpc(S.team, r)) freshDish = S.team;
        save(); render(); scrollTo(0, 0);
        toast(`${r.name}．${r.theme}！`);
      };
      pwBtn.onclick = go;
      document.getElementById('pwInput').onkeydown = e => { if (e.key === 'Enter') go(); };
    }

    const codeBtn = document.getElementById('codeBtn');
    if (codeBtn) {
      const go = () => submitCode(document.getElementById('codeInput').value.replace(/\D/g, ''));
      codeBtn.onclick = go;
      document.getElementById('codeInput').onkeydown = e => { if (e.key === 'Enter') go(); };
    }

    document.querySelectorAll('[data-quiz]').forEach(box => {
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const id = box.dataset.quiz;
        P().quiz[id] = +b.dataset.i; save();
        const ok = +b.dataset.i === G.npcs[id].quiz.answer;
        toast(ok ? `招牌菜！${G.npcs[id].dish} ⭐` : '答錯了，沒關係，菜還是在桌上！');
        const y = scrollY; render(); scrollTo(0, y);
      });
    });
  }

  function submitCode(code) {
    const msg = document.getElementById('codeMsg');
    const card = document.getElementById('codeCard');
    const fail = text => {
      msg.className = 'msg err'; msg.textContent = text;
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    };
    const id = Object.keys(G.npcs).find(k => G.npcs[k].code === code);
    const round = curRound();
    if (!id) return fail('暗號不對，再跟 NPC 確認一次！');
    if (id === S.team) return fail('這是你們自己的暗號啦 😆');
    const r = roundOf(id);
    if (r.id > round.id) return fail('這位 NPC 還沒上班喔，下一輪再來找他！');
    if (P().found[id]) return fail(`「${G.npcs[id].dish}」已經上過桌了！`);
    if (r.id < round.id) return fail('這位 NPC 已經下班了，下一位！');
    P().found[id] = { round: r.id, t: Date.now() };
    save();
    freshDish = id;
    toast(`上菜！${G.npcs[id].dish} 🍽`);
    render();
    const el = document.getElementById('found-' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- 畫面：菜單／菜尾 ----------
  function renderMenu() {
    const dishes = tableDishes();
    const p = P();
    $app.innerHTML = `${topbar()}
      <div class="wrap">
        <button class="btn ghost small" id="back" style="margin-top:6px">← 回到這一桌</button>
        <h1 class="title" style="font-size:44px;margin:40px 0 20px">打包菜尾</h1>
        <p style="font-weight:700;line-height:1.7">辦桌吃完，要記得把菜尾帶回家。<br>這是今晚認識的團隊，<b>截圖存起來</b>，明年一起找隊友！</p>
        <div class="menu-paper">
          <h2>${esc(team().short)}．今晚菜單</h2>
          ${dishes.map(d => {
            const n = d.npc;
            if (d.hidden) return `<div class="menu-item locked">${A.plate(n, { hidden: true })}
              <div><div class="name">？？？</div><div class="meta">這道菜還沒上桌——現場直接去認識他們吧！</div></div></div>`;
            return `<div class="menu-item">${A.plate(n, { star: d.star })}
              <div><div class="name">${esc(n.dish)}${d.own ? '（你們的手路菜）' : ''}</div>
              <div class="meta"><b>${esc(n.role)}</b>｜${esc(n.unit)}<br>
              ${esc(n.intro)}<br>
              📍 ${esc(n.intel.contact)}<br>
              🤝 想合作：${esc(n.intel.partner)}</div></div></div>`;
          }).join('')}
        </div>
        <p class="count-line" style="margin-top:24px">共上 <b>${dishes.filter(d => !d.hidden).length}</b> / ${dishes.length} 道菜．招牌菜 <b>${dishes.filter(d => d.star).length}</b> 道</p>
        <h2 class="title" style="font-size:34px;margin:40px 0 10px;text-align:center;transform:rotate(-3deg)">今年辛苦了，乾杯！</h2>
        ${footer()}
      </div>`;
    document.getElementById('back').onclick = () => { S.view = 'home'; save(); render(); scrollTo(0, 0); };
    const sw = document.getElementById('switchTeam');
    if (sw) sw.onclick = () => { if (confirm('要換成別的隊伍嗎？')) { S.team = null; save(); render(); } };
    void p;
  }

  function render() {
    if (!S.team || !team()) return renderJoin();
    if (S.view === 'menu') return renderMenu();
    renderHome();
  }

  // 每秒更新倒數；線索解鎖時重繪
  let lastTier = -1;
  setInterval(() => {
    if (!S.team || S.view !== 'home') return;
    const round = curRound();
    if (!round) return;
    const el = document.getElementById('timer');
    if (el) el.textContent = timerText(round);
    const tv = tiersVisible(round);
    if (lastTier !== -1 && tv !== lastTier && !isNpc(S.team, round)) {
      const active = document.activeElement && document.activeElement.id;
      const val = active && document.getElementById(active) ? document.getElementById(active).value : null;
      const y = scrollY; render(); scrollTo(0, y);
      if (active && document.getElementById(active)) { document.getElementById(active).value = val; }
      toast(`第 ${tv} 個線索上菜了！`);
    }
    lastTier = tv;
  }, 1000);

  render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
