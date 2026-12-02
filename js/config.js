/* 主控台 ↔ 大螢幕 ↔ 手機 的即時同步設定
 *
 * dbUrl：Firebase Realtime Database 的網址，例如
 *   'https://你的專案-default-rtdb.asia-southeast1.firebasedatabase.app'
 * 留空時改用「同一台電腦、同一個瀏覽器」的本機同步（只適合測試）。
 *
 * 主控 PIN 不寫在這裡：它只存在 Firebase 的安全規則和主持人的主控台裡。
 */
window.SYNC_CONFIG = {
  dbUrl: 'https://weilu2026-default-rtdb.asia-southeast1.firebasedatabase.app',
  path: 'banquet1204'
};
