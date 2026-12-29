(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var menuBtn = document.querySelector(".menu-toggle");
  var menu = document.getElementById("menu");
  var infoBtn = document.querySelector(".info-toggle");
  var info = document.getElementById("info");
  var infoClose = document.querySelector(".info-close");

  function setOpen(panel, button, open) {
    if (!panel || !button) return;
    panel.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function closeMenus() {
    setOpen(menu, menuBtn, false);
    setOpen(info, infoBtn, false);
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = !menu.classList.contains("is-open");
      closeMenus();
      setOpen(menu, menuBtn, open);
    });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenus);
    });
  }

  if (infoBtn && info) {
    infoBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = !info.classList.contains("is-open");
      closeMenus();
      setOpen(info, infoBtn, open);
    });
  }

  if (infoClose) {
    infoClose.addEventListener("click", function (event) {
      event.stopPropagation();
      closeMenus();
    });
  }

  document.addEventListener("click", function (event) {
    if (menu && menu.classList.contains("is-open") && !menu.contains(event.target)) {
      setOpen(menu, menuBtn, false);
    }
    if (info && info.classList.contains("is-open") && !info.contains(event.target)) {
      setOpen(info, infoBtn, false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenus();
  });

  var hero = document.querySelector(".hero");
  var title = document.querySelector(".top-title");
  if (hero && title) {
    var heroWatcher = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          title.classList.toggle("is-visible", !entry.isIntersecting);
        });
      },
      { threshold: 0.35 }
    );
    heroWatcher.observe(hero);
  } else if (title) {
    title.classList.add("is-visible");
  }

  var site = window.SITE || {};
  var email = String(site.EMAIL || "").trim();
  var resume = String(site.RESUME_URL || "").trim();

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.querySelectorAll("[data-contact='email']").forEach(function (el) {
      var link = document.createElement("a");
      link.setAttribute("href", "mailto:" + email);
      link.textContent = email;
      el.replaceWith(link);
    });
  }

  if (/^https?:\/\//i.test(resume) || /^\/[A-Za-z0-9._\/-]+\.pdf$/i.test(resume)) {
    document.querySelectorAll("[data-contact='resume']").forEach(function (el) {
      var link = document.createElement("a");
      link.setAttribute("href", resume);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      link.textContent = "resume";
      el.replaceWith(link);
    });
  }

  if (reduce) return;

  var panels = document.querySelectorAll(".fade");
  if (!panels.length || !("IntersectionObserver" in window)) return;

  var seen = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        seen.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
  );

  panels.forEach(function (panel) {
    seen.observe(panel);
  });
})();
