/* =========================================================
   gallery.js —— 影人图鉴的分类筛选与灯箱放大
   ========================================================= */
(function () {
  "use strict";

  var items = Array.prototype.slice.call(document.querySelectorAll(".figure-item"));
  var filterBtns = document.querySelectorAll(".filter-btn");
  var galleryWrapper = document.querySelector(".figure-swiper .swiper-wrapper");
  var gallerySlides = items.slice();
  var visibleItems = items.slice(); // 当前筛选后仍显示的影人，灯箱只在这些之间翻
  var gallerySwiper = null;
  var glossarySwiper = null;
  var lightbox = document.querySelector(".lightbox");
  var motionPreference = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function getSwiperSpeed() {
    return motionPreference && motionPreference.matches ? 0 : 300;
  }

  // 当前宽度下一排能放几张，和 figure-swiper 的断点保持一致
  function getPerView() {
    return window.innerWidth >= 1024 ? 4 : window.innerWidth >= 768 ? 2 : 1;
  }

  function shouldAllowTouchMove() {
    var coarsePointer = window.matchMedia && window.matchMedia("(any-pointer: coarse)").matches;
    return window.innerWidth < 768 || !!coarsePointer;
  }

  if (typeof Swiper === "function" && document.querySelector(".glossary-swiper")) {
    glossarySwiper = new Swiper(".glossary-swiper", {
      slidesPerView: 1, // 默认窄屏每次显示一条词目
      slidesPerGroup: 1, // 手机每次滑动一条词目
      spaceBetween: 18, // 词条卡片之间留 18px 间距
      loop: false, // 按词条顺序浏览，不循环
      autoplay: false, // 词典由用户手动浏览，不自动播放
      speed: getSwiperSpeed(), // 减少动态偏好下关闭滑动过渡
      allowTouchMove: true, // 桌面与触屏都可用手/鼠标拖动
      grabCursor: true, // 鼠标按住时变成抓手
      preventClicks: true, // 拖完不误触词条
      preventClicksPropagation: true,
      breakpoints: { // 桌面端每屏显示三列
        768: { slidesPerView: 3, slidesPerGroup: 3 } // 768px 及以上三列分页
      },
      pagination: { // 显示可交互的分页圆点
        el: ".glossary-swiper .swiper-pagination", // 指定词典分页容器
        clickable: true // 圆点可聚焦并点击切换
      }
    });
  }

  if (typeof Swiper === "function" && galleryWrapper) {
    gallerySwiper = new Swiper(".figure-swiper", {
      slidesPerView: 1, // 默认窄屏显示一张
      spaceBetween: 20, // 卡片之间留 20px 间距
      loop: false, // 不循环，筛选后可以准确回到第一张
      autoplay: false, // 图鉴由用户手动浏览，不自动播放
      speed: getSwiperSpeed(), // 减少动态偏好下关闭滑动过渡
      allowTouchMove: true, // 桌面与触屏都可用手/鼠标拖动
      grabCursor: true, // 鼠标按住时变成抓手
      preventClicks: true, // 拖完不误触发灯箱
      preventClicksPropagation: true,
      breakpoints: { // 按视口宽度调整每屏列数
        768: { slidesPerView: 2 }, // 768–1023px 显示两列
        1024: { slidesPerView: 4 } // 1024px 及以上显示四列
      },
      pagination: { // 显示可交互的分页圆点
        el: ".figure-swiper .swiper-pagination", // 指定分页圆点容器
        clickable: true // 允许键盘聚焦并点击切换分页
      },
      navigation: { // 绑定上一张/下一张控件
        nextEl: ".figure-swiper .figure-swiper-next", // 下一张按钮
        prevEl: ".figure-swiper .figure-swiper-prev" // 上一张按钮
      }
    });

    window.addEventListener("resize", function () {
      // 图鉴与词典改成鼠标也能拖之后，宽度变化只影响灯箱的拖动开关
      if (lightboxSwiper) {
        lightboxSwiper.allowTouchMove = shouldAllowTouchMove();
      }
      // 换宽度后一排能放几张会变，居中断点也要跟着重算
      if (gallerySwiper) {
        var needCenter = visibleItems.length < getPerView();
        if (gallerySwiper.params.centeredSlides !== needCenter) {
          gallerySwiper.params.centeredSlides = needCenter;
          gallerySwiper.update();
        }
      }
    });
  }

  function applyFilter(type) {
    var visibleSlides = gallerySlides.filter(function (slide) {
      return type === "all" || slide.dataset.type === type;
    });

    visibleItems = visibleSlides;

    if (galleryWrapper) {
      galleryWrapper.innerHTML = "";
      visibleSlides.forEach(function (slide) {
        galleryWrapper.appendChild(slide);
      });
    }

    if (gallerySwiper) {
      // 筛出的张数不够一排时，把这一组居中，别贴左边空一大块
      gallerySwiper.params.centeredSlides = visibleSlides.length < getPerView();
      gallerySwiper.update();
      gallerySwiper.slideTo(0, 0);
    }

    // 灯箱只保留筛出来的影人：先关掉，再按新的可见列表重建
    if (lightbox && lightbox.classList.contains("is-open")) {
      closeLightbox();
    }
    refreshLightbox();
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (filterBtn) {
        filterBtn.classList.remove("is-on");
      });
      btn.classList.add("is-on");
      applyFilter(btn.dataset.filter);
    });
  });

  // 从溯源页剧目卡的行当链接进来时，地址后面会带 ?type=sheng|dan|jing|chou
  // 这里直接套用同一次筛选，并把图鉴列表滚进视野，省得用户自己找
  (function applyTypeFromUrl() {
    var type = null;

    try {
      type = new URLSearchParams(window.location.search).get("type");
    } catch (error) {
      type = null; // 太老的浏览器不支持 URLSearchParams 时，安静退回“全部”
    }

    if (!type) { return; }

    var matched = null;
    filterBtns.forEach(function (btn) {
      if (btn.dataset.filter === type) { matched = btn; }
    });

    if (!matched) { return; } // 参数写错就当没带，别报错

    filterBtns.forEach(function (btn) {
      btn.classList.remove("is-on");
    });
    matched.classList.add("is-on");
    applyFilter(type);

    var figureBlock = document.querySelector(".figure-swiper");
    if (figureBlock && figureBlock.scrollIntoView) {
      figureBlock.scrollIntoView({
        behavior: motionPreference && motionPreference.matches ? "auto" : "smooth",
        block: "center"
      });
    }
  })();

  if (!lightbox) { return; }

  var lbSwiperRoot = lightbox.querySelector(".lb-swiper");
  var lbWrapper = lightbox.querySelector(".lb-swiper .swiper-wrapper");
  var lbCaption = lightbox.querySelector(".lb-caption");
  var lbClose = lightbox.querySelector(".lb-close");
  var lbPrev = lightbox.querySelector(".lb-prev");
  var lbNext = lightbox.querySelector(".lb-next");
  var lbSlides = []; // 与 items 一一对应的原始 slide，按需重排进 wrapper
  var lbSlideByItem = [];
  var activeItem = null;
  var activeIndex = 0;
  var lightboxSwiper = null;

  items.forEach(function (item, index) {
    var source = item.querySelector("img");
    if (!source || !lbWrapper) { return; }

    var slide = document.createElement("div");
    slide.className = "swiper-slide";

    var image = document.createElement("img");
    image.src = source.getAttribute("src");
    image.alt = source.getAttribute("alt") || "";
    image.loading = index === 0 ? "eager" : "lazy";
    slide.appendChild(image);
    lbWrapper.appendChild(slide);
    lbSlides.push(slide);
    lbSlideByItem.push(slide);

    item.addEventListener("click", function () {
      openLightbox(item);
    });

    item.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") { return; }
      if (event.key !== "Enter") { event.preventDefault(); }
      if (event.repeat) { return; }
      openLightbox(item);
    });
  });

  if (typeof Swiper === "function" && lbSwiperRoot && lbWrapper) {
    lightboxSwiper = new Swiper(lbSwiperRoot, {

      slidesPerView: 1, // 灯箱一次显示一张影人图
      spaceBetween: 0, // 灯箱图片之间不留空隙
      loop: false, // 上一张/下一张按列表顺序浏览
      autoplay: false, // 灯箱内容由用户手动切换
      speed: getSwiperSpeed(), // 减少动态偏好下关闭滑动过渡
      allowTouchMove: shouldAllowTouchMove(), // 触屏/窄屏可滑动灯箱图片
      navigation: { // 绑定灯箱上一张/下一张控件
        nextEl: lbNext, // 灯箱下一张按钮
        prevEl: lbPrev // 灯箱上一张按钮
      }
    });

    lightboxSwiper.on("slideChange", function () {
      activeIndex = lightboxSwiper.realIndex;
      syncLightboxContent();
    });
  }

  // 如果是带 ?type= 进来的，上面筛选发生在灯箱建好之前，
  // 这里按已筛好的可见列表再排一次灯箱，保证只翻得到筛出来的影人
  refreshLightbox();

  if (motionPreference) {
    var syncMotionPreference = function () {
      var speed = getSwiperSpeed();
      if (gallerySwiper) { gallerySwiper.params.speed = speed; }
      if (glossarySwiper) { glossarySwiper.params.speed = speed; }
      if (lightboxSwiper) { lightboxSwiper.params.speed = speed; }
    };

    if (motionPreference.addEventListener) {
      motionPreference.addEventListener("change", syncMotionPreference);
    } else if (motionPreference.addListener) {
      motionPreference.addListener(syncMotionPreference);
    }
  }

  // 按当前筛选结果重排灯箱：只有没被筛掉的影人才翻得到
  function refreshLightbox() {
    if (!lbWrapper) { return; }

    lbSlides = [];
    lbWrapper.innerHTML = "";

    visibleItems.forEach(function (item) {
      var slide = lbSlideByItem[items.indexOf(item)];
      if (!slide) { return; }
      lbWrapper.appendChild(slide);
      lbSlides.push(slide);
    });

    activeIndex = 0;

    if (lightboxSwiper) {
      lightboxSwiper.update();
      lightboxSwiper.slideTo(0, 0);
    }
  }

  function syncLightboxContent() {
    var item = visibleItems[activeIndex];
    var source = item && item.querySelector("img");
    var title = item && item.querySelector("h3");
    var slide = lbSlides[activeIndex];
    var image = slide && slide.querySelector("img");

    if (source && image) {
      image.alt = source.getAttribute("alt") || "";
    }
    if (lbCaption) {
      lbCaption.textContent = title ? title.textContent : "";
    }

    if (!lightboxSwiper) {
      lbSlides.forEach(function (lbSlide, index) {
        lbSlide.style.display = index === activeIndex ? "flex" : "none";
      });
    }
  }

  function openLightbox(item) {
    var index = visibleItems.indexOf(item);
    if (index < 0 || !lbCaption || !lbClose) { return; }

    activeItem = item;
    activeIndex = index;
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";

    if (lightboxSwiper) {
      lightboxSwiper.update();
      lightboxSwiper.slideTo(activeIndex, 0);
    }
    syncLightboxContent();
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    if (activeItem) {
      activeItem.focus();
      activeItem = null;
    }
  }

  function moveLightbox(direction) {
    var nextIndex = activeIndex + direction;
    if (nextIndex < 0 || nextIndex >= visibleItems.length) { return; }

    if (lightboxSwiper) {
      lightboxSwiper.slideTo(nextIndex);
    } else {
      activeIndex = nextIndex;
      syncLightboxContent();
    }
  }

  if (lbClose) {
    lbClose.addEventListener("click", closeLightbox);
  }

  if (lbPrev && !lightboxSwiper) {
    lbPrev.addEventListener("click", function () {
      moveLightbox(-1);
    });
  }

  if (lbNext && !lightboxSwiper) {
    lbNext.addEventListener("click", function () {
      moveLightbox(1);
    });
  }

  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) { closeLightbox(); }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && lightbox.classList.contains("is-open")) {
      closeLightbox();
    }
  });
})();
/* =========================================================
   图鉴：两张影人并排对比
   勾选最多两张，弹出左右并排的差异层（帽饰 / 眼神 / 手型）
   ========================================================= */
