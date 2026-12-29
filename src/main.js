import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { folds, imagesReady, keepFrame, preloadImages } from "./ui.js";

// El scroll es el del navegador: nada se fija ni avanza con la rueda.
// Las animaciones arrancan una vez, al entrar cada pieza, y corren a su propio ritmo.
gsap.registerPlugin(SplitText);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
if (calm) html.classList.add("calm");
const once = (els, fn, o = { rootMargin: "0px 0px -14% 0px" }) => {
  const io = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); fn(e.target, i); }), o);
  [els].flat().forEach((e) => e && io.observe(e));
};

/* ---------- Cabecera y menú ---------- */
const top = $("#top"), menu = $("#menu"), burger = $(".burger");
let lastY = 0;
const head = () => {
  const y = scrollY, hero = $(".hero") || $(".sub-hero");
  const over = hero && y < (hero.matches(".hero") ? innerHeight * 0.85 : hero.offsetHeight * 0.55);
  top.classList.toggle("on-paint", !!over || menu.classList.contains("open"));
  top.classList.toggle("solid", !over && y > 80 && !menu.classList.contains("open"));
  if (Math.abs(y - lastY) > 6) { top.classList.toggle("away", y > lastY && y > innerHeight * 0.4 && !menu.classList.contains("open")); lastY = y; }
};
addEventListener("scroll", head, { passive: true }); head();
const toggleMenu = (on) => {
  menu.classList.toggle("open", on); menu.inert = !on; burger.setAttribute("aria-expanded", on);
  html.classList.toggle("locked", on); head();
  if (on && !calm) gsap.from($$("nav a", menu), { yPercent: 70, opacity: 0, stagger: 0.06, duration: 0.7, delay: 0.15, ease: "power3.out" });
};
burger.addEventListener("click", () => toggleMenu(!menu.classList.contains("open")));
menu.addEventListener("click", (e) => e.target.closest("a") && toggleMenu(false));
addEventListener("keydown", (e) => e.key === "Escape" && menu.classList.contains("open") && (toggleMenu(false), burger.focus()));
$$(".nav a").forEach((a) => a.pathname === location.pathname && !a.hash && a.setAttribute("aria-current", "page"));

