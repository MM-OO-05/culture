/* =========================================================
   extra.js —— 影窗操纵台（体验页） + 观众留言板（关于页）
   说明：全部原生 JavaScript，不依赖任何框架。
         留言仅存本机 localStorage，不上传、不含联系方式。
   ========================================================= */
(function () {
  "use strict";

  /* ---------- A. 影窗操纵台 ---------- */
  var stage = document.getElementById("stage-window");
  if (stage) {
    var puppet = document.getElementById("stage-puppet");
    var light = document.getElementById("stage-light");
    var lampRange = document.getElementById("lamp-range");
    var lampValue = document.getElementById("lamp-value");
    var hint = document.getElementById("stage-hint");
    var resetBtn = document.getElementById("stage-reset");
    var roleBtns = Array.prototype.slice.call(document.querySelectorAll(".role-btn"));

    var roleImages = {
      sheng: "images/figure-sheng.png",
      dan: "images/figure-dan.png",
      jing: "images/figure-jing.png",
      chou: "images/figure-chou.png"
    };

    // 影人位置（相对影窗的像素偏移，初始居中偏下）
    var pos = { x: 0, y: 0 };
    var dragging = false;
    var startX = 0;
    var startY = 0;
    var baseX = 0;
    var baseY = 0;

    function applyPos() {
      puppet.style.transform = "translate(-50%, 0) translate(" + pos.x + "px, " + pos.y + "px)";
    }

    function clamp() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      var limitX = Math.max(0, w / 2 - 30);
      var limitY = Math.max(0, h - 40);
      pos.x = Math.min(limitX, Math.max(-limitX, pos.x));
      pos.y = Math.min(20, Math.max(-limitY + 60, pos.y));
    }

    function onDown(e) {
      dragging = true;
      var point = e.touches ? e.touches[0] : e;
      startX = point.clientX;
      startY = point.clientY;
      baseX = pos.x;
      baseY = pos.y;
      puppet.classList.add("is-dragging");
      if (hint) { hint.classList.add("is-hidden"); }
      e.preventDefault();
    }

    function onMove(e) {
      if (!dragging) { return; }
      var point = e.touches ? e.touches[0] : e;
      pos.x = baseX + (point.clientX - startX);
      pos.y = baseY + (point.clientY - startY);
      clamp();
      applyPos();
      e.preventDefault();
    }

    function onUp() {
      dragging = false;
      puppet.classList.remove("is-dragging");
    }

    puppet.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    puppet.addEventListener("touchstart", onDown, { passive: false });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);

    // 方向键微调（影窗可聚焦）
    stage.setAttribute("tabindex", "0");
    stage.addEventListener("keydown", function (e) {
      var step = 8;
      var handled = true;
      switch (e.key) {
        case "ArrowLeft": pos.x -= step; break;
        case "ArrowRight": pos.x += step; break;
        case "ArrowUp": pos.y -= step; break;
        case "ArrowDown": pos.y += step; break;
        default: handled = false;
      }
      if (handled) {
        clamp();
        applyPos();
        if (hint) { hint.classList.add("is-hidden"); }
        e.preventDefault();
      }
    });

    // 灯光亮度：用一个半透明的暖光遮罩控制明暗
    function applyLamp(val) {
      if (lampValue) { lampValue.textContent = val + "%"; }
      if (light) {
        var dark = (100 - Number(val)) / 100;      // 0（亮）到 0.85（暗）
        light.style.background = "rgba(20, 14, 10, " + (dark * 0.82).toFixed(3) + ")";
      }
    }
    if (lampRange) {
      lampRange.addEventListener("input", function () {
        applyLamp(lampRange.value);
      });
      applyLamp(lampRange.value);
    }

    // 切换行当
    roleBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var role = btn.getAttribute("data-role");
        if (!roleImages[role]) { return; }
        puppet.src = roleImages[role];
        puppet.alt = "影窗中的" + btn.textContent + "角影人，可拖动";
        roleBtns.forEach(function (b) {
          var on = (b === btn);
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
    });

    // 选一出戏：把行当与灯火一起带过去，影窗立刻有这出戏的脾气
    var playSelect = document.getElementById("stage-play");
    var plays = {
      xixiang: { role: "sheng", lamp: 52, hint: "《西厢记》：灯放柔，书生的侧影才显出来" },
      baishe: { role: "dan", lamp: 64, hint: "《白蛇传》：灯略亮，水袖的层次才看得清" },
      sanguo: { role: "jing", lamp: 88, hint: "《三英战吕布》：灯要足，兵器的交影才利落" },
      xiaoerhei: { role: "chou", lamp: 70, hint: "《小二黑结婚》：灯居中，乡土戏的诙谐正好" }
    };

    if (playSelect) {
      playSelect.addEventListener("change", function () {
        var play = plays[playSelect.value];

        if (!play) {
          if (hint) {
            hint.textContent = "按住影人拖动 · 方向键微调";
            hint.classList.remove("is-hidden");
          }
          return;
        }

        var target = null;
        roleBtns.forEach(function (b) {
          if (b.getAttribute("data-role") === play.role) { target = b; }
        });
        if (target) { target.click(); }

        if (lampRange) {
          lampRange.value = play.lamp;
          applyLamp(play.lamp);
        }

        if (hint) {
          hint.textContent = play.hint;
          hint.classList.remove("is-hidden");
        }
      });
    }

    // 复位
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        pos = { x: 0, y: 0 };
        applyPos();
        if (lampRange) { lampRange.value = 70; applyLamp(70); }
        if (playSelect) { playSelect.value = ""; }
        if (hint) {
          hint.textContent = "按住影人拖动 · 方向键微调";
          hint.classList.remove("is-hidden");
        }
      });
    }

    applyPos();
  }

  /* ---------- B. 观众留言板 ---------- */
  var guestForm = document.getElementById("guest-form");
  if (guestForm) {
    var STORE_KEY = "dengying-guestbook-v1";
    var nameInput = document.getElementById("guest-name");
    var textInput = document.getElementById("guest-text");
    var countEl = document.getElementById("guest-count");
    var msgEl = document.getElementById("guest-msg");
    var listEl = document.getElementById("guest-list");

    function load() {
      try {
        var raw = localStorage.getItem(STORE_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) {
        return [];
      }
    }

    function save(arr) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(arr)); } catch (e) {}
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function renderList() {
      var arr = load();
      if (!listEl) { return; }
      if (!arr.length) {
        listEl.innerHTML = '<li class="guest-empty">还没有留言，来写下第一句吧。</li>';
        return;
      }
      listEl.innerHTML = arr.map(function (item) {
        return '<li class="guest-item">' +
          '<div class="guest-meta"><span class="guest-avatar">' + escapeHtml(String(item.name || "观").charAt(0)) + '</span>' +
          '<strong>' + escapeHtml(item.name) + '</strong><time>' + escapeHtml(item.time) + '</time></div>' +
          '<p class="guest-text">' + escapeHtml(item.text) + '</p></li>';
      }).join("");
    }

    if (textInput && countEl) {
      textInput.addEventListener("input", function () {
        countEl.textContent = textInput.value.length;
      });
    }

    guestForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (nameInput ? nameInput.value : "").trim();
      var text = (textInput ? textInput.value : "").trim();

      if (name.length < 1) {
        if (msgEl) { msgEl.className = "form-msg is-error"; msgEl.textContent = "请填写一个称呼。"; }
        nameInput.focus();
        return;
      }
      if (text.length < 1) {
        if (msgEl) { msgEl.className = "form-msg is-error"; msgEl.textContent = "留言内容不能为空。"; }
        textInput.focus();
        return;
      }
      // 简单拦截疑似联系方式，避免误填敏感信息
      if (/1[3-9]\d{9}|@[\w-]+\.[\w.]+/.test(name + text)) {
        if (msgEl) { msgEl.className = "form-msg is-error"; msgEl.textContent = "请勿在昵称或留言中填写手机号、邮箱等联系方式。"; }
        return;
      }

      var arr = load();
      var now = new Date();
      var stamp = now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0") + "-" +
        String(now.getDate()).padStart(2, "0") + " " +
        String(now.getHours()).padStart(2, "0") + ":" +
        String(now.getMinutes()).padStart(2, "0");
      arr.unshift({ name: name.slice(0, 12), text: text.slice(0, 200), time: stamp });
      save(arr.slice(0, 50));
      renderList();

      guestForm.reset();
      if (countEl) { countEl.textContent = "0"; }
      if (msgEl) { msgEl.className = "form-msg is-ok"; msgEl.textContent = "留言已保存在本机浏览器，谢谢你的分享。"; }
    });

    renderList();
  }
})();
/* =========================================================
   体验页 · 翻牌配对
   六对行话拆成 12 张牌，翻开两张同源即配对成功
   ========================================================= */
