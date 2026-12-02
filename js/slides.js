/* 大螢幕投影片定義（大螢幕與主控台共用）
 * 每張：{ label, round, kind: 'timer'|'reveal'|undefined, html() }
 * round：0 = 尚未開始；1、2 = 該輪（手機會跟著切換）
 */
window.buildSlides = function () {
  const G = window.GAME, A = window.ART;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const npc = id => Object.assign({ id }, G.npcs[id]);
  const unitShort = id => G.units.find(u => u.id === id).short;
  const playUrl = new URL('./', location.href).href;

  function qrSvg(text) {
    if (typeof qrcode === 'undefined') return '';
    const qr = qrcode(0, 'M');
    qr.addData(text); qr.make();
    return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  }

  const deco = () => [
    A.leaf(A.C.lime, 'deco', 'width:70px;left:40px;bottom:60px;transform:rotate(-30deg)'),
    A.burst(A.C.pink, 'deco', 'width:200px;left:-70px;bottom:-60px'),
    A.arc(A.C.red, 'deco', 'width:200px;left:-60px;top:-30px;transform:rotate(25deg)'),
    A.leaf(A.C.green, 'deco', 'width:60px;right:70px;top:300px;transform:rotate(30deg)'),
    A.bird('deco', 'width:240px;right:-40px;bottom:30px;transform:scaleX(-1)', A.C.yellow)
  ].join('');

  const S = [];

  S.push({
    label: '封面＋QR', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">地方實踐大圍爐</div>
      ${A.zigzag('deco', 'width:460px;left:120px;top:520px')}
      ${A.dash(A.C.purple, 'deco', 'width:22px;left:1000px;top:40px;transform:rotate(40deg)')}
      <div style="position:absolute;left:110px;top:120px">
        <div class="s-kicker">2026 花蓮縣文化局社區營造輔導｜${esc(G.date)}</div>
        <h1 class="s-title" style="margin-top:90px">誰是<br>我的 NPC</h1>
        <div class="big-text" style="margin-top:130px">拿出你的紙本密碼，<br>掃紙條上的 QR Code 入席！</div>
      </div>
      <div class="qr-box" style="position:absolute;right:140px;top:150px">
        ${qrSvg(playUrl)}
        <div class="cta" style="font-size:30px">沒有紙條？掃這裡</div>
        <div class="url">再輸入紙本密碼即可</div>
      </div>`
  });

  S.push({
    label: '與會單位總覽', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">與會單位介紹</div>
      <h1 class="s-title small">今晚入席的夥伴</h1>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-top:90px;margin-right:60px;gap:24px">
        ${G.units.map(u => `<div class="ucard" style="font-size:34px;padding:22px">${esc(u.name)}<small>${u.members} 位夥伴</small></div>`).join('')}
      </div>
      <div class="big-text" style="margin-top:40px;font-size:36px">還有 <span style="color:var(--pink)">${G.people.length} 位</span>個人報名的旅人，一起入席！</div>`
  });

  S.push({
    label: '旅人名單', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">與會單位介紹</div>
      <h1 class="s-title small">一起入席的旅人</h1>
      <p class="big-text" style="font-size:30px;margin-top:40px">個人報名的 <span style="color:var(--pink)">${G.people.length} 位</span>旅人，今晚兩輪都是玩家！</p>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-top:26px;margin-right:60px;gap:22px">
        ${G.people.map(p => `<div class="ucard squad" style="font-size:46px;padding:20px 24px;text-align:center">${esc(p.name)}</div>`).join('')}
      </div>`
  });

  G.units.forEach((u, i) => S.push({
    label: `單位介紹：${u.short}`, round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">與會單位介紹 ${i + 1}/${G.units.length}</div>
      <div style="position:absolute;left:110px;top:260px;right:200px">
        <h1 class="s-title mid">${esc(u.name)}</h1>
        <div class="big-text" style="margin-top:110px;max-width:1150px">${esc(G.npcs[u.id].intro)}</div>
        <div class="big-text" style="margin-top:20px;font-size:32px;color:#4c3f2f">${u.members} 位夥伴入席</div>
      </div>`
  }));

  S.push({
    label: '規則 1', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">遊戲規則</div>
      <h1 class="s-title small">誰是我的 NPC？</h1>
      <ol class="big-steps" style="margin-top:60px;max-width:1250px">
        <li>共 ${G.rounds.length} 輪，每輪 ${G.rounds.map(r => r.npcs.length).join('～')} 個單位當 <span style="color:var(--pink)">NPC</span>，守在駐點等人來找
          <small>手機會自動告訴你：這一輪你是 NPC 還是玩家</small></li>
        <li>其他人當玩家，每輪只要找到 <span style="color:var(--pink)">1 位 NPC</span>
          <small>手機上有線索卡，看關鍵字猜猜你要找的是誰</small></li>
        <li>問他手機上的<span style="color:var(--pink)">任務題目</span>，聊完跟他要暗號
          <small>每輪探索 ${G.exploreMinutes} 分鐘，接著是「情報大公開」</small></li>
      </ol>`
  });

  S.push({
    label: '規則 2：上菜', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">遊戲規則</div>
      <h1 class="s-title small">找到一位 NPC，就上一道菜！</h1>
      <div style="display:flex;gap:60px;align-items:center;margin-top:40px">
        <div style="flex:none">${A.table(Object.keys(G.npcs).map((id, i) => ({ npc: npc(id), hidden: i > 2, star: i === 0 })), { size: 520, center: '你的桌' })}</div>
        <ol class="big-steps" style="max-width:760px">
          <li>輸入暗號 → 上一道菜<small>每位 NPC 都有一道代表他們的菜</small></li>
          <li>回答選擇題 → 答對升級招牌菜 ⭐<small>每個人的題目都不一樣，要認真聽</small></li>
          <li>兩輪結束 → 打包菜尾<small>把今晚認識的團隊帶回家</small></li>
        </ol>
      </div>`
  });

  G.rounds.forEach(r => {
    const order = [...r.npcs].sort((a, b) => G.npcs[a].station.localeCompare(G.npcs[b].station));
    const unitOrder = [...r.npcs].sort((a, b) => G.npcs[b].code.localeCompare(G.npcs[a].code));
    const players = G.units.filter(u => !r.npcs.includes(u.id)).map(u => u.short);

    S.push({
      label: `${r.name}：部署`, round: r.id, html: () => `
        ${deco()}
        <div class="vlabel s-vlabel">${r.name}</div>
        <h1 class="s-title mid">${r.name}．${r.theme}！</h1>
        <div class="big-text" style="font-size:32px;margin-top:50px">
          NPC 請就位：${unitOrder.map(id => `<span class="tag" style="font-size:28px;margin:0 6px">${esc(unitShort(id))}</span>`).join('')}
        </div>
        <div class="big-text" style="font-size:26px;margin-top:6px;color:#4c3f2f">玩家：${esc(players.join('、'))}＋所有旅人</div>
        <div class="grid" style="grid-template-columns:repeat(${order.length},1fr);margin-top:30px;margin-right:60px">
          ${order.map(id => { const n = npc(id); return `<div class="role-card">${A.plate(n)}<div class="r">${esc(n.role)}</div><div class="st">${esc(n.station)}</div></div>`; }).join('')}
        </div>`
    });

    S.push({
      label: `${r.name}：探索計時`, round: r.id, kind: 'timer', html: () => `
        ${A.burst(A.C.pink, 'deco', 'width:260px;right:-60px;top:-60px')}
        ${A.leaf(A.C.lime, 'deco', 'width:70px;left:40px;bottom:60px;transform:rotate(-30deg)')}
        ${A.bird('deco', 'width:240px;right:-40px;bottom:30px;transform:scaleX(-1)', A.C.yellow)}
        <div class="vlabel s-vlabel" style="right:auto;left:40px">${r.name}</div>
        <div style="text-align:center;padding-top:60px">
          <h1 class="s-title small" style="transform:rotate(-3deg);transform-origin:center">${r.name}．${r.theme}｜探索倒數</h1>
          <div class="clock" data-clock style="font-size:300px;margin-top:40px">--:--</div>
          <div class="big-text" style="font-size:36px;margin-top:30px">看線索找到你的 NPC → 問任務題目 → 拿暗號上菜 → 回答選擇題</div>
        </div>`
    });

    r.npcs.forEach((id, i) => {
      const n = npc(id);
      S.push({
        label: `${r.name}：情報大公開 ${i + 1}（${n.role}）`, round: r.id, kind: 'reveal', html: () => `
          ${A.leaf(A.C.lime, 'deco', 'width:60px;left:30px;bottom:40px;transform:rotate(-30deg)')}
          ${A.bird('deco', 'width:200px;right:-30px;bottom:20px;transform:scaleX(-1)', A.C.yellow)}
          <div class="vlabel s-vlabel">情報大公開 ${i + 1}/${r.npcs.length}</div>
          <div style="display:flex;gap:56px;align-items:flex-start">
            <div class="role-card" style="flex:none;width:340px">${A.plate(n)}<div class="r">${esc(n.role)}</div><div class="st">${esc(n.station)}</div></div>
            <div style="flex:1;margin-right:60px">
              <div class="s-kicker" style="color:var(--pink)">總鋪師提問</div>
              <div class="reveal-q">剛剛找到「${esc(n.role)}」的玩家，<br>你們解鎖了什麼情報？</div>
              <div class="big-text" style="font-size:30px;margin-top:14px;color:#4c3f2f">追問：${esc(n.questions[0].q)}</div>
              <div class="reveal-box reveal-target" style="margin-top:26px">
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

  S.push({
    label: '結尾：乾杯', round: G.rounds.length, html: () => `
      ${deco()}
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

  return S;
};
