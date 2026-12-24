/* =========================================================
   main.js —— 导航、滚动进场、返回顶部、视频封面、
              时间轴生长、问答与表单校验
   说明：全部使用原生 JavaScript，不依赖任何框架。
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 0. 标记脚本可用 ---------- */
  // CSS 中带 html.js 前缀的进场动画只在此类存在时生效，
  // 万一脚本被禁用或加载失败，页面内容仍然完整显示，不会空一片。
  document.documentElement.classList.add("js");

  /* ---------- 0.5. 影人图与卡片图加载失败兜底 ---------- */
  // 图片资源失败时用透明底提示图替换，保留原图片尺寸和容器底色。
  document.querySelectorAll(
    'img[src*="figure-"], img[src*="card-index-"], ' +
    'img[src*="craft-step-"], img[src*="banner-"]'
  ).forEach(function (image) {
    image.onerror = function () {
      image.onerror = null;
      image.alt = "图片暂不可用";
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">' +
        '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" ' +
        'fill="#6B5B4E" font-family="sans-serif" font-size="24">图片暂不可用</text></svg>'
      );
    };
  });

  /* ---------- 1. 移动端导航展开 / 收起 ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var navList = document.querySelector(".nav-list");

  if (navToggle && navList) {
    var closeNav = function () {
      navList.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", function () {
      navList.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", navList.classList.contains("is-open") ? "true" : "false");
    });

    // 按 Esc 收起菜单，并把焦点还给按钮
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navList.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });

    // 点菜单以外的地方也收起
    document.addEventListener("click", function (e) {
      if (!navList.classList.contains("is-open")) return;
      if (navList.contains(e.target) || navToggle.contains(e.target)) return;
      closeNav();
    });
  }

  /* ---------- 2. 滚动进场：元素进入视口才淡入 ---------- */
  var revealItems = document.querySelectorAll(".reveal, .tl-item");

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      // 只为本次进入视口的元素编号，避免未相交项造成延迟跳号。
      var visibleIndex = 0;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var delay = visibleIndex * 90;
          visibleIndex++;
          // 同屏多个元素依次延迟，形成“逐个出现”的节奏
          setTimeout(function () {
            el.classList.add("is-visible");
          }, delay);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -40px 0px" });

    revealItems.forEach(function (el) {
      io.observe(el);
    });
  } else {
    // 老浏览器兜底：直接显示
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- 3. 时间轴竖线生长（溯源页） ---------- */
  var timeline = document.querySelector(".timeline");

  if (timeline && "IntersectionObserver" in window) {
    var tlObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          timeline.classList.add("is-grown");
          tlObserver.unobserve(timeline);
        }
      });
    }, { threshold: 0.25 });

    tlObserver.observe(timeline);
  }

  /* ---------- 4. 返回顶部 ---------- */
  var toTop = document.querySelector(".to-top");

  if (toTop) {
    window.addEventListener("scroll", function () {
      if (window.pageYOffset > 420) {
        toTop.classList.add("is-show");
      } else {
        toTop.classList.remove("is-show");
      }
    });

    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- 5. 视频自定义封面：点击铜钱按钮开始播放 ---------- */
  document.querySelectorAll(".video-box").forEach(function (box) {
    var video = box.querySelector("video");
    var cover = box.querySelector(".video-cover");
    if (!video || !cover) { return; }

    cover.addEventListener("click", function () {
      cover.classList.add("is-hidden");
      video.play();
    });

    cover.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") { return; }
      if (e.key !== "Enter") { e.preventDefault(); }
      if (e.repeat) { return; }
      cover.click();
    });

    video.addEventListener("ended", function () {
      cover.classList.remove("is-hidden");
    });
  });

  /* ---------- 6. 工序视频时间戳跳转（技艺页） ---------- */
  document.querySelectorAll(".chapter-list button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var video = document.getElementById(btn.dataset.video);
      if (!video) { return; }
      var box = video.closest(".video-box");
      var cover = box ? box.querySelector(".video-cover") : null;
      if (cover) { cover.classList.add("is-hidden"); }
      video.currentTime = Number(btn.dataset.time);
      video.play();
      video.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  /* ---------- 7. 皮影知识问答（体验页） ---------- */
  var quizScore = document.getElementById("quiz-score");
  var quizState = { answered: {}, correct: 0 };  // 每题只计一次，重复点击改选不重复加分

  function renderQuizScore() {
    if (!quizScore) { return; }
    var answeredCount = Object.keys(quizState.answered).length;
    quizScore.textContent = "已作答 " + answeredCount + " / 3 题，答对 " + quizState.correct + " 题。";
  }

  document.querySelectorAll(".quiz-question").forEach(function (question, qIndex) {
    var answer = question.dataset.answer;          // 正确选项的 data-value
    var feedback = question.querySelector(".quiz-feedback");

    question.querySelectorAll(".quiz-options button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        // 先把同组按钮状态清掉，再标记本次选择
        question.querySelectorAll(".quiz-options button").forEach(function (b) {
          b.classList.remove("is-right", "is-wrong");
        });

        var isRight = btn.dataset.value === answer;
        if (isRight) {
          btn.classList.add("is-right");
          feedback.textContent = "答对了——" + (question.dataset.tip || "记住这个细节。");
        } else {
          btn.classList.add("is-wrong");
          feedback.textContent = "再想想。" + (question.dataset.tip || "");
        }

        // 计分：首次作答写入状态；再次作答更正本题对错，保证分数始终准确
        var prev = quizState.answered[qIndex];
        if (prev === undefined) {
          quizState.answered[qIndex] = isRight;
          if (isRight) { quizState.correct++; }
        } else if (prev !== isRight) {
          quizState.answered[qIndex] = isRight;
          quizState.correct += isRight ? 1 : -1;
        }
        renderQuizScore();
      });
    });
  });

  /* ---------- 8. 预约表单校验（体验页） ---------- */
  var form = document.getElementById("booking-form");
  var msg = document.getElementById("form-msg");

  if (form && msg) {
    var fieldErrors = [];
    var validatedFields = [
      form.elements["name"],
      form.elements["email"],
      form.elements["phone"],
      document.getElementById("agree")
    ];

    function clearFieldMark(field) {
      field.removeAttribute("aria-invalid");
      if (field.getAttribute("aria-describedby") === msg.id) {
        field.removeAttribute("aria-describedby");
      }
    }

    function renderFieldErrors() {
      if (fieldErrors.length) {
        msg.className = "form-msg is-error";
        msg.textContent = fieldErrors.map(function (error) {
          return error.message;
        }).join("；");
      } else {
        msg.className = "form-msg";
        msg.textContent = "";
      }
    }

    function handleFieldEdit(e) {
      var field = e.target;
      var hasError = fieldErrors.some(function (error) {
        return error.field === field;
      });

      if (hasError) {
        fieldErrors = fieldErrors.filter(function (error) {
          return error.field !== field;
        });
        clearFieldMark(field);
        renderFieldErrors();
      } else if (msg.classList.contains("is-ok")) {
        msg.className = "form-msg";
        msg.textContent = "";
      }
    }

    form.querySelectorAll("input, select, textarea").forEach(function (field) {
      field.addEventListener("input", handleFieldEdit);
      field.addEventListener("change", handleFieldEdit);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();                           // 静态站点，阻止真实提交

      validatedFields.forEach(clearFieldMark);
      fieldErrors = [];

      var name = form.elements["name"].value.trim();
      var email = form.elements["email"].value.trim();
      var phone = form.elements["phone"].value.trim();
      var agree = document.getElementById("agree").checked;

      if (name.length < 2) {
        fieldErrors.push({ field: form.elements["name"], message: "请填写姓名（至少 2 个字）" });
      }
      if (!/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(email)) {
        fieldErrors.push({ field: form.elements["email"], message: "邮箱格式不正确" });
      }
      if (phone && !/^1\d{10}$/.test(phone)) {
        fieldErrors.push({ field: form.elements["phone"], message: "手机号应为 11 位数字" });
      }
      if (!agree) {
        fieldErrors.push({ field: document.getElementById("agree"), message: "请先阅读并同意预约须知" });
      }

      if (fieldErrors.length) {
        fieldErrors.forEach(function (error) {
          error.field.setAttribute("aria-invalid", "true");
          error.field.setAttribute("aria-describedby", msg.id);
        });
        renderFieldErrors();
        return;
      }

      var sessionField = form.elements["session"];
      var session = sessionField.options[sessionField.selectedIndex].textContent.trim();
      var people = form.querySelector('input[name="people"]:checked');
      var peopleCount = people ? people.parentNode.textContent.trim() : "未选择";

      msg.className = "form-msg is-ok";
      msg.textContent = "提交成功！已记录场次“" + session + "”和同行人数“" + peopleCount +
        "”。我们会在 1 个工作日内通过邮箱与您确认（演示页面，数据不会真正发送）。";
    });
  }
})();
/* =========================================================
   时间轴卡片：正文收成几行，点“展开全文”再看完整段落
   只在文字确实被截断时才加按钮，短卡不受影响
   ========================================================= */
