// Piezas compartidas por los dos sitios (mismo archivo en ambos repos).
import gsap from "gsap";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Fotos: se piden bastante antes de llegar, y nada se revela hasta que su foto está lista */
export function preloadImages() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.loading = "eager"; } }), { rootMargin: "1600px 0px" });
  document.querySelectorAll('img[loading="lazy"]').forEach((i) => io.observe(i));
}
export const imagesReady = (el, max = 6000) => {
  const all = (el.matches("img") ? [el] : [...el.querySelectorAll("img")]).map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); });
  return Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, max))]);
};

/* Desplegables: abren y cierran con la altura y el texto a la vez.
   Los que comparten "name" se turnan en el mismo movimiento, así la página no salta. */
export function folds(onOpen) {
  const all = [...document.querySelectorAll("details")], body = new Map();
  const set = (d, on) => {
    if (d.classList.contains("on") === on) return;
    d.classList.toggle("on", on);
    const b = body.get(d), t = b.firstElementChild;
    if (on) { d.open = true; all.forEach((o) => o !== d && d.dataset.group && o.dataset.group === d.dataset.group && set(o, false)); onOpen?.(d); }
    if (calm) { d.open = on; b.style.height = on ? "" : "0"; return; }
    gsap.killTweensOf([b, t]);
    gsap.to(b, { height: on ? t.offsetHeight : 0, duration: 0.6, ease: "power3.inOut", onComplete: () => { if (on) b.style.height = "auto"; else d.open = false; } });
    gsap.to(t, { opacity: on ? 1 : 0, y: on ? 0 : -8, duration: on ? 0.45 : 0.25, delay: on ? 0.18 : 0, ease: "power2.out" });
  };
  all.forEach((d) => {
    const s = d.querySelector("summary"), b = document.createElement("div"), t = document.createElement("div");
    b.className = "fold"; while (s.nextSibling) t.append(s.nextSibling); b.append(t); d.append(b); body.set(d, b);
    if (d.name) { d.dataset.group = d.name; d.removeAttribute("name"); } // el turno lo lleva este código, sin cierres en seco
    if (d.open) d.classList.add("on"); else { b.style.height = "0"; if (!calm) gsap.set(t, { opacity: 0, y: -8 }); }
    s.addEventListener("click", (e) => { e.preventDefault(); const on = d.classList.contains("on"); if (!(on && d.dataset.group)) set(d, !on); });
    d.addEventListener("toggle", () => d.open && set(d, true)); // abierto por la búsqueda del navegador
  });
  return set;
}

/* Último cuadro de la portada: se guarda tal cual para que al volver al inicio
   aparezca de inmediato, idéntico y sin volver a cargar el 3D */
export function keepFrame(canvas) {
  try {
    const k = Math.min(1, 2560 / canvas.width, (Math.min(devicePixelRatio, 2) * canvas.clientWidth) / canvas.width), c = document.createElement("canvas");
    c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, c.width, c.height);
    const w = innerWidth, h = innerHeight;
    c.toBlob((b) => { const f = new FileReader(); f.onload = () => { try { sessionStorage.charisFrame = JSON.stringify({ w, h, d: devicePixelRatio, u: f.result }); } catch {} }; f.readAsDataURL(b); }, "image/webp", 0.9);
  } catch {}
}