/* ---------- Portada 3D ---------- */
const hero = $("[data-hero]");
let heroReady; const heroOn = new Promise((r) => (heroReady = r));
async function initHero() {
  const mode = hero.dataset.hero, canvas = $("canvas", hero), copy = $(".hero-copy", hero), home = mode === "home";
  const load = (p) => html.style.setProperty("--load", p), t0 = performance.now();
  // Carga corta de las páginas que dibujan una escena: el texto entra cuando la escena ya está lista
  const release = async (now) => {
    if (html.classList.contains("wait")) {
      load(1); if (!now) await new Promise((r) => setTimeout(r, Math.max(180, 520 - (performance.now() - t0))));
      html.classList.replace("wait", "bye"); html.classList.add("loaded"); setTimeout(() => html.classList.remove("bye"), 700);
      gsap.from($$(".hero-side>*,.sub-hero .lead,.sub-hero .hero-cta", hero.parentElement), { opacity: 0, y: 18, duration: 0.8, stagger: 0.1, delay: 0.25, ease: "power3.out", clearProps: "all" });
    }
    heroReady();
  };
  const hasIntro = html.classList.contains("intro");
  const reveal = () => {
    if (!html.classList.contains("intro")) return;
    html.classList.remove("intro"); hero.classList.remove("playing"); try { sessionStorage.charisIntro = 1; } catch {}
    const split = SplitText.create(".hero h1", { type: "lines", mask: "lines", linesClass: "l" });
    gsap.timeline({ onComplete: () => split.revert() }).from(split.lines, { yPercent: 110, duration: 0.9, stagger: 0.08, ease: "power4.out" })
      .from(".hero-side>*", { y: 18, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out", clearProps: "all" }, 0.35)
      .from(".top .nav a,.top .call", { y: -14, opacity: 0, duration: 0.5, stagger: 0.05, clearProps: "all" }, 0.2);
  };
  if (calm) { html.classList.remove("intro"); heroReady(); return; }
  if (html.classList.contains("kept") || hasIntro) heroReady();
  // De vuelta al inicio: ya está puesto el último cuadro. El 3D solo hace falta si cambia el tamaño.
  if (html.classList.contains("kept")) await new Promise((r) => { let t; const f = () => { clearTimeout(t); t = setTimeout(() => { removeEventListener("resize", f); r(); }, 200); }; addEventListener("resize", f); });
  const line = () => (copy ? clamp((copy.offsetTop - 30) / hero.offsetHeight, 0.4, 0.8) : 0);
  let wall;
  try {
    load(0.35);
    const { createWall, loadLogo } = await import("./wall.js"); load(0.6);
    const logo = home ? await loadLogo() : null; await document.fonts.ready; load(0.8);
    wall = createWall(canvas, { mode, logo, line: line(), onStill: home ? () => keepFrame(canvas) : null }); await wall.ready;
    if (hasIntro || !home) wall.prime(); else wall.settle();
  } catch (e) { console.warn("3D no disponible", e); hero.classList.add("flat"); release(true); reveal(); return; }
  if (new URLSearchParams(location.search).has("debug")) window.__wall = wall;
  hero.classList.add("live"); load(1); if (!hasIntro) await release();
  if (hasIntro) {
    await new Promise((r) => setTimeout(r, 260)); // deja que la cinta termine de pegarse
    html.classList.add("loaded"); hero.classList.add("playing");
    wall.play({ onReveal: reveal });
    // Si la persona ya quiere bajar, la entrada se apura en lugar de frenarla
    const hurry = () => { wall.hurry(); ["wheel", "touchmove", "keydown"].forEach((t) => removeEventListener(t, hurry)); };
    ["wheel", "touchmove", "keydown"].forEach((t) => addEventListener(t, hurry, { passive: true }));
    $(".skip-intro").addEventListener("click", () => { wall.settle(); reveal(); });
  } else if (!home) wall.play();
  let t, w = innerWidth, h = innerHeight;
  addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => {
    if (w === innerWidth && Math.abs(h - innerHeight) < 130) return; w = innerWidth; h = innerHeight;
    wall.line = line(); wall.resize(); wall.settle(); reveal(); }, 160); });
}
if (hero) initHero(); else heroReady();

/* ---------- Texto ---------- */
function texts() {
  if (calm) return;
  $$("[data-lines]").forEach((el) => {
    const first = el.closest(".sub-hero"), s = SplitText.create(el, { type: "lines", mask: "lines" });
    const tw = gsap.from(s.lines, { yPercent: 112, rotate: 2, transformOrigin: "0 100%", duration: 1, stagger: 0.09, ease: "power4.out", paused: true, onComplete: () => s.revert() });
    first ? heroOn.then(() => tw.play()) : once(el, () => tw.play());
  });
}

/* ---------- Piezas que entran una vez ---------- */
once($$(".drop,.tl,mark,.drip"), async (el, i) => { el.style.setProperty("--d", Math.min(i, 9) * 0.07 + "s"); await imagesReady(el); if (el.closest(".sub-hero")) await heroOn; el.classList.add("in"); }, { rootMargin: "0px 0px -10% 0px" });

/* ---------- Abanico: lo abre la lista, no el scroll ---------- */
const fan = $("[data-fan]"); let openChip;
if (fan) {
  // Dos mazos idénticos que se mueven juntos: el de atrás conserva el orden anterior mientras
  // el de adelante aparece con el nuevo. Así la carta elegida pasa al frente sin saltar.
  const deck = $(".fan-deck", fan), front = document.createElement("div"); front.className = "deck"; front.append(...$$(".chip", deck));
  const back = front.cloneNode(true); back.setAttribute("aria-hidden", "true"); back.inert = true; deck.append(back, front);
  const A = $$(".chip", front), B = $$(".chip", back); let cur = 0;
  const order = (set, n) => set.forEach((c, i) => (c.style.zIndex = 50 - Math.abs(i - n) * 10));
  const place = (n, now) => {
    if (n !== cur) { order(B, cur); gsap.killTweensOf(front); if (!now) gsap.fromTo(front, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "sine.inOut" }); }
    order(A, n); cur = n;
    [A, B].forEach((set) => set.forEach((c, i) => { const d = i - n, a = Math.abs(d);
      gsap.to(c, { rotate: Math.sign(d) * [0, 10, 18, 25, 31][a], x: (n - 2) * Math.min(34, innerWidth * 0.024), y: a ? 0 : -26, scale: 1 - a * 0.04, "--dim": Math.min(a, 2.5) * 0.17, duration: now ? 0 : 0.95, ease: "power3.inOut", overwrite: true }); }));
  };
  const items = $$("details", fan);
  openChip = (d) => { const i = items.indexOf(d); if (i >= 0) place(i, calm); };
  deck.addEventListener("click", (e) => { const i = A.indexOf(e.target.closest(".chip")); if (i >= 0) fold(items[i], true); });
  if (calm) place(0, true); else { gsap.set([...A, ...B], { rotate: (i) => ((i % 5) - 2) * 1.2 }); order(A, 0); order(B, 0); once(deck, async () => { await imagesReady(deck); place(cur); }, { threshold: 0.35 }); }
}
const fold = folds((d) => openChip?.(d));
preloadImages();