(function () {
  "use strict";

  var items = Array.prototype.slice.call(document.querySelectorAll(".figure-item"));
  var bar = document.getElementById("compare-bar");
  var tip = document.getElementById("compare-tip");
  var openBtn = document.getElementById("compare-open");
  var clearBtn = document.getElementById("compare-clear");
  var modal = document.getElementById("compare-modal");

  if (!items.length || !bar || !modal) { return; }

  var closeBtn = document.getElementById("compare-close");
  var picks = [];
  var lastFocused = null;

  function escapeHtml(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function nameOf(item) {
    var h = item.querySelector("h3");
    return h ? h.textContent.trim() : "影人";
  }

  items.forEach(function (item, index) {
    var btn = document.createElement("input");
    btn.type = "checkbox";
    btn.className = "cmp-pick";
    btn.id = "cmp-pick-" + index;
    btn.setAttribute("aria-label", "加入对比");

    var label = document.createElement("label");
    label.className = "cmp-label";
    label.htmlFor = btn.id;
    label.textContent = "加入对比";
    label.addEventListener("click", function (event) {
      event.stopPropagation();
    });

    btn.addEventListener("click", function (event) {
      event.stopPropagation();  // 别顺带把灯箱打开
    });

    btn.addEventListener("change", function (event) {
      event.stopPropagation();
      togglePick(item, btn);
    });

    // 卡片本身支持回车开灯箱，这里要拦住，避免按空格也开灯箱
    btn.addEventListener("keydown", function (event) {
      event.stopPropagation();
    });

    item.appendChild(btn);
    item.appendChild(label);

    var badge = document.createElement("span");
    badge.className = "cmp-badge";
    badge.setAttribute("aria-live", "polite");
    item.appendChild(badge);
  });

  function togglePick(item, btn) {
    var i = picks.indexOf(item);

    if (i > -1) {
      picks.splice(i, 1);
      btn.checked = false;
      btn.classList.remove("is-on");
      syncBar();
      return;
    }

    // 最多两张：选第三张时把最早那张换下来
    if (picks.length >= 2) {
      var old = picks.shift();
      var oldBtn = old.querySelector(".cmp-pick");
      if (oldBtn) {
        oldBtn.checked = false;
        oldBtn.classList.remove("is-on");
      }
    }

    picks.push(item);
    btn.checked = true;
    btn.classList.add("is-on");
    syncBar();
  }

  function syncBar() {
    var ready = picks.length === 2;
    bar.hidden = picks.length === 0;

    if (tip) {
      tip.textContent = ready
        ? "已选「" + nameOf(picks[0]) + "」与「" + nameOf(picks[1]) + "」，可以并排看差异"
        : "已选 1 张，再选一张就能并排对比";
    }

    items.forEach(function (item) {
      var pick = item.querySelector(".cmp-pick");
      var badge = item.querySelector(".cmp-badge");
      if (pick && badge) {
        badge.textContent = pick.checked ? "已选 " + picks.length + "/2" : "";
      }
    });

    if (openBtn) { openBtn.disabled = !ready; }
  }

  function fillColumn(side, item) {
    var img = document.getElementById("compare-img-" + side);
    var cap = document.getElementById("compare-name-" + side);
    var dl = document.getElementById("compare-attrs-" + side);
    var source = item.querySelector("img");

    if (img && source) {
      img.src = source.getAttribute("src");
      img.alt = source.getAttribute("alt") || "";
    }
    if (cap) { cap.textContent = nameOf(item); }
    if (dl) {
      dl.innerHTML =
        "<div><dt>帽饰</dt><dd>" + escapeHtml(item.dataset.hat) + "</dd></div>" +
        "<div><dt>眼神</dt><dd>" + escapeHtml(item.dataset.eye) + "</dd></div>" +
        "<div><dt>手型</dt><dd>" + escapeHtml(item.dataset.hand) + "</dd></div>";
    }
  }

  function openCompare() {
    if (picks.length !== 2) { return; }

    fillColumn("a", picks[0]);
    fillColumn("b", picks[1]);

    lastFocused = document.activeElement;
    modal.hidden = false;
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
    if (closeBtn) { closeBtn.focus(); }
  }

  function closeCompare() {
    modal.classList.remove("is-open");
    modal.hidden = true;
    document.body.style.overflow = "";

    if (lastFocused) {
      lastFocused.focus();
      lastFocused = null;
    }
  }

  if (openBtn) { openBtn.addEventListener("click", openCompare); }
  if (closeBtn) { closeBtn.addEventListener("click", closeCompare); }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      picks.forEach(function (item) {
        var btn = item.querySelector(".cmp-pick");
        if (btn) {
          btn.checked = false;
          btn.classList.remove("is-on");
        }
      });
      picks = [];
      syncBar();
    });
  }

  modal.addEventListener("click", function (event) {
    if (event.target === modal) { closeCompare(); }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeCompare();
    }
  });
})();