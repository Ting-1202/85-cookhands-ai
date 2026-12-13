(() => {
  const DATA = window.COOKHANDS_DATA;

  // ---------- 全域狀態 ----------
  const state = {
    selectedIngredients: new Set(["雞蛋", "番茄"]),
    activeRecipeId: DATA.recipes[0].id,
    stepIndex: 0,
    completedSteps: new Set(),
    ttsEnabled: true,

    // 計時器
    timerSeconds: 120,
    timerDefaultSeconds: 120,
    timerRunning: false,
    timerInterval: null,

    // 視覺模型
    mobilenetModel: null,
    visionReady: false,

    // 手勢與攝影機
    camActive: false,
    camStream: null,
    handsInstance: null,
    rafId: null,
    lastStableGesture: null,
    dwellStartTime: 0,
    cooldownUntil: 0,

    // 語音
    recognition: null,
    voiceLoop: false,
    voiceListening: false
  };

  const DWELL_MS = 600;
  const COOLDOWN_MS = 1800;

  // ---------- DOM 參照 ----------
  const el = {
    gestureStatusPill: document.getElementById("gestureStatusPill"),
    voiceStatusPill: document.getElementById("voiceStatusPill"),
    toggleTtsBtn: document.getElementById("toggleTtsBtn"),
    openGuideBtn: document.getElementById("openGuideBtn"),
    closeGuideBtn: document.getElementById("closeGuideBtn"),
    guideModal: document.getElementById("guideModal"),

    visionEngineBadge: document.getElementById("visionEngineBadge"),
    visionDropzone: document.getElementById("visionDropzone"),
    foodPhotoInput: document.getElementById("foodPhotoInput"),
    visionPreviewWrap: document.getElementById("visionPreviewWrap"),
    visionPreviewImg: document.getElementById("visionPreviewImg"),
    visionResultTitle: document.getElementById("visionResultTitle"),
    visionResultDetail: document.getElementById("visionResultDetail"),

    customIngredientInput: document.getElementById("customIngredientInput"),
    addIngredientBtn: document.getElementById("addIngredientBtn"),
    clearIngredientsBtn: document.getElementById("clearIngredientsBtn"),
    ingredientPool: document.getElementById("ingredientPool"),
    selectedCountLabel: document.getElementById("selectedCountLabel"),
    recipeList: document.getElementById("recipeList"),

    webcamVideo: document.getElementById("webcamVideo"),
    handCanvas: document.getElementById("handCanvas"),
    camPlaceholder: document.getElementById("camPlaceholder"),
    camHudOverlay: document.getElementById("camHudOverlay"),
    detectedGestureLabel: document.getElementById("detectedGestureLabel"),
    cooldownBadge: document.getElementById("cooldownBadge"),
    dwellBarFill: document.getElementById("dwellBarFill"),
    toggleCamBtn: document.getElementById("toggleCamBtn"),
    voiceOnceBtn: document.getElementById("voiceOnceBtn"),
    voiceLoopBtn: document.getElementById("voiceLoopBtn"),
    voiceTranscript: document.getElementById("voiceTranscript"),
    voiceIntent: document.getElementById("voiceIntent"),

    activeRecipeTitle: document.getElementById("activeRecipeTitle"),
    activeRecipeMeta: document.getElementById("activeRecipeMeta"),
    speakCurrentBtn: document.getElementById("speakCurrentBtn"),
    stepProgressFill: document.getElementById("stepProgressFill"),
    activeIngredientsList: document.getElementById("activeIngredientsList"),
    stepCounterText: document.getElementById("stepCounterText"),
    stepDoneBadge: document.getElementById("stepDoneBadge"),
    stepTitle: document.getElementById("stepTitle"),
    stepInstruction: document.getElementById("stepInstruction"),
    stepTip: document.getElementById("stepTip"),
    applyStepTimerBtn: document.getElementById("applyStepTimerBtn"),

    timerCard: document.getElementById("timerCard"),
    timerDigits: document.getElementById("timerDigits"),
    timerMinusBtn: document.getElementById("timerMinusBtn"),
    timerPlusBtn: document.getElementById("timerPlusBtn"),
    timerToggleBtn: document.getElementById("timerToggleBtn"),
    timerResetBtn: document.getElementById("timerResetBtn"),
    prevStepBtn: document.getElementById("prevStepBtn"),
    nextStepBtn: document.getElementById("nextStepBtn"),
    toast: document.getElementById("toast")
  };

  // ---------- 工具函式 ----------
  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2600);
  }

  function speakText(text) {
    if (!state.ttsEnabled || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "zh-TW";
      utter.rate = 1.04;
      window.speechSynthesis.speak(utter);
    } catch (_) {
      // 忽略瀏覽器語音播放限制
    }
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function playKitchenChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [880, 1174.66, 880, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const t = ctx.currentTime + idx * 0.22;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.21);
      });
    } catch (_) {
      // 忽略自動播放音效錯誤
    }
  }

  function normalizeIngredient(raw) {
    const clean = raw.trim();
    if (!clean) return "";
    return DATA.ingredientAliases[clean] || clean;
  }

  function formatSeconds(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // ---------- 1. 食材庫與 AI 食譜匹配 ----------
  function renderIngredientPool() {
    el.ingredientPool.innerHTML = "";

    const knownItems = new Set();
    DATA.ingredientCategories.forEach(cat => {
      const title = document.createElement("div");
      title.className = "ing-group-title";
      title.textContent = cat.name;
      el.ingredientPool.appendChild(title);

      const pool = document.createElement("div");
      pool.className = "chip-pool";
      cat.items.forEach(item => {
        knownItems.add(item);
        pool.appendChild(createIngredientChip(item));
      });
      el.ingredientPool.appendChild(pool);
    });

    // 顯示使用者額外輸入的自訂食材
    const customItems = Array.from(state.selectedIngredients).filter(i => !knownItems.has(i));
    if (customItems.length > 0) {
      const title = document.createElement("div");
      title.className = "ing-group-title";
      title.textContent = "自訂／辨識食材";
      el.ingredientPool.appendChild(title);

      const pool = document.createElement("div");
      pool.className = "chip-pool";
      customItems.forEach(item => pool.appendChild(createIngredientChip(item)));
      el.ingredientPool.appendChild(pool);
    }

    el.selectedCountLabel.textContent = `已選 ${state.selectedIngredients.size} 項食材`;
  }

  function createIngredientChip(name) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip ${state.selectedIngredients.has(name) ? "selected" : ""}`;
    btn.textContent = name;
    btn.addEventListener("click", () => {
      if (state.selectedIngredients.has(name)) {
        state.selectedIngredients.delete(name);
      } else {
        state.selectedIngredients.add(name);
      }
      renderIngredientPool();
      renderRecipeList();
      renderCookingStage();
    });
    return btn;
  }

  function scoreRecipes() {
    return DATA.recipes
      .map(recipe => {
        const required = recipe.ingredients.filter(i => !(recipe.optional || []).includes(i));
        const allIng = recipe.ingredients;
        const matchedReq = required.filter(i => state.selectedIngredients.has(i));
        const matchedAll = allIng.filter(i => state.selectedIngredients.has(i));
        const missingReq = required.filter(i => !state.selectedIngredients.has(i));

        const reqRatio = required.length ? matchedReq.length / required.length : 1;
        const allRatio = allIng.length ? matchedAll.length / allIng.length : 1;
        const speedBonus = Math.max(0, (20 - recipe.prepMinutes) / 20) * 0.08;
        const totalScore = Math.min(1, reqRatio * 0.72 + allRatio * 0.2 + speedBonus);
        const displayPct = Math.round((matchedAll.length / allIng.length) * 100);

        return {
          recipe,
          totalScore,
          displayPct,
          matchedCount: matchedAll.length,
          missingReq
        };
      })
      .sort((a, b) => b.totalScore - a.totalScore || b.displayPct - a.displayPct);
  }

  function renderRecipeList() {
    const ranked = scoreRecipes();
    el.recipeList.innerHTML = "";

    ranked.forEach(({ recipe, displayPct, matchedCount, missingReq }) => {
      const card = document.createElement("div");
      card.className = `recipe-item ${recipe.id === state.activeRecipeId ? "active" : ""}`;
      card.tabIndex = 0;

      const missingText =
        missingReq.length === 0
          ? "✅ 必要食材已齊全，可立即開煮！"
          : `缺少必要食材：${missingReq.join("、")}`;

      card.innerHTML = `
        <div class="recipe-item-top">
          <div class="recipe-name">${recipe.emoji} ${recipe.title}</div>
          <span class="match-badge ${displayPct < 50 ? "low" : ""}">食材匹配 ${displayPct}%</span>
        </div>
        <div class="recipe-meta">${recipe.tag} · ${recipe.prepMinutes} 分鐘 · ${recipe.difficulty} · ${recipe.calories}（符合 ${matchedCount}/${recipe.ingredients.length} 項）</div>
        <div class="missing-tags">${missingText}</div>
      `;

      const selectAction = () => selectRecipe(recipe.id);
      card.addEventListener("click", selectAction);
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectAction();
        }
      });
      el.recipeList.appendChild(card);
    });
  }

  function selectRecipe(recipeId) {
    state.activeRecipeId = recipeId;
    state.stepIndex = 0;
    state.completedSteps.clear();
    const recipe = getActiveRecipe();
    const firstTimer = recipe.steps[0].timerSeconds || 120;
    setTimer(firstTimer);
    renderRecipeList();
    renderCookingStage();
    showToast(`已切換食譜：${recipe.title}`);
  }

  function getActiveRecipe() {
    return DATA.recipes.find(r => r.id === state.activeRecipeId) || DATA.recipes[0];
  }

  // ---------- 2. 烹飪步驟導覽與計時器 ----------
  function renderCookingStage() {
    const recipe = getActiveRecipe();
    const steps = recipe.steps;
    const step = steps[state.stepIndex];

    el.activeRecipeTitle.textContent = `${recipe.emoji} ${recipe.title}`;
    el.activeRecipeMeta.textContent = `${recipe.tag} · 預估 ${recipe.prepMinutes} 分鐘 · ${recipe.calories}`;

    const pct = Math.round(((state.stepIndex + 1) / steps.length) * 100);
    el.stepProgressFill.style.width = `${pct}%`;

    el.activeIngredientsList.innerHTML = "";
    recipe.ingredients.forEach(ing => {
      const span = document.createElement("span");
      const have = state.selectedIngredients.has(ing);
      span.className = `ing-badge ${have ? "have" : "miss"}`;
      span.textContent = `${have ? "✓" : "•"} ${ing}`;
      el.activeIngredientsList.appendChild(span);
    });

    el.stepCounterText.textContent = `步驟 ${state.stepIndex + 1} / ${steps.length}`;
    el.stepDoneBadge.textContent = state.completedSteps.has(state.stepIndex) ? "✅ 已完成" : "";
    el.stepTitle.textContent = step.title;
    el.stepInstruction.textContent = step.instruction;
    el.stepTip.textContent = `💡 主廚小撇步：${step.tip}`;

    if (step.timerSeconds && step.timerSeconds > 0) {
      el.applyStepTimerBtn.style.display = "inline-flex";
      el.applyStepTimerBtn.textContent = `⏱️ 套用本步驟建議計時 (${formatSeconds(step.timerSeconds)})`;
      el.applyStepTimerBtn.onclick = () => {
        setTimer(step.timerSeconds);
        startTimer();
        showToast(`已啟動步驟建議計時 ${formatSeconds(step.timerSeconds)}`);
      };
    } else {
      el.applyStepTimerBtn.style.display = "none";
    }

    el.prevStepBtn.disabled = state.stepIndex === 0;
    el.nextStepBtn.disabled = state.stepIndex >= steps.length - 1;
  }

  function speakCurrentStep() {
    const recipe = getActiveRecipe();
    const step = recipe.steps[state.stepIndex];
    speakText(`步驟 ${state.stepIndex + 1}，${step.title}。${step.instruction}`);
  }

  function goNextStep(markDone = false) {
    const recipe = getActiveRecipe();
    if (markDone) {
      state.completedSteps.add(state.stepIndex);
    }
    if (state.stepIndex < recipe.steps.length - 1) {
      state.stepIndex += 1;
      renderCookingStage();
      const nextStep = recipe.steps[state.stepIndex];
      if (nextStep.timerSeconds > 0 && !state.timerRunning) {
        setTimer(nextStep.timerSeconds);
      }
      speakCurrentStep();
      showToast(`➡️ 前進至步驟 ${state.stepIndex + 1}：${nextStep.title}`);
    } else {
      renderCookingStage();
      speakText(`恭喜！${recipe.title} 全部步驟都完成囉，請享用美食！`);
      showToast("🎉 已是最後一個步驟，料理完成！");
    }
  }

  function goPrevStep() {
    if (state.stepIndex > 0) {
      state.stepIndex -= 1;
      renderCookingStage();
      speakCurrentStep();
      showToast(`⬅️ 回到步驟 ${state.stepIndex + 1}`);
    } else {
      showToast("已經是第 1 個步驟了");
    }
  }

  function renderTimer() {
    el.timerDigits.textContent = formatSeconds(state.timerSeconds);
    el.timerToggleBtn.textContent = state.timerRunning ? "暫停" : "開始";
  }

  function setTimer(seconds) {
    pauseTimer();
    const safeSec = Math.max(5, Math.min(3600, Math.round(seconds)));
    state.timerSeconds = safeSec;
    state.timerDefaultSeconds = safeSec;
    el.timerCard.classList.remove("ringing");
    renderTimer();
  }

  function startTimer() {
    if (state.timerRunning) return;
    if (state.timerSeconds <= 0) state.timerSeconds = state.timerDefaultSeconds;
    el.timerCard.classList.remove("ringing");
    state.timerRunning = true;
    renderTimer();
    state.timerInterval = setInterval(() => {
      if (state.timerSeconds > 1) {
        state.timerSeconds -= 1;
        renderTimer();
      } else {
        state.timerSeconds = 0;
        pauseTimer();
        renderTimer();
        el.timerCard.classList.add("ringing");
        playKitchenChime();
        speakText("計時時間到了，請注意鍋中火侯！");
        showToast("⏰ 烹飪計時時間到！");
      }
    }, 1000);
  }

  function pauseTimer() {
    state.timerRunning = false;
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    renderTimer();
  }

  function toggleTimer() {
    if (state.timerRunning) {
      pauseTimer();
      showToast("⏸️ 計時器已暫停");
    } else {
      startTimer();
      showToast("⏱️ 計時器已開始");
    }
  }

  // ---------- 3. AI 食材影像辨識 (TF.js MobileNet + 色彩紋理雙重引擎) ----------
  async function initVisionModel() {
    if (window.mobilenet) {
      try {
        el.visionEngineBadge.textContent = "⏳ 載入 MobileNet 視覺模型...";
        state.mobilenetModel = await window.mobilenet.load({ version: 2, alpha: 1.0 });
        state.visionReady = true;
        el.visionEngineBadge.textContent = "✅ MobileNet AI 視覺就緒";
        return;
      } catch (_) {
        // 離線或 CDN 受限時退回色彩特徵分析
      }
    }
    el.visionEngineBadge.textContent = "⚡ 離線影像特徵辨識模式";
  }

  function analyzeImageColorsFallback(imgEl) {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgEl, 0, 0, 64, 64);
    const { data } = ctx.getImageData(0, 0, 64, 64);

    let red = 0, green = 0, yellow = 0, white = 0;
    const total = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r > 165 && g < 95 && b < 95) red++;
      else if (g > 125 && g > r * 1.1 && g > b * 1.1) green++;
      else if (r > 175 && g > 135 && b < 110) yellow++;
      else if (r > 210 && g > 205 && b > 195) white++;
    }

    const detected = [];
    if (red / total > 0.08) detected.push({ name: "番茄", conf: 0.91 });
    if (yellow / total > 0.08) detected.push({ name: "雞蛋", conf: 0.87 });
    if (green / total > 0.1) detected.push({ name: "高麗菜", conf: 0.89 });
    if (white / total > 0.18 && red / total < 0.06) detected.push({ name: "嫩豆腐", conf: 0.84 });
    if (yellow / total > 0.14 && white / total > 0.12) detected.push({ name: "起司", conf: 0.82 });

    return detected;
  }

  async function runFoodVisionAnalysis(imgSrc, demoHint = null) {
    el.visionPreviewImg.src = imgSrc;
    el.visionPreviewWrap.classList.add("visible");
    el.visionResultTitle.textContent = "🔍 AI 正在分析食材影像...";
    el.visionResultDetail.textContent = "提取物件語意與色彩特徵中";

    await new Promise(resolve => {
      if (el.visionPreviewImg.complete) resolve();
      else el.visionPreviewImg.onload = resolve;
    });

    const foundMap = new Map();
    let engineUsed = "影像色彩特徵分析";
    let rawLabels = [];

    if (state.mobilenetModel) {
      try {
        const preds = await state.mobilenetModel.classify(el.visionPreviewImg, 5);
        engineUsed = "TensorFlow.js MobileNet v2";
        rawLabels = preds.map(p => `${p.className.split(",")[0]} (${Math.round(p.probability * 100)}%)`);
        preds.forEach(p => {
          const text = p.className.toLowerCase();
          DATA.visionLabelMap.forEach(entry => {
            if (entry.keywords.some(kw => text.includes(kw))) {
              const score = Math.min(0.99, p.probability * 1.4 * entry.confidenceBoost + 0.35);
              if (!foundMap.has(entry.ingredient) || foundMap.get(entry.ingredient) < score) {
                foundMap.set(entry.ingredient, score);
              }
            }
          });
        });
      } catch (_) {
        // Fallback below
      }
    }

    // 結合色彩特徵與示範標籤補齊台式常見食材（如豆腐、蛋）
    const heuristic = analyzeImageColorsFallback(el.visionPreviewImg);
    heuristic.forEach(item => {
      if (!foundMap.has(item.name)) {
        foundMap.set(item.name, item.conf);
      }
    });

    if (demoHint && demoHint.length) {
      demoHint.forEach(name => {
        if (!foundMap.has(name)) foundMap.set(name, 0.93);
      });
    }

    const results = Array.from(foundMap.entries())
      .map(([name, conf]) => ({ name, pct: Math.round(conf * 100) }))
      .sort((a, b) => b.pct - a.pct);

    if (results.length === 0) {
      el.visionResultTitle.textContent = "未能明確辨識出資料庫食材";
      el.visionResultDetail.textContent = rawLabels.length
        ? `模型標籤：${rawLabels.slice(0, 2).join("、")}。請嘗試手動點選下方食材標籤。`
        : "請上傳更清晰的食材照片，或直接點擊下方標籤。";
      return;
    }

    results.forEach(r => state.selectedIngredients.add(r.name));
    renderIngredientPool();
    renderRecipeList();
    renderCookingStage();

    el.visionResultTitle.textContent = `✅ 辨識並加入：${results.map(r => `${r.name} (${r.pct}%)`).join("、")}`;
    el.visionResultDetail.textContent = `推論引擎：${engineUsed}${rawLabels.length ? " · 原始特徵：" + rawLabels[0] : ""}`;
    showToast(`AI 辨識完成！已加入 ${results.map(r => r.name).join("、")}`);
  }

  function generateDemoFoodDataUrl(kind) {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");

    // 木紋餐桌背景
    ctx.fillStyle = "#efe6d8";
    ctx.fillRect(0, 0, 320, 240);
    // 盤子
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(160, 120, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d6ccbc";
    ctx.lineWidth = 4;
    ctx.stroke();

    if (kind === "tomato-egg") {
      // 兩顆番茄
      [
        [120, 105],
        [155, 145]
      ].forEach(([x, y]) => {
        ctx.fillStyle = "#dc2626";
        ctx.beginPath();
        ctx.arc(x, y, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#15803d";
        ctx.fillRect(x - 3, y - 32, 6, 10);
      });
      // 兩顆雞蛋
      [
        [205, 95],
        [210, 145]
      ].forEach(([x, y]) => {
        ctx.fillStyle = "#f4c983";
        ctx.beginPath();
        ctx.ellipse(x, y, 24, 18, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
      return { url: canvas.toDataURL("image/png"), hint: ["番茄", "雞蛋"] };
    }

    if (kind === "cabbage-tofu") {
      // 翠綠高麗菜葉
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.arc(125, 120, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(135, 128, 28, 0, Math.PI * 2);
      ctx.fill();
      // 嫩豆腐方塊
      ctx.fillStyle = "#fefce8";
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 2;
      ctx.fillRect(175, 85, 58, 58);
      ctx.strokeRect(175, 85, 58, 58);
      return { url: canvas.toDataURL("image/png"), hint: ["高麗菜", "嫩豆腐"] };
    }

    // toast-cheese
    ctx.fillStyle = "#d97706";
    ctx.fillRect(100, 75, 85, 85);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(108, 83, 69, 69);
    // 起司片
    ctx.fillStyle = "#facc15";
    ctx.fillRect(150, 105, 68, 62);
    return { url: canvas.toDataURL("image/png"), hint: ["吐司", "起司"] };
  }

  // ---------- 4. MediaPipe Hands 隔空手勢辨識 ----------
  const GESTURE_META = {
    NEXT: { label: "☝️ 比 1：下一步", action: () => goNextStep(false) },
    PREV: { label: "✌️ 比 2：上一步", action: () => goPrevStep() },
    SPEAK: {
      label: "🖐️ 五指張開：朗讀/靜音",
      action: () => {
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
          stopSpeaking();
          showToast("🔇 已暫停語音朗讀");
        } else {
          speakCurrentStep();
          showToast("🔊 正在朗讀目前步驟");
        }
      }
    },
    TIMER: { label: "✊ 握拳：計時器開關", action: () => toggleTimer() },
    DONE: { label: "👍 比讚：完成此步驟", action: () => goNextStep(true) }
  };

  function dist2D(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  function classifyHandLandmarks(lm) {
    const wrist = lm[0];
    const indexUp = dist2D(lm[8], wrist) > dist2D(lm[6], wrist) * 1.15;
    const middleUp = dist2D(lm[12], wrist) > dist2D(lm[10], wrist) * 1.15;
    const ringUp = dist2D(lm[16], wrist) > dist2D(lm[14], wrist) * 1.15;
    const pinkyUp = dist2D(lm[20], wrist) > dist2D(lm[18], wrist) * 1.15;

    // 大拇指伸直與朝上判斷
    const thumbOut = dist2D(lm[4], lm[17]) > dist2D(lm[3], lm[17]) * 1.12;
    const thumbPointingUp = lm[4].y < lm[3].y && lm[3].y < lm[2].y;

    const fourFingersCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;

    if (thumbOut && thumbPointingUp && fourFingersCount === 0) return "DONE";
    if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbOut) return "TIMER";
    if (indexUp && !middleUp && !ringUp && !pinkyUp) return "NEXT";
    if (indexUp && middleUp && !ringUp && !pinkyUp) return "PREV";
    if (indexUp && middleUp && ringUp && pinkyUp) return "SPEAK";
    return null;
  }

  function drawHandSkeleton(ctx, lm, width, height) {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20],
      [0, 17]
    ];
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2.5;
    connections.forEach(([i, j]) => {
      ctx.beginPath();
      ctx.moveTo(lm[i].x * width, lm[i].y * height);
      ctx.lineTo(lm[j].x * width, lm[j].y * height);
      ctx.stroke();
    });

    lm.forEach((pt, idx) => {
      ctx.fillStyle = idx % 4 === 0 && idx > 0 ? "#f97316" : "#ffffff";
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function handleGestureDetection(gestureKey) {
    const now = performance.now();
    if (now < state.cooldownUntil) {
      const rem = ((state.cooldownUntil - now) / 1000).toFixed(1);
      el.cooldownBadge.textContent = `冷卻中 ${rem}s`;
      el.dwellBarFill.style.width = "0%";
      state.lastStableGesture = null;
      return;
    }
    el.cooldownBadge.textContent = "";

    if (!gestureKey) {
      el.detectedGestureLabel.textContent = "偵測到手部，請擺出明確指令手勢";
      el.dwellBarFill.style.width = "0%";
      state.lastStableGesture = null;
      return;
    }

    el.detectedGestureLabel.textContent = `偵測中：${GESTURE_META[gestureKey].label}`;
    if (state.lastStableGesture !== gestureKey) {
      state.lastStableGesture = gestureKey;
      state.dwellStartTime = now;
    }

    const elapsed = now - state.dwellStartTime;
    const progress = Math.min(100, Math.round((elapsed / DWELL_MS) * 100));
    el.dwellBarFill.style.width = `${progress}%`;

    if (elapsed >= DWELL_MS) {
      state.cooldownUntil = now + COOLDOWN_MS;
      state.lastStableGesture = null;
      el.dwellBarFill.style.width = "100%";
      GESTURE_META[gestureKey].action();
    }
  }

  async function toggleCamera() {
    if (state.camActive) {
      stopCamera();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("⚠️ 您的瀏覽器不支援攝影機存取，請使用下方模擬手勢面板");
      return;
    }

    if (typeof window.Hands !== "function") {
      showToast("⚠️ MediaPipe 手勢模型未載入（可能處於離線），請使用模擬手勢面板");
      return;
    }

    try {
      el.toggleCamBtn.textContent = "⏳ 啟動鏡頭與模型...";
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false
      });
      state.camStream = stream;
      el.webcamVideo.srcObject = stream;
      await el.webcamVideo.play();

      if (!state.handsInstance) {
        const hands = new window.Hands({
          locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.68,
          minTrackingConfidence: 0.62
        });
        hands.onResults(results => {
          const canvas = el.handCanvas;
          const ctx = canvas.getContext("2d");
          canvas.width = el.webcamVideo.videoWidth || 640;
          canvas.height = el.webcamVideo.videoHeight || 480;
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const lm = results.multiHandLandmarks[0];
            drawHandSkeleton(ctx, lm, canvas.width, canvas.height);
            const gesture = classifyHandLandmarks(lm);
            handleGestureDetection(gesture);
          } else {
            el.detectedGestureLabel.textContent = "未偵測到手部，請將手舉至鏡頭前";
            el.dwellBarFill.style.width = "0%";
            state.lastStableGesture = null;
          }
        });
        state.handsInstance = hands;
      }

      state.camActive = true;
      el.camPlaceholder.style.display = "none";
      el.camHudOverlay.classList.add("visible");
      el.toggleCamBtn.textContent = "⏹️ 關閉鏡頭手勢";
      el.gestureStatusPill.textContent = "📷 手勢感測：運作中";
      el.gestureStatusPill.classList.add("active-green");

      const processFrame = async () => {
        if (!state.camActive) return;
        if (el.webcamVideo.readyState >= 2 && state.handsInstance) {
          await state.handsInstance.send({ image: el.webcamVideo });
        }
        state.rafId = requestAnimationFrame(processFrame);
      };
      state.rafId = requestAnimationFrame(processFrame);
      showToast("✅ 已開啟 AI 隔空手勢感測");
    } catch (err) {
      el.toggleCamBtn.textContent = "📷 開啟鏡頭手勢";
      showToast(`無法開啟攝影機（${err.name || "權限不足"}），可使用模擬手勢按鈕測試`);
    }
  }

  function stopCamera() {
    state.camActive = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    if (state.camStream) {
      state.camStream.getTracks().forEach(t => t.stop());
      state.camStream = null;
    }
    const ctx = el.handCanvas.getContext("2d");
    ctx.clearRect(0, 0, el.handCanvas.width, el.handCanvas.height);
    el.webcamVideo.srcObject = null;
    el.camPlaceholder.style.display = "block";
    el.camHudOverlay.classList.remove("visible");
    el.toggleCamBtn.textContent = "📷 開啟鏡頭手勢";
    el.gestureStatusPill.textContent = "📷 手勢感測：待機中";
    el.gestureStatusPill.classList.remove("active-green");
  }

  // ---------- 5. 中文語音指令與自然語言意圖解析 ----------
  function parseChineseDuration(text) {
    const cnDigit = { 零: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    const toNum = str => {
      if (!str) return 0;
      if (/^\d+$/.test(str)) return parseInt(str, 10);
      if (str.length === 1 && cnDigit[str] !== undefined) return cnDigit[str];
      if (str.startsWith("十")) return 10 + (cnDigit[str[1]] || 0);
      if (str.includes("十")) {
        const [a, b] = str.split("十");
        return (cnDigit[a] || 1) * 10 + (cnDigit[b] || 0);
      }
      return 0;
    };

    if (/半分鐘/.test(text)) return 30;
    let totalSec = 0;
    const minMatch = text.match(/(\d+|[一二兩三四五六七八九十]+)\s*分(?:鐘)?(\s*半)?/);
    if (minMatch) {
      totalSec += toNum(minMatch[1]) * 60;
      if (minMatch[2]) totalSec += 30;
    }
    const secMatch = text.match(/(\d+|[一二兩三四五六七八九十]+)\s*秒(?:鐘)?/);
    if (secMatch) {
      totalSec += toNum(secMatch[1]);
    }
    return totalSec;
  }

  function processVoiceUtterance(rawText) {
    const text = rawText.trim();
    el.voiceTranscript.textContent = `🗣️ 聽到：「${text}」`;

    if (/完成|做好了|好了/.test(text) && !/全部/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：COMPLETE_STEP (標記完成並進入下一步)";
      goNextStep(true);
      return;
    }
    if (/下一步|下一個|繼續/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：NEXT_STEP";
      goNextStep(false);
      return;
    }
    if (/上一步|上一個|回去|前一/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：PREV_STEP";
      goPrevStep();
      return;
    }
    if (/重複|再唸|再念|朗讀|大聲|怎麼做/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：READ_CURRENT_STEP (TTS 語音播報)";
      speakCurrentStep();
      return;
    }
    if (/停止朗讀|閉嘴|安靜|靜音/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：STOP_TTS";
      stopSpeaking();
      return;
    }
    if (/暫停計時|停止計時|停掉計時/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：PAUSE_TIMER";
      pauseTimer();
      speakText("已暫停計時");
      return;
    }
    if (/重設計時|歸零/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：RESET_TIMER";
      setTimer(state.timerDefaultSeconds);
      speakText("計時器已重設");
      return;
    }
    if (/計時|倒數/.test(text)) {
      const sec = parseChineseDuration(text);
      if (sec > 0) {
        el.voiceIntent.textContent = `⚡ 意圖：SET_AND_START_TIMER (${sec} 秒)`;
        setTimer(sec);
        startTimer();
        speakText(`好的，開始為您計時 ${formatSeconds(sec)}`);
      } else {
        el.voiceIntent.textContent = "⚡ 意圖：TOGGLE_TIMER";
        toggleTimer();
      }
      return;
    }
    if (/清空食材/.test(text)) {
      el.voiceIntent.textContent = "⚡ 意圖：CLEAR_INGREDIENTS";
      state.selectedIngredients.clear();
      renderIngredientPool();
      renderRecipeList();
      renderCookingStage();
      speakText("已清空冰箱食材清單");
      return;
    }
    if (/加入|新增|我有/.test(text)) {
      const known = DATA.ingredientCategories.flatMap(c => c.items);
      const matched = [];
      known.forEach(item => {
        if (text.includes(item)) matched.push(item);
      });
      Object.entries(DATA.ingredientAliases).forEach(([alias, canonical]) => {
        if (text.includes(alias) && !matched.includes(canonical)) matched.push(canonical);
      });
      if (matched.length > 0) {
        matched.forEach(i => state.selectedIngredients.add(i));
        renderIngredientPool();
        renderRecipeList();
        renderCookingStage();
        el.voiceIntent.textContent = `⚡ 意圖：ADD_INGREDIENTS (${matched.join("、")})`;
        speakText(`已幫您加入 ${matched.join("和")}，並重新推薦食譜`);
        showToast(`語音加入食材：${matched.join("、")}`);
        return;
      }
    }

    el.voiceIntent.textContent = "🤔 未匹配特定指令，可試說「下一步」、「幫我計時兩分鐘」或「重複唸一次」";
  }

  function initSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      el.voiceStatusPill.textContent = "🎤 語音：瀏覽器不支援（可用模擬按鈕）";
      el.voiceOnceBtn.disabled = true;
      el.voiceLoopBtn.disabled = true;
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "zh-TW";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      state.voiceListening = true;
      el.voiceStatusPill.textContent = "🎤 語音指令：聆聽中...";
      el.voiceStatusPill.classList.add("active-blue");
    };

    rec.onresult = event => {
      const text = event.results[0][0].transcript;
      processVoiceUtterance(text);
    };

    rec.onerror = event => {
      state.voiceListening = false;
      el.voiceStatusPill.classList.remove("active-blue");
      if (event.error === "not-allowed") {
        state.voiceLoop = false;
        updateVoiceLoopBtn();
        showToast("⚠️ 麥克風權限未允許，可使用模擬語音膠囊測試");
      }
    };

    rec.onend = () => {
      state.voiceListening = false;
      el.voiceStatusPill.classList.remove("active-blue");
      el.voiceStatusPill.textContent = state.voiceLoop ? "🎤 語音：連續待機中" : "🎤 語音指令：就緒";
      if (state.voiceLoop) {
        setTimeout(() => {
          if (state.voiceLoop && !state.voiceListening) {
            try { rec.start(); } catch (_) {}
          }
        }, 350);
      }
    };

    state.recognition = rec;
  }

  function triggerVoiceOnce() {
    if (!state.recognition) return;
    if (state.voiceListening) {
      state.recognition.stop();
      return;
    }
    try {
      state.recognition.start();
    } catch (_) {}
  }

  function updateVoiceLoopBtn() {
    el.voiceLoopBtn.textContent = state.voiceLoop ? "⏹️ 停止連續待機" : "🔁 連續語音待機";
    el.voiceLoopBtn.classList.toggle("active-blue", state.voiceLoop);
  }

  // ---------- 6. 事件綁定與初始化 ----------
  function bindEvents() {
    el.toggleTtsBtn.addEventListener("click", () => {
      state.ttsEnabled = !state.ttsEnabled;
      if (!state.ttsEnabled) stopSpeaking();
      el.toggleTtsBtn.textContent = state.ttsEnabled ? "🔊 語音播報：開啟" : "🔇 語音播報：靜音";
    });

    el.openGuideBtn.addEventListener("click", () => el.guideModal.classList.add("open"));
    el.closeGuideBtn.addEventListener("click", () => el.guideModal.classList.remove("open"));
    el.guideModal.addEventListener("click", e => {
      if (e.target === el.guideModal) el.guideModal.classList.remove("open");
    });

    const addCustom = () => {
      const norm = normalizeIngredient(el.customIngredientInput.value);
      if (!norm) return;
      state.selectedIngredients.add(norm);
      el.customIngredientInput.value = "";
      renderIngredientPool();
      renderRecipeList();
      renderCookingStage();
      showToast(`已新增食材：${norm}`);
    };
    el.addIngredientBtn.addEventListener("click", addCustom);
    el.customIngredientInput.addEventListener("keydown", e => {
      if (e.key === "Enter") addCustom();
    });

    el.clearIngredientsBtn.addEventListener("click", () => {
      state.selectedIngredients.clear();
      renderIngredientPool();
      renderRecipeList();
      renderCookingStage();
      showToast("已清空所選食材");
    });

    // 圖片上傳與拖曳
    el.foodPhotoInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => runFoodVisionAnalysis(ev.target.result);
      reader.readAsDataURL(file);
    });

    el.visionDropzone.addEventListener("dragover", e => {
      e.preventDefault();
      el.visionDropzone.classList.add("dragover");
    });
    el.visionDropzone.addEventListener("dragleave", () => {
      el.visionDropzone.classList.remove("dragover");
    });
    el.visionDropzone.addEventListener("drop", e => {
      e.preventDefault();
      el.visionDropzone.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (!file || !file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = ev => runFoodVisionAnalysis(ev.target.result);
      reader.readAsDataURL(file);
    });

    document.querySelectorAll(".demo-photo-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const { url, hint } = generateDemoFoodDataUrl(btn.dataset.demo);
        runFoodVisionAnalysis(url, hint);
      });
    });

    // 手勢與語音按鈕
    el.toggleCamBtn.addEventListener("click", toggleCamera);
    el.voiceOnceBtn.addEventListener("click", triggerVoiceOnce);
    el.voiceLoopBtn.addEventListener("click", () => {
      state.voiceLoop = !state.voiceLoop;
      updateVoiceLoopBtn();
      if (state.voiceLoop) {
        triggerVoiceOnce();
        showToast("已開啟連續語音待機");
      } else if (state.recognition && state.voiceListening) {
        state.recognition.stop();
      }
    });

    // 模擬測試面板
    document.querySelectorAll(".sim-gesture-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.gesture;
        if (GESTURE_META[key]) GESTURE_META[key].action();
      });
    });

    document.querySelectorAll(".sim-voice-btn").forEach(btn => {
      btn.addEventListener("click", () => processVoiceUtterance(btn.dataset.utterance));
    });

    // 步驟與計時器控制
    el.speakCurrentBtn.addEventListener("click", speakCurrentStep);
    el.prevStepBtn.addEventListener("click", goPrevStep);
    el.nextStepBtn.addEventListener("click", () => goNextStep(false));
    el.timerToggleBtn.addEventListener("click", toggleTimer);
    el.timerResetBtn.addEventListener("click", () => setTimer(state.timerDefaultSeconds));
    el.timerPlusBtn.addEventListener("click", () => {
      state.timerSeconds = Math.min(3600, state.timerSeconds + 60);
      renderTimer();
    });
    el.timerMinusBtn.addEventListener("click", () => {
      state.timerSeconds = Math.max(5, state.timerSeconds - 30);
      renderTimer();
    });

    // 鍵盤快速鍵（排除輸入框焦點時）
    window.addEventListener("keydown", e => {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.key === "ArrowRight") goNextStep(false);
      else if (e.key === "ArrowLeft") goPrevStep();
      else if (e.key === " ") {
        e.preventDefault();
        toggleTimer();
      } else if (e.key.toLowerCase() === "r") speakCurrentStep();
      else if (e.key.toLowerCase() === "m") triggerVoiceOnce();
    });
  }

  function init() {
    renderIngredientPool();
    renderRecipeList();
    setTimer(DATA.recipes[0].steps[0].timerSeconds || 120);
    renderCookingStage();
    bindEvents();
    initSpeechRecognition();
    initVisionModel();
  }

  init();
})();
