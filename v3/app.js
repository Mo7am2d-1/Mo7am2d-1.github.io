/* Storybook portfolio — interactions.
   No external assets. The vinyl tune is an original WebAudio sequence
   composed in code (a few gentle notes, no recording, no copyrighted music). */
(function () {
  "use strict";

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById("menuToggle");
  var links = document.getElementById("menuLinks");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "✕" : "☰";
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "☰";
      }
    });
  }

  /* ---------- Easter-egg speech bubbles ---------- */
  var eggs = document.querySelectorAll(".egg");
  var bubbles = document.querySelectorAll(".bubble");
  function hideBubbles() {
    bubbles.forEach(function (b) { b.hidden = true; });
  }
  eggs.forEach(function (egg) {
    egg.addEventListener("click", function () {
      var target = document.getElementById(egg.getAttribute("data-bubble"));
      var wasHidden = target.hidden;
      hideBubbles();
      if (wasHidden) target.hidden = false;
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".egg") && !e.target.closest(".bubble")) hideBubbles();
  });

  /* ---------- Soundtrack: Mohamed's own music (Spotify) + WebAudio fallback ----------
     The vinyl is his record player: it plays HIS Liked Songs through
     Spotify's own embed (legal 30-second previews; full songs open in
     Spotify). spotify.json is the data source (tracks + playlist + embed
     URL). The original WebAudio tune below is ONLY a fallback for when
     Spotify data is missing or the embed fails to load. */
  // Gentle original melody (frequencies in Hz): C5 E5 G5 A5 G5 E5 D5 C5
  var MELODY = [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25];
  var NOTE_LEN = 0.55;
  var audioCtx = null;
  var playing = false;
  var timers = [];
  var vinylBtn = document.getElementById("vinylBtn");
  var vinylStop = document.getElementById("vinylStop");
  var vinylNote = document.getElementById("vinylNote");
  var spotifyFrame = document.getElementById("spotifyFrame");
  var spotifyEmbed = document.getElementById("spotifyEmbed");
  var tuneFallbackBtn = document.getElementById("tuneFallback");
  var nowSpinning = document.getElementById("nowSpinning");
  var playlistLink = document.getElementById("playlistLink");
  var spotifyData = null;

  function setVinylUI(spinning, label) {
    if (!vinylBtn) return;
    vinylBtn.classList.toggle("spinning", spinning);
    vinylBtn.setAttribute("aria-pressed", String(spinning));
    var labelEl = vinylBtn.querySelector(".vinyl-label");
    if (labelEl) labelEl.innerHTML = label;
  }

  function playNote(freq, when, dur) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.18, when + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  function playTune() {
    var t0 = audioCtx.currentTime + 0.05;
    MELODY.forEach(function (freq, i) {
      playNote(freq, t0 + i * NOTE_LEN, NOTE_LEN * 0.95);
      // soft fifth harmony on every other note
      if (i % 2 === 0) playNote(freq * 1.5, t0 + i * NOTE_LEN, NOTE_LEN * 0.9);
    });
    var endTimer = setTimeout(stopTune, MELODY.length * NOTE_LEN * 1000 + 300);
    timers.push(endTimer);
  }

  function stopTune() {
    playing = false;
    timers.forEach(clearTimeout);
    timers = [];
    if (audioCtx) { audioCtx.close().catch(function () {}); audioCtx = null; }
    setVinylUI(false, "PRESS<br>PLAY");
    if (vinylStop) vinylStop.hidden = true;
    if (vinylNote && !spotifyData) vinylNote.textContent = "A tiny original tune, played live in your browser — no recording, no copyright.";
  }

  function startTune() {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      if (vinylNote) vinylNote.textContent = "Your browser blocked the audio — the record still spins, though.";
      if (vinylBtn) vinylBtn.classList.add("spinning");
      return;
    }
    playing = true;
    setVinylUI(true, "NOW<br>PLAYING");
    if (vinylStop) vinylStop.hidden = false;
    if (vinylNote) vinylNote.textContent = "Playing an original 8-note tune, composed in code. Tap ■ to stop.";
    playTune();
  }

  // Load the manifest: tracks, playlist URL, embed URL. Editable without code.
  fetch("spotify.json").then(function (r) {
    if (!r.ok) throw new Error("no spotify.json");
    return r.json();
  }).then(function (d) {
    spotifyData = d;
    if (nowSpinning && d.now_spinning && d.now_spinning.length) {
      nowSpinning.textContent = "Now spinning: " + d.now_spinning.join(" · ") + "…";
    }
    if (playlistLink && d.playlist_url) playlistLink.href = d.playlist_url;
  }).catch(function () {
    spotifyData = null;
    if (vinylNote) vinylNote.textContent = "Spotify data has not arrived yet — the vinyl plays a tiny original tune instead (no recording, no copyright).";
  });

  function embedVisible() { return !!(spotifyEmbed && !spotifyEmbed.hidden); }

  function showEmbed() {
    if (!spotifyData || !spotifyData.embed_url || !spotifyFrame || !spotifyEmbed) return false;
    stopTune();
    spotifyFrame.src = spotifyData.embed_url;
    spotifyEmbed.hidden = false;
    setVinylUI(true, "NOW<br>PLAYING");
    if (vinylStop) vinylStop.hidden = false;
    if (vinylNote) vinylNote.textContent = "Playing from Mohamed's Liked Songs — 30-second previews here, full songs in Spotify.";
    var loaded = false;
    spotifyFrame.onload = function () {
      loaded = true;
      if (tuneFallbackBtn) tuneFallbackBtn.hidden = true;
    };
    setTimeout(function () {
      if (!loaded && embedVisible() && tuneFallbackBtn) tuneFallbackBtn.hidden = false;
    }, 10000);
    return true;
  }

  function hideEmbed() {
    if (spotifyFrame) spotifyFrame.src = "";
    if (spotifyEmbed) spotifyEmbed.hidden = true;
    if (tuneFallbackBtn) tuneFallbackBtn.hidden = true;
    setVinylUI(false, "PRESS<br>PLAY");
    if (vinylStop) vinylStop.hidden = true;
    if (vinylNote && spotifyData) vinylNote.textContent = "His own Liked Songs — Egyptian pop & rap, Shakira, Eminem, and Arabic classics. 30-second previews play right here; the full songs play in Spotify.";
  }

  if (vinylBtn) {
    vinylBtn.addEventListener("click", function () {
      if (playing) { stopTune(); return; }
      if (embedVisible()) { hideEmbed(); return; }
      if (!showEmbed()) startTune();
    });
  }
  if (vinylStop) vinylStop.addEventListener("click", function () { stopTune(); hideEmbed(); });
  if (tuneFallbackBtn) tuneFallbackBtn.addEventListener("click", function () { hideEmbed(); startTune(); });

  /* ---------- Laptop open ---------- */
  var lid = document.getElementById("laptopLid");
  var screen = document.getElementById("laptopScreen");
  if (lid && screen) {
    lid.addEventListener("click", function () {
      var isOpen = !screen.hidden;
      if (isOpen) {
        screen.hidden = true;
        lid.classList.remove("open");
        lid.setAttribute("aria-expanded", "false");
        lid.querySelector(".lid-text").textContent = "Tap to open the laptop";
      } else {
        screen.hidden = false;
        lid.classList.add("open");
        lid.setAttribute("aria-expanded", "true");
        lid.querySelector(".lid-text").textContent = "The laptop is open ↓";
        document.getElementById("cards").scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  /* ---------- Work filters ---------- */
  var chips = document.querySelectorAll(".chip");
  var cards = document.querySelectorAll("#cards .card");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      var f = chip.getAttribute("data-filter");
      cards.forEach(function (card) {
        var show = f === "all" || card.getAttribute("data-cat") === f;
        card.classList.toggle("hidden-card", !show);
      });
    });
  });

  /* ---------- Flipbook ---------- */
  var pages = Array.prototype.slice.call(document.querySelectorAll("#flipbook .page"));
  var current = 0;
  var prevBtn = document.getElementById("prevPage");
  var nextBtn = document.getElementById("nextPage");
  var corner = document.getElementById("pageCorner");
  var indicator = document.getElementById("pageIndicator");

  function showPage(i) {
    current = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach(function (p, idx) { p.hidden = idx !== current; });
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === pages.length - 1;
    if (indicator) indicator.textContent = "Page " + (current + 1) + " of " + pages.length;
  }
  function nextPage() { showPage(current + 1); }
  function prevPage() { showPage(current - 1); }

  if (prevBtn) prevBtn.addEventListener("click", prevPage);
  if (nextBtn) nextBtn.addEventListener("click", nextPage);
  if (corner) corner.addEventListener("click", function () {
    if (current === pages.length - 1) { showPage(0); } else { nextPage(); }
  });
  // Swipe on the flipbook for touch users
  var flipbook = document.getElementById("flipbook");
  var touchX = null;
  if (flipbook) {
    flipbook.addEventListener("touchstart", function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
    flipbook.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (dx < -40) nextPage();
      if (dx > 40) prevPage();
      touchX = null;
    }, { passive: true });
  }
  showPage(0);

  /* ---------- v2: scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- v2: gentle parallax on the hero illustration ---------- */
  var heroImg = document.getElementById("heroArtImg");
  var heroArt = document.getElementById("heroArt");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (heroImg && heroArt && !reduceMotion) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var rect = heroArt.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          var shift = Math.max(-14, Math.min(14, (window.innerHeight / 2 - rect.top) * 0.03));
          heroImg.style.transform = "scale(1.07) translateY(" + shift.toFixed(1) + "px)";
        }
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- v3: day / sunset / night + weather ---------- */
  var themeToggle = document.getElementById("themeToggle");
  var rainToggle = document.getElementById("rainToggle");
  var closingSun = document.getElementById("closingSun");
  var THEMES = ["day", "sunset", "night"];
  var THEME_ICON = { day: "☀️", sunset: "🌇", night: "🌙" };
  function autoTheme() {
    var h = new Date().getHours();
    if (h >= 6 && h < 17) return "day";
    if (h >= 17 && h < 19) return "sunset";
    return "night";
  }
  function applyTheme(t) {
    document.body.setAttribute("data-time", t);
    if (themeToggle) {
      themeToggle.innerHTML = THEME_ICON[t] + ' <span class="tool-label">' + t.charAt(0).toUpperCase() + t.slice(1) + "</span>";
      themeToggle.setAttribute("aria-label", "Time of day: " + t + " — tap to change");
    }
    if (closingSun) closingSun.textContent = t === "night" ? "🌙" : t === "sunset" ? "🌇" : "☀";
  }
  var savedTheme = null;
  try { savedTheme = window.localStorage.getItem("v3-time"); } catch (e) { savedTheme = null; }
  var currentTheme = THEMES.indexOf(savedTheme) >= 0 ? savedTheme : autoTheme();
  applyTheme(currentTheme);
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      currentTheme = THEMES[(THEMES.indexOf(currentTheme) + 1) % THEMES.length];
      try { window.localStorage.setItem("v3-time", currentTheme); } catch (e) {}
      applyTheme(currentTheme);
    });
  }
  // Stars for the night sky (generated once; CSS shows them only at night).
  var starsBox = document.getElementById("stars");
  if (starsBox) {
    var starHtml = "";
    for (var s = 0; s < 55; s++) {
      var size = (Math.random() * 2 + 1.5).toFixed(1);
      starHtml += '<span class="star" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;width:' + size + 'px;height:' + size + 'px;animation-delay:' + (Math.random() * 2.8).toFixed(2) + 's"></span>';
    }
    starsBox.innerHTML = starHtml;
  }
  // Light rain (default off; not generated at all under reduced motion).
  var rainBox = document.getElementById("rain");
  if (rainBox && !reduceMotion) {
    var rainHtml = "";
    for (var rd = 0; rd < 60; rd++) {
      rainHtml += '<span class="drop" style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-duration:' + (0.55 + Math.random() * 0.6).toFixed(2) + 's;animation-delay:' + (Math.random() * 1.2).toFixed(2) + 's"></span>';
    }
    rainBox.innerHTML = rainHtml;
  }
  if (rainToggle) {
    rainToggle.addEventListener("click", function () {
      var on = document.body.classList.toggle("raining");
      rainToggle.setAttribute("aria-pressed", String(on));
    });
  }

  /* ---------- v3: The Museum (3D certificate gallery) + the full shelf ---------- */
  // certs.json is the single source of truth for ALL 37 certificates:
  // { certificates: [...] }. Each entry: file (certificate image or
  // absent when LinkedIn has none), medallion (issuer logo or null),
  // title, issuer, date (absent when no date exists anywhere),
  // credential where applicable, hi_res for the ~491px images, featured
  // for the two headline entries (MIT, HarvardX). The Museum shows the
  // FIRST 10 as a 3D coverflow; the Certificates chapter's "full shelf"
  // shows entries 11-37. Images are local files only, never hotlinked.
  var CERTS_FALLBACK = [
    { title: "Applied Data Science Program: Leveraging AI for Effective Decision Making", issuer: "MIT Professional Education", date: "Oct 2026" },
    { title: "Introduction to Data Science with Python", issuer: "HarvardX", date: "Oct 2026" },
    { title: "Machine Learning – Summer Training Course", issuer: "NTI", date: "Sep 2026" },
    { title: "DEPI Microsoft ML Engineer", issuer: "DEPI", date: "Jul 2026" },
    { title: "CS50x Puzzle Day 2026 – Participation", issuer: "Harvard University", date: "Jan 2026" },
    { title: "Global Health Leadership Conference – Case Study Competition (Participation)", issuer: "Harvard College VISION Global Health Society", date: "Jan 2026" },
    { title: "Problem Solving in Python", issuer: "CodeChef", date: "Apr 2026", credential: "de2793d" },
    { title: "Data Classification and Summarization Using IBM Granite", issuer: "IBM", date: "Aug 2026", credential: "ALM-COURSE_4058912" },
    { title: "Artificial Intelligence (AI)", issuer: "NTI", date: "Aug 2026" },
    { title: "Machine Learning Using Python", issuer: "Simplilearn", date: "Aug 2026", credential: "10672204" }
  ];
  var museumStage = document.getElementById("museumStage");
  var museumTrack = document.getElementById("museumTrack");
  var museumCounter = document.getElementById("museumCounter");
  var museumFallback = document.getElementById("museumFallback");
  var museumPrev = document.getElementById("museumPrev");
  var museumNext = document.getElementById("museumNext");
  var museumCerts = [];
  var museumIndex = 0;

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  // Credential line: a plain ID stays text; a URL (e.g. the Credly badge
  // for Web Development Fundamentals) becomes a "Verify" link.
  function credHtml(cert, tag, cls) {
    if (!cert.credential) return "";
    var open = "<" + tag + (cls ? ' class="' + cls + '"' : "") + ">Credential: ";
    if (/^https?:\/\//.test(cert.credential)) {
      return open + '<a href="' + escapeHtml(cert.credential) + '" target="_blank" rel="noopener">Verify on Credly ↗</a></' + tag + ">";
    }
    return open + escapeHtml(cert.credential) + "</" + tag + ">";
  }
  function medalHtml(cert) {
    if (cert.medallion) return '<img src="img/certs/' + escapeHtml(cert.medallion) + '" alt="" width="40" height="40" loading="lazy">';
    // No issuer logo on file: a CSS monogram (e.g. "V" for VISION) — never
    // an invented or hotlinked logo.
    var letter = String(cert.issuer || "?").replace(/^(the|harvard college)\s+/i, "").charAt(0).toUpperCase();
    return '<span class="medal-mono" aria-hidden="true">' + escapeHtml(letter) + "</span>";
  }
  function museumTile(cert, i) {
    var el = document.createElement("article");
    el.className = "museum-tile";
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("data-index", String(i));
    el.setAttribute("aria-label", cert.title + ", " + cert.issuer + ", " + cert.date + " — tap to enlarge");
    var html = "";
    if (cert.featured) html += '<span class="tile-featured">★ Headline</span>';
    if (cert.file) html += '<img class="tile-shot" src="img/certs/' + escapeHtml(cert.file) + '" alt="Certificate: ' + escapeHtml(cert.title) + ", " + escapeHtml(cert.issuer) + '" width="160" height="106" loading="lazy">';
    html += '<span class="tile-medal">' + medalHtml(cert) + '<span class="tile-issuer">' + escapeHtml(cert.issuer) + "</span></span>";
    html += "<h3>" + escapeHtml(cert.title) + "</h3>";
    html += '<span class="tile-date">' + escapeHtml(cert.date) + "</span>";
    if (cert.credential) html += '<span class="tile-cred">Credential: ' + escapeHtml(cert.credential) + "</span>";
    el.innerHTML = html;
    var shot = el.querySelector(".tile-shot");
    if (shot) shot.addEventListener("error", function () {
      shot.outerHTML = '<span class="tile-shot tile-shot-missing" aria-hidden="true">🖼️</span>';
    });
    return el;
  }
  function layoutMuseum() {
    var tiles = museumTrack.children;
    for (var i = 0; i < tiles.length; i++) {
      var off = i - museumIndex;
      var abs = Math.abs(off);
      var x = off * 200;
      var z = -abs * 170;
      var rot = off * -38;
      var scale = abs === 0 ? 1 : abs === 1 ? 0.88 : 0.74;
      var op = abs === 0 ? 1 : abs === 1 ? 0.85 : abs === 2 ? 0.55 : 0;
      tiles[i].style.transform = "translateX(" + x + "px) translateZ(" + z + "px) rotateY(" + rot + "deg) scale(" + scale + ")";
      tiles[i].style.opacity = String(op);
      tiles[i].style.zIndex = String(100 - abs);
      tiles[i].style.pointerEvents = abs > 2 ? "none" : "auto";
      tiles[i].classList.toggle("active", i === museumIndex);
    }
    if (museumCounter) museumCounter.textContent = (museumIndex + 1) + " of " + tiles.length;
    if (museumPrev) museumPrev.disabled = museumIndex === 0;
    if (museumNext) museumNext.disabled = museumIndex === tiles.length - 1;
  }
  function museumGo(i) {
    if (!museumCerts.length) return;
    museumIndex = Math.max(0, Math.min(museumCerts.length - 1, i));
    layoutMuseum();
  }
  function buildMuseum(list) {
    museumCerts = list;
    museumTrack.innerHTML = "";
    list.forEach(function (cert, i) { museumTrack.appendChild(museumTile(cert, i)); });
    museumIndex = 0;
    layoutMuseum();
  }

  /* ---------- v3: The full shelf (certificates 11-37) ---------- */
  // Image tiles where a certificate image exists (160px ones shown at
  // ~200px, ~491px ones downscaled to the same 200px so they stay sharp);
  // clean logo/text tiles for the four entries with no image on LinkedIn.
  // MIT and HarvardX are the two featured tiles: wider, image left and
  // text right. No date is shown at all when none exists anywhere.
  var shelfGrid = document.getElementById("shelfGrid");
  var shelfCerts = [];
  function shelfTile(cert, i) {
    var el = document.createElement("article");
    el.className = "cert-card shelf-tile" + (cert.featured ? " featured" : "");
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("data-index", String(i));
    el.setAttribute("aria-label", cert.title + ", " + cert.issuer + (cert.date ? ", " + cert.date : "") + " — tap to enlarge");
    var html = "";
    if (cert.file) {
      html += '<img class="shelf-shot" src="img/certs/' + escapeHtml(cert.file) + '" alt="Certificate: ' + escapeHtml(cert.title) + ", " + escapeHtml(cert.issuer) + '" loading="lazy">';
    } else {
      html += '<span class="shelf-shot shelf-shot-missing" aria-hidden="true">📄<span class="shelf-missing-note">No certificate image on LinkedIn</span></span>';
    }
    html += '<div class="shelf-text">';
    if (cert.featured) html += '<span class="shelf-tag">★ Headline</span>';
    html += '<span class="tile-medal">' + medalHtml(cert) + '<span class="tile-issuer">' + escapeHtml(cert.issuer) + "</span></span>";
    html += "<h3>" + escapeHtml(cert.title) + "</h3>";
    if (cert.date) html += '<p class="cert-date">' + escapeHtml(cert.date) + "</p>";
    html += credHtml(cert, "p", "cert-cred");
    html += "</div>";
    el.innerHTML = html;
    var shot = el.querySelector(".shelf-shot");
    if (shot && shot.tagName === "IMG") {
      shot.addEventListener("error", function () {
        shot.outerHTML = '<span class="shelf-shot shelf-shot-missing" aria-hidden="true">🖼️</span>';
      });
    }
    return el;
  }
  function buildShelf(list) {
    shelfCerts = list;
    if (!shelfGrid) return;
    shelfGrid.innerHTML = "";
    list.forEach(function (cert, i) { shelfGrid.appendChild(shelfTile(cert, i)); });
  }
  function shelfShowFallback() {
    if (!shelfGrid) return;
    shelfGrid.innerHTML = '<p class="shelf-note">The full shelf could not load its data file — the ten featured certificates above are still here.</p>';
  }
  if (shelfGrid) {
    shelfGrid.addEventListener("click", function (e) {
      var tile = e.target.closest(".shelf-tile");
      if (!tile) return;
      openLightbox(shelfCerts, parseInt(tile.getAttribute("data-index"), 10));
    });
    shelfGrid.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var tile = e.target.closest(".shelf-tile");
      if (!tile) return;
      e.preventDefault();
      openLightbox(shelfCerts, parseInt(tile.getAttribute("data-index"), 10));
    });
  }
  function museumShowFallback() {
    if (museumStage) museumStage.hidden = true;
    if (!museumFallback) return;
    museumFallback.hidden = false;
    var html = '<p class="museum-fallback-note">The certificate images are still on their way — here are the same ten certificates as cards. The 3D wall appears automatically once the images arrive.</p><div class="cert-grid">';
    CERTS_FALLBACK.forEach(function (c) {
      html += '<article class="cert-card"><span class="cert-seal" aria-hidden="true">🏅</span><h3>' + escapeHtml(c.title) + '</h3><p class="cert-issuer">' + escapeHtml(c.issuer) + '</p><p class="cert-date">' + escapeHtml(c.date) + "</p>";
      if (c.credential) html += '<p class="cert-cred">Credential: ' + escapeHtml(c.credential) + "</p>";
      html += "</article>";
    });
    museumFallback.innerHTML = html + "</div>";
  }
  fetch("img/certs/certs.json").then(function (r) {
    if (!r.ok) throw new Error("no certs.json");
    return r.json();
  }).then(function (data) {
    var list = Array.isArray(data) ? data : (data.certificates || []);
    if (!list.length) throw new Error("empty certs.json");
    buildMuseum(list.slice(0, 10));
    buildShelf(list.slice(10));
  }).catch(function () { museumShowFallback(); shelfShowFallback(); });

  // Drag (pointer events), arrows, keyboard, click-to-zoom / click-to-focus.
  var dragX = null, dragged = false;
  if (museumStage) {
    museumStage.addEventListener("pointerdown", function (e) {
      dragX = e.clientX; dragged = false;
      museumStage.classList.add("dragging");
    });
    museumStage.addEventListener("pointermove", function (e) {
      if (dragX === null) return;
      if (Math.abs(e.clientX - dragX) > 6) {
        dragged = true;
        // Capture only once a real drag has started: capturing on
        // pointerdown retargets the following click to the stage, which
        // would swallow clicks on tiles and arrows.
        try { museumStage.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    museumStage.addEventListener("pointerup", function (e) {
      museumStage.classList.remove("dragging");
      if (dragX === null) return;
      var dx = e.clientX - dragX;
      dragX = null;
      if (dx < -40) museumGo(museumIndex + 1);
      else if (dx > 40) museumGo(museumIndex - 1);
    });
    museumStage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { museumGo(museumIndex - 1); e.preventDefault(); }
      if (e.key === "ArrowRight") { museumGo(museumIndex + 1); e.preventDefault(); }
      if (e.key === "Enter" && document.activeElement && document.activeElement.classList.contains("museum-tile")) { openLightbox(museumCerts, museumIndex); }
    });
    museumTrack.addEventListener("click", function (e) {
      var tile = e.target.closest(".museum-tile");
      if (!tile || dragged) return;
      var i = parseInt(tile.getAttribute("data-index"), 10);
      if (i === museumIndex) openLightbox(museumCerts, i); else museumGo(i);
    });
  }
  if (museumPrev) museumPrev.addEventListener("click", function () { museumGo(museumIndex - 1); });
  if (museumNext) museumNext.addEventListener("click", function () { museumGo(museumIndex + 1); });

  // Lightbox: zoom the certificate at near-native size. Shared by the
  // Museum and the full shelf — openLightbox takes the wall's list, and
  // Prev/Next walk within that wall. Hi-res (~491px) certificates get a
  // wider card and a larger image; the 160px thumbnails stay small.
  var lightbox = document.getElementById("lightbox");
  var lightboxBody = document.getElementById("lightboxBody");
  var lightboxCounter = document.getElementById("lightboxCounter");
  var lightboxList = [];
  var lightboxIndex = 0;
  function openLightbox(list, i) {
    if (!list || !list.length) return;
    lightboxList = list;
    lightboxIndex = Math.max(0, Math.min(list.length - 1, i));
    renderLightbox();
    if (lightbox) lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function renderLightbox() {
    var c = lightboxList[lightboxIndex];
    if (!c || !lightboxBody) return;
    var html = "";
    if (c.file) html += '<img class="lightbox-shot' + (c.hi_res ? " hi-res" : "") + '" src="img/certs/' + escapeHtml(c.file) + '" alt="Certificate: ' + escapeHtml(c.title) + ", " + escapeHtml(c.issuer) + '">';
    html += '<span class="tile-medal">' + medalHtml(c) + '<span class="tile-issuer">' + escapeHtml(c.issuer) + "</span></span>";
    html += "<h3>" + escapeHtml(c.title) + "</h3>";
    if (c.date) html += '<span class="tile-date">' + escapeHtml(c.date) + "</span>";
    html += credHtml(c, "span", "tile-cred");
    html += '<p class="lightbox-note">' + (c.hi_res ? "Shown at near-native size — downloaded at ~491px from LinkedIn, so it stays sharp." : "Shown at near-native size — LinkedIn serves these as small thumbnails, so the text above carries the detail.") + "</p>";
    lightboxBody.innerHTML = html;
    if (lightboxCounter) lightboxCounter.textContent = (lightboxIndex + 1) + " of " + lightboxList.length;
    var card = lightbox ? lightbox.querySelector(".lightbox-card") : null;
    if (card) card.classList.toggle("wide", !!c.hi_res);
  }
  function closeLightbox() {
    if (lightbox) lightbox.hidden = true;
    document.body.style.overflow = "";
  }
  var lbClose = document.getElementById("lightboxClose");
  var lbPrev = document.getElementById("lightboxPrev");
  var lbNext = document.getElementById("lightboxNext");
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", function () { lightboxIndex = (lightboxIndex - 1 + lightboxList.length) % lightboxList.length; renderLightbox(); });
  if (lbNext) lbNext.addEventListener("click", function () { lightboxIndex = (lightboxIndex + 1) % lightboxList.length; renderLightbox(); });
  if (lightbox) lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeLightbox(); if (tourActive) endTour(); }
    if (lightbox && !lightbox.hidden) {
      if (e.key === "ArrowLeft") { lightboxIndex = (lightboxIndex - 1 + lightboxList.length) % lightboxList.length; renderLightbox(); }
      if (e.key === "ArrowRight") { lightboxIndex = (lightboxIndex + 1) % lightboxList.length; renderLightbox(); }
    }
  });

  /* ---------- v3: guide cat + walking tour ---------- */
  var companion = document.getElementById("companion");
  var companionText = document.getElementById("companionText");
  var companionCatLine = document.getElementById("companionCatLine");
  var companionWalker = document.getElementById("companionWalker");
  var companionDismiss = document.getElementById("companionDismiss");
  var tourControls = document.getElementById("tourControls");
  var tourProgress = document.getElementById("tourProgress");
  var tourPauseBtn = document.getElementById("tourPause");
  var tourSkipBtn = document.getElementById("tourSkip");
  var tourEndBtn = document.getElementById("tourEnd");
  var companionTimer = null;

  // The cat's job: point things out and give hints with a purpose.
  var CAT_HINTS = {
    home: "Psst — I'm the hill cat, your guide. I know every corner of this place. Tap 🎒 Take the tour and I'll show you around.",
    work: "Psst — my best project is Kashef. Real bank statements → clean Excel. The live app link is right on its card.",
    museum: "The museum is this way — every certificate here is real. Drag the wall to spin it, tap a frame to zoom.",
    certificates: "These are the certificates that got Mohamed here. The CodeChef one even has a credential code you can check.",
    about: "This is Mohamed's story — five little pages. The last one is still being written.",
    contact: "Want to talk to Mohamed? He answers every message himself. Start with an email."
  };
  var TOUR_STEPS = [
    { id: "home", text: "Welcome to my storybook! I'm Mohamed — I turn data into stories. Come walk with me.", cat: "I'm the hill cat — your guide. I know every corner of this place." },
    { id: "work", text: "Here is my work — real projects, real screenshots. Kashef turns bank PDFs into clean Excel, and the Multi-model Q&A has five specialist AIs.", cat: "Psst — my best project is Kashef. Try the live app!" },
    { id: "museum", text: "Welcome to the museum — every certificate here is real. Drag the wall, tap a frame to see it up close.", cat: "I guard these. No fake certificates past me." },
    { id: "certificates", text: "Thirty-seven stamps in my passport now — MIT and HarvardX lead the museum wall, with NTI, DEPI and CodeChef behind them. And the honesty note matters to me.", cat: "These are the certificates that got Mohamed here." },
    { id: "about", text: "This is my story — a notebook, not a résumé. Third-year IT student, team leader, builder.", cat: "Five little pages. The last one is still being written." },
    { id: "contact", text: "Let's talk! A role, a project, or just an idea — I answer every message myself.", cat: "Start with an email — he really does reply." }
  ];
  var tourActive = false, tourPaused = false, tourStep = 0, tourTimer = null;
  var shownHints = {};
  var hintDismissed = false;

  function showCompanion(text, catLine, withWalker) {
    if (!companion) return;
    if (companionText) companionText.textContent = text;
    if (companionCatLine) {
      if (catLine) { companionCatLine.textContent = "🐱 " + catLine; companionCatLine.hidden = false; }
      else companionCatLine.hidden = true;
    }
    if (companionWalker) companionWalker.hidden = !withWalker;
    companion.hidden = false;
  }
  function hideCompanion() {
    if (companion) companion.hidden = true;
    if (companionTimer) { clearTimeout(companionTimer); companionTimer = null; }
  }
  function showHint(sectionId) {
    if (tourActive || hintDismissed || shownHints[sectionId] || !CAT_HINTS[sectionId]) return;
    shownHints[sectionId] = true;
    showCompanion(CAT_HINTS[sectionId], null, false);
    if (companion) companion.classList.remove("touring");
    companionTimer = setTimeout(function () { if (!tourActive) hideCompanion(); }, 6500);
  }
  if (companionDismiss) companionDismiss.addEventListener("click", function () {
    hintDismissed = true;
    if (tourActive) endTour(); else hideCompanion();
  });

  function goTourStep(i) {
    tourStep = i;
    var step = TOUR_STEPS[tourStep];
    var target = document.getElementById(step.id);
    if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    showCompanion(step.text, step.cat, true);
    if (companion) companion.classList.add("touring");
    if (tourControls) tourControls.hidden = false;
    if (tourProgress) tourProgress.textContent = "Stop " + (tourStep + 1) + " of " + TOUR_STEPS.length;
    scheduleTourNext();
  }
  function scheduleTourNext() {
    if (tourTimer) clearTimeout(tourTimer);
    if (!tourActive || tourPaused) return;
    tourTimer = setTimeout(function () {
      if (tourStep + 1 < TOUR_STEPS.length) goTourStep(tourStep + 1);
      else endTour();
    }, 6000);
  }
  function startTour() {
    tourActive = true; tourPaused = false; hintDismissed = false;
    if (companionTimer) { clearTimeout(companionTimer); companionTimer = null; }
    if (tourPauseBtn) tourPauseBtn.textContent = "⏸ Pause";
    goTourStep(0);
  }
  function endTour() {
    tourActive = false; tourPaused = false;
    if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
    if (companion) companion.classList.remove("touring");
    if (tourControls) tourControls.hidden = true;
    hideCompanion();
  }
  if (tourPauseBtn) tourPauseBtn.addEventListener("click", function () {
    tourPaused = !tourPaused;
    tourPauseBtn.textContent = tourPaused ? "▶ Resume" : "⏸ Pause";
    scheduleTourNext();
  });
  if (tourSkipBtn) tourSkipBtn.addEventListener("click", function () {
    if (tourStep + 1 < TOUR_STEPS.length) goTourStep(tourStep + 1); else endTour();
  });
  if (tourEndBtn) tourEndBtn.addEventListener("click", endTour);
  var tourStartHero = document.getElementById("tourStartHero");
  var tourStartNav = document.getElementById("tourStartNav");
  if (tourStartHero) tourStartHero.addEventListener("click", startTour);
  if (tourStartNav) tourStartNav.addEventListener("click", startTour);

  // The cat reacts while the visitor scrolls manually: one hint per section.
  // Threshold 0.15 (not 0.4): tall sections like Work never reach a 0.4
  // visible ratio in a normal viewport.
  if ("IntersectionObserver" in window) {
    var hintObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.15) {
          showHint(entry.target.id);
        }
      });
    }, { threshold: [0.15] });
    ["home", "work", "museum", "certificates", "about", "contact"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) hintObs.observe(el);
    });
  }

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
