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

  function findLogin(code) {
    code = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    const u = G.units.find(x => x.login === code);
    if (u) return { type: 'unit', id: u.id, name: u.name, short: u.short, login: code };
    const p = G.people.find(x => x.login === code);
    if (p) return { type: 'person', id: p.id, name: '旅人 ' + p.name, short: p.name, login: code };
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
  const P = () => (S.progress[S.login] = S.progress[S.login] || { found: {}, quiz: {} });
  const npc = id => Object.assign({ id }, G.npcs[id]);
  const allNpcIds = () => G.rounds.flatMap(r => r.npcs);
  const isNpcIn = round => me().type === 'unit' && round.npcs.includes(me().id);
  const roundById = id => G.rounds.find(r => r.id === id);

  // 每輪替每位玩家指定 1 位要找的 NPC（平均分配），同一位 NPC 的玩家各分到不同題目
  function playersOf(round) {
    return [...G.units.filter(u => !round.npcs.includes(u.id)).map(u => u.login), ...G.people.map(p => p.login)];
  }
  function targetOf(login, round) {
    const i = playersOf(round).indexOf(login);
    return i < 0 ? null : round.npcs[(i + round.id) % round.npcs.length];
  }
  function matesOf(id) {
    const round = G.rounds.find(r => r.npcs.includes(id));
    return playersOf(round).filter(l => targetOf(l, round) === id);
  }
  function questionFor(id, login = S.login) {
    const qs = G.npcs[id].questions;
    return qs[Math.max(0, matesOf(id).indexOf(login)) % qs.length];
  }

  let pub = SYNC.pub, syncStatus = SYNC.status, lastRound = null;
  let freshDish = null;

  function activeRound() {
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
        star: found && p.quiz[id] === questionFor(id).answer,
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
          <div class="vlabel" style="position:absolute;right:0;top:0">地方實踐大圍爐</div>
          ${A.zigzag('deco', 'width:200px;left:110px;top:160px')}
          ${A.dash(A.C.purple, 'deco', 'width:14px;left:6px;top:20px;transform:rotate(-40deg)')}
          <h1 class="title" style="font-size:58px">誰是<br>我的 NPC</h1>
          <p class="sub"><b>12.4 FRI.</b>　豐田大同戲院</p>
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
        </div>

        <div class="card">
          <span class="tag">怎麼玩</span>
          <ol class="steps">
            <li>共 ${G.rounds.length} 輪。每輪有 ${G.rounds[0].npcs.length} 個單位當 <b>NPC</b>，守在駐點等人來找。</li>
            <li>其他人當<b>玩家</b>，每輪<b>只要找到 1 位 NPC</b>：看手機上的線索卡，猜猜是誰。</li>
            <li>找到後問他手機上的<b>任務題目</b>，聊完跟他要<b>暗號</b>，輸入就<b>上一道菜</b>！</li>
            <li>回答選擇題，答對升級成<b>招牌菜</b>。最後打包菜尾帶回家！</li>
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
      S.login = who.login; S.view = 'home'; S.tab = null; save(); render(); scrollTo(0, 0);
      toast(`歡迎入席，${who.short}！`);
    };
    document.getElementById('loginBtn').onclick = go;
    document.getElementById('loginInput').onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  // ---------- 主頁 ----------
  function topbar() {
    return `<div class="topbar">
      <span class="brand">誰是我的 NPC</span>
      <button class="chip" id="whoBtn">${esc(me().short)} ▾</button>
    </div>`;
  }

  function missionCard(title, steps, cls = '') {
    return `<div class="card mission ${cls}">
      <span class="tag pink">${title}</span>
      <ol class="mission-steps">${steps.map((st, i) => `<li class="${st.state || ''}"><span class="ic">${st.state === 'done' ? '✓' : i + 1}</span><span>${st.text}</span></li>`).join('')}</ol>
    </div>`;
  }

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

  function foundCard(id) {
    const n = npc(id), p = P();
    const answered = id in p.quiz, q = questionFor(id);
    return `<div class="card" id="found-${id}">
      <span class="tag green">已上菜</span>
      <div class="found-head">
        ${A.plate(n, { star: answered && p.quiz[id] === q.answer })}
        <div>
          <div class="role">${esc(n.role)}</div>
          <div class="dishname">🍽 ${esc(n.dish)}</div>
          <div class="unit">${esc(n.unit)}</div>
        </div>
      </div>
      <div class="quiz" data-quiz="${id}">
        <h3 style="margin-top:14px">你的任務題目</h3>
        <p class="ask">${esc(q.q)}</p>
        <p class="muted" style="margin:0">聽完 NPC 的回答，選出正確答案（只有一次機會）：</p>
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

  function clueCard(id) {
    const n = npc(id), q = questionFor(id);
    return `<div class="card">
      <span class="tag pink">線索卡：你這輪要找的 NPC</span>
      <h2>？？？是哪一位 NPC？</h2>
      <ul class="clues">${n.clues.map((c, k) => `<li><span class="n">${k + 1}</span>${esc(c)}</li>`).join('')}</ul>
      <h3 style="margin-top:16px">找到他之後，問他：</h3>
      <p class="ask" style="margin:6px 0">${esc(q.q)}</p>
      <p class="muted" style="margin:0">輸入暗號後，才會出現選項讓你作答。</p>
    </div>`;
  }

  function codeCard() {
    return `<div class="card" id="codeCard" style="background:var(--lime)">
      <h2 style="color:var(--black)">輸入 NPC 給的暗號</h2>
      <p style="font-size:14px">找到 NPC、聽完故事，就跟他們要 4 位數暗號。</p>
      <div class="code-row">
        <input class="code-input" id="codeInput" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="••••">
        <button class="btn" id="codeBtn">上菜！</button>
      </div>
      <div class="msg" id="codeMsg"></div>
    </div>`;
  }

  function playerPanel(round) {
    const p = P(), t = targetOf(S.login, round);
    const n = npc(t), q = questionFor(t);
    const found = !!p.found[t], answered = t in p.quiz;
    const stations = round.npcs.map(id => G.npcs[id].station).join('、');
    const out = [missionCard(`${round.name}任務：找到 1 位 NPC`, [
      { text: `看下面的<b>線索卡</b>，猜猜你要找的是哪一位 NPC（在 ${esc(stations)} 其中一個駐點）`, state: found ? 'done' : 'now' },
      { text: '走到他的駐點打招呼，問他你的<b>任務題目</b>', state: found ? 'done' : '' },
      { text: '聊完跟他要 <b>4 位數暗號</b>，輸入後按「上菜！」', state: found ? 'done' : '' },
      { text: '回答<b>選擇題</b>（只有一次機會，答對升級招牌菜 ⭐）', state: answered ? 'done' : found ? 'now' : '' },
      { text: '回座位邊吃邊等<b>情報大公開</b>，準備分享你問到的答案', state: answered ? 'now' : '' }
    ])];
    if (answered) {
      out.push(`<div class="card green">
        <span class="tag pink">🎉 ${round.name}任務完成！</span>
        <h2>回座位邊吃邊等吧</h2>
        <p>你問到的情報：<br><b>${esc(q.q)}</b><br>→ ${esc(q.options[q.answer])}</p>
        <p>情報大公開時，主持人問「找到<b>${esc(n.role)}</b>的玩家」，就舉手分享你問到的答案！</p>
      </div>`);
    }
    if (found) out.push(foundCard(t));
    else out.push(clueCard(t), codeCard());
    return out.join('');
  }

  function npcPanel() {
    const n = npc(me().id);
    const mates = matesOf(n.id).length;
    return `
      ${missionCard('這一輪你們是 NPC', [
        { text: `到 <b>${esc(n.station)}</b> 就位，把 NPC 立牌朝外擺好`, state: 'now' },
        { text: `大約有 <b>${mates} 位</b>玩家會來找你們，每人會問一個問題（題目和答案在下面）` },
        { text: `聊完把暗號 <b>${esc(n.code)}</b> 告訴對方` },
        { text: '情報大公開時，主持人可能會請你們補充說明' }
      ])}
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
        <p>玩家找到你們、聊完天之後，就把這組暗號告訴他們。</p>
      </div>
      <div class="card">
        <h2>玩家拿到的線索</h2>
        <ul class="clues">${n.clues.map((c, i) => `<li><span class="n">${i + 1}</span>${esc(c)}</li>`).join('')}</ul>
      </div>
      <div class="card">
        <h2>玩家會問你們</h2>
        <p class="muted">每位玩家會分到下面其中一題，聊天時記得讓他們聽到答案（✔ 是正確答案）：</p>
        <ul class="tasks">${n.questions.map(q => `<li>${esc(q.q)}<br><span style="color:var(--dgreen)">✔ ${esc(q.options[q.answer])}</span></li>`).join('')}</ul>
      </div>
      <div class="card">
        <h2>你們的小抄</h2>
        <p class="muted">整理自報名表與官網，可以照著分享，也歡迎說更多！</p>
        ${intelBlock(n, true)}
      </div>`;
  }

  function renderHome() {
    const m = me();
    const round = activeRound();
    const live = pub.round ? roundById(pub.round) : null;
    const npcMode = isNpcIn(round);
    const parts = [topbar(), '<div class="wrap">'];

    parts.push(`<div class="hero" style="min-height:150px;padding-top:14px">
      <h1 class="title" style="font-size:${m.short.length > 6 ? 34 : 44}px;margin-top:26px">${esc(m.type === 'unit' ? m.name : m.name)}</h1>
    </div>`);
    if (!live) parts.push(overviewCard());

    parts.push(`<div class="card" style="padding:12px">
      <div class="row-tabs">
        ${G.rounds.map(r => `<button class="tab-btn ${r.id === round.id ? 'on' : ''}" data-tab="${r.id}">
          ${r.name}．${r.theme}<small>${m.type === 'unit' && r.npcs.includes(m.id) ? 'NPC' : '玩家'}${live && live.id === r.id ? '・進行中' : ''}</small></button>`).join('')}
      </div>
      <p class="muted center" style="margin:10px 0 0">${live ? `主持人目前在：<b>${live.name}</b>` : '遊戲還沒開始，先看看你的任務！'}　${timerHtml()}</p>
    </div>`);

    parts.push(npcMode ? npcPanel() : playerPanel(round));

    const dishes = tableDishes();
    const served = dishes.filter(d => !d.hidden).length;
    const stars = dishes.filter(d => d.star).length;
    parts.push(`<h2 class="title" style="font-size:30px;margin:40px 0 0">我的桌</h2>
      ${A.table(dishes, { size: Math.min(380, innerWidth - 24), center: `${esc(m.short)}<br><small style="font-size:.7em;color:var(--black)">${served}/${dishes.length} 道</small>` })}
      <p class="count-line">已上 <b>${served}</b> 道菜${stars ? `，其中 <b>${stars}</b> 道招牌菜 ⭐` : ''}</p>
      <div class="center" style="margin-top:14px"><button class="btn pink" id="toMenu">📜 看菜單．打包菜尾</button></div>
      ${footer()}
    </div>`);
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
    document.getElementById('toMenu').onclick = () => { S.view = 'menu'; save(); render(); scrollTo(0, 0); };
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = +b.dataset.tab; save(); render(); });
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
        const ok = +b.dataset.i === questionFor(id).answer;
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
    if (!id) return fail('暗號不對，再跟 NPC 確認一次！');
    if (me().type === 'unit' && id === me().id) return fail('這是你們自己的暗號啦 😆');
    if (P().found[id]) return fail(`「${G.npcs[id].dish}」已經上過桌了！`);
    const r = G.rounds.find(x => x.npcs.includes(id));
    if (targetOf(S.login, r) !== id) {
      return fail(r.id === activeRound().id ? '這位不是你這輪要找的 NPC，再看看線索卡！' : `這位 NPC 是${r.name}的，到時候再找他！`);
    }
    P().found[id] = { t: Date.now() };
    if (r && r.id !== activeRound().id) S.tab = r.id;
    save();
    freshDish = id;
    toast(`上菜！${G.npcs[id].dish} 🍽`);
    render();
    const el = document.getElementById('found-' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
            return `<div class="menu-item ${d.hidden ? 'locked' : ''}">${A.plate(n, { star: d.star, hidden: d.hidden })}
              <div><div class="name">${esc(n.dish)}${d.own ? '（你們的手路菜）' : d.hidden ? '（這道還沒吃到）' : ' ✓'}</div>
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
    bindWho();
  }

  function render() {
    if (!S.login || !me()) return renderLogin();
    if (S.view === 'menu') return renderMenu();
    renderHome();
  }

  // 主持人切換輪次時，手機自動跟著切換
  SYNC.subscribe((p, status) => {
    const prevRound = lastRound;
    pub = p; syncStatus = status; lastRound = p.round;
    if (!S.login || !me()) return;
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

  render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