/* ---------- Comparador con borde de rodillo ---------- */
$$("[data-cmp]").forEach((c, k) => {
  const after = $(".cmp-a", c), input = $("input", c), s = { v: 50 };
  const edge = Array.from({ length: 41 }, (_, i) => (Math.sin(i * 2.3 + k) + Math.sin(i * 5.1) * 0.7 + Math.sin(i * 11.7) * 0.5) * 0.28);
  const draw = () => {
    c.style.setProperty("--x", s.v + "%");
    after.style.clipPath = `polygon(0 0,${edge.map((e, i) => `${clamp(s.v + e, 0, 100).toFixed(2)}% ${i * 2.5}%`).join(",")},0 100%)`;
  };
  input.addEventListener("input", () => gsap.to(s, { v: +input.value, duration: 0.35, ease: "power3.out", overwrite: true, onUpdate: draw }));
  draw();
  if (!calm) { s.v = 4; draw(); once(c, async () => { await imagesReady(c); gsap.to(s, { v: 62, duration: 1.7, ease: "power2.inOut", onUpdate: draw, onComplete: () => (input.value = 62) }); }, { threshold: 0.35 }); }
});

/* ---------- Videos ---------- */
const vio = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => (isIntersecting && !calm ? v.play().catch(() => {}) : v.pause())), { rootMargin: "150px" });
$$("video").forEach((v) => { if (calm) v.controls = true; vio.observe(v); });

/* ---------- Visor ---------- */
const lb = $(".lb");
if (lb) {
  const all = $$("[data-full]"), img = $("img", lb); let i = 0, btns = all;
  const show = (n) => { i = (n + btns.length) % btns.length; img.src = btns[i].dataset.full; img.alt = $("img", btns[i]).alt; if (!calm) gsap.fromTo(img, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }); };
  all.forEach((b) => b.addEventListener("click", () => { show(btns.indexOf(b)); lb.showModal(); html.classList.add("locked"); }));
  const picks = $$("[data-show]");
  picks.forEach((p) => p.addEventListener("click", () => {
    picks.forEach((q) => q.setAttribute("aria-pressed", q === p));
    all.forEach((b) => (b.hidden = p.dataset.show !== "all" && b.dataset.kind !== p.dataset.show)); btns = all.filter((b) => !b.hidden);
    if (!calm) gsap.fromTo(btns, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.03, ease: "power3.out", clearProps: "all" });
  }));
  $(".lb-x", lb).onclick = () => lb.close(); $(".lb-p", lb).onclick = () => show(i - 1); $(".lb-n", lb).onclick = () => show(i + 1);
  lb.addEventListener("click", (e) => e.target === lb && lb.close());
  lb.addEventListener("close", () => html.classList.remove("locked"));
  lb.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
}

/* ---------- Formulario ---------- */
const form = $("#estimate");
form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = $(".status", form), btn = $("button", form);
  btn.disabled = true; out.textContent = "Sending…";
  try {
    const r = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
    if (!r.ok) throw 0;
    form.reset(); out.textContent = "Got it. We'll be in touch soon.";
  } catch { out.textContent = "That didn't send. Please call (561) 710-0184 or email charispainting@aol.com."; }
  btn.disabled = false;
});

document.fonts.ready.then(texts);
