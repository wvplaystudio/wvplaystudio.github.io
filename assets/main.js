// Playbloom Games — site behaviour. No libraries, no tracking.
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Header: glass background after scrolling; mobile menu.
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  const toggle = $(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$(".nav-links a").forEach(a => a.addEventListener("click", () => {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
    }));
  }

  // Reveal on scroll, and count-up numbers.
  const countUp = el => {
    const end = Number(el.dataset.count);
    if (reduce || !end) { el.textContent = el.dataset.count; return; }
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      $$("[data-count]", e.target).forEach(countUp);
      io.unobserve(e.target);
    }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(el => io.observe(el));
  } else {
    $$(".reveal").forEach(el => el.classList.add("in"));
  }

  // Starfield (hero). Static when the visitor prefers less motion.
  const canvas = $("#stars");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let stars = [], w = 0, h = 0, dpr = 1, running = true;
    const colors = ["#FFFFFF", "#CFE9FF", "#FFE9A8", "#FFC6E4", "#B6F6FF"];
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / 5200);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h * 0.82, r: Math.random() * 1.3 + 0.3,
        p: Math.random() * Math.PI * 2, s: 0.6 + Math.random() * 1.6,
        c: colors[(Math.random() * colors.length) | 0]
      }));
    };
    const draw = t => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = reduce ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.p + t * 0.001 * s.s));
        ctx.globalAlpha = a; ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.r > 1.35) { ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3.2, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      if (!reduce && running) requestAnimationFrame(draw);
    };
    resize(); requestAnimationFrame(draw);
    window.addEventListener("resize", () => { resize(); if (reduce) draw(0); });
    document.addEventListener("visibilitychange", () => {
      running = !document.hidden;
      if (running && !reduce) requestAnimationFrame(draw);
    });
  }

  // Pointer parallax for elements with data-depth.
  const layers = $$("[data-depth]");
  if (layers.length && !reduce && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", e => {
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      for (const el of layers) {
        const d = Number(el.dataset.depth);
        el.style.setProperty("--px", (x * d).toFixed(1) + "px");
        el.style.setProperty("--py", (y * d).toFixed(1) + "px");
      }
    }, { passive: true });
  }

  // Screenshot gallery arrows.
  $$("[data-gallery]").forEach(nav => {
    const g = document.getElementById(nav.dataset.gallery);
    if (!g) return;
    $$("button", nav).forEach(b => b.addEventListener("click", () => {
      g.scrollBy({ left: Number(b.dataset.dir) * 280, behavior: reduce ? "auto" : "smooth" });
    }));
  });

  // Footer year.
  $$("[data-year]").forEach(el => { el.textContent = new Date().getFullYear(); });

  // ---------- Mini Wattville puzzle ----------
  // Same rules as the game: tile masks N=1 E=2 S=4 W=8, a tap turns a tile clockwise,
  // power flows from the source through matching connectors; light the bulb to win.
  const N = 1, E = 2, S = 4, W = 8;
  const OPP = { [N]: S, [E]: W, [S]: N, [W]: E };
  const STEP = { [N]: [-1, 0], [E]: [0, 1], [S]: [1, 0], [W]: [0, -1] };
  const rot = m => ((m << 1) | (m >> 3)) & 15;
  // kind, start mask. Solution: bulb(0,0)S - (1,0)N+E - (1,1)W+S - source(2,1)N.
  const LEVEL = [
    [["bulb", S], ["wire", 10], ["wire", 6]],
    [["wire", 12], ["wire", 3], ["wire", 5]],
    [["wire", 9], ["src", N], ["wire", 3]]
  ];
  const ARM = { [N]: "M50 50V6", [E]: "M50 50H94", [S]: "M50 50V94", [W]: "M50 50H6" };
  const wireSvg = m => [N, E, S, W].filter(b => m & b).map(b => `<path class="w" d="${ARM[b]}"/>`).join("") + `<circle class="node" cx="50" cy="50" r="10"/>`;
  const BULB = `<path class="w" d="M50 50V94"/><circle class="bulb-glass" cx="50" cy="44" r="24"/><rect x="40" y="64" width="20" height="12" rx="3" fill="#8FA0C8"/><path d="M41 44a9 9 0 0 1 9-9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>`;
  const SRC = `<path class="w" d="M50 50V6"/><circle cx="50" cy="52" r="30" fill="#FF8A3D"/><circle cx="50" cy="52" r="30" fill="none" stroke="#FFC08F" stroke-width="4"/><path d="M54 30 38 56h12l-4 18 16-26H50z" fill="#fff"/>`;

  $$("[data-puzzle]").forEach(root => {
    const grid = $(".puzzle-grid", root);
    const msg = root.nextElementSibling && root.nextElementSibling.classList.contains("puzzle-msg") ? root.nextElementSibling : null;
    let cells = [], moves = 0, won = false;

    const build = () => {
      grid.innerHTML = ""; cells = []; moves = 0; won = false;
      root.classList.remove("won");
      LEVEL.forEach((row, r) => row.forEach(([kind, mask], c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tile" + (kind === "wire" ? "" : " fixed");
        b.setAttribute("aria-label", kind === "bulb" ? "Bulb" : kind === "src" ? "Power source" : `Wire tile, row ${r + 1}, column ${c + 1}. Tap to turn.`);
        const cell = { r, c, kind, mask, turns: 0, el: b };
        b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="rot">${kind === "bulb" ? BULB : kind === "src" ? SRC : wireSvg(mask)}</g></svg>`;
        if (kind === "wire") {
          // Draw the arms for the base mask, then rotate the group, so turns animate smoothly.
          cell.base = mask;
          b.addEventListener("click", () => turn(cell));
        }
        grid.appendChild(b); cells.push(cell);
      }));
      flowPower();
      if (msg) msg.textContent = "Tap the tiles to send power to the bulb.";
    };

    const at = (r, c) => cells.find(x => x.r === r && x.c === c);

    const turn = cell => {
      if (won) return;
      cell.mask = rot(cell.mask); cell.turns += 1; moves += 1;
      $(".rot", cell.el).style.transform = `rotate(${cell.turns * 90}deg)`;
      flowPower();
    };

    const flowPower = () => {
      const src = cells.find(x => x.kind === "src");
      const on = new Set([src]); const queue = [src];
      while (queue.length) {
        const cur = queue.shift();
        for (const b of [N, E, S, W]) {
          if (!(cur.mask & b)) continue;
          const nb = at(cur.r + STEP[b][0], cur.c + STEP[b][1]);
          if (nb && !on.has(nb) && (nb.mask & OPP[b])) { on.add(nb); queue.push(nb); }
        }
      }
      cells.forEach(x => x.el.classList.toggle("on", on.has(x)));
      const bulb = cells.find(x => x.kind === "bulb");
      if (on.has(bulb) && !won) win(bulb);
    };

    const win = bulb => {
      won = true;
      root.classList.add("won");
      if (msg) msg.textContent = `Lit in ${moves} moves! That's Wattville. ✨`;
      if (reduce) return;
      const box = bulb.el.getBoundingClientRect(), rb = root.getBoundingClientRect();
      const cols = ["#FFD54A", "#4DE8FF", "#FF6FB5", "#FF8A3D", "#FFFFFF"];
      for (let i = 0; i < 26; i++) {
        const s = document.createElement("i");
        s.className = "spark";
        const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
        s.style.left = (box.left - rb.left + box.width / 2) + "px";
        s.style.top = (box.top - rb.top + box.height / 2) + "px";
        s.style.background = cols[i % cols.length];
        s.style.boxShadow = `0 0 10px ${cols[i % cols.length]}`;
        s.style.setProperty("--sx", Math.cos(a) * d + "px");
        s.style.setProperty("--sy", Math.sin(a) * d + "px");
        root.appendChild(s);
        setTimeout(() => s.remove(), 1000);
      }
    };

    const reset = root.parentElement.querySelector("[data-puzzle-reset]");
    if (reset) reset.addEventListener("click", build);
    build();
  });
})();
