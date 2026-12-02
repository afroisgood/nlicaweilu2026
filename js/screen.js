/* 誰是我的 NPC — 大螢幕主控
 * 鍵盤：← → 換頁｜空白鍵 開始／暫停計時｜R 揭曉｜F 全螢幕｜0 計時歸零
 */
(function () {
  const G = window.GAME, A = window.ART;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const npc = id => Object.assign({ id }, G.npcs[id]);
  document.getElementById('defs').innerHTML = A.defs;

  const stage = document.getElementById('stage');
  function fit() {
    const s = Math.min(innerWidth / 1600, innerHeight / 900);
    stage.style.transform = `scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  // 玩家入口網址（與大螢幕同一個網站的 index.html）
  const playUrl = new URL('./', location.href).href.replace(/screen\.html.*$/, '');

  function qrSvg(text) {
    const qr = qrcode(0, 'M');
    qr.addData(text); qr.make();
    return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }

  const decoCommon = () => [
    A.leaf(A.C.lime, 'deco', 'width:70px;left:40px;bottom:60px;transform:rotate(-30deg)'),
    A.burst(A.C.pink, 'deco', 'width:200px;left:-70px;bottom:-60px'),
    A.arc(A.C.red, 'deco', 'width:200px;left:-60px;top:-30px;transform:rotate(25deg)'),
    A.leaf(A.C.green, 'deco', 'width:60px;right:70px;top:300px;transform:rotate(30deg)'),
    A.bird('deco', 'width:240px;right:-40px;bottom:30px;transform:scaleX(-1)', A.C.yellow)
  ].join('');

  // ---------- 投影片 ----------
  const slides = [];
  const units = G.teams.filter(t => !t.squad);
  const squads = G.teams.filter(t => t.squad);

  slides.push({
    label: '封面＋QR', html: () => `
      ${decoCommon()}
      <div class="vlabel s-vlabel">地方實踐大圍爐</div>
      ${A.zigzag('deco', 'width:460px;left:120px;top:520px')}
      ${A.dash(A.C.purple, 'deco', 'width:22px;left:1000px;top:40px;transform:rotate(40deg)')}
      <div style="position:absolute;left:110px;top:120px">
        <div class="s-kicker">2026 花蓮縣文化局社區營造輔導｜${esc(G.date)}</div>
        <h1 class="s-title" style="margin-top:90px">誰是<br>我的 NPC</h1>
        <div class="big-text" style="margin-top:130px">一隊一支手機，掃 QR Code 入席！</div>
      </div>
      <div class="qr-box" style="position:absolute;right:140px;top:150px">
        ${qrSvg(playUrl)}
        <div class="cta">掃我入席</div>
        <div class="url">${esc(playUrl)}</div>
      </div>`
  });

  slides.push({
    label: '與會單位總覽', html: () => `
      ${decoCommon()}
      <div class="vlabel s-vlabel">與會單位介紹</div>
      <h1 class="s-title small">今晚入席的夥伴</h1>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-top:110px;margin-right:60px;gap:30px">
        ${units.map(t => `<div class="ucard" style="font-size:40px;padding:26px">${esc(t.short)}<small>${esc(t.name)}</small></div>`).join('')}
        ${squads.map(t => `<div class="ucard squad" style="font-size:40px;padding:26px">${esc(t.short)}<small>個人報名夥伴</small></div>`).join('')}
      </div>`
  });

  units.forEach((t, i) => slides.push({
    label: `單位介紹：${t.short}`, html: () => `
      ${decoCommon()}
      <div class="vlabel s-vlabel">與會單位介紹 ${i + 1}/${units.length}</div>
      <div style="position:absolute;left:110px;top:240px;right:200px">
        <div class="s-kicker" style="color:var(--dgreen)">${esc(t.name)}</div>
        <h1 class="s-title mid" style="margin-top:40px">${esc(t.short)}</h1>
        <div class="big-text" style="margin-top:90px;max-width:1100px">${esc(G.npcs[t.id].intro)}</div>
        <div class="big-text" style="margin-top:20px;font-size:32px;color:#4c3f2f">${t.members} 位夥伴入席</div>
      </div>`
  }));

  slides.push({
    label: '散客桌', html: () => `
      ${decoCommon()}
      <div class="vlabel s-vlabel">與會單位介紹</div>
      <h1 class="s-title small">個人報名的夥伴：散客桌</h1>
      <p class="big-text" style="font-size:32px;margin-top:50px">個人報名的夥伴，今晚編成三桌，一起當玩家！</p>
      <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-top:30px;margin-right:60px">
        ${squads.map(t => `<div class="ucard squad" style="font-size:44px">${esc(t.short)}<small style="font-size:30px">${esc(t.roster.join('、'))}</small></div>`).join('')}
      </div>`
  });

  slides.push({
    label: '規則 1', html: () => `
      ${decoCommon()}
      <div class="vlabel s-vlabel">遊戲規則</div>
      <h1 class="s-title small">誰是我的 NPC？</h1>
      <ol class="big-steps" style="margin-top:60px;max-width:1250px">
        <li>共 ${G.rounds.length} 輪，每輪有些團隊當 <span style="color:var(--pink)">NPC</span>，守在駐點等人來找
          <small>NPC 不用走動，等玩家來，就盡情分享你們今年的故事</small></li>
        <li>其他人是玩家，手機會收到 3 段<span style="color:var(--pink)">線索</span>
          <small>第 ${G.clueUnlockAt[1]}、${G.clueUnlockAt[2]} 分鐘會再多一段線索，越來越明確</small></li>
        <li>找到對的 NPC，完成情報任務，跟他要<span style="color:var(--pink)">暗號</span>
          <small>每輪探索 ${G.exploreMinutes} 分鐘，接著是 10 分鐘「情報大公開」</small></li>
      </ol>`
  });

  slides.push({
    label: '規則 2：上菜', html: () => `
      ${decoCommon()}
      <div class="vlabel s-vlabel">遊戲規則</div>
      <h1 class="s-title small">找到一位 NPC，就上一道菜！</h1>
      <div style="display:flex;gap:60px;align-items:center;margin-top:40px">
        <div style="flex:none">${A.table(Object.keys(G.npcs).map((id, i) => ({ npc: npc(id), hidden: i > 2, star: i === 0 })), { size: 520, center: '你們這桌' })}</div>
        <ol class="big-steps" style="max-width:760px">
          <li>輸入暗號 → 上一道菜<small>每位 NPC 都有一道代表他們的菜</small></li>
          <li>答對情報題 → 招牌菜 ⭐<small>聊得越認真，答得越準</small></li>
          <li>時間還夠？去找別的 NPC 加菜！<small>最後看看誰這桌最澎湃</small></li>
        </ol>
      </div>`
  });

  G.rounds.forEach(r => {
    const order = [...r.npcs].sort((a, b) => G.npcs[a].station.localeCompare(G.npcs[b].station));
    // 打亂單位順序，避免和角色一一對上
    const unitOrder = [...r.npcs].sort((a, b) => G.npcs[b].code.localeCompare(G.npcs[a].code));

    slides.push({
      label: `${r.name}：部署`, html: () => `
        ${decoCommon()}
        <div class="vlabel s-vlabel">${r.name}</div>
        <h1 class="s-title mid">${r.name}．${r.theme}！</h1>
        <div class="big-text" style="font-size:32px;margin-top:50px">
          NPC 請就位：${unitOrder.map(id => `<span class="tag" style="font-size:28px;margin:0 6px">${esc(G.teams.find(t => t.id === id).short)}</span>`).join('')}
        </div>
        <div class="grid" style="grid-template-columns:repeat(${order.length},1fr);margin-top:36px;margin-right:60px">
          ${order.map(id => { const n = npc(id); return `<div class="role-card">${A.plate(n)}<div class="r">${esc(n.role)}</div><div class="st">${esc(n.station)}</div></div>`; }).join('')}
        </div>`
    });

    slides.push({
      label: `${r.name}：密碼＋計時`, timer: true, html: () => `
        ${A.burst(A.C.pink, 'deco', 'width:260px;right:-60px;top:-60px')}
        ${A.leaf(A.C.lime, 'deco', 'width:70px;left:40px;bottom:60px;transform:rotate(-30deg)')}
        <div class="vlabel s-vlabel" style="right:auto;left:40px">${r.name}</div>
        <div style="display:flex;gap:70px;align-items:center;justify-content:center;height:100%">
          <div class="pw-box">
            <div class="s-kicker">${r.name}開桌密碼</div>
            <div class="pw">${esc(r.password)}</div>
            <div class="s-kicker" style="color:var(--pink)">${esc(r.passwordHint)}！</div>
          </div>
          <div style="width:640px">
            <div class="s-kicker">探索倒數</div>
            <div class="clock" id="clock">${fmt(G.exploreMinutes * 60)}</div>
            <div class="ticks">${G.clueUnlockAt.map((m, i) => `<div class="tick" data-m="${m}">線索 ${i + 1}<br><small>${m ? `第 ${m} 分鐘` : '開始'}</small></div>`).join('')}</div>
            <p class="big-text" style="font-size:26px;margin-top:20px">玩家：輸入密碼 → 看線索 → 找 NPC！</p>
          </div>
        </div>`
    });

    r.npcs.forEach((id, i) => {
      const n = npc(id);
      slides.push({
        label: `${r.name}：情報大公開 ${i + 1}`, reveal: true, html: () => `
          ${A.leaf(A.C.lime, 'deco', 'width:60px;left:30px;bottom:40px;transform:rotate(-30deg)')}
          ${A.bird('deco', 'width:200px;right:-30px;bottom:20px;transform:scaleX(-1)', A.C.yellow)}
          <div class="vlabel s-vlabel">情報大公開 ${i + 1}/${r.npcs.length}</div>
          <div style="display:flex;gap:56px;align-items:flex-start">
            <div class="role-card" style="flex:none;width:340px">${A.plate(n)}<div class="r">${esc(n.role)}</div><div class="st">${esc(n.station)}</div></div>
            <div style="flex:1;margin-right:60px">
              <div class="s-kicker" style="color:var(--pink)">總鋪師提問</div>
              <div class="reveal-q">剛剛找到「${esc(n.role)}」的玩家，<br>你們解鎖了什麼情報？</div>
              <div class="big-text" style="font-size:30px;margin-top:14px;color:#4c3f2f">追問：${esc(n.tasks[1].replace(/^問(他們|她們|他|她)：/, ''))}</div>
              <div class="reveal-box reveal-target hide" style="margin-top:26px">
                <div class="u">${esc(n.unit)}</div>
                <div style="font-size:32px;font-weight:900;margin-top:6px">🍽 ${esc(n.dish)}</div>
                <dl>
                  <dt>他們在做什麼</dt><dd>${esc(n.intel.summary)}</dd>
                  <dt>今年最得意</dt><dd>${esc(n.intel.proud)}</dd>
                  <dt>今年最血淚</dt><dd>${esc(n.intel.pain)}</dd>
                </dl>
              </div>
            </div>
          </div>`
      });
    });
  });

  slides.push({
    label: '結尾：乾杯', html: () => `
      ${decoCommon()}
      ${A.burst(A.C.orange, 'deco', 'width:180px;right:280px;top:40px')}
      <div class="vlabel s-vlabel">地方實踐大圍爐</div>
      <div style="display:flex;gap:40px;align-items:center;height:100%">
        <div style="flex:none">${A.table(Object.keys(G.npcs).map(id => ({ npc: npc(id) })), { size: 680, center: '菜都<br>上齊了！' })}</div>
        <div>
          <h1 class="s-title mid">今年辛苦了，<br>乾杯！</h1>
          <p class="big-text" style="font-size:34px;margin-top:70px">手機點「看菜單．打包菜尾」<br>截圖帶回家，明年一起找隊友！</p>
          <p class="big-text" style="font-size:30px;color:var(--pink)">接下來：邊吃邊抽獎 🎁</p>
        </div>
      </div>`
  });

  // ---------- 計時 ----------
  const TK = 'npc-screen-timer';
  let T = JSON.parse(localStorage.getItem(TK) || 'null') || {};
  function fmt(s) { s = Math.max(0, Math.round(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  function timerFor(idx) { return T[idx] || { start: null, acc: 0 }; }
  function elapsed(idx) { const t = timerFor(idx); return t.acc + (t.start ? (Date.now() - t.start) / 1000 : 0); }
  function toggleTimer() {
    if (!slides[cur].timer) return;
    const t = timerFor(cur);
    if (t.start) { t.acc += (Date.now() - t.start) / 1000; t.start = null; } else t.start = Date.now();
    T[cur] = t; localStorage.setItem(TK, JSON.stringify(T)); tick();
  }
  function resetTimer() { delete T[cur]; localStorage.setItem(TK, JSON.stringify(T)); tick(); }
  function tick() {
    if (!slides[cur].timer) return;
    const el = document.getElementById('clock'); if (!el) return;
    const e = elapsed(cur), left = G.exploreMinutes * 60 - e;
    el.textContent = left <= 0 ? '時間到！' : fmt(left);
    el.classList.toggle('done', left <= 0);
    document.querySelectorAll('.tick').forEach(x => x.classList.toggle('on', timerFor(cur).start !== null || timerFor(cur).acc > 0 ? e >= +x.dataset.m * 60 : false));
  }
  setInterval(tick, 250);

  // ---------- 導覽 ----------
  let cur = Math.min(slides.length - 1, Math.max(0, parseInt(location.hash.slice(1)) || 0));
  const jump = document.getElementById('jump');
  jump.innerHTML = slides.map((s, i) => `<option value="${i}">${i + 1}. ${s.label}</option>`).join('');
  jump.onchange = () => go(+jump.value);

  function show() {
    stage.innerHTML = `<div class="slide">${slides[cur].html()}</div>`;
    document.getElementById('pageNo').textContent = `${cur + 1}/${slides.length}`;
    jump.value = cur;
    history.replaceState(null, '', '#' + cur);
    tick();
  }
  function go(i) { cur = Math.max(0, Math.min(slides.length - 1, i)); show(); }
  function reveal() { document.querySelectorAll('.reveal-target').forEach(el => el.classList.toggle('hide')); }
  function full() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }

  addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT') return;
    if (['ArrowRight', 'PageDown'].includes(e.key)) go(cur + 1);
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) go(cur - 1);
    else if (e.key === ' ') { e.preventDefault(); slides[cur].timer ? toggleTimer() : reveal(); }
    else if (e.key === 'r' || e.key === 'R') reveal();
    else if (e.key === 'f' || e.key === 'F') full();
    else if (e.key === '0') resetTimer();
  });
  document.getElementById('controls').addEventListener('click', e => {
    const a = e.target.dataset.act; if (!a) return;
    ({ prev: () => go(cur - 1), next: () => go(cur + 1), timer: toggleTimer, reveal, full })[a]();
  });

  show();
})();
