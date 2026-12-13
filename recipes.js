/**
 * CookHands AI — 台灣日常家常食譜資料庫與 AI 標籤映射表
 * 提供食材分類、同義詞、視覺模型類別映射，以及步驟級建議計時資料。
 */

window.COOKHANDS_DATA = {
  ingredientCategories: [
    {
      id: "protein",
      name: "蛋豆肉類",
      items: ["雞蛋", "嫩豆腐", "雞胸肉", "培根", "火腿", "豬肉片"]
    },
    {
      id: "veggie",
      name: "常見蔬菜",
      items: ["番茄", "高麗菜", "洋蔥", "青蔥", "馬鈴薯", "紅蘿蔔", "玉米粒", "大蒜"]
    },
    {
      id: "staple",
      name: "主食與乳品",
      items: ["白飯", "吐司", "起司", "泡麵", "奶油"]
    }
  ],

  // 支援英文影像模型 (MobileNet / COCO) 與中文同義詞映射
  visionLabelMap: [
    { keywords: ["tomato", "cherry tomato"], ingredient: "番茄", confidenceBoost: 1 },
    { keywords: ["egg", "omelet", "yolk"], ingredient: "雞蛋", confidenceBoost: 1 },
    { keywords: ["cabbage", "head cabbage", "lettuce", "broccoli", "bok choy"], ingredient: "高麗菜", confidenceBoost: 0.9 },
    { keywords: ["onion", "shallot"], ingredient: "洋蔥", confidenceBoost: 0.95 },
    { keywords: ["scallion", "green onion", "leek", "chive"], ingredient: "青蔥", confidenceBoost: 0.9 },
    { keywords: ["potato", "mashed potato"], ingredient: "馬鈴薯", confidenceBoost: 0.95 },
    { keywords: ["carrot"], ingredient: "紅蘿蔔", confidenceBoost: 1 },
    { keywords: ["corn", "maize"], ingredient: "玉米粒", confidenceBoost: 0.95 },
    { keywords: ["garlic"], ingredient: "大蒜", confidenceBoost: 0.95 },
    { keywords: ["tofu", "bean curd"], ingredient: "嫩豆腐", confidenceBoost: 0.95 },
    { keywords: ["toast", "bread", "bagel", "loaf"], ingredient: "吐司", confidenceBoost: 0.95 },
    { keywords: ["cheese", "cheddar", "mozzarella"], ingredient: "起司", confidenceBoost: 0.95 },
    { keywords: ["bacon", "ham", "meat", "pork", "sausage"], ingredient: "培根", confidenceBoost: 0.85 },
    { keywords: ["rice", "bowl"], ingredient: "白飯", confidenceBoost: 0.8 },
    { keywords: ["noodle", "ramen", "spaghetti"], ingredient: "泡麵", confidenceBoost: 0.85 },
    { keywords: ["chicken", "turkey", "meat"], ingredient: "雞胸肉", confidenceBoost: 0.85 }
  ],

  ingredientAliases: {
    "蛋": "雞蛋",
    "土雞蛋": "雞蛋",
    "牛番茄": "番茄",
    "小番茄": "番茄",
    "西紅柿": "番茄",
    "包心菜": "高麗菜",
    "豆腐": "嫩豆腐",
    "板豆腐": "嫩豆腐",
    "雞肉": "雞胸肉",
    "蔥": "青蔥",
    "蔥花": "青蔥",
    "蒜頭": "大蒜",
    "蒜": "大蒜",
    "米飯": "白飯",
    "飯": "白飯",
    "麵": "泡麵",
    "起士": "起司",
    "乳酪": "起司",
    "玉米": "玉米粒",
    "胡蘿蔔": "紅蘿蔔"
  },

  recipes: [
    {
      id: "tomato-egg",
      title: "國民經典番茄炒蛋",
      tag: "10 分鐘快手菜",
      difficulty: "簡單",
      prepMinutes: 10,
      calories: "260 kcal",
      emoji: "🍅",
      ingredients: ["番茄", "雞蛋", "青蔥", "大蒜"],
      optional: ["青蔥", "大蒜"],
      steps: [
        {
          title: "食材備料與打蛋",
          instruction: "番茄洗淨切塊（約一口大小）；雞蛋 3 顆打入碗中，加少許鹽與一大匙清水打散，這樣炒出來更滑嫩。",
          tip: "加一點點水或太白粉水，蛋液不易炒老。",
          timerSeconds: 0
        },
        {
          title: "熱鍋炒出蓬鬆滑蛋",
          instruction: "中火熱鍋加油，倒入蛋液後等待約 10 秒底部凝固，用鍋鏟輕推成大片半熟滑蛋，先盛出備用。",
          tip: "七分熟就可以先盛起來，避免最後過熟變乾。",
          timerSeconds: 45
        },
        {
          title: "拌炒番茄釋放茄紅素",
          instruction: "原鍋補少許油爆香蒜末，放入番茄塊中火拌炒至微軟出汁，加入 2 大匙水與 1 小匙番茄醬或砂糖提味。",
          tip: "加少許糖能中和番茄酸味，色澤更誘人。",
          timerSeconds: 120
        },
        {
          title: "蛋汁回鍋合體收汁",
          instruction: "將半熟滑蛋倒回鍋中，轉中小火輕輕翻拌均勻讓蛋吸飽番茄醬汁，撒上蔥花即可起鍋！",
          tip: "起鍋前試一下鹹度，配白飯超級下飯。",
          timerSeconds: 30
        }
      ]
    },
    {
      id: "cabbage-bacon",
      title: "蒜香培根炒高麗菜",
      tag: "清脆家常蔬菜",
      difficulty: "簡單",
      prepMinutes: 8,
      calories: "290 kcal",
      emoji: "🥬",
      ingredients: ["高麗菜", "培根", "大蒜", "紅蘿蔔"],
      optional: ["紅蘿蔔"],
      steps: [
        {
          title: "手撕高麗菜與切料",
          instruction: "高麗菜洗淨用手撕成適口大小，較粗的菜梗可斜切薄片；培根切條，蒜頭拍扁切片。",
          tip: "手撕高麗菜邊緣較不規則，炒起來更容易巴附湯汁。",
          timerSeconds: 0
        },
        {
          title: "煸香培根與蒜片",
          instruction: "冷鍋直接放入培根小火煸出油脂至微焦香，再放入蒜片與紅蘿蔔絲炒出香氣。",
          tip: "培根本身會出油，幾乎不需要額外放油。",
          timerSeconds: 90
        },
        {
          title: "大火快炒高麗菜",
          instruction: "轉中大火倒入高麗菜快速翻炒，沿鍋邊淋入 2 大匙清水產生蒸氣燜炒。",
          tip: "保持大火快炒才能鎖住高麗菜的清脆甜味。",
          timerSeconds: 90
        },
        {
          title: "調味起鍋",
          instruction: "高麗菜轉翠綠微透後，加少許鹽與白胡椒粉拌勻即可盛盤。",
          tip: "培根已有鹹味，鹽巴建議減半。",
          timerSeconds: 20
        }
      ]
    },
    {
      id: "cheese-egg-toast",
      title: "黃金爆漿起司蛋吐司",
      tag: "5 分鐘懶人早餐",
      difficulty: "超簡單",
      prepMinutes: 6,
      calories: "380 kcal",
      emoji: "🥪",
      ingredients: ["吐司", "雞蛋", "起司", "火腿", "奶油"],
      optional: ["火腿", "奶油"],
      steps: [
        {
          title: "準備蛋液與煎鍋",
          instruction: "雞蛋 2 顆加少許黑胡椒打散；平底鍋開小火融化奶油，將吐司兩面微煎上色後先夾起。",
          tip: "小火慢煎吐司才不會一下就焦掉。",
          timerSeconds: 60
        },
        {
          title: "煎出滑嫩蛋皮",
          instruction: "倒入蛋液鋪平鍋底，趁蛋液表面還濕潤時，在中央放上火腿片與起司片。",
          tip: "可以灑一點玉米粒增加甜脆口感。",
          timerSeconds: 60
        },
        {
          title: "折疊夾入吐司",
          instruction: "待蛋皮底部定型，將四邊蛋皮往內折成吐司大小，放上吐司並夾起來對切享用！",
          tip: "趁熱切開能看到起司牽絲的療癒畫面。",
          timerSeconds: 30
        }
      ]
    },
    {
      id: "tofu-egg-soup",
      title: "暖胃番茄豆腐蛋花湯",
      tag: "低卡清爽湯品",
      difficulty: "簡單",
      prepMinutes: 10,
      calories: "190 kcal",
      emoji: "🍲",
      ingredients: ["嫩豆腐", "雞蛋", "番茄", "青蔥"],
      optional: ["青蔥"],
      steps: [
        {
          title: "切料與煮滾湯底",
          instruction: "番茄切丁、嫩豆腐切小方塊；鍋中放少許油炒香番茄丁後，倒入約 600ml 清水煮滾。",
          tip: "番茄先炒過再煮湯，湯頭色澤與茄紅素會更濃郁。",
          timerSeconds: 180
        },
        {
          title: "下豆腐滾煮入味",
          instruction: "水滾後輕輕滑入嫩豆腐方塊，加入 1 小匙鹽與少許白胡椒，中火滾煮 2 分鐘。",
          tip: "攪拌時用鍋鏟背面輕推，豆腐才不會碎掉。",
          timerSeconds: 120
        },
        {
          title: "轉小火淋蛋花",
          instruction: "將火關到最小，畫圈倒入打散的蛋液，靜置 10 秒讓蛋花成形再關火，撒上蔥花與幾滴香油。",
          tip: "關火後利用餘溫也能把蛋花燙熟，口感最滑順。",
          timerSeconds: 20
        }
      ]
    },
    {
      id: "onion-egg-don",
      title: "日式洋蔥滑蛋蓋飯",
      tag: "一人份滿足正餐",
      difficulty: "簡單",
      prepMinutes: 12,
      calories: "510 kcal",
      emoji: "🍚",
      ingredients: ["白飯", "洋蔥", "雞蛋", "青蔥"],
      optional: ["青蔥"],
      steps: [
        {
          title: "洋蔥切絲炒軟",
          instruction: "洋蔥逆紋切絲，鍋中放少許油中火拌炒洋蔥絲至微透明散發甜味。",
          tip: "洋蔥炒透後自然甘甜，是蓋飯美味的靈魂。",
          timerSeconds: 120
        },
        {
          title: "煮醬汁燜洋蔥",
          instruction: "加入 80ml 清水、1.5 大匙醬油與 1 小匙砂糖（若有味醂可替代糖），小火煮 2 分鐘讓洋蔥入味。",
          tip: "醬汁要留足夠的水分，淋在飯上才濕潤好吃。",
          timerSeconds: 120
        },
        {
          title: "分兩次淋蛋液",
          instruction: "倒入 2/3 蛋液蓋鍋蓋小火燜 30 秒，再淋入剩下 1/3 蛋液與蔥花關火燜 15 秒，直接滑倒在熱白飯上！",
          tip: "分兩次下蛋是日式滑蛋半熟柔嫩的秘訣。",
          timerSeconds: 45
        }
      ]
    },
    {
      id: "chicken-veggie-salad",
      title: "蒜香嫩煎雞胸時蔬溫沙拉",
      tag: "高蛋白健身餐",
      difficulty: "中等",
      prepMinutes: 15,
      calories: "340 kcal",
      emoji: "🥗",
      ingredients: ["雞胸肉", "高麗菜", "玉米粒", "番茄", "大蒜"],
      optional: ["玉米粒", "番茄", "大蒜"],
      steps: [
        {
          title: "雞胸肉劃刀醃漬",
          instruction: "雞胸肉表面劃淺刀，抹上少許鹽、黑胡椒與拍碎大蒜靜置 3 分鐘；同時將高麗菜切絲鋪盤底。",
          tip: "厚薄不均時可以把較厚處剖開，熟度才會一致。",
          timerSeconds: 180
        },
        {
          title: "中火煎雙面金黃",
          instruction: "平底鍋熱少許油，放入雞胸肉中火煎 2 分鐘至金黃，翻面再煎 2 分鐘。",
          tip: "煎的時候不要一直翻動，才能鎖住肉汁。",
          timerSeconds: 120
        },
        {
          title: "加蓋小火燜熟靜置",
          instruction: "轉最小火蓋上鍋蓋燜 3 分鐘後關火，利用餘溫靜置 2 分鐘再切片，搭配高麗菜絲、玉米與番茄擺盤。",
          tip: "切開前先靜置 2 分鐘，肉汁才不會流光。",
          timerSeconds: 180
        }
      ]
    },
    {
      id: "ramen-upgrade",
      title: "韓式風起司蛋升級泡麵",
      tag: "宵夜邪惡美味",
      difficulty: "超簡單",
      prepMinutes: 7,
      calories: "560 kcal",
      emoji: "🍜",
      ingredients: ["泡麵", "雞蛋", "起司", "高麗菜", "青蔥"],
      optional: ["高麗菜", "青蔥"],
      steps: [
        {
          title: "蔬菜與湯頭先煮香",
          instruction: "鍋中裝約 450ml 水煮滾，先放入高麗菜絲與泡麵調味粉煮 1 分鐘釋放菜甜味。",
          tip: "水量比平常少 50ml，加上起司後湯頭會更濃郁。",
          timerSeconds: 60
        },
        {
          title: "下麵條煮至八分熟",
          instruction: "放入麵餅中火煮 2 分鐘，用筷子輕輕撥散麵條。",
          tip: "不要煮太久，留一點 Q 彈口感最好吃。",
          timerSeconds: 120
        },
        {
          title: "打蛋蓋起司燜融",
          instruction: "轉小火打入一顆整顆雞蛋，立刻鋪上一片起司蓋上鍋蓋燜 45 秒，撒上蔥花即完成！",
          tip: "半熟蛋黃拌入濃郁起司湯，每一口都超滿足。",
          timerSeconds: 45
        }
      ]
    },
    {
      id: "potato-pork-stirfry",
      title: "醬燒馬鈴薯炒肉片",
      tag: "便當主菜首選",
      difficulty: "中等",
      prepMinutes: 15,
      calories: "420 kcal",
      emoji: "🥔",
      ingredients: ["馬鈴薯", "豬肉片", "洋蔥", "紅蘿蔔", "大蒜"],
      optional: ["紅蘿蔔", "大蒜"],
      steps: [
        {
          title: "馬鈴薯切薄片泡水",
          instruction: "馬鈴薯去皮切 0.3 公分薄片並泡水洗去多餘澱粉；洋蔥與紅蘿蔔切絲備用。",
          tip: "切薄片可以大幅縮短翻炒熟透的時間。",
          timerSeconds: 0
        },
        {
          title: "炒香肉片與洋蔥",
          instruction: "中火少油先炒香蒜末與豬肉片至變白，接著下洋蔥絲與紅蘿蔔炒軟。",
          tip: "肉片先炒出油香，蔬菜吃起來更香。",
          timerSeconds: 90
        },
        {
          title: "下馬鈴薯片燜炒調味",
          instruction: "瀝乾馬鈴薯片下鍋翻炒，加入 1.5 大匙醬油、少許糖與 50ml 水，蓋鍋中小火燜炒 3 分鐘至馬鈴薯鬆軟入味。",
          tip: "用筷子能輕鬆刺穿馬鈴薯就代表熟透囉！",
          timerSeconds: 180
        }
      ]
    }
  ]
};
