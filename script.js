/* =====================================================================
   한빛ABA센터 광주남부권센터 — 사이트 인터랙션 (v4)
   - 헤더 스크롤 상태 전환
   - 모바일 메뉴 토글
   - 접근성 탭(role="tablist") · 키보드 좌우 이동
   - FAQ 아코디언
   - 스크롤 리빌(IntersectionObserver) · 숫자 카운트업
   ===================================================================== */
(function () {
  "use strict";

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------
     1. Header scroll state
     ------------------------------------------------------------------ */
  var header = document.querySelector(".site-header");
  if (header) {
    var syncHeader = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  /* ------------------------------------------------------------------
     2. Mobile menu
     ------------------------------------------------------------------ */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector("#site-nav");
  if (toggle && nav) {
    var closeNav = function () {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "메뉴 열기");
      nav.classList.remove("is-open");
    };

    toggle.addEventListener("click", function () {
      var isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      toggle.setAttribute("aria-label", isOpen ? "메뉴 열기" : "메뉴 닫기");
      nav.classList.toggle("is-open", !isOpen);
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") && nav.classList.contains("is-open")) {
        closeNav();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
     3. Accessible tabs
     ------------------------------------------------------------------ */
  var tabRoots = document.querySelectorAll("[data-tabs]");

  Array.prototype.forEach.call(tabRoots, function (root) {
    var tablist = root.querySelector('[role="tablist"]');
    if (!tablist) return;
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    var panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute("aria-controls"));
    });

    var selectTab = function (index, shouldFocus) {
      tabs.forEach(function (tab, i) {
        var selected = i === index;
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
        tab.classList.toggle("is-active", selected);
        var panel = panels[i];
        if (panel) {
          panel.hidden = !selected;
          panel.classList.toggle("is-active", selected);
        }
      });
      if (shouldFocus) tabs[index].focus();
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        selectTab(i, false);
      });

      tab.addEventListener("keydown", function (event) {
        var key = event.key;
        var next = null;
        if (key === "ArrowRight" || key === "ArrowDown") {
          next = (i + 1) % tabs.length;
        } else if (key === "ArrowLeft" || key === "ArrowUp") {
          next = (i - 1 + tabs.length) % tabs.length;
        } else if (key === "Home") {
          next = 0;
        } else if (key === "End") {
          next = tabs.length - 1;
        }
        if (next !== null) {
          event.preventDefault();
          selectTab(next, true);
        }
      });
    });

    // 초기 상태: 선택된 탭이 없으면 첫 탭을 선택
    var initialIndex = tabs.findIndex(function (tab) {
      return tab.getAttribute("aria-selected") === "true";
    });
    selectTab(initialIndex === -1 ? 0 : initialIndex, false);
  });

  /* ------------------------------------------------------------------
     4. FAQ accordion
     ------------------------------------------------------------------ */
  var faqButtons = document.querySelectorAll(".faq-q");
  Array.prototype.forEach.call(faqButtons, function (button) {
    var item = button.closest(".faq-item");
    if (!item) return;

    button.addEventListener("click", function () {
      var isOpen = item.classList.contains("is-open");
      var list = item.closest(".faq-list") || item.parentElement;
      // 한 번에 하나만 열리도록 정리
      if (list && !isOpen) {
        Array.prototype.forEach.call(
          list.querySelectorAll(".faq-item.is-open"),
          function (openItem) {
            if (openItem === item) return;
            openItem.classList.remove("is-open");
            var openBtn = openItem.querySelector(".faq-q");
            if (openBtn) openBtn.setAttribute("aria-expanded", "false");
          }
        );
      }
      item.classList.toggle("is-open", !isOpen);
      button.setAttribute("aria-expanded", String(!isOpen));
    });
  });

  /* ------------------------------------------------------------------
     5. Scroll reveal
     ------------------------------------------------------------------ */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (revealEls.length) {
    if (!("IntersectionObserver" in window) || reduceMotion) {
      revealEls.forEach(function (el) {
        el.classList.add("is-in");
      });
    } else {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  /* ------------------------------------------------------------------
     6. Number count-up (data-count)
     ------------------------------------------------------------------ */
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));

  var runCounter = function (el) {
    if (el.dataset.counted === "true") return;
    el.dataset.counted = "true";
    var target = parseInt(el.getAttribute("data-count"), 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;
    if (reduceMotion) {
      el.textContent = String(target) + suffix;
      return;
    }
    var start = null;
    var duration = 950;
    var tick = function (ts) {
      if (start === null) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased)) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (counters.length) {
    if (!("IntersectionObserver" in window) || reduceMotion) {
      counters.forEach(function (el) {
        el.textContent = el.getAttribute("data-count") + (el.getAttribute("data-suffix") || "");
      });
    } else {
      var countObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              runCounter(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counters.forEach(function (el) {
        countObserver.observe(el);
      });
    }
  }

  /* ------------------------------------------------------------------
     7. Full-page slide navigation (home)
     - 한 번의 휠/키보드 입력으로 정확히 한 슬라이드만 부드럽게 이동
     - 트랙패드 관성 스크롤이 여러 칸을 튀지 않도록 락(lock) 처리
     - 오른쪽 세로 도트 인디케이터·툴팁과 현재 섹션 동기화
     ------------------------------------------------------------------ */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));

  if (slides.length) {
    var slideNav = document.querySelector(".slide-nav");
    var dots = slideNav
      ? Array.prototype.slice.call(slideNav.querySelectorAll("[data-slide-to]"))
      : [];
    var desktopQuery = window.matchMedia
      ? window.matchMedia("(min-width: 1025px)")
      : null;
    var currentSlide = 0;
    var isSliding = false;
    var slideFrame = null;
    var wheelLocked = false;
    var lockStarted = 0;
    var lastWheelAt = 0;
    var lockWatcher = null;

    var nowMs = function () {
      return window.performance && window.performance.now
        ? window.performance.now()
        : Date.now();
    };

    var slideTopOf = function (index) {
      return slides[index].getBoundingClientRect().top + window.pageYOffset;
    };

    var maxScrollY = function () {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    var setActiveSlide = function (index) {
      if (typeof index !== "number") {
        var y = window.pageYOffset + 8;
        index = 0;
        for (var i = 0; i < slides.length; i++) {
          if (slideTopOf(i) <= y) index = i;
        }
      }
      currentSlide = index;
      dots.forEach(function (dot, i) {
        var active = i === index;
        dot.classList.toggle("is-active", active);
        if (active) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });
    };

    var easeInOutCubic = function (t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    var slideTo = function (index) {
      index = Math.max(0, Math.min(slides.length - 1, index));
      var targetY = index === 0 ? 0 : Math.min(slideTopOf(index), maxScrollY());
      var startY = window.pageYOffset;
      var distance = targetY - startY;

      setActiveSlide(index);

      if (reduceMotion || Math.abs(distance) < 2) {
        if (slideFrame) cancelAnimationFrame(slideFrame);
        slideFrame = null;
        isSliding = false;
        document.documentElement.classList.remove("is-sliding");
        window.scrollTo(0, targetY);
        setActiveSlide(index);
        return;
      }

      if (slideFrame) cancelAnimationFrame(slideFrame);

      var duration = Math.min(1000, Math.max(600, 680 + Math.abs(distance) * 0.08));
      var startTime = null;
      isSliding = true;
      document.documentElement.classList.add("is-sliding");

      var step = function (timestamp) {
        if (startTime === null) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);
        window.scrollTo(0, startY + distance * easeInOutCubic(progress));
        if (progress < 1) {
          slideFrame = requestAnimationFrame(step);
        } else {
          slideFrame = null;
          isSliding = false;
          window.scrollTo(0, targetY);
          document.documentElement.classList.remove("is-sliding");
          setActiveSlide(index);
        }
      };

      slideFrame = requestAnimationFrame(step);
    };

    var releaseWheelLock = function () {
      if (lockWatcher) {
        clearInterval(lockWatcher);
        lockWatcher = null;
      }
      wheelLocked = false;
    };

    var engageWheelLock = function () {
      wheelLocked = true;
      lockStarted = nowMs();
      lastWheelAt = lockStarted;
      if (lockWatcher) clearInterval(lockWatcher);
      lockWatcher = setInterval(function () {
        var t = nowMs();
        if (!isSliding && t - lockStarted > 650 && t - lastWheelAt > 140) {
          releaseWheelLock();
        }
      }, 40);
    };

    // 안쪽에 자체 스크롤이 있는 요소(예: 모바일 가로 스크롤 등)는 건드리지 않음
    var isInsideScrollable = function (target) {
      var el = target;
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.nodeType === 1) {
          var style = window.getComputedStyle(el);
          if (
            /(auto|scroll)/.test(style.overflowY) &&
            el.scrollHeight > el.clientHeight + 1
          ) {
            return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    // 화면보다 긴 슬라이드에서는 안쪽을 자연스럽게 스크롤할 수 있도록 허용
    var canNativelyScroll = function (dir) {
      var active = slides[currentSlide];
      if (!active) return false;
      var rect = active.getBoundingClientRect();
      var viewport = window.innerHeight;
      if (rect.height <= viewport + 2) return false;
      if (dir > 0) return rect.bottom > viewport + 4;
      return rect.top < -4;
    };

    window.addEventListener(
      "wheel",
      function (event) {
        if (!desktopQuery || !desktopQuery.matches) return;
        if (reduceMotion) return;
        if (event.ctrlKey) return;
        if (Math.abs(event.deltaY) < 1) return;
        if (isInsideScrollable(event.target)) return;

        var dir = event.deltaY > 0 ? 1 : -1;
        if (canNativelyScroll(dir)) return;

        event.preventDefault();

        var t = nowMs();
        if (wheelLocked || isSliding) {
          lastWheelAt = t;
          return;
        }
        if (Math.abs(event.deltaY) < 4) return;

        var next = currentSlide + dir;
        if (next < 0 || next >= slides.length) return;

        engageWheelLock();
        slideTo(next);
      },
      { passive: false }
    );

    window.addEventListener("keydown", function (event) {
      if (!desktopQuery || !desktopQuery.matches) return;
      if (reduceMotion) return;
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      var target = event.target || {};
      var tag = target.tagName ? target.tagName.toLowerCase() : "";
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target.isContentEditable
      ) {
        return;
      }

      var key = event.key;
      var dir = 0;
      if (key === "PageDown" || key === "ArrowDown") {
        dir = 1;
      } else if (key === "PageUp" || key === "ArrowUp") {
        dir = -1;
      } else if (key === "Home" || key === "End") {
        event.preventDefault();
        if (isSliding || wheelLocked) return;
        slideTo(key === "Home" ? 0 : slides.length - 1);
        return;
      } else {
        return;
      }

      if (canNativelyScroll(dir)) return;

      event.preventDefault();
      if (isSliding || wheelLocked) return;

      var next = currentSlide + dir;
      if (next < 0 || next >= slides.length) return;
      slideTo(next);
    });

    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        releaseWheelLock();
        slideTo(i);
      });
    });

    var scrollScheduled = false;
    window.addEventListener(
      "scroll",
      function () {
        if (scrollScheduled) return;
        scrollScheduled = true;
        requestAnimationFrame(function () {
          scrollScheduled = false;
          if (!isSliding) setActiveSlide();
        });
      },
      { passive: true }
    );

    window.addEventListener("resize", function () {
      if (!isSliding) setActiveSlide();
    });

    setActiveSlide();
  }
})();