(function () {
  "use strict";

  var grid = document.getElementById("pair-grid");
  if (!grid) { return; }

  var countEl = document.getElementById("pair-count");
  var triesEl = document.getElementById("pair-tries");
  var resetBtn = document.getElementById("pair-reset");

  // 六对行话：左边术语，右边通俗解释
  var PAIRS = [
    { key: "yingchuang", term: "影窗", def: "亮子" },
    { key: "toucha", term: "头茬", def: "可换的头" },
    { key: "qianzi", term: "签子", def: "操纵杆" },
    { key: "piyingxi", term: "皮影戏", def: "灯影戏" },
    { key: "jingjue", term: "净角", def: "花脸" },
    { key: "luogu", term: "锣鼓", def: "场面" }
  ];

  var flipSound = new Audio("audio/sfx-flip.mp3");
  flipSound.preload = "auto";
  flipSound.volume = 0.55;

  var firstPick = null;
  var lock = false;
  var tries = 0;
  var matched = 0;

  function playFlip() {
    try {
      flipSound.currentTime = 0;
      flipSound.play();
    } catch (e) { /* 静音或浏览器拦截时就算了 */ }
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function buildDeck() {
    var deck = [];
    PAIRS.forEach(function (pair) {
      deck.push({ key: pair.key, side: "term", text: pair.term });
      deck.push({ key: pair.key, side: "def", text: pair.def });
    });
    return shuffle(deck);
  }

  function makeCard(card) {
    var li = document.createElement("li");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pair-card";
    btn.setAttribute("data-key", card.key);
    btn.setAttribute("data-side", card.side);
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "未翻开的卡牌");

    var inner = document.createElement("span");
    inner.className = "pair-inner";

    var back = document.createElement("span");
    back.className = "pair-face pair-face--back";
    back.setAttribute("aria-hidden", "true");
    back.textContent = "影";

    var front = document.createElement("span");
    front.className = "pair-face pair-face--front";
    front.textContent = card.text;

    inner.appendChild(back);
    inner.appendChild(front);
    btn.appendChild(inner);

    btn.addEventListener("click", function () {
      handlePick(btn);
    });

    li.appendChild(btn);
    return li;
  }

  function render() {
    grid.innerHTML = "";
    buildDeck().forEach(function (card) {
      grid.appendChild(makeCard(card));
    });
  }

  function handlePick(btn) {
    if (lock) { return; }
    if (btn.classList.contains("is-open") || btn.classList.contains("is-matched")) { return; }

    var front = btn.querySelector(".pair-face--front");
    btn.classList.add("is-open");
    btn.setAttribute("aria-pressed", "true");
    btn.setAttribute("aria-label", front ? front.textContent : "已翻开");
    playFlip();

    tries++;
    updateTries();

    if (!firstPick) {
      firstPick = btn;
      return;
    }

    if (firstPick.getAttribute("data-key") === btn.getAttribute("data-key")) {
      // 配对成功：两张都留在桌上
      firstPick.classList.add("is-matched");
      btn.classList.add("is-matched");
      matched++;
      firstPick = null;
      updateCount();
      return;
    }

    // 配错：锁住 0.7 秒再把两张盖回去
    lock = true;
    var a = firstPick;
    var b = btn;
    firstPick = null;

    setTimeout(function () {
      a.classList.remove("is-open");
      b.classList.remove("is-open");
      a.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-pressed", "false");
      a.setAttribute("aria-label", "未翻开的卡牌");
      b.setAttribute("aria-label", "未翻开的卡牌");
      lock = false;
    }, 700);
  }

  function updateCount() {
    if (!countEl) { return; }
    countEl.textContent = matched >= PAIRS.length
      ? "六对都配上了，行话算是入门了"
      : "已配对 " + matched + " / " + PAIRS.length + " 对";
  }

  function updateTries() {
    if (triesEl) { triesEl.textContent = "翻牌 " + tries + " 次"; }
  }

  function reset() {
    firstPick = null;
    lock = false;
    tries = 0;
    matched = 0;
    updateCount();
    updateTries();
    render();
  }

  if (resetBtn) { resetBtn.addEventListener("click", reset); }

  reset();
})();

