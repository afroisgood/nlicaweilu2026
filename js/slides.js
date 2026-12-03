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


  S.push({
    label: '規則 1', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">遊戲規則</div>
      <h1 class="s-title small">誰是我的 NPC？</h1>
      <ol class="big-steps" style="margin-top:60px;max-width:1250px">
        <li>共 ${G.rounds.length} 輪，每輪 ${[...new Set(G.rounds.map(r => r.npcs.length))].sort((x, y) => x - y).join('～')} 個單位當 <span style="color:var(--pink)">NPC</span>，守在駐點等人來找
          <small>手機會自動告訴你：這一輪你是 NPC 還是玩家</small></li>
        <li>其他人當玩家，每輪只要找到 <span style="color:var(--pink)">1 位 NPC</span>
          <small>手機上有線索卡，看關鍵字猜猜你要找的是誰</small></li>
        <li>問他手機上的<span style="color:var(--pink)">任務題目</span>，記下答案再跟他要暗號
          <small>每輪探索 ${G.exploreMinutes} 分鐘，接著是「情報大公開」</small></li>
      </ol>`
  });

  S.push({
    label: '規則 2：上菜', round: 0, html: () => `
      ${deco()}
      <div class="vlabel s-vlabel">遊戲規則</div>
      <h1 class="s-title small">找到一位 NPC，就上一道菜！</h1>
      <div style="display:flex;gap:60px;align-items:center;margin-top:40px">
        <div style="flex:none">${A.table(Object.keys(G.npcs).map((id, i) => ({ npc: npc(id), hidden: i > 2, badge: i <= 2 ? (3 - i) + ' 人' : '' })), { size: 520, center: '全場大桌' })}</div>
        <ol class="big-steps" style="max-width:760px">
          <li>用一句話記下他的回答<small>每個人的題目都不一樣，情報大公開時分享</small></li>
          <li>給 NPC 看筆記、輸入暗號 → 上一道菜<small>每位 NPC 都有一道代表他們的菜</small></li>
          <li>大家一起把全場大桌上滿！<small>任何人找到 NPC，那道菜就會出現在大螢幕上</small></li>
        </ol>
      </div>`
  });

  G.rounds.forEach(r => {
    const order = [...r.npcs].sort((a, b) => G.npcs[a].station.localeCompare(G.npcs[b].station));

    S.push({
      label: `${r.name}：部署`, round: r.id, html: () => `
        ${deco()}
        <div class="vlabel s-vlabel">${r.name}</div>
        <h1 class="s-title mid">${r.name}．${r.theme}！</h1>
        <div class="grid" style="grid-template-columns:repeat(${order.length},1fr);margin-top:90px;margin-right:60px">
          ${order.map(id => { const n = npc(id); return `<div class="role-card">${A.plate(n)}<div class="r" style="font-size:${order.length > 4 ? 38 : 48}px;white-space:nowrap">${esc(n.role)}</div><div class="st">${esc(n.station)}</div></div>`; }).join('')}
        </div>`
    });

    S.push({
      label: `${r.name}：探索計時`, round: r.id, kind: 'timer', html: () => `
        ${A.burst(A.C.pink, 'deco', 'width:260px;right:-60px;top:-60px')}
        ${A.leaf(A.C.lime, 'deco', 'width:70px;left:40px;bottom:60px;transform:rotate(-30deg)')}
        <div class="vlabel s-vlabel" style="right:auto;left:40px">${r.name}</div>
        <div style="display:flex;align-items:center;gap:30px;height:100%;padding-left:40px">
          <div style="flex:1;text-align:center">
            <h1 class="s-title small" style="transform:rotate(-3deg);transform-origin:center;font-size:54px">${r.name}．${r.theme}｜探索倒數</h1>
            <div class="clock" data-clock style="font-size:220px;margin-top:30px">--:--</div>
            <div class="big-text" style="font-size:28px;margin-top:24px">看線索找到 NPC → 問題目 → 記下答案 → 拿暗號上菜</div>
          </div>
          <div style="flex:none;text-align:center">
            <div data-bigtable data-size="600"></div>
            <div class="big-text" style="font-size:26px;margin-top:-10px" data-bigcount></div>
          </div>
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
              <div class="big-text" style="font-size:30px;margin-top:14px;color:#4c3f2f">追問：${esc(n.questions[0])}</div>
              <div class="reveal-box reveal-target" style="margin-top:26px">
                <div class="u">${esc(n.unit)}</div>
                <div style="font-size:32px;font-weight:900;margin-top:6px">🍽 ${esc(n.dish)}</div>
                <dl>
                  ${[['他們在做什麼', n.intel.summary], ['今年最得意', n.intel.proud], ['今年最血淚', n.intel.pain], ['天馬行空的計畫', n.intel.dream]]
                    .filter(r => r[1]).slice(0, 3).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}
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
        <div style="flex:none"><div data-bigtable data-size="680"></div></div>
        <div>
          <h1 class="s-title mid">今年辛苦了，<br>乾杯！</h1>
          <p class="big-text" style="font-size:34px;margin-top:40px" data-bigcount></p>
          <p class="big-text" style="font-size:34px;margin-top:70px">手機點「看菜單．打包菜尾」<br>截圖帶回家，明年一起找隊友！</p>
          <p class="big-text" style="font-size:30px;color:var(--pink)">接下來：邊吃邊抽獎 🎁</p>
        </div>
      </div>`
  });

  return S;
};

/* 全場大桌：把 found 紀錄畫成一張圓桌（大螢幕、主控台共用） */
window.renderBigTables = function (root, found) {
  const G = window.GAME, A = window.ART;
  const counts = SYNC.foundCounts(found);
  const ids = G.rounds.flatMap(r => r.npcs);
  const served = ids.filter(id => counts[id]).length;
  const people = Object.keys(found || {}).length;
  (root || document).querySelectorAll('[data-bigtable]').forEach(el => {
    const prev = JSON.parse(el.dataset.prev || '{}');
    const dishes = ids.map(id => ({
      npc: Object.assign({ id }, G.npcs[id]),
      hidden: !counts[id],
      badge: counts[id] ? counts[id] + ' 人' : '',
      fresh: counts[id] && !prev[id] && el.dataset.prev !== undefined
    }));
    el.innerHTML = A.table(dishes, { size: +el.dataset.size || 560, center: served === ids.length ? '菜都<br>上齊了！' : `全場大桌<br><small style="font-size:.7em;color:var(--black)">${served}/${ids.length} 道</small>` });
    el.dataset.prev = JSON.stringify(counts);
  });
  (root || document).querySelectorAll('[data-bigcount]').forEach(el => {
    el.innerHTML = `全場已上 <span style="color:var(--pink)">${served} / ${ids.length}</span> 道菜．${people} 組人上過菜`;
  });
};