(function () {
  "use strict";

  function setupTimelineToggle() {
    var cards = document.querySelectorAll(".timeline .tl-card");

    Array.prototype.forEach.call(cards, function (card) {
      var desc = card.querySelector(".tl-desc");
      if (!desc) { return; }

      // 没有被截断的卡片就不加按钮，避免出现“展开了也没变化”的按钮
      if (desc.scrollHeight <= desc.clientHeight + 2) { return; }

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tl-toggle";
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = "展开全文";

      btn.addEventListener("click", function () {
        var opened = card.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", opened ? "true" : "false");
        btn.textContent = opened ? "收起" : "展开全文";
      });

      card.appendChild(btn);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupTimelineToggle);
  } else {
    setupTimelineToggle();
  }
})();
/* =========================================================
   关于页：介绍片兜底
   片子在 video/site-intro.mp4 就正常播；没有就换一张封面卡，
   免得访客看到一个点了没反应的播放器。文件放进去后自动复原。
   ========================================================= */
(function () {
  "use strict";

  var video = document.getElementById("about-video");
  if (!video || typeof fetch !== "function") { return; }

  var source = video.querySelector("source");
  if (!source) { return; }

  var url = source.getAttribute("src");

  // 只问“这个文件在不在”，不下载整段视频
  fetch(url, { method: "HEAD" })
    .then(function (res) {
      if (!res.ok) { showFallback(); }
    })
    .catch(showFallback);

  function showFallback() {
    var box = video.parentNode;
    if (!box) { return; }

    var figure = document.createElement("figure");
    figure.className = "intro-fallback";

    var img = document.createElement("img");
    img.src = video.getAttribute("poster") || "images/site-intro-poster.jpg";
    img.alt = "本站介绍片封面：暗场的油灯与白幕上的镂空影人";
    img.loading = "lazy";
    img.decoding = "async";

    var cap = document.createElement("figcaption");
    cap.textContent = "介绍片还在剪，先看这张封面——暗场的油灯亮起，影人就该上场了。";

    figure.appendChild(img);
    figure.appendChild(cap);

    box.replaceChild(figure, video);
  }
})();

/* =========================================================
   关于页 · 传承分布示意
   十四处传承地按大致经纬度落到纸面上，纯 DOM，不连地图服务
   ========================================================= */
(function () {
  "use strict";

  var board = document.getElementById("map-board");
  if (!board) { return; }

  var readout = document.getElementById("map-readout");
  var defaultText = readout ? readout.textContent.trim() : "";

  // lon 经度、lat 纬度；tip 里写这一处最有辨识度的一点
  var SITES = [
    { name: "甘肃环县", lon: 107.3, lat: 36.6, tip: "道情皮影，一人唱、众人帮腔" },
    { name: "青海河湟", lon: 101.8, lat: 36.6, tip: "河湟影戏，唱的是平弦" },
    { name: "陕西华县·华阴", lon: 109.9, lat: 34.5, tip: "东路皮影，碗碗腔与老腔" },
    { name: "山西孝义", lon: 111.8, lat: 37.1, tip: "皮腔与碗碗腔合演，影人精巧" },
    { name: "河北唐山", lon: 118.2, lat: 39.6, tip: "乐亭影调，驴皮薄透、雕工繁密" },
    { name: "辽宁凌源", lon: 119.4, lat: 41.3, tip: "影人个头偏大，唱腔带关外口音", above: true },
    { name: "辽宁复州", lon: 122.0, lat: 39.6, tip: "影人粗犷，一人能耍几个影人", right: true },
    { name: "山东泰山", lon: 117.1, lat: 36.2, tip: "“十不闲”绝技，手脚口并用" },
    { name: "湖北云梦", lon: 113.9, lat: 31.0, tip: "影人能张嘴眨眼、当场换头" },
    { name: "湖北江汉平原", lon: 112.2, lat: 30.3, tip: "荆州一带的“皮影子”，生活戏多", above: true },
    { name: "浙江海宁", lon: 120.7, lat: 30.5, tip: "江南小影人，掺滩簧与民歌" },
    { name: "四川成都·巴中", lon: 104.1, lat: 30.6, tip: "成都灯影人高影大，巴中重“门神”" },
    { name: "云南腾冲", lon: 98.5, lat: 25.0, tip: "滇西皮影，有“4D 皮影”的新尝试" },
    { name: "广东陆丰", lon: 115.6, lat: 22.9, tip: "粤东皮影，武打与神话戏见长" }
  ];

  // 与 images/china-map.svg 同一套墨卡托参数，点位才落得准
  // 底图：经度 73.4–135.3、纬度 17.9–53.8；y 用 ln(tan(45°+φ/2)) 取对数
  var LON_MIN = 73.4;
  var LON_MAX = 135.3;
  var MY_TOP = 1.118253;      // mercator(53.8°)
  var MY_BOTTOM = 0.317624;   // mercator(17.9°)

  function mercator(lat) {
    return Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  }

  function toPercentX(lon) {
    var x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 100;
    return Math.min(97, Math.max(3, x));
  }

  function toPercentY(lat) {
    var y = ((MY_TOP - mercator(lat)) / (MY_TOP - MY_BOTTOM)) * 100;
    return Math.min(97, Math.max(3, y));
  }

  // 下方表格里已经写好各处的流派与传承人，弹层直接取用，免得两处文字对不上
  var tableInfo = {};
  var tableRows = document.querySelectorAll(".about-page table.data tbody tr");
  Array.prototype.forEach.call(tableRows, function (tr) {
    var cells = tr.querySelectorAll("td");
    if (cells.length < 3) { return; }
    var key = cells[0].textContent.replace(/\s+/g, "").replace(/\//g, "·");
    tableInfo[key] = {
      school: cells[1].textContent.trim(),
      masters: cells[2].textContent.trim()
    };
  });

  var pop = document.createElement("div");
  pop.className = "map-pop";
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-labelledby", "map-pop-title");
  pop.innerHTML =
    '<button type="button" class="map-pop-close" aria-label="关闭这一处的详情">×</button>' +
    '<p class="map-pop-title" id="map-pop-title"></p>' +
    '<dl class="map-pop-list">' +
    '<dt>流派与特点</dt><dd data-field="school"></dd>' +
    '<dt>代表性传承人</dt><dd data-field="masters"></dd>' +
    "</dl>";
  board.appendChild(pop);

  var activeDot = null;

  function closePop() {
    pop.classList.remove("is-open");
    if (activeDot) {
      activeDot.classList.remove("is-active");
      activeDot = null;
    }
  }

  // 弹层要贴着点位站，还得留在画布内：先摆出来量尺寸，再按需左右上下翻
  function openPop(site, dot) {
    var info = tableInfo[site.name];
    pop.querySelector(".map-pop-title").textContent = site.name;
    pop.querySelector('[data-field="school"]').textContent = info ? info.school : site.tip;
    pop.querySelector('[data-field="masters"]').textContent = info ? info.masters : "—";
    pop.classList.add("is-open");

    var boardW = board.clientWidth;
    var boardH = board.clientHeight;
    var popW = pop.offsetWidth;
    var popH = pop.offsetHeight;
    var x = (toPercentX(site.lon) / 100) * boardW;
    var y = (toPercentY(site.lat) / 100) * boardH;

    var left = x + 16;
    if (left + popW > boardW - 8) { left = x - popW - 16; }
    left = Math.max(8, Math.min(left, boardW - popW - 8));

    var top = y - popH / 2;
    top = Math.max(8, Math.min(top, boardH - popH - 8));

    pop.style.left = left.toFixed(1) + "px";
    pop.style.top = top.toFixed(1) + "px";

    if (activeDot && activeDot !== dot) { activeDot.classList.remove("is-active"); }
    activeDot = dot;
    if (dot) { dot.classList.add("is-active"); }
  }

  pop.querySelector(".map-pop-close").addEventListener("click", closePop);

  // 点画布空白处收起；Esc 也收起
  board.addEventListener("click", function (e) {
    if (e.target.closest(".map-pop") || e.target.classList.contains("map-dot")) { return; }
    closePop();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && pop.classList.contains("is-open")) { closePop(); }
  });

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    if (!pop.classList.contains("is-open")) { return; }
    if (resizeTimer) { clearTimeout(resizeTimer); }
    resizeTimer = setTimeout(closePop, 120);
  });

  SITES.forEach(function (site) {
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "map-dot";
    dot.style.left = toPercentX(site.lon).toFixed(2) + "%";
    dot.style.top = toPercentY(site.lat).toFixed(2) + "%";

    var label = document.createElement("span");
    label.className = "map-label";
    label.textContent = site.name;

    dot.appendChild(label);
    dot.setAttribute("aria-label", site.name + "：" + site.tip);

    // 贴边的点换个方向摆标签，别顶出画布；要压在正下方的（right）例外
    if (site.right || (toPercentX(site.lon) > 78 && !site.below)) {
      dot.classList.add("map-dot--edge");
    } else if (toPercentX(site.lon) < 14) {
      dot.classList.add("map-dot--edge");
    }

    // 和旁边的点挨太近的，标签挪到点上方，避免字叠字
    if (site.above) {
      dot.classList.add("map-dot--above");
    } else if (site.below) {
      dot.classList.add("map-dot--below");
    }

    function show() {
      if (!readout) { return; }
      readout.textContent = site.name + "　" + site.tip;
      readout.classList.add("is-active");
    }

    function hide() {
      if (!readout) { return; }
      readout.textContent = defaultText;
      readout.classList.remove("is-active");
    }

    dot.addEventListener("mouseenter", show);
    dot.addEventListener("focus", show);
    dot.addEventListener("mouseleave", hide);
    dot.addEventListener("blur", hide);
    dot.addEventListener("click", function () {
      show();
      openPop(site, dot);
    });

    board.appendChild(dot);
  });
})();