/* =========================================================
   体验页 · 锣鼓节奏
   三下预备鼓点后，八个格子依次亮起，亮起的前半拍敲中算准
   ========================================================= */
(function () {
  "use strict";

  var row = document.getElementById("beat-row");
  if (!row) { return; }

  var startBtn = document.getElementById("beat-start");
  var hitBtn = document.getElementById("beat-hit");
  var resultEl = document.getElementById("beat-result");

  var TOTAL = 8;
  var beatGap = 700;      // 每拍间隔（毫秒），由“慢 / 中 / 快”三档改写
  var currentIndex = -1;  // 当前亮着的是第几拍，-1 表示还没开始

  var dots = [];
  var playing = false;
  var windowOpen = false;
  var hits = 0;
  var timers = [];

  var gong = new Audio("audio/sfx-gong.mp3");
  gong.preload = "auto";
  gong.volume = 0.6;

  // 节拍本身用一声轻木响打点，锣留给“敲中”的那一下
  var beatClick = new Audio("audio/sfx-click.mp3");
  beatClick.preload = "auto";
  beatClick.volume = 0.35;

  for (var i = 0; i < TOTAL; i++) {
    var li = document.createElement("li");
    var dot = document.createElement("span");
    dot.className = "beat-dot";
    dot.textContent = String(i + 1);
    li.appendChild(dot);
    row.appendChild(li);
    dots.push(dot);
  }

  /* 五个皮影戏里常见的锣鼓点子：hits 里 1 表示这一拍要敲，0 表示空拍 */
  var patterns = {
    base:     { name: "基础八拍", hits: [1, 1, 1, 1, 1, 1, 1, 1], desc: "一板一眼，八拍一下一下敲。" },
    jiji:     { name: "急急风",   hits: [1, 1, 1, 1, 1, 1, 1, 1], desc: "八拍连成一片，越打越密，会自动切到“快”。", speed: 540 },
    siji:     { name: "四击头",   hits: [0, 0, 0, 1, 0, 1, 1, 1], desc: "前三拍空着，第四下起连敲四下。" },
    manchang: { name: "慢长锤",   hits: [1, 0, 1, 0, 1, 0, 1, 0], desc: "隔一拍敲一下，稳着来，适合先练准头。" },
    zouma:    { name: "走马点",   hits: [1, 1, 1, 0, 1, 1, 1, 0], desc: "三下连、一下空，像马蹄点地。" }
  };
  var current = patterns.base;

  // 空拍在盘上做成虚线小格，让人提前知道哪一下不用敲
  function applyPattern() {
    dots.forEach(function (dot, index) {
      dot.classList.toggle("is-rest", !current.hits[index]);
    });
  }
  applyPattern();

  function setResult(text) {
    if (resultEl) { resultEl.textContent = text; }
  }

  // 每一拍开始前只熄掉上一拍的高亮，命中的藤黄、漏掉的灰点都留在桌上
  function clearDots() {
    dots.forEach(function (dot) {
      dot.classList.remove("is-on");
    });
  }

  function clearAllDots() {
    dots.forEach(function (dot) {
      dot.classList.remove("is-on", "is-hit", "is-miss");
    });
  }

  function stopTimers() {
    timers.forEach(function (t) { clearTimeout(t); });
    timers = [];
  }

  function playBeatClick() {
    try {
      beatClick.currentTime = 0;
      beatClick.play();
    } catch (e) { /* 静音就不响 */ }
  }

  function playGong() {
    try {
      gong.currentTime = 0;
      gong.play();
    } catch (e) { /* 拦不住就算了 */ }
  }

  function fire(index) {
    if (index >= TOTAL) { finish(); return; }

    clearDots();
    currentIndex = index;

    if (current.hits[index]) {
      // 要敲的那一拍：点亮、开窗口、打一声木响
      dots[index].classList.add("is-on");
      windowOpen = true;
      playBeatClick();

      // 前半拍是可以敲中的窗口，后半拍还没敲就算晚了
      timers.push(setTimeout(function () {
        windowOpen = false;
        if (!dots[index].classList.contains("is-hit")) {
          dots[index].classList.add("is-miss");
        }
      }, Math.round(beatGap * 0.5)));
    } else {
      // 空拍：不亮、不出声，只把时间走完
      windowOpen = false;
    }

    timers.push(setTimeout(function () {
      fire(index + 1);
    }, beatGap));
  }

  /* 预备拍：三下鼓点，八格整体闪一下，让人找到节奏再开始 */
  function countIn(left) {
    if (left <= 0) {
      setResult("开始，第 1 / " + TOTAL + " 拍");
      fire(0);
      return;
    }
    setResult("预备 " + left + "　听鼓点，别急着敲");
    clearAllDots();
    dots.forEach(function (dot) { dot.classList.add("is-on"); });
    playBeatClick();

    timers.push(setTimeout(function () {
      clearAllDots();
      countIn(left - 1);
    }, beatGap));
  }

  function finish() {
    playing = false;
    windowOpen = false;
    currentIndex = -1;
    stopTimers();
    if (hitBtn) { hitBtn.classList.remove("is-live"); }
    if (startBtn) { startBtn.textContent = "再敲一遍"; }

    if (hits >= TOTAL) {
      setResult("八拍全中，一槌定音。可以换“快”速再来一轮。");
    } else if (hits >= 5) {
      setResult("这一轮八拍中了 " + hits + " 拍，手上已经有准头，再跟两遍就稳了。");
    } else if (hits >= 2) {
      setResult("这一轮八拍中了 " + hits + " 拍，点子抓到了，节奏还没跟上。");
    } else {
      setResult("这一轮八拍中了 " + hits + " 拍。先按“慢”速空听一遍鼓点再来。");
    }
  }

  function start() {
    stopTimers();
    clearAllDots();
    applyPattern();
    hits = 0;
    playing = true;
    windowOpen = false;
    currentIndex = -1;
    if (startBtn) { startBtn.textContent = "重新开始"; }
    if (hitBtn) { hitBtn.classList.add("is-live"); }
    countIn(3);
  }

  function strike() {
    if (!playing) {
      setResult("先点“开始”，再跟着亮点敲。");
      return;
    }

    if (windowOpen) {
      windowOpen = false;
      hits++;
      dots.forEach(function (dot) {
        if (dot.classList.contains("is-on")) { dot.classList.add("is-hit"); }
      });
      playGong();
      setResult("准！第 " + (currentIndex + 1) + " / " + TOTAL + " 拍");
      return;
    }

    if (currentIndex < 0) {
      setResult("还在预备拍，先听三下鼓点。");
      return;
    }

    if (!current.hits[currentIndex]) {
      setResult("这一拍是空的，等下一个亮点再敲。");
      return;
    }

    // 当前这一拍的窗口已经关了：这一下算晚了，别让它把下一拍的亮点也熄掉
    setResult("晚了半拍：等下一个亮点再敲。");
  }

  if (startBtn) { startBtn.addEventListener("click", start); }
  if (hitBtn) { hitBtn.addEventListener("click", strike); }

  var speedBtns = Array.prototype.slice.call(document.querySelectorAll(".beat-speed-btn"));
  var patternBtns = Array.prototype.slice.call(document.querySelectorAll(".beat-pattern-btn"));

  // 换速度或换点子之前，先把手上这一轮收干净
  function resetRound() {
    if (!playing) { return; }
    stopTimers();
    playing = false;
    windowOpen = false;
    currentIndex = -1;
    clearAllDots();
    if (startBtn) { startBtn.textContent = "开始"; }
    if (hitBtn) { hitBtn.classList.remove("is-live"); }
  }

  function setSpeed(gap) {
    beatGap = gap;
    speedBtns.forEach(function (btn) {
      var same = (parseInt(btn.getAttribute("data-gap"), 10) || 700) === beatGap;
      btn.classList.toggle("is-on", same);
    });
  }

  /* 慢 / 中 / 快：只改每拍间隔，玩法和点子都不动 */
  speedBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      resetRound();
      setSpeed(parseInt(btn.getAttribute("data-gap"), 10) || 700);
      setResult("已切成“" + btn.textContent + "”速，点“开始”跟着亮起来的格子敲。");
    });
  });

  /* 五套皮影戏常听的锣鼓点子：换点子会把空拍标成虚线格 */
  patternBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      resetRound();

      var key = btn.getAttribute("data-pattern");
      current = patterns[key] || patterns.base;
      applyPattern();

      patternBtns.forEach(function (other) {
        other.classList.toggle("is-on", other === btn);
      });

      if (current.speed) { setSpeed(current.speed); }

      setResult("点子换成“" + current.name + "”： " + current.desc);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.code !== "Space" && event.key !== " ") { return; }

    // 只在玩法进行中接管空格，避免影响表单输入和页面滚动
    if (!playing) { return; }
    if (event.target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(event.target.tagName)) { return; }

    event.preventDefault();
    strike();
  });
})();