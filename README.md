# nlicaweilu2026
花蓮縣文化局地方實踐大圍爐｜「誰是我的 NPC」辦桌互動網頁

## 四個頁面

| 網址 | 給誰用 | 內容 |
|---|---|---|
| `index.html` | 參加者手機 | 用紙本密碼登入 → 依輪次顯示 NPC 或玩家畫面 → 輸入暗號上菜、答題拿招牌菜 → 打包菜尾 |
| `screen.html` | 投影電腦 | 大螢幕。由主控台遙控，不用在這台電腦上操作 |
| `control.html` | 主持人（手機或另一台電腦） | 主控台：換頁、揭曉答案、倒數計時（開始／暫停／±1 分／重設） |
| `print.html` | 工作人員 | 紙本密碼紙條（含自動登入 QR Code）＋ NPC 駐點立牌 |

## 遊戲流程（方案一：NPC 輪班制）

| 輪次 | NPC | 玩家 |
|---|---|---|
| 第一輪．開桌 | 女仕女事工坊「染織師」A、秀林鄉部落交流協會「木匠」B、蕨境有光藝文工作室「植物煉金師」C、星辰花園「觀星農夫」D | 另外 3 個單位＋所有個人 |
| 第二輪．壓軸 | 舞鶴茶韻．族群共生「茶的記錄者」A、活力班「訓練師」B、伴多 bando Studio「神秘甜點師」C | 另外 4 個單位＋所有個人 |

- 主持人在主控台切到「第二輪：部署」時，所有手機會自動切換到第二輪。
- 每位玩家每輪只找 1 位指定的 NPC，任務一步一頁：看線索 → 找到 NPC 問題目 → 輸入暗號 → 回答選擇題 → 完成。

## Firebase 設定（讓主控台能遙控大螢幕和手機）

1. 到 Firebase 主控台 → 你的專案 → **Realtime Database** → 建立資料庫（地區選新加坡 `asia-southeast1`，以「鎖定模式」開始）。
2. 到「規則」分頁，貼上以下內容，把 `你的PIN` 換成你的主控 PIN（保留後面的冒號），按「發布」：

   ```json
   {
     "rules": {
       "banquet1204": {
         ".write": "newData.child('k').isString() && newData.child('k').val().beginsWith('你的PIN:') && newData.child('k').val() !== data.child('k').val()",
         "pub": { ".read": true },
         "found": {
           ".read": true,
           "$login": {
             "$npc": {
               ".write": "!data.exists() && newData.isNumber()",
               ".validate": "$login.matches(/^[A-Z]{2}[0-9]{2}$/)"
             }
           }
         }
       }
     }
   }
   ```

   - 主控台每次操作都會送出一組以 PIN 開頭、每次都不同的金鑰，只有知道 PIN 的人能遙控大螢幕。
   - 參加者的手機只能在 `found` 底下新增「我找到了某位 NPC」的紀錄（全場大桌），不能修改或刪除。

3. 複製資料庫網址（像 `https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app`），填進 `js/config.js` 的 `dbUrl`。
4. 主持人打開 `control.html`，輸入同一組 PIN，就可以開始遙控。

PIN 只存在 Firebase 規則和主持人的手機裡，不會出現在網站原始碼中。

沒有設定 Firebase 時，主控台只能遙控「同一台電腦、同一個瀏覽器」開的大螢幕（測試用）。

## 大螢幕備援

萬一網路斷線，投影電腦上的鍵盤仍可操作：`←` `→` 換頁、`R` 揭曉、`F` 全螢幕（主控台下一次操作會覆蓋）。

## 修改內容

所有文字、登入密碼、暗號、駐點、線索、題目都在 `js/data.js`。

## 測試

網址加上 `?reset` 會清除該手機的紀錄，例如 `index.html?reset`。
