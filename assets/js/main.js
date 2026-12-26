/* TechnoOne — site behaviour: contact patching, nav, modals, FAQ, counters */
(function () {
  "use strict";
  var CFG = window.TECHNOONE || {};

  /* ---------- Patch contact details from config.js ---------- */
  function waLink(message) {
    var num = (CFG.whatsappNumber || "").replace(/\D/g, "");
    if (!num) return "#";
    var base = "https://wa.me/" + num;
    return message ? base + "?text=" + encodeURIComponent(message) : base;
  }

  document.querySelectorAll("[data-contact='phone']").forEach(function (el) {
    el.textContent = CFG.phoneDisplay || el.textContent;
    if (el.tagName === "A") el.href = CFG.phoneHref || el.href;
  });
  document.querySelectorAll("[data-contact='email']").forEach(function (el) {
    el.textContent = CFG.email || el.textContent;
    if (el.tagName === "A") el.href = "mailto:" + (CFG.email || "");
  });
  document.querySelectorAll("[data-contact='sales-email']").forEach(function (el) {
    el.textContent = CFG.salesEmail || el.textContent;
    if (el.tagName === "A") el.href = "mailto:" + (CFG.salesEmail || "");
  });
  document.querySelectorAll("[data-contact='support-email']").forEach(function (el) {
    el.textContent = CFG.supportEmail || el.textContent;
    if (el.tagName === "A") el.href = "mailto:" + (CFG.supportEmail || "");
  });
  document.querySelectorAll("[data-whatsapp]").forEach(function (el) {
    el.href = waLink(el.getAttribute("data-whatsapp") || "Hello TechnoOne, I would like to enquire about your products and services.");
    el.target = "_blank"; el.rel = "noopener";
  });
  document.querySelectorAll("[data-contact='address']").forEach(function (el) {
    if (CFG.addressLines) el.innerHTML = CFG.addressLines.join("<br>");
  });
  document.querySelectorAll("[data-contact='hours']").forEach(function (el) {
    if (CFG.hours) el.textContent = CFG.hours;
  });
  window.TECHNOONE_WA_LINK = waLink;

  /* ---------- Mobile navigation ---------- */
  var burger = document.querySelector(".hamburger");
  var nav = document.querySelector("nav.main-nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); });
    });
  }

  /* ---------- Modals (Request a Quote / Software Demo) ---------- */
  function openModal(id, preset) {
    var overlay = document.getElementById(id);
    if (!overlay) return;
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
    if (preset) {
      var sel = overlay.querySelector("[data-preset-interest]");
      if (sel) {
        for (var i = 0; i < sel.options.length; i++) {
          if (sel.options[i].value === preset) { sel.selectedIndex = i; break; }
        }
      }
    }
    var first = overlay.querySelector("input,select,textarea");
    if (first) setTimeout(function () { first.focus(); }, 60);
  }
  function closeModal(overlay) {
    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }
  document.querySelectorAll("[data-open-modal]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      openModal(btn.getAttribute("data-open-modal"), btn.getAttribute("data-preset") || null);
    });
  });
  document.querySelectorAll(".modal-overlay").forEach(function (overlay) {
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeModal(overlay); });
    overlay.querySelectorAll("[data-close-modal]").forEach(function (b) {
      b.addEventListener("click", function () { closeModal(overlay); });
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.open").forEach(closeModal);
    }
  });
  window.TECHNOONE_OPEN_MODAL = openModal;

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      var wasOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach(function (i) {
        i.classList.remove("open");
        i.querySelector(".faq-q").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------- Animated counters ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseInt(el.getAttribute("data-count"), 10) || 0;
        io.unobserve(el);
        var start = null, dur = 1400;
        function tick(ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          el.textContent = Math.round(target * p);
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (c) { io.observe(c); });
  }

  /* ---------- Back to top ---------- */
  var toTop = document.querySelector(".to-top");
  if (toTop) {
    window.addEventListener("scroll", function () {
      toTop.classList.toggle("show", window.scrollY > 600);
    }, { passive: true });
    toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- Current year in footer ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
