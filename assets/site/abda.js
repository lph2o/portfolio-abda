/* =========================================================
   ABDA — shared behaviour
   Dependency-free: i18n, navigation, reveals, mascot, form.
   ========================================================= */

(function () {
  "use strict";

  var doc = document.documentElement;
  var DICT = window.ABDA_COPY || {};
  var LANGS = ["fr", "en", "it"];

  // Case-study copy lives in its own file so the main dictionaries stay readable.
  var EXTRA = window.ABDA_COPY_CASES || {};
  LANGS.forEach(function (code) {
    var extra = EXTRA[code];
    if (!extra) return;
    DICT[code] = DICT[code] || {};
    Object.keys(extra).forEach(function (group) {
      if (!extra[group] || typeof extra[group] !== "object") return;
      DICT[code][group] = Object.assign({}, DICT[code][group] || {}, extra[group]);
    });
  });
  // v4: every page opens in Italian. Only an explicit choice or ?lang= overrides
  // it, so a French browser still lands on Italian. The key bump drops values
  // stored by the previous browser-language detection.
  var STORAGE_KEY = "abda:lang:v4";
  var CONTACT = {
    email: "thiamabda@gmail.com",
    github: "https://github.com/lph2o"
  };

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(pointer: fine)");

  function resolve(source, path) {
    return path.split(".").reduce(function (acc, key) {
      return acc && Object.prototype.hasOwnProperty.call(acc, key) ? acc[key] : undefined;
    }, source);
  }

  var lang = (function detect() {
    var fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (fromUrl && LANGS.indexOf(fromUrl) !== -1) return fromUrl;
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && LANGS.indexOf(saved) !== -1) return saved;
    } catch (error) { /* storage blocked */ }
    // No choice yet: Italian is the default on every page.
    return "it";
  })();

  function t(key) {
    var value = resolve(DICT[lang] || {}, key);
    return typeof value === "string" ? value : "";
  }

  function setMeta(selector, value) {
    if (!value) return;
    var node = document.querySelector(selector);
    if (node) node.setAttribute("content", value);
  }

  function applyLanguage(next, updateUrl) {
    if (!DICT[next]) return;
    lang = next;
    doc.lang = lang;
    doc.setAttribute("data-lang", lang);

    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      var value = t(node.getAttribute("data-i18n"));
      if (!value) return;
      if (value.indexOf("<") !== -1) node.innerHTML = value;
      else node.textContent = value;
    });

    document.querySelectorAll("[data-i18n-attr]").forEach(function (node) {
      node.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var bits = pair.split(":");
        var attr = (bits[0] || "").trim();
        var value = t((bits[1] || "").trim());
        if (attr && value) node.setAttribute(attr, value);
      });
    });

    var meta = (DICT[lang] && DICT[lang].meta) || {};
    var caseKey = document.documentElement.getAttribute("data-case");
    var caseMeta = caseKey && DICT[lang] && DICT[lang].cases ? DICT[lang].cases[caseKey] : null;
    var pageTitle = (caseMeta && caseMeta.metaTitle) || meta.title;
    var pageDesc = (caseMeta && caseMeta.metaDesc) || meta.description;
    if (pageTitle) document.title = pageTitle;
    setMeta('meta[name="description"]', pageDesc);
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', pageDesc);
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', pageDesc);

    document.querySelectorAll("[data-lang]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-lang") === lang));
    });

    document.querySelectorAll("[data-email]").forEach(function (node) {
      node.setAttribute("href", "mailto:" + CONTACT.email);
      if (node.hasAttribute("data-email-text")) node.textContent = CONTACT.email;
    });

    document.querySelectorAll("[data-github]").forEach(function (node) {
      node.setAttribute("href", CONTACT.github);
      node.setAttribute("rel", "noopener noreferrer");
      node.setAttribute("target", "_blank");
    });

    if (updateUrl) {
      try {
        var url = new URL(window.location.href);
        if (lang === "it") url.searchParams.delete("lang");
        else url.searchParams.set("lang", lang);
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (error) { /* ignore */ }
    }

    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (error) { /* ignore */ }

    document.dispatchEvent(new CustomEvent("abda:lang", { detail: { lang: lang, t: t } }));
  }

  /* ---------- Language controls ---------- */

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-lang]");
    if (!button) return;
    applyLanguage(button.getAttribute("data-lang"), true);
  });

  /* ---------- Navigation ---------- */

  var header = document.querySelector("[data-header]");
  var menuButton = document.querySelector("[data-menu-btn]");
  var menu = document.querySelector("[data-menu]");
  var progress = document.querySelector("[data-progress]");
  var scrollQueued = false;

  function closeMenu() {
    if (!menu || !menuButton) return;
    menu.setAttribute("data-open", "false");
    menuButton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  function onScroll() {
    scrollQueued = false;
    var y = window.scrollY || 0;
    if (header) header.classList.toggle("is-scrolled", y > 12);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    }
  }

  window.addEventListener("scroll", function () {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });

  if (menuButton && menu) {
    menuButton.addEventListener("click", function () {
      var open = menuButton.getAttribute("aria-expanded") === "true";
      menu.setAttribute("data-open", String(!open));
      menuButton.setAttribute("aria-expanded", String(!open));
      document.body.classList.toggle("menu-open", !open);
    });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 900) closeMenu();
  });

  /* ---------- Active section ---------- */

  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-nav-link]"));
  if (navLinks.length && "IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.getAttribute("id");
        navLinks.forEach(function (link) {
          if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (link) {
      var id = link.getAttribute("href");
      if (id && id.charAt(0) === "#") {
        var section = document.querySelector(id);
        if (section) sectionObserver.observe(section);
      }
    });
  }

  /* ---------- Reveals ---------- */

  function revealAll() {
    document.querySelectorAll(".reveal").forEach(function (node) {
      node.classList.add("is-in");
    });
  }

  if (reduce.matches || !("IntersectionObserver" in window)) {
    revealAll();
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    document.querySelectorAll(".reveal").forEach(function (node) {
      revealObserver.observe(node);
    });
  }

  /* ---------- Magnetic buttons ---------- */

  if (fine.matches && !reduce.matches) {
    document.querySelectorAll("[data-magnetic]").forEach(function (node) {
      node.addEventListener("pointermove", function (event) {
        var box = node.getBoundingClientRect();
        var x = ((event.clientX - box.left - box.width / 2) / box.width) * 7;
        var y = ((event.clientY - box.top - box.height / 2) / box.height) * 7;
        node.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)";
      });
      node.addEventListener("pointerleave", function () {
        node.style.transform = "";
      });
    });
  }

  /* ---------- Mascot ---------- */

  document.querySelectorAll("[data-mascot]").forEach(function (mascot) {
    var eyes = Array.prototype.slice.call(mascot.querySelectorAll(".mascot-eye"));
    var pokeTimer = 0;

    var lastLook = 0;

    function look(clientX, clientY) {
      var box = mascot.getBoundingClientRect();
      if (box.bottom < -80 || box.top > window.innerHeight + 80) return;
      var cx = box.left + box.width / 2;
      var cy = box.top + box.height * 0.45;
      var dx = Math.max(-4, Math.min(4, (clientX - cx) / 26));
      var dy = Math.max(-3, Math.min(3, (clientY - cy) / 30));
      eyes.forEach(function (eye) {
        eye.style.transform = "translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px)";
      });
      mascot.style.setProperty("--mascot-tilt", (dx * 1.1).toFixed(2) + "deg");
      lastLook = Date.now();
    }

    function glance() {
      if (reduce.matches) return;
      if (Date.now() - lastLook > 2600) {
        var dx = (Math.random() * 2 - 1) * 2.6;
        var dy = (Math.random() * 2 - 1) * 1.8;
        eyes.forEach(function (eye) {
          eye.style.transform = "translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px)";
        });
        mascot.style.setProperty("--mascot-tilt", (dx * 0.9).toFixed(2) + "deg");
      }
      window.setTimeout(glance, 3600 + Math.random() * 4200);
    }

    if (!reduce.matches) {
      window.addEventListener("pointermove", function (event) {
        look(event.clientX, event.clientY);
      }, { passive: true });
      window.addEventListener("pointerdown", function (event) {
        look(event.clientX, event.clientY);
      }, { passive: true });
      window.setTimeout(glance, 2200 + Math.random() * 1800);
    }

    function blink() {
      mascot.classList.add("is-blinking");
      window.setTimeout(function () {
        mascot.classList.remove("is-blinking");
      }, 130);
    }

    function scheduleBlink() {
      window.setTimeout(function () {
        blink();
        if (Math.random() < 0.28) window.setTimeout(blink, 230);
        scheduleBlink();
      }, 3200 + Math.random() * 4600);
    }

    if (!reduce.matches) window.setTimeout(scheduleBlink, 1600 + Math.random() * 1800);

    mascot.addEventListener("click", function () {
      mascot.classList.add("is-poked");
      window.setTimeout(blink, 200);
      window.clearTimeout(pokeTimer);
      pokeTimer = window.setTimeout(function () {
        mascot.classList.remove("is-poked");
      }, 1200);
    });
  });

  /* ---------- Contact form (mailto, no backend) ---------- */

  var form = document.querySelector("[data-contact-form]");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = form.querySelector("[data-form-status]");
      var name = String(form.elements.name ? form.elements.name.value : "").trim();
      var email = String(form.elements.email ? form.elements.email.value : "").trim();
      var message = String(form.elements.message ? form.elements.message.value : "").trim();

      if (!name || !email || !message) {
        if (status) status.textContent = t("form.error");
        return;
      }

      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!valid) {
        if (status) status.textContent = t("form.invalidEmail");
        return;
      }

      var subject = (t("form.subject") || "Project enquiry").replace("{name}", name);
      var body = message + "\n\n— " + name + "\n" + email;
      if (status) status.textContent = t("form.opening");
      window.location.href = "mailto:" + CONTACT.email +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
    });
  }

  /* ---------- Misc ---------- */

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  applyLanguage(lang, true);
  onScroll();

  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      doc.classList.add("is-ready");
    });
  });
})();
