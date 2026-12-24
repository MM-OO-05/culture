/* =========================================================
   repertoire.js —— 溯源页“常演剧目”轮播
   单独成文件，只在 history.html 里引入，不影响其他页面
   ========================================================= */
(function () {
  "use strict";

  var swiperRoot = document.querySelector(".rep-swiper");

  // 页面上没有这个板块，或者 Swiper 没加载成功，就直接退出
  // 此时 CSS 的降级规则会让十二出戏按普通列表排下来，照样能读
  if (!swiperRoot || typeof Swiper !== "function") {
    return;
  }

  var motionPreference = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function getSwiperSpeed() {
    return motionPreference && motionPreference.matches ? 0 : 320;
  }

  var repSwiper = new Swiper(swiperRoot, {
    slidesPerView: 1, // 手机一次看一出戏
    slidesPerGroup: 1, // 手机一次翻一出
    spaceBetween: 18, // 卡片之间留 18px
    loop: false, // 不循环，从第一出翻到最后一出就停
    autoplay: false, // 剧目由观众自己翻，不自动播
    speed: getSwiperSpeed(), // 系统开启“减少动态”时不做滑动动画

    // 桌面上也能按住鼠标左键左右拖：光标变成抓手，拖到边就翻页
    simulateTouch: true,
    allowTouchMove: true,
    grabCursor: true,
    // 拖完不触发点击，避免一拖就弹出放大图
    preventClicks: true,
    preventClicksPropagation: true,

    breakpoints: {
      768: { slidesPerView: 2, slidesPerGroup: 2 }, // 平板两出并排
      1024: { slidesPerView: 3, slidesPerGroup: 3 } // 桌面三出并排
    },

    pagination: {
      el: ".rep-swiper .swiper-pagination",
      clickable: true
    },

    navigation: {
      nextEl: ".rep-swiper .rep-swiper-next",
      prevEl: ".rep-swiper .rep-swiper-prev"
    },

    // 用 Tab 键聚焦到轮播后，左右方向键也能翻页
    keyboard: {
      enabled: true,
      onlyInViewport: true
    }
  });

  /* ---------- 按“传统老戏 / 现代新编”筛剧目 ---------- */
  var repWrapper = swiperRoot.querySelector(".swiper-wrapper");
  var repCards = Array.prototype.slice.call(swiperRoot.querySelectorAll(".rep-card"));
  var groupBtns = Array.prototype.slice.call(document.querySelectorAll(".rep-filter .filter-btn"));

  // 当前宽度下一排能放几出，和上面 breakpoints 保持一致
  function getPerView() {
    return window.innerWidth >= 1024 ? 3 : window.innerWidth >= 768 ? 2 : 1;
  }

  function applyGroup(group) {
    var visible = repCards.filter(function (card) {
      return group === "all" || card.dataset.group === group;
    });

    if (repWrapper) {
      repWrapper.innerHTML = "";
      visible.forEach(function (card) {
        repWrapper.appendChild(card);
      });
    }

    // 剩下的不够一排时居中，别贴左边空一大片
    repSwiper.params.centeredSlides = visible.length < getPerView();
    repSwiper.update();
    repSwiper.slideTo(0, 0);
  }

  groupBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      groupBtns.forEach(function (item) {
        item.classList.remove("is-on");
      });
      btn.classList.add("is-on");
      applyGroup(btn.dataset.group);
    });
  });

  window.addEventListener("resize", function () {
    var needCenter = repCards.length < getPerView();
    if (repSwiper.params.centeredSlides !== needCenter) {
      repSwiper.params.centeredSlides = needCenter;
      repSwiper.update();
    }
  });

})();

/* =========================================================
   剧目配图放大弹层
   点卡片上的剧照，弹出大图 + 这一出的长介绍
   ========================================================= */
(function () {
  "use strict";

  var frames = Array.prototype.slice.call(document.querySelectorAll(".rep-frame"));
  var modal = document.querySelector(".rep-modal");

  // 没有按钮或没有弹层结构，就不做任何事（不影响轮播本身）
  if (!frames.length || !modal) {
    return;
  }

  var panel = modal.querySelector(".rep-modal-panel");
  var closeBtn = modal.querySelector(".rep-modal-close");
  var mediaImg = modal.querySelector(".rep-modal-media img");
  var mTag = modal.querySelector(".rep-modal-tag");
  var mTitle = modal.querySelector(".rep-modal-body h3");
  var mText = modal.querySelector(".rep-modal-text");
  var mRoles = modal.querySelector(".rep-modal-roles");
  var lastFocused = null;

  function openModal(card) {
    var img = card.querySelector(".rep-frame img");
    var longText = card.querySelector(".rep-long");
    var roles = card.querySelector(".rep-roles");

    mediaImg.src = img.getAttribute("src");
    mediaImg.alt = img.getAttribute("alt") || "";
    mTag.textContent = card.querySelector(".rep-tag").textContent;
    mTitle.textContent = card.querySelector("h3").textContent;
    // 有长介绍就用长的，没有就退回卡片上的短介绍
    mText.textContent = longText
      ? longText.textContent
      : card.querySelector(".rep-desc").textContent;
    mRoles.innerHTML = roles ? roles.innerHTML : "";
    // 卡片里的行当是跳图鉴的链接，弹层里退回纯文字，免得看介绍时误点跳走
    Array.prototype.forEach.call(mRoles.querySelectorAll("a"), function (link) {
      var span = document.createElement("span");
      span.textContent = link.textContent;
      link.parentNode.replaceChild(span, link);
    });
    mRoles.style.display = roles ? "" : "none";

    lastFocused = document.activeElement;
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden"; // 弹层打开时锁住背后的页面滚动
    closeBtn.focus();
  }

  function closeModal() {
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus(); // 关掉之后，焦点回到刚才点的那张图
    }
    lastFocused = null;
  }

  frames.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".rep-card");
      if (card) {
        openModal(card);
      }
    });
  });

  closeBtn.addEventListener("click", closeModal);

  // 点遮罩空白处也能关，点面板内部不关
  modal.addEventListener("click", function (event) {
    if (event.target === modal) {
      closeModal();
    }
  });

  // Esc 关闭；Tab 只在弹层里循环，不跑到背后的页面
  modal.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    var focusables = Array.prototype.slice
      .call(panel.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])"))
      .filter(function (el) {
        return el.offsetParent !== null;
      });

    if (!focusables.length) {
      return;
    }

    var first = focusables[0];
    var last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
