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
})();
