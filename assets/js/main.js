/* Portafolio de Mayco Luciano Correa
   El contenido está en el HTML; este archivo solo agrega comodidades.
   Script clásico (IIFE), sin dependencias. */
(function () {
  "use strict";

  function safe(name, fn) {
    try { fn(); } catch (e) { if (window.console) console.warn("[portafolio] " + name, e); }
  }

  var EN = (document.documentElement.lang || "").slice(0, 2) === "en";
  var T = EN ? {
    tap: "Tap a cell to see its content.",
    viz: "Interactive dashboard: ",
    toLight: "Switch to light mode", toDark: "Switch to dark mode",
    copied: "Email copied", pasted: "You can paste it into your email now.",
    copy: "Copy email", copyFail: "Couldn't copy. Select the address and copy it manually."
  } : {
    tap: "Tocá una celda para ver su contenido.",
    viz: "Dashboard interactivo: ",
    toLight: "Cambiar a modo claro", toDark: "Cambiar a modo oscuro",
    copied: "Email copiado", pasted: "Ya podés pegarlo en tu correo.",
    copy: "Copiar email", copyFail: "No se pudo copiar. Seleccioná la dirección y copiala a mano."
  };

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Menú en celular ----------
  safe("nav", function () {
    var btn = document.querySelector(".navtoggle");
    var nav = document.getElementById("nav");
    if (!btn || !nav) return;
    function setOpen(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      nav.classList.toggle("is-open", open);
    }
    btn.addEventListener("click", function () { setOpen(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  });

  // ---------- Sección actual en el menú ----------
  safe("current", function () {
    if (!("IntersectionObserver" in window)) return;
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    var map = {};
    links.forEach(function (a) {
      var el = document.getElementById(a.getAttribute("href").slice(1));
      if (el) map[el.id] = a;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = map[en.target.id];
        if (!a) return;
        if (en.isIntersecting) {
          links.forEach(function (l) { l.classList.remove("is-current"); l.removeAttribute("aria-current"); });
          a.classList.add("is-current"); a.setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  });

  // ---------- La hoja de la presentación ----------
  safe("sheet", function () {
    var sheet = document.querySelector(".sheet");
    var table = document.querySelector("[data-sheet]");
    var refEl = document.querySelector("[data-ref]");
    var fxEl = document.querySelector("[data-formula]");
    var hint = document.querySelector("[data-hint]");
    if (!sheet || !table || !refEl || !fxEl) return;

    var rows = Array.prototype.slice.call(table.tBodies[0].rows);
    var colHeads = table.tHead ? table.tHead.rows[0].cells : null;
    var grid = rows.map(function (tr) { return Array.prototype.slice.call(tr.querySelectorAll("td")); });
    var letters = ["A", "B"];
    var cur = { r: 0, c: 1 };
    var typingTimer = null;
    var autoplay = true;

    sheet.classList.add("is-live");
    grid.forEach(function (row, r) {
      row.forEach(function (td, c) {
        td.setAttribute("tabindex", "-1");
        td.addEventListener("click", function () { stopAuto(); select(r, c, false); td.focus(); });
        td.addEventListener("focus", function () { if (cur.r !== r || cur.c !== c) { stopAuto(); select(r, c, false); } });
      });
    });

    function stopAuto() {
      if (!autoplay) return;
      autoplay = false;
      clearTimeout(typingTimer);
      fxEl.classList.remove("is-typing");
    }

    function select(r, c, type) {
      var prev = grid[cur.r] && grid[cur.r][cur.c];
      if (prev) { prev.classList.remove("is-sel"); prev.setAttribute("tabindex", "-1"); }
      rows[cur.r].cells[0].classList.remove("is-row");
      if (colHeads) colHeads[cur.c + 1].classList.remove("is-col");

      cur = { r: r, c: c };
      var td = grid[r][c];
      td.classList.add("is-sel");
      td.setAttribute("tabindex", "0");
      rows[r].cells[0].classList.add("is-row");
      if (colHeads) colHeads[c + 1].classList.add("is-col");
      refEl.textContent = letters[c] + (r + 1);

      var text = td.textContent.trim();
      clearTimeout(typingTimer);
      if (!type) { fxEl.classList.remove("is-typing"); fxEl.textContent = text; return; }
      fxEl.textContent = "";
      fxEl.classList.add("is-typing");
      var i = 0;
      (function step() {
        i += 1;
        fxEl.textContent = text.slice(0, i);
        if (i < text.length) typingTimer = setTimeout(step, 18);
        else fxEl.classList.remove("is-typing");
      })();
    }

    table.addEventListener("keydown", function (e) {
      var r = cur.r, c = cur.c;
      if (e.key === "ArrowDown") r = Math.min(rows.length - 1, r + 1);
      else if (e.key === "ArrowUp") r = Math.max(0, r - 1);
      else if (e.key === "ArrowRight") c = Math.min(1, c + 1);
      else if (e.key === "ArrowLeft") c = Math.max(0, c - 1);
      else if (e.key === "Home") c = 0;
      else if (e.key === "End") c = 1;
      else return;
      e.preventDefault();
      stopAuto();
      select(r, c, false);
      grid[r][c].focus();
    });

    select(0, 1, false);
    if (hint) {
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) hint.textContent = T.tap;
      hint.hidden = false;
    }

    // Un solo momento animado al cargar: la selección recorre la columna B
    // escribiendo cada dato en la barra de fórmulas, y vuelve al nombre.
    if (reduceMotion) return;
    // recorre las filas que haya en la tabla (2, 3, ...) y vuelve a la primera
    var order = grid.map(function (_, i) { return i; }).slice(1).concat(0);
    var k = 0;
    function next() {
      if (!autoplay) return;
      var r = order[k];
      select(r, 1, true);
      k += 1;
      if (k < order.length) {
        var len = grid[r][1].textContent.trim().length;
        typingTimer = setTimeout(next, len * 18 + 340);
      } else {
        autoplay = false;
      }
    }
    typingTimer = setTimeout(next, 700);
  });

  // ---------- Vistas previas y ventana del dashboard interactivo ----------
  safe("previews", function () {
    var previews = Array.prototype.slice.call(document.querySelectorAll(".preview"));
    var wide = window.matchMedia ? window.matchMedia("(min-width: 900px)") : { matches: true };
    var dlg = document.querySelector("[data-viz]");
    var body = dlg && dlg.querySelector("[data-viz-body]");
    var title = dlg && dlg.querySelector("[data-viz-title]");
    var ext = dlg && dlg.querySelector("[data-viz-ext]");
    var closeBtn = dlg && dlg.querySelector("[data-viz-close]");
    var canModal = !!(dlg && typeof dlg.showModal === "function");
    var opener = null;

    function openViz(embed, name, href, from) {
      opener = from;
      title.textContent = name;
      ext.href = href;
      body.innerHTML = "";
      var frame = document.createElement("iframe");
      frame.src = embed;
      frame.title = T.viz + name;
      frame.setAttribute("allowfullscreen", "");
      body.appendChild(frame);
      document.documentElement.classList.add("has-modal");
      dlg.showModal();
      closeBtn.focus();
    }
    function cleanup() {
      body.innerHTML = "";
      document.documentElement.classList.remove("has-modal");
      if (opener) opener.focus();
    }
    if (canModal) {
      closeBtn.addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("close", cleanup);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // clic fuera
    }

    previews.forEach(function (box) {
      var img = box.querySelector("img");
      var project = box.closest(".project");
      var btn = project && project.querySelector("[data-explore]");

      function broken() { box.classList.add("is-broken"); }
      if (img) {
        if (img.complete && img.naturalWidth === 0) broken();
        img.addEventListener("error", broken);
      }

      // En pantallas anchas, "Explorar Dashboard" abre la ventana grande;
      // en celulares sigue siendo un enlace normal a Tableau Public.
      if (!btn || !canModal || !box.getAttribute("data-embed")) return;
      btn.addEventListener("click", function (e) {
        if (!wide.matches) return;
        e.preventDefault();
        openViz(box.getAttribute("data-embed"), box.getAttribute("data-title") || "", btn.href, btn);
      });
    });
  });

  // ---------- Modo claro / oscuro ----------
  safe("theme", function () {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    var root = document.documentElement;
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : { matches: false };
    function current() { return root.getAttribute("data-theme") || (mq.matches ? "dark" : "light"); }
    function label() { btn.setAttribute("aria-label", current() === "dark" ? T.toLight : T.toDark); }
    label();
    btn.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("tema", next); } catch (e) {}
      label();
    });
  });

  // ---------- Barra flotante al desplazarse ----------
  safe("bar", function () {
    var bar = document.querySelector(".topbar");
    if (!bar) return;
    function check() { bar.classList.toggle("is-scrolled", window.scrollY > 20); }
    window.addEventListener("scroll", check, { passive: true });
    check();
  });

  // ---------- Volver arriba ----------
  safe("top", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-top]"), function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      });
    });
  });

  // ---------- Aviso "Desplazate para explorar" ----------
  safe("hint", function () {
    var hint = document.querySelector("[data-scrollhint]");
    if (!hint) return;
    function check() { hint.classList.toggle("is-gone", window.scrollY > 60); }
    window.addEventListener("scroll", check, { passive: true });
    check();
  });

  // ---------- Aparición al desplazarse (bajando y subiendo) ----------
  safe("reveal", function () {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;
    // pequeño escalonado entre elementos hermanos
    items.forEach(function (el) {
      var sib = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.hasAttribute("data-reveal"); }) : [];
      var i = sib.indexOf(el);
      if (i > 0) el.style.setProperty("--d", Math.min(i, 4) * 90 + "ms");
    });
    document.documentElement.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var el = en.target;
        if (en.isIntersecting) {
          el.classList.add("is-in"); el.classList.remove("is-up");
        } else {
          el.classList.remove("is-in");
          // si salió por arriba, vuelve a aparecer desde arriba al subir
          el.classList.toggle("is-up", en.boundingClientRect.top < 0);
        }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
    // red de seguridad: si el observador no responde, se muestra todo
    setTimeout(function () {
      var anyIn = items.some(function (el) { return el.classList.contains("is-in"); });
      if (!anyIn && window.scrollY > 0) document.documentElement.classList.remove("reveal-on");
    }, 3000);
  });

  // ---------- Copiar email ----------
  safe("copy", function () {
    var btn = document.querySelector(".copy");
    var status = document.querySelector(".copy__status");
    if (!btn || !navigator.clipboard || !window.isSecureContext) return;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      navigator.clipboard.writeText(btn.getAttribute("data-copy")).then(function () {
        btn.textContent = T.copied;
        if (status) status.textContent = T.pasted;
        setTimeout(function () { btn.textContent = T.copy; if (status) status.textContent = ""; }, 3000);
      }, function () {
        if (status) status.textContent = T.copyFail;
      });
    });
  });

  // ---------- Cambio de idioma: conserva la sección en la que estás ----------
  safe("lang", function () {
    var link = document.querySelector("a.lang[href]");
    if (!link) return;
    var es2en = { inicio: "home", proyectos: "projects", trayectoria: "experience", habilidades: "skills", contacto: "contact" };
    var map = {};
    Object.keys(es2en).forEach(function (k) { if (EN) map[es2en[k]] = k; else map[k] = es2en[k]; });
    link.addEventListener("click", function (e) {
      var ids = Object.keys(map), here = null;
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) here = id;
      });
      if (!here || here === ids[0]) return;
      e.preventDefault();
      window.location.href = link.getAttribute("href").split("#")[0] + "#" + map[here];
    });
  });

  // ---------- Formulario de contacto (FormSubmit, sin servidor propio) ----------
  safe("form", function () {
    var form = document.querySelector("[data-form]");
    var status = document.querySelector("[data-form-status]");
    if (!form || !window.fetch || !window.FormData) return; // sin JS el formulario se envía igual
    var btn = form.querySelector("button[type=submit]");
    var label = btn ? btn.querySelector("span") : null;
    var M = EN ? {
      sending: "Sending…", ok: "Thanks! Your message was sent. I'll get back to you soon.",
      fail: "The message couldn't be sent. You can write to me at ", send: "Send message"
    } : {
      sending: "Enviando…", ok: "¡Gracias! Tu mensaje se envió. Te respondo pronto.",
      fail: "No se pudo enviar el mensaje. Podés escribirme a ", send: "Enviar mensaje"
    };
    var email = form.getAttribute("action").split("/").pop();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      if (data.get("_honey")) { form.reset(); return; } // bot
      var payload = {};
      data.forEach(function (v, k) { if (k !== "_honey") payload[k] = v; });
      payload._replyto = payload.email;
      btn.disabled = true; if (label) label.textContent = M.sending;
      status.className = "cform__status"; status.textContent = "";
      fetch("https://formsubmit.co/ajax/" + email, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) !== "true") throw new Error(res.j.message || "error");
          form.reset();
          status.className = "cform__status is-ok"; status.textContent = M.ok;
        })
        .catch(function () {
          status.className = "cform__status";
          status.textContent = M.fail;
          var a = document.createElement("a"); a.href = "mailto:" + email; a.textContent = email;
          status.appendChild(a); status.appendChild(document.createTextNode("."));
        })
        .then(function () { btn.disabled = false; if (label) label.textContent = M.send; });
    });
  });

  // ---------- Desarrollo Web: título letra por letra ----------
  safe("split", function () {
    if (reduceMotion) return;
    Array.prototype.forEach.call(document.querySelectorAll("[data-split]"), function (el) {
      var text = el.textContent.trim(), i = 0;
      el.setAttribute("aria-label", text);
      el.textContent = "";
      text.split(" ").forEach(function (word, wi, arr) {
        var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
        word.split("").forEach(function (c) {
          var s = document.createElement("span"); s.className = "ch"; s.textContent = c;
          s.style.setProperty("--i", i++); w.appendChild(s);
        });
        el.appendChild(w);
        if (wi < arr.length - 1) el.appendChild(document.createTextNode(" "));
      });
    });
  });

  // ---------- Desarrollo Web: recorrido de la demo dentro del marco ----------
  // Cada sección es un punto (en píxeles de la captura original) de una "página" (inicio o panel).
  // El recorrido va solo de sección en sección; si la persona desplaza la pantalla, toca una sección
  // o pausa, el recorrido se detiene y se puede reanudar con el botón.
  safe("case", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-case]"), function (box) {
      try { initCase(box); } catch (err) { if (window.console) console.warn("[case]", err); }
    });
  });
  // Un caso puede tener pestañas que solo existen en una vista (data-only="desk" | "phone").
  function initCase(box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll("[data-step]"));
    var caps = Array.prototype.slice.call(box.querySelectorAll("[data-cap]"));
    var playBtn = box.querySelector("[data-play]");
    var urlEl = box.querySelector("[data-url]");
    var modeBtns = Array.prototype.slice.call(box.querySelectorAll("[data-mode]"));
    if (!tabs.length) return;

    var DWELL = 6000, MOVE = 1100;
    box.style.setProperty("--case-time", DWELL + "ms");
    var phoneOk = !!box.querySelector('[data-device="phone"] .device__screen');
    var mode = phoneOk && window.matchMedia("(max-width: 600px)").matches ? "phone" : "desk";
    var cur = 0, playing = !reduceMotion, visible = false, near = false, timer = null, anim = null, auto = false;

    function device() { return box.querySelector('[data-device="' + mode + '"]'); }
    function screenFor(page) { return device().querySelector('.device__screen[data-page="' + page + '"]'); }
    function target(i) {
      var t = tabs[i], sc = screenFor(t.getAttribute("data-page"));
      var img = sc.querySelector("img");
      if (!img) return { sc: sc, y: 0 };
      var natural = +img.getAttribute("width") || img.naturalWidth || 1;
      var at = +t.getAttribute(mode === "phone" ? "data-at-m" : "data-at") || 0;
      var y = at * (img.clientWidth / natural);
      return { sc: sc, y: Math.max(0, Math.min(y, sc.scrollHeight - sc.clientHeight)) };
    }
    function mark(i) {
      cur = i;
      tabs.forEach(function (t, k) { if (k === i) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
      var key = tabs[i].getAttribute("data-step");
      caps.forEach(function (c) { c.hidden = c.getAttribute("data-cap") !== key; });
      if (urlEl) urlEl.textContent = tabs[i].getAttribute("data-path");
      var bar = tabs[i].parentElement;
      if (bar.scrollWidth > bar.clientWidth + 4) bar.scrollTo({ left: tabs[i].offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" });
    }
    function showPage(page) {
      Array.prototype.forEach.call(box.querySelectorAll("[data-device] .device__screen"), function (s) {
        s.hidden = s.getAttribute("data-page") !== page;
      });
    }
    function scrollTo(sc, y, instant) {
      if (anim) cancelAnimationFrame(anim);
      var from = sc.scrollTop, d = y - from;
      if (instant || reduceMotion || Math.abs(d) < 2) { auto = true; sc.scrollTop = y; requestAnimationFrame(function () { auto = false; }); return; }
      var t0 = null;
      auto = true;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / MOVE);
        var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        sc.scrollTop = from + d * e;
        if (p < 1) anim = requestAnimationFrame(step); else { anim = null; requestAnimationFrame(function () { auto = false; }); }
      }
      anim = requestAnimationFrame(step);
    }
    // Demo en vivo: un iframe por dispositivo, a tamaño real (1280 / 390 px) y escalado al marco.
    // Las pestañas del sitio público mueven el iframe con su ancla; el panel sigue siendo captura.
    var LIVE = (box.getAttribute("data-live") || "").replace(/\/$/, "");
    var LIVE_W = { desk: 1280, phone: 390 };
    function liveWrap(m) { return box.querySelector('[data-device="' + (m || mode) + '"] .device__live'); }
    function fitLive(m) {
      var w = liveWrap(m); if (!w || w.hidden) return;
      var f = w.querySelector("iframe"), base = LIVE_W[m || mode], k = w.clientWidth / base;
      if (!k) return;
      f.style.width = base + "px"; f.style.height = (w.clientHeight / k) + "px"; f.style.transform = "scale(" + k + ")";
    }
    function syncLive(i) {
      var w = liveWrap(); if (!LIVE || !w) return;
      var lp = tabs[i].getAttribute("data-live-path");
      Array.prototype.forEach.call(box.querySelectorAll(".device__live"), function (x) { if (x !== w) x.hidden = true; });
      if (!lp) { w.hidden = true; return; }
      w.hidden = false; fitLive();
      var f = w.querySelector("iframe");
      if (!near && !f.getAttribute("src")) return;   // se carga recién cuando la sección se acerca a la pantalla
      if (f.getAttribute("src") !== LIVE + lp) f.setAttribute("src", LIVE + lp);
    }
    if (LIVE && "ResizeObserver" in window) {
      new ResizeObserver(function () { fitLive("desk"); fitLive("phone"); }).observe(box.querySelector(".case__devices"));
    }
    // si la persona entra a usar la demo, el recorrido automático se detiene
    window.addEventListener("blur", function () {
      setTimeout(function () {
        var a = document.activeElement;
        if (a && a.tagName === "IFRAME" && box.contains(a) && playing) setPlaying(false);
      }, 0);
    });

    function usable(i) { var o = tabs[i].getAttribute("data-only"); return !o || o === mode; }
    function renumber() {
      var n = 0;
      tabs.forEach(function (t) {
        var ok = !t.getAttribute("data-only") || t.getAttribute("data-only") === mode;
        t.hidden = !ok;
        if (ok) { n++; var s = t.querySelector(".case__num"); if (s) s.textContent = (n < 10 ? "0" : "") + n; }
      });
    }
    function go(i, instant) {
      i = (i + tabs.length) % tabs.length;
      for (var g = 0; g < tabs.length && !usable(i); g++) i = (i + 1) % tabs.length;
      var prevPage = tabs[cur].getAttribute("data-page");
      mark(i);
      var page = tabs[i].getAttribute("data-page");
      showPage(page);
      var tg = target(i);
      // al entrar a otra página se empieza desde arriba
      if (page !== prevPage) { tg.sc.scrollTop = 0; }
      scrollTo(tg.sc, tg.y, instant);
      syncLive(i);
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      box.classList.remove("is-playing");
      if (!playing || !visible) return;
      void box.offsetWidth;
      box.classList.add("is-playing");
      timer = setTimeout(function () { go(cur + 1); }, DWELL);
    }
    function setPlaying(on) {
      playing = on;
      if (playBtn) {
        playBtn.setAttribute("aria-pressed", on ? "true" : "false");
        playBtn.querySelector("span").textContent = playBtn.getAttribute(on ? "data-l-pause" : "data-l-play");
      }
      if (!on && anim) { cancelAnimationFrame(anim); anim = null; auto = false; }
      schedule();
    }
    function setMode(m) {
      if (m === mode) return;
      mode = m;
      renumber();
      if (!usable(cur)) { cur = 0; mark(0); }
      modeBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false"); });
      Array.prototype.forEach.call(box.querySelectorAll("[data-device]"), function (d) { d.hidden = d.getAttribute("data-device") !== m; });
      showPage(tabs[cur].getAttribute("data-page"));
      var tg = target(cur); scrollTo(tg.sc, tg.y, true);
      syncLive(cur);
      schedule();
    }

    box.classList.add("js");
    if (playBtn) { playBtn.hidden = false; playBtn.addEventListener("click", function () { setPlaying(!playing); }); }
    modeBtns.forEach(function (b) { b.addEventListener("click", function () { if (!b.disabled) setMode(b.getAttribute("data-mode")); }); });
    tabs.forEach(function (t, i) { t.addEventListener("click", function () { setPlaying(false); go(i); }); });

    // la persona toma el control al desplazar la pantalla
    Array.prototype.forEach.call(box.querySelectorAll(".device__screen"), function (sc) {
      ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (ev) {
        sc.addEventListener(ev, function () { if (playing) setPlaying(false); }, { passive: true });
      });
      // la sección marcada sigue a lo que se ve en pantalla
      sc.addEventListener("scroll", function () {
        if (auto || sc.hidden) return;
        var page = sc.getAttribute("data-page"), best = cur;
        var img = sc.querySelector("img");
        if (!img) return;
        var k = img.clientWidth / (+img.getAttribute("width") || 1);
        var probe = sc.scrollTop + sc.clientHeight * 0.35;
        if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) probe = Infinity;
        tabs.forEach(function (t, i) {
          if (t.getAttribute("data-page") !== page) return;
          var at = (+t.getAttribute(mode === "phone" ? "data-at-m" : "data-at") || 0) * k;
          if (at <= probe) best = i;
        });
        if (best !== cur) mark(best);
      }, { passive: true });
    });

    if (mode !== "desk") { var m = mode; mode = "desk"; setMode(m); }
    if (!("IntersectionObserver" in window)) near = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; schedule(); }, { threshold: 0.4 })
        .observe(box.querySelector(".case__devices"));
      // la demo en vivo se carga apenas el marco se acerca, aunque el celular no entre entero en pantalla
      new IntersectionObserver(function (en) { if (en[0].isIntersecting && !near) { near = true; syncLive(cur); } }, { rootMargin: "300px 0px" })
        .observe(box.querySelector(".case__devices"));
    }
    setPlaying(playing);
    mark(0);
    syncLive(0);
  }

  // ---------- Desarrollo Web: copiar el código de un color ----------
  safe("swatches", function () {
    if (!navigator.clipboard || !window.isSecureContext) return;
    Array.prototype.forEach.call(document.querySelectorAll(".swatches"), function (list) {
    var hint = list.parentElement.querySelector("[data-copyhint]");
    if (hint) hint.hidden = false;
    list.addEventListener("click", function (e) {
      var b = e.target.closest(".swatch"); if (!b) return;
      var code = b.querySelector("code"), hex = b.getAttribute("data-copy");
      navigator.clipboard.writeText(hex).then(function () {
        b.classList.add("is-copied"); code.textContent = list.getAttribute("data-copied");
        setTimeout(function () { b.classList.remove("is-copied"); code.textContent = hex; }, 1400);
      });
    });
    });
  });

  // ---------- Año del pie ----------
  safe("year", function () {
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
