"use strict";
{
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) root.classList.add("anim");

  /* ===== Langue : français ou anglais ===== */
  const langButton = $("lang");
  const setLang = (l) => {
    root.lang = l;
    langButton.textContent = l === "fr" ? "EN" : "FR";
    langButton.setAttribute("aria-label", l === "fr" ? "Switch the site to English" : "Passer le site en français");
    $("magnet").setAttribute("aria-label", l === "fr" ? "Aimant. Déplacez-le avec les flèches du clavier." : "Magnet. Move it with the arrow keys.");
  };
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) { /* stockage indisponible */ }
  setLang(saved === "fr" ? "fr" : "en"); /* le site s'ouvre en anglais, comme avant */
  langButton.addEventListener("click", () => {
    setLang(root.lang === "fr" ? "en" : "fr");
    try { localStorage.setItem("lang", root.lang); } catch (e) { /* stockage indisponible */ }
  });

  /* ===== Menu du téléphone ===== */
  const nav = $("nav"), menu = $("menu");
  const openMenu = (open) => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); };
  menu.addEventListener("click", () => openMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", () => openMenu(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape") openMenu(false); });

  /* Le menu souligne la partie affichée */
  const links = [...nav.querySelectorAll("a")];
  const spy = new IntersectionObserver((list) => {
    for (const x of list) if (x.isIntersecting) links.forEach((a) => a.classList.toggle("current", a.hash === "#" + x.target.id));
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main > section").forEach((s) => spy.observe(s));

  /* Lance fn(true) quand l'élément est visible, fn(false) quand il ne l'est plus */
  const whenVisible = (el, fn, threshold = 0) => new IntersectionObserver((l) => fn(l[l.length - 1].isIntersecting), { threshold }).observe(el);
  const pathList = document.querySelector(".path");
  whenVisible(pathList, (v) => v && pathList.classList.add("seen"), 0.25);

  /* ===== Échelle de couleurs (violet -> bleu -> vert canard -> vert -> jaune) ===== */
  const stops = [[0, 59, 15, 86], [0.25, 47, 77, 134], [0.5, 20, 112, 108], [0.72, 59, 178, 115], [0.88, 184, 220, 58], [1, 253, 231, 37]];
  const ramp = (t) => {
    let i = 1;
    while (i < stops.length - 1 && t > stops[i][0]) i++;
    const a = stops[i - 1], b = stops[i], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
    return [1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * k));
  };

  /* ===== Projet 1 : le pipeline de données =====
     Une lettre par produit = sa catégorie dans cleaned_products.csv */
  {
    const products = "00000111112222233333333333333333333333333344444555555555555555555555555555555666667777788888999999aa";
    const best = new Set([97, 95, 96, 94, 11]);
    const canvas = $("pipe"), ctx = canvas.getContext("2d"), top5 = $("top5");
    const colours = [...Array(11)].map((_, i) => `rgb(${ramp(0.3 + i * 0.058).join(",")})`);
    const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    /* ordre d'arrivée mélangé mais toujours identique */
    const order = [...Array(100).keys()].map((i) => (i * 37) % 100);
    const LENGTH = 5200;
    let clock = 0, last = 0, running = false;

    const place = (i, stage, w, h) => {
      const third = w / 3, s = Math.min(15, third / 12, h / 11.5);
      const slot = stage === 0 ? order[i] : i;
      const size = [s * 0.92, s * 0.6, s * 0.6][stage];
      const px = stage === 2 ? s * 0.62 : s, py = stage === 2 ? s * 0.98 : s;
      const x = third * (stage + 0.5) + ((slot % 10) - 4.5) * px, y = h / 2 + ((slot / 10 | 0) - 4.5) * py;
      return [x, y, size];
    };
    const paint = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      if (!w) return;
      if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, w, h);
      /* traces laissées dans les étapes déjà passées */
      ctx.fillStyle = "#4a2860";
      for (let i = 0; i < 100; i++) for (let k = 0; k < 2; k++) {
        const [x, y, s] = place(i, k, w, h);
        if (k === 0 || clock > 2500) ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      for (let i = 0; i < 100; i++) {
        const a = Math.min(1, Math.max(0, (clock - 300 - order[i] * 11) / 800));
        const b = Math.min(1, Math.max(0, (clock - 2500 - i * 11) / 800));
        const from = place(i, b > 0 ? 1 : 0, w, h), to = place(i, b > 0 ? 2 : 1, w, h), t = ease(b > 0 ? b : a);
        const [x, y, s] = from.map((n, k) => n + (to[k] - n) * t);
        const lit = best.has(i) && clock > 4500;
        ctx.fillStyle = lit ? "#fff" : colours[parseInt(products[i], 16)];
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      top5.classList.toggle("done", clock > 4500);
    };
    const tick = (now) => {
      clock += Math.min(50, now - last); last = now; paint();
      if (clock < LENGTH) requestAnimationFrame(tick); else running = false;
    };
    const run = () => { if (calm) { clock = LENGTH; paint(); return; } clock = 0; if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
    $("run").addEventListener("click", run);
    let shown = false;
    whenVisible(canvas, (s) => { if (s && !shown) { shown = true; run(); } }, 0.6);
    new ResizeObserver(paint).observe(canvas);
  }

  /* ===== Projet 2 : guider le satellite (petite démo, pas le vrai jeu) ===== */
  {
    const space = $("space"), canvas = $("orbit"), ctx = canvas.getContext("2d"), magnet = $("magnet"), state = $("orbit-state");
    const start = { x: 4, y: 66 }, target = { x: 146, y: 20, r: 8 }, planet = { x: 96, y: 66, r: 10 };
    const m = { x: 62, y: 46 };
    let path = [], hit = false, won = false, visible = false, playing = false, t0 = 0, now0 = 0;

    const solve = () => {
      path = []; hit = false;
      let { x, y } = start, a = 0.5, b = 0;
      for (let i = 0; i < 900; i++) {
        const dx = m.x - x, dy = m.y - y, r2 = dx * dx + dy * dy + 200, f = 2 / r2 / Math.sqrt(r2);
        a += dx * f; b += dy * f;
        const n = 0.5 / Math.hypot(a, b); a *= n; b *= n;
        x += a; y += b; path.push([x, y]);
        if (Math.hypot(x - target.x, y - target.y) < target.r) { hit = true; break; }
        if (Math.hypot(x - planet.x, y - planet.y) < planet.r + 2 || x < -4 || x > 164 || y < -4 || y > 94) break;
      }
      if (hit !== won) {
        won = hit;
        state.innerHTML = hit
          ? '<span lang="en">Target reached! Move the magnet to find another path.</span><span lang="fr">Cible atteinte ! Déplacez l’aimant pour trouver une autre trajectoire.</span>'
          : '<span lang="en">Drag the green magnet to bend the satellite’s path to the yellow target.</span><span lang="fr">Déplacez l’aimant vert pour courber la trajectoire du satellite jusqu’à la cible jaune.</span>';
      }
    };
    const circle = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
    const paint = (time) => {
      const w = space.clientWidth, h = space.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      if (!w) return;
      if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
      ctx.setTransform(d * w / 160, 0, 0, d * h / 90, 0, 0);
      ctx.clearRect(0, 0, 160, 90);
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(m.x, m.y, i * 7 + (calm ? 0 : (time / 500) % 7), 0, 7); ctx.strokeStyle = `rgba(59,178,115,${0.42 - i * 0.08})`; ctx.lineWidth = 0.6; ctx.stroke(); }
      circle(planet.x, planet.y, planet.r, "#5b78b5"); circle(planet.x - 3, planet.y - 3, planet.r * 0.55, "#7d97cc");
      circle(target.x, target.y, target.r, "#fde725"); circle(target.x, target.y, target.r * 0.62, "#270639"); circle(target.x, target.y, target.r * 0.3, "#fde725");
      path.forEach(([x, y], i) => { if (i % 9 === 0) circle(x, y, 0.55, hit ? "#fde725" : "#b9a3c9"); });
      const k = calm ? path.length - 1 : Math.floor((time - t0) / 1000 * 95);
      if (k > path.length + 50) t0 = time;
      const s = path[Math.min(Math.max(k, 0), path.length - 1)], p = path[Math.max(0, Math.min(k, path.length - 1) - 1)];
      ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(Math.atan2(s[1] - p[1], s[0] - p[0]));
      ctx.fillStyle = "#fff"; ctx.fillRect(-1.8, -1.6, 3.6, 3.2); ctx.fillStyle = "#7fb2ff"; ctx.fillRect(-1.1, -6, 2.2, 3.8); ctx.fillRect(-1.1, 2.2, 2.2, 3.8);
      ctx.restore();
    };
    const move = (x, y) => {
      m.x = Math.min(152, Math.max(8, x)); m.y = Math.min(82, Math.max(8, y));
      magnet.style.left = m.x / 1.6 + "%"; magnet.style.top = m.y / 0.9 + "%";
      solve(); if (!playing) paint(now0);
    };
    magnet.addEventListener("pointerdown", (e) => magnet.setPointerCapture(e.pointerId));
    magnet.addEventListener("pointermove", (e) => {
      if (!magnet.hasPointerCapture(e.pointerId)) return;
      const b = space.getBoundingClientRect(); move((e.clientX - b.left) / b.width * 160, (e.clientY - b.top) / b.height * 90);
    });
    magnet.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
      if (d) { e.preventDefault(); move(m.x + d[0], m.y + d[1]); }
    });
    const loop = (time) => { now0 = time; if (!t0) t0 = time; paint(time); if (visible && !calm) requestAnimationFrame(loop); else playing = false; };
    whenVisible(space, (s) => { visible = s; if (s && !playing && !calm) { playing = true; requestAnimationFrame(loop); } });
    new ResizeObserver(() => paint(now0)).observe(space);
    move(m.x, m.y);
  }

  /* ===== Mobilité : le trajet (dessin simplifié) ===== */
  const label = (x, y, en, fr, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}"><tspan lang="en">${en}</tspan><tspan lang="fr">${fr}</tspan></text>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  $("route").innerHTML =
    '<path d="M440 230 Q430 150 510 110"/><path class="next" d="M510 110 Q300 -20 90 150"/><path class="next" d="M510 110 Q730 -20 910 150"/>' +
    dot(440, 230, 13, "#3b0f56") + dot(510, 110, 17, "#14706c") + dot(90, 150, 13, "#2f4d86") + dot(910, 150, 13, "#2f4d86") +
    label(440, 280, "Morocco", "Maroc") + label(540, 146, "France", "France", "start") + label(90, 204, "United States", "États-Unis") + label(910, 204, "Japan", "Japon");

  /* ===== Études : choisir un thème ===== */
  $("filters").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const theme = b.dataset.theme;
    $("filters").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    $("terms").querySelectorAll("li").forEach((li) => {
      li.classList.toggle("on", theme !== "all" && li.classList.contains(theme));
      li.classList.toggle("off", theme !== "all" && !li.classList.contains(theme));
    });
  });
}
