/* 地方實踐大圍爐｜誰是我的 NPC — 遊戲資料
 * 內容整理自報名表；要修改文字、暗號、駐點，只需要改這個檔案。
 */
window.GAME = {
  title: '地方實踐大圍爐',
  game: '誰是我的 NPC',
  date: '12.4 FRI. 18:30–20:40',
  venue: '豐田大同戲院',

  // 每輪設定：回合密碼由大螢幕公布，玩家輸入後解鎖該輪
  rounds: [
    {
      id: 1, name: '第一輪', theme: '開桌', password: '168', passwordHint: '一路發',
      npcs: ['ganana', 'nushi', 'xiulin', 'fern'],
      // 玩家隊伍：[主線目標, 支線目標]
      targets: {
        tea: ['ganana', 'xiulin'],
        vitality: ['nushi', 'fern'],
        bando: ['xiulin', 'ganana'],
        s1: ['fern', 'nushi'],
        s2: ['ganana', 'nushi'],
        s3: ['xiulin', 'fern']
      }
    },
    {
      id: 2, name: '第二輪', theme: '壓軸', password: '888', passwordHint: '發發發',
      npcs: ['tea', 'vitality', 'bando'],
      targets: {
        ganana: ['tea', 'vitality'],
        nushi: ['vitality', 'bando'],
        xiulin: ['bando', 'tea'],
        fern: ['tea', 'bando'],
        s1: ['vitality', 'tea'],
        s2: ['bando', 'vitality'],
        s3: ['vitality', 'bando']
      }
    }
  ],

  // 探索時間（分鐘）與線索解鎖時間點（解鎖該輪後經過的分鐘數）
  exploreMinutes: 12,
  clueUnlockAt: [0, 4, 8],

  // 入席隊伍
  teams: [
    { id: 'ganana', name: '迦納納部落發展協會', short: '迦納納', members: 1 },
    { id: 'nushi', name: '女仕女事工坊', short: '女仕女事', members: 3 },
    { id: 'xiulin', name: '秀林鄉部落交流協會', short: '秀林', members: 1 },
    { id: 'fern', name: '蕨境有光藝文工作室', short: '蕨境有光', members: 1 },
    { id: 'tea', name: '舞鶴茶韻．族群共生', short: '舞鶴茶韻', members: 2 },
    { id: 'vitality', name: '活力班', short: '活力班', members: 2 },
    { id: 'bando', name: '伴多 bando Studio', short: '伴多', members: 3 },
    { id: 's1', name: '散客一桌', short: '散客一桌', squad: true, roster: ['宋淑O', '張O', '林宜O'] },
    { id: 's2', name: '散客二桌', short: '散客二桌', squad: true, roster: ['卓O', '楊培O', '范新O'] },
    { id: 's3', name: '散客三桌', short: '散客三桌', squad: true, roster: ['林庭O', '黃映O', '楊庭O', '葉士O'] }
  ],

  // NPC（每個地方團隊）
  npcs: {
    ganana: {
      unit: '花蓮縣瑞穗鄉迦納納部落發展協會',
      role: '巡山員', dish: '古道山珍拼盤', dishNote: '辦桌第一道：冷盤',
      art: 'mountain', color: 'green',
      code: '4718', station: '駐點 A',
      clues: ['走在祖先走過的路上', '森林裡的巡邏隊', '全國八個分署，只選出一個'],
      tasks: ['問他們：拿到全國特優，背後最關鍵的一件事是什麼？', '問他們：「評鑑爹斯」到底有多累？'],
      quiz: { q: '他們從哪一年開始，以部落古道為主軸展開行動？', options: ['105 年', '108 年', '110 年', '113 年'], answer: 2 },
      intel: {
        summary: '110 年起，部落世代以古道為主軸，一起做古道周邊生態調查、森林巡護、文化調查與文化導覽。',
        proud: '榮獲林保署社區林業計畫評鑑「全國特優」——全國八個分署，各只取一個單位！',
        pain: '評鑑爹斯。',
        partner: '牛犁或 BTS',
        contact: '粉專架設中'
      },
      intro: '以部落古道為主軸，世代一起守護山林與文化。'
    },
    nushi: {
      unit: '女仕女事工坊',
      role: '染織師', dish: '草木五彩什錦', dishNote: '草木染出來的顏色',
      art: 'cloth', color: 'pink',
      code: '2586', station: '駐點 B',
      clues: ['草木的顏色', '讓地方媽媽有工作', '書本也會穿外套'],
      tasks: ['問她們：怎麼替地方媽媽創造工作機會？', '問她們：傳統工藝要怎麼一代一代傳下去？'],
      quiz: { q: '女仕女事的織品，顏色是怎麼來的？', options: ['草木染', '化學染料', '數位印刷', '手繪上色'], answer: 0 },
      intel: {
        summary: '創造地方媽媽的就業機會，也傳承傳統工藝。',
        proud: '創造地方媽媽的就業機會、傳統工藝傳承。',
        pain: '創造地方媽媽的就業機會——最得意的事，也是最血淚的事。',
        partner: '除了牛犁還是牛犁 🤗',
        contact: 'Google 搜尋「女仕女事」',
        works: '草木染織品（書衣）、時節飲食萬年曆'
      },
      intro: '用草木染與傳統工藝，替地方媽媽創造工作。'
    },
    xiulin: {
      unit: '花蓮縣秀林鄉部落交流協會',
      role: '木匠', dish: '柳杉木桶米糕', dishNote: '台灣柳杉蒸出來的',
      art: 'wood', color: 'orange',
      code: '3942', station: '駐點 C',
      clues: ['會唱歌的木頭', '台灣自己種的樹', '把木頭帶進樂齡中心'],
      tasks: ['問他：國產材跟進口木頭差在哪裡？', '問他：在花蓮市集擺攤沒賣掉的那天，發生了什麼事？'],
      quiz: { q: '他們用台灣柳杉做出了什麼？', options: ['筷子', '藍芽小音箱', '木椅', '鉛筆'], answer: 1 },
      intel: {
        summary: '推廣國產木材：透過產品設計與製作參加市集，也走進秀林鄉樂齡中心及文健站，讓長者認識國產材。',
        proud: '（他說沒有——那就由你來問出一件！）',
        pain: '在花蓮的市集，產品沒賣掉。',
        partner: '大家都可以！',
        contact: 'FB「木洄灣工坊」',
        works: '臺灣柳杉藍芽小音箱'
      },
      intro: '推廣國產木材，讓長輩和市集都認識台灣的樹。'
    },
    fern: {
      unit: '蕨境有光藝文工作室',
      role: '植物煉金師', dish: '涼拌過貓', dishNote: '過貓就是一種蕨',
      art: 'fern', color: 'blue',
      code: '5167', station: '駐點 D',
      clues: ['用陽光印出來的照片', '一種比恐龍還古老的植物', '藍色的花蓮圖像'],
      tasks: ['問他：藍曬是怎麼用陽光把圖像印出來的？', '問他：串連地方協會的時候，最常遇到什麼事？'],
      quiz: { q: '他們用哪一種技法「採集」花蓮的地方圖像？', options: ['版畫', '水彩', '藍曬', '刺繡'], answer: 2 },
      intel: {
        summary: '長期發展地方品牌、挖掘地方特色、串連地方協會。專長是工藝、蕨類培育與加工。',
        proud: '（暫無——今晚現場挖一個出來！）',
        pain: '（暫無——今晚現場挖一個出來！）',
        partner: '工藝師、蕨類培育、加工相關夥伴',
        contact: 'IG：fernlight.art',
        works: '用藍曬採集花蓮地方圖像'
      },
      intro: '培育蕨類、用藍曬採集花蓮的地方圖像。'
    },
    tea: {
      unit: '舞鶴茶韻．族群共生｜瑞穗族群茶飲食文化記憶調查計畫',
      role: '茶的記錄者', dish: '蜜香紅茶燻雞', dishNote: '舞鶴蜜香紅茶入菜',
      art: 'tea', color: 'red',
      code: '6253', station: '駐點 A',
      clues: ['被小綠葉蟬咬過，反而更香', '不同族群，同一杯茶', '把瑞穗的產業故事寫下來'],
      tasks: ['問他們：在鄉下，要怎麼靠專業生活下去？', '問他們：這次調查裡，聽到最難忘的一段茶的記憶是什麼？'],
      quiz: { q: '他們的「舞鶴蜜香紅茶綜合茶盒」集結了誰的茶？', options: ['外縣市的大茶廠', '進口茶葉', '一起做生態調查與友善措施的農家', '自家單一茶園'], answer: 2 },
      intel: {
        summary: '瑞穗有許多值得撰寫及轉譯的產業文化故事，希望由在地人持續累積價值，進而發揚光大。',
        proud: '能有機會讓自己的專業服務地方。',
        pain: '鄉下很難賺錢。',
        partner: '有機會都能嘗試！農業、生態、企管背景，也有媒體與驗證經驗。',
        contact: 'FB 粉專「舞鶴茶韻」',
        wish: '辛苦了，希望大家能夠吃飽睡飽、身心都健康。'
      },
      intro: '調查瑞穗各族群的茶飲食記憶，把產業故事寫下來。'
    },
    vitality: {
      unit: '活力班',
      role: '訓練師', dish: '全家福', dishNote: '大家一起撐起來的一道菜',
      art: 'whistle', color: 'purple',
      code: '7381', station: '駐點 B',
      clues: ['從學生變成老師', '一個人身兼好幾職', '面紙盒、鏡子、聖誕裝飾'],
      tasks: ['問他們：怎麼讓學員一步步變成助教？', '問他們：人手不夠的時候，是怎麼撐過去的？'],
      quiz: { q: '活力班今年最得意的一件事是？', options: ['培訓大家成為助教', '蓋了一間新教室', '拿到全國冠軍', '出版了一本書'], answer: 0 },
      intel: {
        summary: '核心理念是關懷、互助與共同參與。這一年透過課程與活動認識更多朋友，也體會到社區凝聚力的重要。',
        proud: '培訓大家成為助教，讓每個人都有機會發揮自己的能力與專長，從學習到付出。',
        pain: '人力不足，常常一人身兼多職——也因此更懂團隊合作與互相支持。',
        partner: '歡迎一起來！',
        contact: '現場直接認識他們',
        works: '手作課程：從面紙盒鏡子做到聖誕裝飾'
      },
      intro: '關懷、互助、共同參與，把學員培養成助教。'
    },
    bando: {
      unit: '伴多 bando Studio',
      role: '神秘甜點師', dish: '神秘甜湯', dishNote: '辦桌最後一道：甜湯',
      art: 'mystery', color: 'black',
      code: '8824', station: '駐點 C',
      clues: ['秘密', '你現在就在他們家', '甜點、親子空間，還有手指滑板'],
      tasks: ['問他們：在一座老戲院裡開甜點工作室，是什麼感覺？', '問他們：報名表為什麼全部都填「秘密」？'],
      quiz: { q: '伴多 bando Studio 進駐在哪裡？', options: ['花蓮火車站', '豐田大同戲院', '東華大學', '七星潭'], answer: 1 },
      intel: {
        summary: '進駐豐田大同戲院的甜點工作室，有親子遊戲空間、甜點飲料，也接蛋糕訂製。',
        proud: '秘密。',
        pain: '秘密。',
        partner: '秘密。',
        contact: 'IG：Bandostudio28',
        motto: '先報名再說。'
      },
      intro: '今晚的地主隊——就在大同戲院裡。'
    }
  }
};
