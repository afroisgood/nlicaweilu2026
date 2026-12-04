/* 誰是我的 NPC — 手機端
 * 用紙本密碼登入：單位 → 依輪次當 NPC 或玩家；個人（旅人）→ 兩輪都是玩家
 */
(function () {
  const G = window.GAME, A = window.ART;
  const KEY = 'npc-banquet-v2';
  const $app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
  if (params.has('reset')) localStorage.removeItem(KEY);
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
  S.progress = S.progress || {};
  S.view = S.view || 'home';
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  // 用完整名單找人；主控台標記缺席的人會帶 absent: true
  function findLogin(code) {
    code = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    const u = ATTEND.all.units.find(x => x.login === code);
    if (u) return { type: 'unit', id: u.id, name: u.name, short: u.short, login: code, absent: ATTEND.isAbsent(u.id) };
    const p = ATTEND.all.people.find(x => x.login === code);
    if (p) return { type: 'person', id: p.id, name: '旅人 ' + p.name, short: p.name, login: code, absent: ATTEND.isAbsent(p.id) };
    if (G.demo && code === G.demo.login) return { type: 'demo', id: 'demo', name: '示範旅人', short: '示範旅人', login: code };
    return null;
  }

  // 網址帶 ?k=密碼（紙條上的 QR Code）就直接登入
  if (params.has('k')) {
    const who = findLogin(params.get('k'));
    if (who) { S.login = who.login; S.view = 'home'; }
  }
  if (params.has('k') || params.has('reset')) history.replaceState(null, '', location.pathname);
  save();

  const me = () => findLogin(S.login);
  const P = () => { const p = (S.progress[S.login] = S.progress[S.login] || { found: {} }); p.notes = p.notes || {}; return p; };
  const npc = id => Object.assign({ id }, G.npcs[id] || (id === 'demo' && G.demo ? G.demo.npc : {}));
  // 示範模式：自成一輪，只有「示範總鋪師」一位 NPC，不寫入全場大桌
  const DEMO_ROUND = { id: 99, name: '示範', theme: '試玩', npcs: ['demo'] };
  const isDemo = () => !!(S.login && me() && me().type === 'demo');
  const allNpcIds = () => G.rounds.flatMap(r => r.npcs);
  const isNpcIn = round => me().type === 'unit' && round.npcs.includes(me().id);
  const roundById = id => G.rounds.find(r => r.id === id);

  // 任務分配依出席名單計算（js/attend.js）
  function targetOf(login, round) {
    if (round.id === DEMO_ROUND.id) return 'demo';
    return ATTEND.targetOf(login, round);
  }
  const matesOf = id => ATTEND.matesOf(id);
  function questionFor(id, login = S.login) {
    if (id === 'demo') return G.demo.npc.questions[0];
    return ATTEND.questionFor(id, login);
  }

  let pub = SYNC.pub, syncStatus = SYNC.status, lastRound = null;
  let foundAll = {};
  const reporting = {};
  let freshDish = null;

  function activeRound() {
    if (isDemo()) return DEMO_ROUND;
    return roundById(S.tab) || roundById(pub.round) || G.rounds[0];
  }

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function tableDishes() {
    const p = P(), m = me();
    return allNpcIds().map(id => {
      const own = m.type === 'unit' && m.id === id;
      const found = !!p.found[id];
      return {
        npc: npc(id), own,
        hidden: !(found || own),
        fresh: freshDish === id
      };
    });
  }

  function timerHtml() {
    const t = pub.timer;
    if (!t || (!t.running && !t.remainingMs)) return '';
    const ms = SYNC.remainingMs(t);
    return `<span class="timer-pill" id="timer">${ms <= 0 ? '探索時間到！' : '探索倒數 ' + SYNC.fmt(ms)}</span>`;
  }

  function footer() {
    return `<div class="footer-logos">
      <div><b>指導單位</b>文化部</div>
      <div><b>主辦單位</b>花蓮縣政府、花蓮縣文化局</div>
      <div><b>承辦單位</b>社團法人花蓮縣牛犁社區交流協會</div>
    </div>`;
  }

  // ---------- 登入 ----------
  function renderLogin() {
    $app.innerHTML = `
      <div class="wrap">
        <div class="hero">
          <div class="vlabel big" style="position:absolute;right:0;top:0">地方實踐大圍爐</div>
          ${A.zigzag('deco', 'width:200px;left:110px;top:160px')}
          ${A.dash(A.C.purple, 'deco', 'width:14px;left:6px;top:20px;transform:rotate(-40deg)')}
          <h1 class="title" style="font-size:min(58px,14vw)">誰是<br>我的 NPC</h1>
        </div>

        <div class="card purple" id="loginCard">
          <span class="tag pink">入席</span>
          <h2>輸入你的紙本密碼</h2>
          <p>報到時拿到的紙條上有一組密碼（也可以直接掃紙條上的 QR Code）。</p>
          <div class="code-row">
            <input class="code-input" id="loginInput" autocapitalize="characters" autocomplete="off" maxlength="6" placeholder="例：AB12" style="letter-spacing:.15em">
            <button class="btn pink" id="loginBtn">入席</button>
          </div>
          <div class="msg" id="loginMsg"></div>
          <p style="font-size:14px;margin-top:10px">想先試玩？輸入 <b>DEMO</b> 進入示範模式。</p>
        </div>

        <div class="card">
          <span class="tag">怎麼玩</span>
          <ol class="steps">
            <li>共 ${G.rounds.length} 輪。每輪有幾個單位當 <b>NPC</b>，守在駐點等人來找。</li>
            <li>其他人當<b>玩家</b>，每輪<b>只要找到 1 位 NPC</b>：看手機上的線索卡，猜猜是誰。</li>
            <li>找到後問他手機上的<b>任務題目</b>，用一句話<b>記下他的回答</b>。</li>
            <li>把筆記給 NPC 看，跟他要<b>暗號</b>，輸入就<b>上一道菜</b>！最後打包菜尾帶回家。</li>
          </ol>
        </div>
        ${footer()}
      </div>`;
    const go = () => {
      const who = findLogin(document.getElementById('loginInput').value);
      const msg = document.getElementById('loginMsg');
      if (!who) {
        msg.className = 'msg err'; msg.style.color = 'var(--yellow)'; msg.textContent = '找不到這組密碼，再確認一下紙條！';
        const c = document.getElementById('loginCard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
        return;
      }
      if (who.absent) {
        msg.className = 'msg err'; msg.style.color = 'var(--yellow)'; msg.textContent = '這組密碼今晚沒有登記出席，請找工作人員協助！';
        return;
      }
      S.login = who.login; S.view = 'home'; S.tab = null; save(); render(); scrollTo(0, 0);
      toast(`歡迎入席，${who.short}！`);
    };
    document.getElementById('loginBtn').onclick = go;
    document.getElementById('loginInput').onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  // ---------- 主頁 ----------
  // 頂端列固定在畫面上方；輪次進行中時，倒數也放在這裡，往下滑也看得到
  function topbar() {
    const t = !isDemo() && pub.round ? timerHtml() : '';
    return `<div class="topbar">
      <span class="brand">誰是我的 NPC</span>
      ${t}
      <button class="chip" id="whoBtn">${esc(me().short)} ▾</button>
    </div>`;
  }

  // ---------- 一步一頁的任務流程 ----------
  const PLAYER_STEPS = ['看線索', '找到 NPC', '記下答案', '輸入暗號', '任務完成'];
  const NPC_STEPS = ['就位', '等玩家來', '給暗號', '情報大公開'];

  const stepKey = round => `${S.login}:${round.id}${isDemo() && S.demoNpc ? ':npc' : ''}`;
  function playerStep(round) {
    const p = P(), t = targetOf(S.login, round);
    const found = !!p.found[t], noted = !!p.notes[t];
    S.steps = S.steps || {};
    let st = S.steps[stepKey(round)] || 1;
    if (found) return st === 3 ? 3 : 5;        // 已上菜：停在完成頁（可回去改筆記）
    if (!noted) return Math.min(st, 3);        // 還沒記下答案，最多到第 3 步
    return Math.min(st, 4);                    // 記好答案，才能輸入暗號
  }
  function npcStep(round) {
    S.steps = S.steps || {};
    return Math.min(Math.max(S.steps[stepKey(round)] || 1, 1), NPC_STEPS.length);
  }
  function setStep(round, n) { S.steps = S.steps || {}; S.steps[stepKey(round)] = n; save(); }

  function stepper(labels, cur) {
    return `<div class="stepper">${labels.map((l, i) => {
      const n = i + 1, cls = n < cur ? 'done' : n === cur ? 'now' : '';
      return `<div class="st ${cls}"><span>${n < cur ? '✓' : n}</span><small>${l}</small></div>`;
    }).join('')}</div>`;
  }

  function stepPage(round, labels, cur, title, body, nav) {
    return `${stepper(labels, cur)}
      <div class="card step-card">
        <span class="tag pink">${round.name}．步驟 ${cur} / ${labels.length}</span>
        <h2 class="step-title">${title}</h2>
        ${body}
      </div>
      <div class="step-nav">${nav || ''}</div>`;
  }
  const navBtn = (to, text, cls = '') => `<button class="btn ${cls}" data-step="${to}">${text}</button>`;

  function overviewCard() {
    const m = me();
    return `<div class="card purple">
      <h2 style="margin-bottom:6px">今晚你的任務</h2>
      ${G.rounds.map(r => {
        const isNpc = m.type === 'unit' && r.npcs.includes(m.id);
        return `<p style="margin:8px 0"><span class="tag ${isNpc ? 'pink' : ''}" style="margin:0 6px 0 0">${r.name}</span>${isNpc
          ? `你們是 <b>NPC</b>：到${esc(G.npcs[m.id].station)}，等玩家來問問題、給暗號`
          : `你是 <b>玩家</b>：找到 <b>1 位</b> NPC，問他一個問題`}</p>`;
      }).join('')}
      <p class="muted" style="color:var(--yellow);margin-top:10px">主持人開始每一輪時，這個畫面會自動切換。</p>
    </div>`;
  }

  function intelBlock(n, open) {
    const I = n.intel;
    const rows = [
      ['他們在做什麼', I.summary], ['今年最得意', I.proud], ['今年最血淚', I.pain],
      ['代表作品', I.works], ['天馬行空的計畫', I.dream], ['他們的口號', I.motto], ['想對大家說', I.wish],
      ['想合作的對象', I.partner], ['去哪裡認識他們', I.contact]
    ].filter(r => r[1]);
    return `<details class="intel" ${open ? 'open' : ''} style="margin-top:12px">
      <summary style="font-weight:900;cursor:pointer">📜 情報卡（情報大公開時可以念）</summary>
      <dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
    </details>`;
  }

  // 全場大桌：任何人找到 NPC，那道菜就上桌；自己親手上的菜標 ⭐
  function sharedTableHtml() {
    const counts = SYNC.foundCounts(foundAll), p = P();
    const ids = allNpcIds();
    const dishes = ids.map(id => ({
      npc: npc(id),
      hidden: !counts[id] && !p.found[id],
      star: !!p.found[id],
      badge: (counts[id] || (p.found[id] ? 1 : 0)) ? (counts[id] || 1) + ' 人' : ''
    }));
    const served = dishes.filter(d => !d.hidden).length, mine = ids.filter(id => p.found[id]).length;
    return `${A.table(dishes, { size: Math.min(380, innerWidth - 24), center: `全場大桌<br><small style="font-size:.7em;color:var(--black)">${served}/${ids.length} 道</small>` })}
      <p class="count-line">全場已上 <b>${served}</b> / ${ids.length} 道菜${mine ? `，你親手上了 <b>${mine}</b> 道 ⭐` : ''}</p>`;
  }
  function tableSection() {
    return `<h2 class="title" style="font-size:30px;margin:40px 0 0">全場大桌</h2>
      <p class="muted" style="margin:14px 0 0">大家找到的 NPC 都會上到這張桌上，一起把它上滿！</p>
      <div id="sharedTable">${sharedTableHtml()}</div>`;
  }

  function playerPanel(round) {
    const p = P(), t = targetOf(S.login, round);
    if (!t) return `<div class="card step-card"><span class="tag pink">${round.name}</span>
      <h2 class="step-title">這一輪先休息一下</h2><p>這一輪沒有安排要找的 NPC，等主持人的下一步指示！</p></div>`;
    const n = npc(t), q = questionFor(t);
    const note = p.notes[t] || '', found = !!p.found[t];
    const st = playerStep(round);
    const stations = [...new Set(round.npcs.map(id => npc(id).station))].sort().join('、');   // 換輪後可能有同字母的駐點
    const L = PLAYER_STEPS;

    if (st === 1) return stepPage(round, L, 1, '看線索，猜猜你要找誰',
      `<p>這一輪你只要找到 <b>1 位 NPC</b>。${isDemo() ? '示範的 NPC 就在<b>主持人身邊</b>。' : `他在 <b>${esc(stations)}</b> 其中一個駐點。`}</p>
       <ul class="clues">${n.clues.map((c, k) => `<li><span class="n">${k + 1}</span>${esc(c)}</li>`).join('')}</ul>
       <p class="muted">提示：每個駐點都有立牌，上面寫著 NPC 的角色名稱。</p>`,
      navBtn(2, '我猜到了，出發！→', 'pink block'));

    if (st === 2) return stepPage(round, L, 2, '走過去，問他這個問題',
      `<p>找到你猜的 NPC，先打聲招呼、自我介紹，然後問他：</p>
       <p class="ask">${esc(q)}</p>
       <ul class="tips">
         <li>仔細聽他的故事，下一步要用一句話記下來</li>
         <li>可以多聊聊他們今年做了什麼</li>
         <li>找錯人也沒關係，NPC 會告訴你該去哪</li>
       </ul>`,
      `${navBtn(1, '← 再看一次線索', 'ghost')}${navBtn(3, '問完了，記下答案 →', 'pink')}`);

    if (st === 3) return stepPage(round, L, 3, '用一句話記下他的回答',
      `<p class="muted" style="margin:0">你問的問題：</p>
       <p class="ask">${esc(q)}</p>
       <p style="margin:10px 0 6px;font-weight:700">他們怎麼回答？用一句話記下來：</p>
       <textarea class="note-input" id="noteInput" maxlength="120" rows="3" placeholder="例如：最難染的是藍色，要試好幾十次">${esc(note)}</textarea>
       <div class="msg" id="noteMsg"></div>
       <p class="muted">寫好後把手機給 NPC 看，他確認後就會給你暗號。</p>`,
      found
        ? `<button class="btn pink block" id="noteBtn">更新筆記 →</button>`
        : `${navBtn(2, '← 上一步', 'ghost')}<button class="btn pink" id="noteBtn">記好了，要暗號 →</button>`);

    if (st === 4) return stepPage(round, L, 4, '給 NPC 看筆記，輸入暗號',
      `<p>把手機上的筆記給 NPC 看，他確認後會給你 <b>4 位數暗號</b>，輸入後按「上菜！」。</p>
       <p class="ask" style="font-size:16px">${esc(q)}<br>→ ${esc(note)}</p>
       <div id="codeCard">
         <div class="code-row">
           <input class="code-input" id="codeInput" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="••••">
           <button class="btn" id="codeBtn">上菜！</button>
         </div>
         <div class="msg" id="codeMsg"></div>
       </div>`,
      navBtn(3, '← 修改筆記', 'ghost'));

    return stepPage(round, L, 5, `🎉 ${round.name}任務完成！`,
      `<div class="found-head" style="margin-bottom:10px">
         ${A.plate(n)}
         <div><div class="muted">你找到的是</div><div class="role">${esc(n.role)}</div>
         <div class="unit">${esc(n.unit)}｜🍽 ${esc(n.dish)}</div></div>
       </div>
       <p>回座位邊吃邊等<b>情報大公開</b>。主持人問「找到<b>${esc(n.role)}</b>的玩家」時，就舉手分享你問到的情報：</p>
       <p class="ask">${esc(q)}<br>→ ${esc(note)}</p>
       ${intelBlock(n)}
       ${isDemo() ? `<p class="muted" style="margin-top:16px">正式遊戲時，你上的菜會即時出現在大螢幕和手機上的「全場大桌」。</p>` : `${tableSection()}
       <div class="center" style="margin-top:14px"><button class="btn pink" id="toMenu">📜 看菜單．打包菜尾</button></div>`}`,
      navBtn(3, '← 修改我的筆記', 'ghost'));
  }

  function npcPanel(round, npcId) {
    const n = npc(npcId || me().id), mates = n.id === 'demo' ? '幾' : matesOf(n.id).length;
    const st = npcStep(round), L = NPC_STEPS;

    if (st === 1) return stepPage(round, L, 1, '這一輪，你們是 NPC！',
      `<div class="npc-hero" style="text-align:center">
         <div>${A.plate(n)}</div>
         <div class="role" style="color:var(--purple)">${esc(n.role)}</div>
         <p>你們這道菜：<b>${esc(n.dish)}</b></p>
         <p><span class="tag" style="font-size:18px">請到 ${esc(n.station)} 就位</span></p>
       </div>
       <p>把 NPC 立牌朝外擺好，玩家會看線索來找你們。</p>`,
      navBtn(2, '就位了 →', 'pink block'));

    if (st === 2) return stepPage(round, L, 2, '等玩家來，回答他們的問題',
      `<p>大約有 <b>${mates} 位</b>玩家會來找你們。每個人會問下面其中一題，沒有標準答案，盡情分享你們的故事：</p>
       <ul class="tasks">${n.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>
       <details style="margin-top:10px"><summary style="font-weight:900">玩家拿到的線索</summary>
         <ul class="clues">${n.clues.map((c, i) => `<li><span class="n">${i + 1}</span>${esc(c)}</li>`).join('')}</ul></details>
       <details style="margin-top:10px"><summary style="font-weight:900">你們的小抄（報名表內容）</summary>${intelBlock(n, true)}</details>`,
      `${navBtn(1, '← 上一步', 'ghost')}${navBtn(3, '下一步 →', 'pink')}`);

    if (st === 3) return stepPage(round, L, 3, '看過玩家的筆記，再給暗號',
      `<p>玩家會把手機上記下的答案給你們看，確認他有認真聽完，再把暗號告訴他：</p>
       <div class="big-code">${esc(n.code)}</div>
       <p class="muted">也可以直接把這個畫面給他看。</p>`,
      `${navBtn(2, '← 看題目', 'ghost')}${navBtn(4, '下一步 →', 'pink')}`);

    return stepPage(round, L, 4, '情報大公開',
      `<p>探索時間結束後，主持人會請找到你們的玩家分享情報，也可能請你們補充說明。</p>
       ${intelBlock(n, true)}
       ${isDemo() ? `<p class="muted" style="margin-top:16px">正式遊戲時，你上的菜會即時出現在大螢幕和手機上的「全場大桌」。</p>` : `${tableSection()}
       <div class="center" style="margin-top:14px"><button class="btn pink" id="toMenu">📜 看菜單．打包菜尾</button></div>`}`,
      navBtn(3, '← 看暗號', 'ghost'));
  }

  function renderHome() {
    const m = me();
    const round = activeRound();
    const live = pub.round ? roundById(pub.round) : null;
    const npcMode = isNpcIn(round);
    const parts = [topbar(), '<div class="wrap">'];

    // 輪次進行中：收起大標題，讓任務卡直接出現在第一個畫面
    if (!live || isDemo()) parts.push(`<div class="hero" style="min-height:110px;padding-top:6px">
      <h1 class="title" style="font-size:${m.short.length > 6 ? 32 : 40}px;margin-top:22px">${esc(m.name)}</h1>
    </div>`);
    if (isDemo()) {
      parts.push(`<div class="card purple">
        <span class="tag pink">示範模式</span>
        <h2>跟「示範總鋪師」走一遍</h2>
        <p>這是練習用的流程，不會算進全場大桌。示範 NPC 的暗號是 <b>0000</b>。</p>
        <div class="row-tabs" style="margin-top:12px">
          <button class="tab-btn ${S.demoNpc ? '' : 'on'}" data-demo-view="player">玩家的畫面</button>
          <button class="tab-btn ${S.demoNpc ? 'on' : ''}" data-demo-view="npc">NPC 的畫面</button>
        </div>
        <p class="center" style="margin:12px 0 0"><button class="btn ghost small" id="demoReset">↺ 重新示範</button></p>
      </div>`);
      parts.push(S.demoNpc ? npcPanel(DEMO_ROUND, 'demo') : playerPanel(DEMO_ROUND));
      parts.push(`${footer()}</div>`);
      $app.innerHTML = parts.join('');
      bindHome();
      document.querySelectorAll('[data-demo-view]').forEach(b => b.onclick = () => { S.demoNpc = b.dataset.demoView === 'npc'; save(); render(); scrollTo(0, 0); });
      document.getElementById('demoReset').onclick = () => {
        delete S.progress[S.login];
        Object.keys(S.steps || {}).filter(k => k.startsWith(S.login + ':')).forEach(k => delete S.steps[k]);
        S.demoNpc = false; save(); render(); scrollTo(0, 0); toast('重新開始示範');
      };
      freshDish = null;
      return;
    }
    if (!live) parts.push(overviewCard());

    parts.push(`<div class="card ${live ? 'tabs-compact' : ''}" style="padding:${live ? 8 : 12}px">
      <div class="row-tabs">
        ${G.rounds.map(r => `<button class="tab-btn ${r.id === round.id ? 'on' : ''}" data-tab="${r.id}">
          ${r.name}．${r.theme}<small>${m.type === 'unit' && r.npcs.includes(m.id) ? 'NPC' : '玩家'}${live && live.id === r.id ? '・進行中' : ''}</small></button>`).join('')}
      </div>
      ${live ? '' : `<p class="muted center" style="margin:10px 0 0">遊戲還沒開始，先看看你的任務！</p>`}
    </div>`);

    parts.push(npcMode ? npcPanel(round) : playerPanel(round));
    parts.push(`${footer()}</div>`);
    $app.innerHTML = parts.join('');
    bindHome();
    freshDish = null;
  }

  function bindWho() {
    const b = document.getElementById('whoBtn');
    if (b) b.onclick = () => {
      if (confirm(`目前登入：${me().name}\n要登出、換另一組密碼嗎？（這組的紀錄會保留在這支手機）`)) { S.login = null; save(); render(); }
    };
  }

  function bindHome() {
    bindWho();
    const tm = document.getElementById('toMenu');
    if (tm) tm.onclick = () => { S.view = 'menu'; save(); render(); scrollTo(0, 0); };
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = +b.dataset.tab; save(); render(); });
    document.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
      setStep(activeRound(), +b.dataset.step); render(); scrollTo(0, 0);
    });
    const codeBtn = document.getElementById('codeBtn');
    if (codeBtn) {
      const go = () => submitCode(document.getElementById('codeInput').value.replace(/\D/g, ''));
      codeBtn.onclick = go;
      document.getElementById('codeInput').onkeydown = e => { if (e.key === 'Enter') go(); };
    }
    const noteBtn = document.getElementById('noteBtn');
    if (noteBtn) noteBtn.onclick = () => {
      const v = document.getElementById('noteInput').value.trim();
      const msg = document.getElementById('noteMsg');
      if (v.length < 2) { msg.className = 'msg err'; msg.textContent = '寫一句話就好，記下他們的回答吧！'; return; }
      const round = activeRound(), t = targetOf(S.login, round);
      const done = !!P().found[t];
      P().notes[t] = v; setStep(round, done ? 5 : 4);
      toast(done ? '筆記更新了！' : '記好了！把筆記給 NPC 看，跟他要暗號');
      render(); scrollTo(0, 0);
    };
  }

  function submitCode(code) {
    const msg = document.getElementById('codeMsg');
    const card = document.getElementById('codeCard');
    const fail = text => {
      msg.className = 'msg err'; msg.textContent = text;
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    };
    if (isDemo()) {
      if (code !== G.demo.npc.code) return fail('示範模式請輸入示範暗號 0000');
      P().found.demo = { t: Date.now() };
      setStep(DEMO_ROUND, 5);
      toast(`上菜！${G.demo.npc.dish} 🍽`);
      render(); scrollTo(0, 0);
      return;
    }
    const id = Object.keys(G.npcs).find(k => G.npcs[k].code === code);
    if (!id) return fail('暗號不對，再跟 NPC 確認一次！');
    if (me().type === 'unit' && id === me().id) return fail('這是你們自己的暗號啦 😆');
    if (P().found[id]) return fail(`「${G.npcs[id].dish}」已經上過桌了！`);
    const r = G.rounds.find(x => x.npcs.includes(id));
    if (targetOf(S.login, r) !== id) {
      return fail(r.id === activeRound().id ? '這位不是你這輪要找的 NPC，回第 1 步再看看線索！' : `這位 NPC 是${r.name}的，到時候再找他！`);
    }
    P().found[id] = { t: Date.now() };
    reportMine();
    S.tab = r.id;
    setStep(r, 5);
    freshDish = id;
    toast(`上菜！${G.npcs[id].dish} 🍽`);
    render(); scrollTo(0, 0);
  }

  // ---------- 菜單／菜尾 ----------
  function renderMenu() {
    const dishes = tableDishes();
    $app.innerHTML = `${topbar()}
      <div class="wrap">
        <button class="btn ghost small" id="back" style="margin-top:6px">← 回到我的桌</button>
        <h1 class="title" style="font-size:44px;margin:40px 0 20px">打包菜尾</h1>
        <p style="font-weight:700;line-height:1.7">辦桌吃完，要記得把菜尾帶回家。<br>這是今晚入席的所有團隊，打勾的是你親自認識的。<b>截圖存起來</b>，明年一起找隊友！</p>
        <div class="menu-paper">
          <h2>${esc(me().short)}．今晚菜單</h2>
          ${dishes.map(d => {
            const n = d.npc;
            return `<div class="menu-item ${d.hidden ? 'locked' : ''}">${A.plate(n, { hidden: d.hidden })}
              <div><div class="name">${esc(n.dish)}${d.own ? '（你們的手路菜）' : d.hidden ? '（這道還沒吃到）' : ' ✓'}</div>
              <div class="meta"><b>${esc(n.role)}</b>｜${esc(n.unit)}<br>
              ${esc(n.intro)}<br>
              ${P().notes[n.id] ? `📝 你問到：${esc(questionFor(n.id))} → <b>${esc(P().notes[n.id])}</b><br>` : ''}
              ${n.intel.contact ? `📍 ${esc(n.intel.contact)}<br>` : ''}
              ${n.intel.partner ? `🤝 想合作：${esc(n.intel.partner)}` : ''}</div></div></div>`;
          }).join('')}
        </div>
        <p class="count-line" style="margin-top:24px">共上 <b>${dishes.filter(d => !d.hidden).length}</b> / ${dishes.length} 道菜</p>
        <h2 class="title" style="font-size:34px;margin:40px 0 10px;text-align:center;transform:rotate(-3deg)">今年辛苦了，乾杯！</h2>
        ${footer()}
      </div>`;
    document.getElementById('back').onclick = () => { S.view = 'home'; save(); render(); scrollTo(0, 0); };
    bindWho();
  }

  // 已登入的人被主控台標記缺席：先停在這頁，改回出席就會自動回來
  function renderAbsent() {
    $app.innerHTML = `${topbar()}
      <div class="wrap">
        <div class="card purple" style="margin-top:30px">
          <span class="tag pink">${esc(me().short)}</span>
          <h2>目前沒有登記出席</h2>
          <p>主控台把這組密碼標記為今晚缺席。如果你已經到現場了，請找工作人員協助，登記出席後這個畫面會自動更新。</p>
        </div>
        ${footer()}
      </div>`;
    bindWho();
  }

  function render() {
    if (!S.login || !me()) return renderLogin();
    if (me().absent) return renderAbsent();
    if (S.view === 'menu') return renderMenu();
    renderHome();
  }

  // 主持人切換輪次時，手機自動跟著切換
  SYNC.subscribe((p, status) => {
    const prevRound = lastRound;
    pub = p; syncStatus = status; lastRound = p.round;
    // 主持人按了「全部重置」：清掉這支手機的任務進度（保留登入）
    if (p.resetAt && p.resetAt !== S.resetAt) {
      const had = Object.values(S.progress || {}).some(x => Object.keys((x && x.found) || {}).length || Object.keys((x && x.notes) || {}).length);
      S.resetAt = p.resetAt;
      if (had) {
        S.progress = {}; S.steps = {}; S.tab = null; S.view = 'home'; save();
        Object.keys(reporting).forEach(k => delete reporting[k]);
        if (S.login && me()) { render(); scrollTo(0, 0); toast('主持人已重置遊戲，重新開始！'); return; }
      } else save();
    }
    if (!S.login || !me() || isDemo() || me().absent) return;
    if (prevRound !== null && p.round && p.round !== prevRound) {
      S.tab = p.round; save();
      const r = roundById(p.round);
      if (r && S.view === 'home') {
        const y = isNpcIn(r) ? 0 : scrollY;
        render(); scrollTo(0, y);
        toast(isNpcIn(r) ? `${r.name}開始！你們是 NPC，請到駐點就位` : `${r.name}開始！去找 NPC 吧`);
        return;
      }
    }
    if (prevRound === null && p.round && !S.tab) { S.tab = p.round; save(); }
    const el = document.getElementById('timer');
    if (S.view === 'home' && !el && p.timer && (p.timer.running || p.timer.remainingMs)) {
      const active = document.activeElement && document.activeElement.id;
      if (active !== 'codeInput') { const y = scrollY; render(); scrollTo(0, y); }
    }
  });

  setInterval(() => {
    const el = document.getElementById('timer');
    if (el && pub.timer) {
      const ms = SYNC.remainingMs(pub.timer);
      el.textContent = ms <= 0 ? '探索時間到！' : '探索倒數 ' + SYNC.fmt(ms);
    }
  }, 1000);

  // 把自己找到的 NPC 回報到全場大桌（沒連上網時，之後收到更新會再補送）
  function reportMine() {
    if (!S.login || !me() || isDemo()) return;
    if (pub.resetAt && pub.resetAt !== S.resetAt) return;   // 重置中，不要補送舊紀錄
    const mineOnline = foundAll[S.login] || {};
    Object.keys(P().found).forEach(id => {
      if (mineOnline[id] || reporting[id]) return;
      reporting[id] = true;
      SYNC.reportFound(S.login, id)
        .then(ok => { if (ok) delete reporting[id]; else setTimeout(() => { delete reporting[id]; }, 10000); })
        .catch(() => setTimeout(() => { delete reporting[id]; }, 10000));
    });
  }
  setInterval(reportMine, 20000);   // 網路不穩時定期補送
  SYNC.subscribeFound(f => {
    foundAll = f;
    const el = document.getElementById('sharedTable');
    if (el) el.innerHTML = sharedTableHtml();
    reportMine();
  });

  // 主控台改了出席狀況：名單、任務分配都會變，重畫（正在打字時等打完再說）
  let attendDirty = false;
  function attendRender() {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.value) { attendDirty = true; return; }
    attendDirty = false;
    const y = scrollY; render(); scrollTo(0, y);
  }
  ATTEND.onChange(attendRender);
  addEventListener('focusout', () => { if (attendDirty) setTimeout(attendRender, 0); });

  render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
