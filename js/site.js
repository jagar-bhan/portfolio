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
    panel.inert = !open;
  }

  function closeMenus(restoreFocus) {
    var restore = null;
    if (restoreFocus) {
      if (menu && menu.classList.contains("is-open")) restore = menuBtn;
      if (info && info.classList.contains("is-open")) restore = infoBtn;
    }
    setOpen(menu, menuBtn, false);
    setOpen(info, infoBtn, false);
    if (restore) restore.focus();
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      var open = !menu.classList.contains("is-open");
      closeMenus();
      setOpen(menu, menuBtn, open);
      if (open) {
        var first = menu.querySelector("a");
        if (first) first.focus();
      }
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
      if (open && infoClose) infoClose.focus();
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
    if (event.key === "Escape") closeMenus(true);
  });

  if (menu) menu.inert = true;
  if (info) info.inert = true;

  var skip = document.querySelector(".skip");
  var content = document.getElementById("content");
  if (skip && content) {
    skip.addEventListener("click", function () {
      content.focus();
    });
  }

  var hero = document.querySelector(".hero");
  var title = document.querySelector(".top-title");
  function setTitleVisible(visible) {
    title.classList.toggle("is-visible", visible);
    if (visible) {
      title.removeAttribute("tabindex");
      title.removeAttribute("aria-hidden");
    } else {
      title.setAttribute("tabindex", "-1");
      title.setAttribute("aria-hidden", "true");
    }
  }
  if (hero && title) {
    var heroWatcher = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          setTitleVisible(!entry.isIntersecting);
        });
      },
      { threshold: 0.35 }
    );
    heroWatcher.observe(hero);
  } else if (title) {
    setTitleVisible(true);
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

  setupPlayer(site.PLAYLISTS);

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

  function playlistId(url) {
    var raw = String(url || "").trim();
    if (!raw || (raw.charAt(0) === "[" && raw.charAt(raw.length - 1) === "]")) return "";
    var match = raw.match(/playlist[/:]([A-Za-z0-9]+)/i);
    return match ? match[1] : "";
  }

  function setupPlayer(list) {
    var root = document.getElementById("player");
    if (!root) return;

    var button = root.querySelector(".player-btn");
    var track = root.querySelector(".player-track");
    var embed = root.querySelector(".player-embed");
    var link = root.querySelector(".player-link");
    var ready = [];

    (Array.isArray(list) ? list : []).forEach(function (item) {
      var id = playlistId(item && item.url);
      if (!id) return;
      ready.push({
        title: String((item && item.title) || "playlist").trim() || "playlist",
        id: id,
        href: "https://open.spotify.com/playlist/" + id,
      });
    });

    root.hidden = false;

    if (!ready.length) {
      root.classList.add("is-soon");
      if (button) {
        button.disabled = false;
        button.setAttribute("aria-disabled", "true");
        button.textContent = "play";
        button.setAttribute("aria-label", "play, coming soon");
      }
      if (track) track.textContent = "coming soon";
      return;
    }

    var index = 0;
    var playing = false;
    var controller = null;
    var apiWait = null;

    function current() {
      return ready[index];
    }

    function setEmbedOpen(open) {
      if (!embed) return;
      embed.hidden = !open;
      document.body.classList.toggle("player-open", open);
    }

    function setLink() {
      if (!link) return;
      link.hidden = false;
      link.href = current().href;
      link.textContent = "open on spotify";
    }

    function setLabel() {
      var item = current();
      if (track) track.textContent = item.title;
      if (button) {
        button.disabled = false;
        button.textContent = playing ? "pause" : "play";
        button.setAttribute("aria-pressed", playing ? "true" : "false");
        button.setAttribute("aria-label", (playing ? "pause " : "play ") + item.title);
      }
      setLink();
    }

    function showFallback() {
      if (!embed) return;
      setEmbedOpen(true);
      embed.replaceChildren();
      var iframe = document.createElement("iframe");
      iframe.setAttribute("title", current().title);
      iframe.setAttribute("allow", "encrypted-media");
      iframe.src =
        "https://open.spotify.com/embed/playlist/" +
        current().id +
        "?utm_source=generator";
      embed.appendChild(iframe);
      setLink();
    }

    function loadApi(done) {
      if (window.SpotifyIframeApi) {
        done(window.SpotifyIframeApi);
        return;
      }
      if (apiWait) {
        apiWait.push(done);
        return;
      }
      apiWait = [done];
      var prior = window.onSpotifyIframeApiReady;
      window.onSpotifyIframeApiReady = function (IFrameAPI) {
        window.SpotifyIframeApi = IFrameAPI;
        if (typeof prior === "function") prior(IFrameAPI);
        var queue = apiWait || [];
        apiWait = null;
        queue.forEach(function (fn) {
          fn(IFrameAPI);
        });
      };
      if (!document.querySelector("script[data-spotify-api]")) {
        var script = document.createElement("script");
        script.src = "https://open.spotify.com/embed/iframe-api/v1";
        script.async = true;
        script.dataset.spotifyApi = "true";
        script.onerror = function () {
          var queue = apiWait || [];
          apiWait = null;
          queue.forEach(function (fn) {
            fn(null);
          });
        };
        document.head.appendChild(script);
      }
    }

    function ensureController(thenPlay) {
      if (!embed) return;
      setEmbedOpen(true);
      if (controller) {
        if (thenPlay) controller.play();
        return;
      }
      loadApi(function (IFrameAPI) {
        if (!IFrameAPI || !embed) {
          showFallback();
          return;
        }
        embed.replaceChildren();
        var mount = document.createElement("div");
        embed.appendChild(mount);
        var settled = false;
        var wait = window.setTimeout(function () {
          if (settled || controller) return;
          settled = true;
          showFallback();
        }, 4000);
        IFrameAPI.createController(
          mount,
          {
            uri: "spotify:playlist:" + current().id,
            width: 300,
            height: 80,
          },
          function (EmbedController) {
            if (settled) return;
            settled = true;
            window.clearTimeout(wait);
            controller = EmbedController;
            EmbedController.addListener("playback_update", function (event) {
              playing = !(event && event.data && event.data.isPaused);
              setLabel();
            });
            if (thenPlay) EmbedController.play();
          }
        );
      });
    }

    setLabel();

    if (button) {
      button.addEventListener("click", function () {
        if (button.getAttribute("aria-disabled") === "true") return;
        if (!controller) {
          playing = true;
          setLabel();
          ensureController(true);
          return;
        }
        if (playing) controller.pause();
        else controller.play();
      });
    }

    if (track && ready.length > 1) {
      track.tabIndex = 0;
      track.setAttribute("role", "button");
      track.setAttribute("aria-label", "next playlist");
      function next() {
        index = (index + 1) % ready.length;
        playing = false;
        if (controller) {
          controller.destroy();
          controller = null;
        }
        if (embed) {
          setEmbedOpen(false);
          embed.replaceChildren();
        }
        setLabel();
      }
      track.addEventListener("click", next);
      track.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          next();
        }
      });
    }
  }
})();
