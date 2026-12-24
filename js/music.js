/* =========================================================
   music.js —— 内页背景音乐播放器
   设计要点：默认低音量、默认不自动播放（遵循浏览器策略），
             点击唱片图标开始，可拖动滑块调音量，可一键关闭。
   ========================================================= */
(function () {
  "use strict";

  var player = document.querySelector(".music-player");
  var audio = document.getElementById("bgm");

  if (!player || !audio) { return; }

  var playBtn = player.querySelector(".music-btn");
  var volSlider = player.querySelector(".music-vol");
  var toggleBtn = player.querySelector(".music-toggle");

  var VOLUME_KEY = "shadowplay-volume";
  var NORMAL_VOLUME = 0.32;

  /* ---------- 1. 恢复上次的音量设置 ---------- */
  var saved = parseFloat(window.localStorage.getItem(VOLUME_KEY));
  // 将存储值限制并量化到滑块步进，确保初始滑块与音频音量一致。
  var volume = isNaN(saved) ? NORMAL_VOLUME : Math.max(0, Math.min(1, saved));

  audio.loop = true;                 // 循环播放，避免播完静音
  volSlider.value = Math.round(volume * 100);
  audio.volume = Number(volSlider.value) / 100;

  /* ---------- 2. 播放 / 暂停 ---------- */
  function syncPlayState() {
    var playing = !audio.paused;
    player.classList.toggle("is-playing", playing);
    playBtn.setAttribute("aria-label", playing ? "暂停背景音乐" : "播放背景音乐");
  }

  // 记录是否已发起播放，避免连点产生多个未决的 play() 请求
  var playRequested = false;

  function startPlay() {
    if (playRequested) { return; }
    playRequested = true;
    var p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(function () {
        playRequested = false;
        syncPlayState();
      }).catch(function () {
        playRequested = false;
        // 播放失败后从 audio 实际状态刷新图标和无障碍标签。
        syncPlayState();
      });
    } else {
      playRequested = false;
    }
  }

  playBtn.addEventListener("click", function () {
    player.classList.add("is-active");

    if (audio.paused) {
      startPlay();
    } else {
      playRequested = false;
      audio.pause();
    }
  });

  audio.addEventListener("play", syncPlayState);
  audio.addEventListener("pause", syncPlayState);

  /* ---------- 3. 音量滑块 ---------- */
  volSlider.addEventListener("input", function () {
    // 以音频实际音量回写滑块和存储，保证三者始终使用同一数值。
    var percent = Math.max(0, Math.min(100, Math.round(Number(this.value))));
    volSlider.value = percent;
    audio.volume = Number(volSlider.value) / 100;
    window.localStorage.setItem(VOLUME_KEY, String(audio.volume));
  });

  /* ---------- 4. 收起 / 展开控件（“在，但不打扰”） ---------- */
  toggleBtn.addEventListener("click", function () {
    var collapsed = player.classList.toggle("is-collapsed");
    toggleBtn.textContent = collapsed ? "展开" : "收起";
  });

  /* ---------- 5. 首次交互后再尝试自动播放（多数浏览器会拦截无交互的自动播放） ---------- */
  // 不读取没有写入路径的静音标记，自动播放被拒时恢复未播放状态。
  function tryAutoPlay() {
    startPlay();
  }

  document.addEventListener("click", function once() {
    tryAutoPlay();
    document.removeEventListener("click", once);
  });
})();
