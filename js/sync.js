/* 即時同步：Firebase Realtime Database（REST + 串流），未設定時退回本機同步
 *
 * 公開狀態 pub = {
 *   slide: 0,                // 大螢幕目前頁碼
 *   reveal: false,           // 情報大公開是否揭曉
 *   round: 0,                // 目前輪次（0 = 尚未開始）
 *   timer: { running, remainingMs, setAt }  // setAt 為伺服器時間
 * }
 */
(function () {
  const cfg = window.SYNC_CONFIG || {};
  const base = (cfg.dbUrl || '').replace(/\/+$/, '');
  const path = cfg.path || 'banquet1204';
  const mode = base ? 'firebase' : 'local';
  const LKEY = 'banquet-pub-local';

  const DEFAULT = { slide: 0, reveal: false, round: 0, timer: { running: false, remainingMs: 0, setAt: 0 } };
  const listeners = [];
  let pub = Object.assign({}, DEFAULT);
  let status = 'connecting';

  function emit() { listeners.forEach(f => f(pub, status)); }
  function setStatus(s) { if (s !== status) { status = s; emit(); } }
  function apply(data) {
    pub = Object.assign({}, DEFAULT, data || {});
    pub.timer = Object.assign({}, DEFAULT.timer, (data && data.timer) || {});
    emit();
  }

  // 依 REST 串流的 put / patch 事件更新本地資料
  function setIn(obj, p, val) {
    const keys = p.split('/').filter(Boolean);
    if (!keys.length) return val;
    obj = Object.assign({}, obj || {});
    let o = obj;
    keys.slice(0, -1).forEach(k => { o[k] = Object.assign({}, o[k] || {}); o = o[k]; });
    o[keys[keys.length - 1]] = val;
    return obj;
  }

  function startFirebase() {
    let raw = {};
    let es;
    function connect() {
      es = new EventSource(`${base}/${path}/pub.json`);
      es.addEventListener('put', e => {
        const m = JSON.parse(e.data); raw = setIn(raw, m.path, m.data); setStatus('online'); apply(raw);
      });
      es.addEventListener('patch', e => {
        const m = JSON.parse(e.data);
        Object.keys(m.data || {}).forEach(k => { raw = setIn(raw, (m.path === '/' ? '' : m.path) + '/' + k, m.data[k]); });
        setStatus('online'); apply(raw);
      });
      es.addEventListener('keep-alive', () => setStatus('online'));
      es.onopen = () => setStatus('online');
      es.onerror = () => setStatus('offline');
      es.addEventListener('cancel', () => setStatus('denied'));
    }
    connect();
  }

  function startLocal() {
    try { apply(JSON.parse(localStorage.getItem(LKEY))); } catch (e) { apply(null); }
    status = 'local';
    addEventListener('storage', e => { if (e.key === LKEY) { try { apply(JSON.parse(e.newValue)); } catch (_) {} } });
    emit();
  }

  // 主控台送出新狀態
  async function publish(next, pin) {
    const body = JSON.parse(JSON.stringify(next));
    if (mode === 'firebase') {
      if (body.timer) body.timer.setAt = { '.sv': 'timestamp' };
      const res = await fetch(`${base}/${path}.json`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ k: writeKey(pin), pin: String(pin || ''), pub: body })
      });
      if (res.status === 401 || res.status === 403) throw new Error('被 Firebase 拒絕（' + res.status + '）：請確認主控台的 PIN 和 Firebase 規則裡的 PIN 一致');
      if (!res.ok) throw new Error('連線失敗（' + res.status + '）');
      return;
    }
    if (body.timer) body.timer.setAt = Date.now();
    localStorage.setItem(LKEY, JSON.stringify(body));
    apply(body);
  }

  // 每次寫入都帶一組「PIN:時間:亂數」的金鑰；Firebase 規則要求它以正確 PIN 開頭、且每次都不同
  function writeKey(pin) { return `${pin}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`; }

  // ---------- 全場上菜紀錄：found/{登入密碼}/{NPC} = 時間 ----------
  const FKEY = 'banquet-found-local';
  const fListeners = [];
  let found = {}, foundStarted = false;
  function emitFound() { fListeners.forEach(f => f(found)); }
  function startFound() {
    if (foundStarted) return; foundStarted = true;
    if (mode === 'firebase') {
      let raw = {};
      const es = new EventSource(`${base}/${path}/found.json`);
      es.addEventListener('put', e => { const m = JSON.parse(e.data); raw = setIn(raw, m.path, m.data) || {}; found = raw; emitFound(); });
      es.addEventListener('patch', e => {
        const m = JSON.parse(e.data);
        Object.keys(m.data || {}).forEach(k => { raw = setIn(raw, (m.path === '/' ? '' : m.path) + '/' + k, m.data[k]) || {}; });
        found = raw; emitFound();
      });
    } else {
      try { found = JSON.parse(localStorage.getItem(FKEY)) || {}; } catch (e) { found = {}; }
      addEventListener('storage', e => { if (e.key === FKEY) { try { found = JSON.parse(e.newValue) || {}; } catch (_) { found = {}; } emitFound(); } });
    }
  }
  async function reportFound(login, npcId) {
    if (mode === 'firebase') {
      const res = await fetch(`${base}/${path}/found/${encodeURIComponent(login)}/${encodeURIComponent(npcId)}.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ '.sv': 'timestamp' })
      });
      return res.ok;
    }
    found = JSON.parse(JSON.stringify(found));
    (found[login] = found[login] || {})[npcId] = Date.now();
    localStorage.setItem(FKEY, JSON.stringify(found)); emitFound();
    return true;
  }
  async function clearFound(pin) {
    if (mode === 'firebase') {
      const res = await fetch(`${base}/${path}.json`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ k: writeKey(pin), pin: String(pin || ''), found: null })
      });
      if (res.status === 401 || res.status === 403) throw new Error('收回大桌被 Firebase 拒絕（' + res.status + '）：請確認 PIN 和 Firebase 規則一致');
      if (!res.ok) throw new Error('收回大桌失敗（' + res.status + '）');
      return;
    }
    found = {}; localStorage.setItem(FKEY, '{}'); emitFound();
  }
  // 每位 NPC 被幾組人找到
  function foundCounts(f) {
    const c = {};
    Object.values(f || {}).forEach(byNpc => Object.keys(byNpc || {}).forEach(id => { c[id] = (c[id] || 0) + 1; }));
    return c;
  }

  function remainingMs(timer) {
    if (!timer) return 0;
    if (!timer.running) return Math.max(0, timer.remainingMs || 0);
    return Math.max(0, (timer.remainingMs || 0) - (Date.now() - (timer.setAt || Date.now())));
  }

  function fmt(ms) {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  window.SYNC = {
    version: '20261203d',
    mode,
    get pub() { return pub; },
    get status() { return status; },
    subscribe(f) { listeners.push(f); f(pub, status); },
    subscribeFound(f) { startFound(); fListeners.push(f); f(found); },
    get found() { return found; },
    publish, remainingMs, fmt, reportFound, clearFound, foundCounts
  };

  mode === 'firebase' ? startFirebase() : startLocal();
})();
