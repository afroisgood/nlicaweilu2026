/* 誰是我的 NPC — 大螢幕（顯示端）
 * 平常由主控台（control.html）遙控；網路斷線時可用本機鍵盤：
 * ← → 換頁｜R 揭曉｜F 全螢幕
 */
(function () {
  const A = window.ART;
  document.getElementById('defs').innerHTML = A.defs;
  let slides = window.buildSlides();
  // 出席狀況改變：缺席的 NPC 不上台，重新產生投影片
  ATTEND.onChange(() => { slides = window.buildSlides(); cur = -1; });

  const stage = document.getElementById('stage');
  // 縮放到能完整放下 1600×900 版面，再把舞台延展成螢幕的比例，讓畫面鋪滿、不偏移也不裁切
  function fit() {
    const k = Math.min(innerWidth / 1600, innerHeight / 900);
    stage.style.width = innerWidth / k + 'px';
    stage.style.height = innerHeight / k + 'px';
    stage.style.transform = `scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  let cur = -1, revealed = false, timer = null;

  function show(i, reveal) {
    i = Math.max(0, Math.min(slides.length - 1, i | 0));
    if (i !== cur) {
      cur = i;
      stage.innerHTML = `<div class="slide"><div class="slide-box">${slides[cur].html()}</div></div><div class="mini-clock hidden" id="miniClock"></div>`;
      // 貼邊的佈景和直排標籤移到全螢幕那一層，才會貼齊真正的螢幕邊緣
      const box = stage.querySelector('.slide-box');
      box.querySelectorAll(':scope > .edge, :scope > .s-vlabel').forEach(el => box.parentNode.insertBefore(el, box));
      if (typeof found !== 'undefined') window.renderBigTables(stage, found);
    }
    revealed = !!reveal;
    stage.querySelectorAll('.reveal-target').forEach(el => el.classList.toggle('hide', !revealed));
    document.getElementById('pageNo').textContent = `${cur + 1}/${slides.length}`;
    tick();
  }

  function tick() {
    const ms = SYNC.remainingMs(timer);
    const started = timer && (timer.running || timer.remainingMs > 0);
    stage.querySelectorAll('[data-clock]').forEach(el => {
      el.textContent = !started ? '--:--' : ms <= 0 ? '時間到！' : SYNC.fmt(ms);
      el.classList.toggle('done', started && ms <= 0);
    });
    const mini = document.getElementById('miniClock');
    if (mini) {
      const showMini = timer && timer.running && slides[cur].kind !== 'timer';
      mini.classList.toggle('hidden', !showMini);
      stage.classList.toggle('clock-on', !!showMini);
      if (showMini) mini.textContent = ms <= 0 ? '時間到！' : '⏱ ' + SYNC.fmt(ms);
    }
  }
  setInterval(tick, 250);

  // 全場大桌：有人找到 NPC 就即時上菜
  let found = {};
  SYNC.subscribeFound(f => { found = f; window.renderBigTables(stage, found); });

  // 遙控
  const dot = document.getElementById('status');
  SYNC.subscribe((pub, status) => {
    dot.dataset.s = status;
    dot.title = { online: '已連線主控台', offline: '連線中斷，可用鍵盤操作', local: '本機模式（未設定 Firebase）', connecting: '連線中…', denied: '沒有讀取權限' }[status] || status;
    timer = pub.timer;
    show(pub.slide, pub.reveal);
  });

  // 本機鍵盤備援（只改這台螢幕，主控台下一次操作會覆蓋）
  addEventListener('keydown', e => {
    if (['ArrowRight', 'PageDown'].includes(e.key)) show(cur + 1, false);
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) show(cur - 1, false);
    else if (e.key === 'r' || e.key === 'R' || e.key === ' ') { e.preventDefault(); show(cur, !revealed); }
    else if (e.key === 'f' || e.key === 'F') full();
  });
  function full() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  document.getElementById('fullBtn').onclick = full;
})();
