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

  /* ---------- Vinyl: original WebAudio tune ---------- */
  // Gentle original melody (frequencies in Hz): C5 E5 G5 A5 G5 E5 D5 C5
  var MELODY = [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25];
  var NOTE_LEN = 0.55;
  var audioCtx = null;
  var playing = false;
  var timers = [];
  var vinylBtn = document.getElementById("vinylBtn");
  var vinylStop = document.getElementById("vinylStop");
  var vinylNote = document.getElementById("vinylNote");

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
    if (vinylBtn) {
      vinylBtn.classList.remove("spinning");
      vinylBtn.setAttribute("aria-pressed", "false");
      vinylBtn.querySelector(".vinyl-label").innerHTML = "PRESS<br>PLAY";
    }
    if (vinylStop) vinylStop.hidden = true;
    if (vinylNote) vinylNote.textContent = "A tiny original tune, played live in your browser — no recording, no copyright.";
  }

  function startTune() {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      if (vinylNote) vinylNote.textContent = "Your browser blocked the audio — the record still spins, though.";
      vinylBtn.classList.add("spinning");
      return;
    }
    playing = true;
    vinylBtn.classList.add("spinning");
    vinylBtn.setAttribute("aria-pressed", "true");
    vinylBtn.querySelector(".vinyl-label").innerHTML = "NOW<br>PLAYING";
    vinylStop.hidden = false;
    vinylNote.textContent = "Playing an original 8-note tune, composed in code. Tap ■ to stop.";
    playTune();
  }

  if (vinylBtn) {
    vinylBtn.addEventListener("click", function () {
      if (playing) { stopTune(); } else { startTune(); }
    });
  }
  if (vinylStop) vinylStop.addEventListener("click", stopTune);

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

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
