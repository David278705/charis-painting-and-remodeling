// Contenido de todas las páginas. Editar aquí y ejecutar `npm run build`.
export const site = {
  url: "https://charispainting.net", port: 4301, name: "Charis Painting & Remodeling",
  phone: "(561) 710-0184", tel: "+15617100184", phoneEs: "(631) 903-5361", telEs: "+16319035361",
  email: "charispainting@aol.com", form: "https://formspree.io/f/xzzrbrww",
};
const amp = (s) => s.replace(/&(?!\w+;)/g, "&amp;");
const pic = (n, alt, { sizes = "50vw", w = 640, h = 853, cls = "", eager = false } = {}) =>
  `<img src="/assets/media/${n}-640.webp" srcset="/assets/media/${n}-640.webp 640w, /assets/media/${n}-1200.webp 1200w" sizes="${sizes}" width="${w}" height="${h}" alt="${amp(alt)}"${cls ? ` class="${cls}"` : ""}${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'} />`;
// Si ya se vio la portada en esta visita, se muestra su último cuadro desde el primer instante
const scene = (body) => body.includes("data-hero="); // páginas que dibujan 3D: llevan pantalla de carga
const kept = `try{var f=JSON.parse(sessionStorage.charisFrame||"0"),c=document.documentElement.classList;if(f&&!c.contains("intro")&&f.w===innerWidth&&f.h===innerHeight&&f.d===devicePixelRatio){var i=document.querySelector(".poster img");i.previousElementSibling.remove();i.decoding="sync";i.src=f.u;c.add("kept");c.remove("wait")}}catch(e){}`;
const map = "https://www.google.com/maps/search/?api=1&query=1346+NW+4th+St%2C+Boca+Raton%2C+FL+33486";

const business = {
  "@type": ["HousePainter", "GeneralContractor"], "@id": site.url + "/#business", name: site.name, url: site.url + "/",
  image: site.url + "/assets/media/og.jpg", logo: site.url + "/assets/img/logo.png", telephone: "+1-561-710-0184", email: site.email,
  description: "Licensed and insured interior and exterior painting, remodeling, surface repair and preparation in Boca Raton, Florida.",
  address: { "@type": "PostalAddress", streetAddress: "1346 NW 4th St", addressLocality: "Boca Raton", addressRegion: "FL", postalCode: "33486", addressCountry: "US" },
  geo: { "@type": "GeoCoordinates", latitude: 26.3538989, longitude: -80.113636 }, hasMap: map,
  areaServed: { "@type": "City", name: "Boca Raton", containedInPlace: { "@type": "State", name: "Florida" } },
  founder: [{ "@type": "Person", name: "Jhon F. Cardona" }, { "@type": "Person", name: "Diana Cardona", url: "https://charismaids.com/about-me.html" }],
  contactPoint: [
    { "@type": "ContactPoint", telephone: "+1-561-710-0184", contactType: "customer service", availableLanguage: "English" },
    { "@type": "ContactPoint", telephone: "+1-631-903-5361", contactType: "customer service", availableLanguage: "Spanish" },
  ],
  openingHoursSpecification: [
    { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "17:00" },
    { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "08:00", closes: "15:00" },
  ],
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Painting and remodeling services", itemListElement: ["Interior painting", "Exterior painting", "Bathroom and kitchen remodeling", "Surface repair and preparation", "Custom designs"].map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n } })) },
};

function shell({ file, path, title, desc, body, graph = [], hero = false, preload = "" }) {
  const url = site.url + path;
  const ld = { "@context": "https://schema.org", "@graph": [business, { "@type": "WebSite", "@id": site.url + "/#website", url: site.url + "/", name: site.name, inLanguage: "en-US", publisher: { "@id": site.url + "/#business" } }, { "@type": "WebPage", "@id": url + "#page", url, name: title, description: desc, inLanguage: "en-US", isPartOf: { "@id": site.url + "/#website" }, about: { "@id": site.url + "/#business" } }, ...graph] };
  const html = `<!DOCTYPE html>
<!-- Generado desde src/pages.mjs con "npm run build" -->
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${amp(title)}</title>
<meta name="description" content="${amp(desc)}" />
<link rel="canonical" href="${url}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta name="theme-color" content="#2f5fb3" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${amp(site.name)}" />
<meta property="og:title" content="${amp(title)}" />
<meta property="og:description" content="${amp(desc)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${site.url}/assets/media/og.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="A wall freshly rolled in blue with the Charis logo revealed in crisp unpainted letters" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/assets/media/icon-48.png?v=2" sizes="48x48" type="image/png" />
<link rel="icon" href="/assets/media/icon-192.png?v=2" sizes="192x192" type="image/png" />
<link rel="apple-touch-icon" href="/assets/media/icon-180.png?v=2" />
<link rel="preload" href="/assets/fonts/gabarito.woff2" as="font" type="font/woff2" crossorigin />
<link rel="preload" href="/assets/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin />
<!--3d-->
${preload}<link rel="stylesheet" href="/css/styles.css" />
<script>document.documentElement.classList.add("js");${scene(body) ? `try{var w=document.documentElement.classList;if(!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches){if(${hero ? "!sessionStorage.charisIntro" : "false"})w.add("intro");else{w.add("wait");setTimeout(function(){w.remove("wait")},7000)}}}catch(e){}` : ""}</script>
<script type="module" src="/js/main.js"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
${scene(body) ? `<div class="loader" aria-hidden="true"><div><img src="/assets/media/logo.webp" width="720" height="381" alt="" /><i></i></div></div>` : ""}
<a class="skip" href="#main">Skip to content</a>
<header class="top" id="top">
  <a class="brand" href="/" aria-label="${amp(site.name)}, home"><img src="/assets/media/logo.webp" width="720" height="381" alt="${amp(site.name)}" /></a>
  <nav class="nav" aria-label="Main">
    <a href="/painting.html">Painting</a>
    <a href="/remodeling.html">Remodeling</a>
    <a href="/#work">Work</a>
    <a href="/#contact">Contact</a>
  </nav>
  <a class="btn btn-s call" href="tel:${site.tel}">${site.phone}</a>
  <button class="burger" aria-expanded="false" aria-controls="menu"><span class="vh">Menu</span><i></i><i></i></button>
</header>
<div class="menu" id="menu" inert>
  <nav aria-label="Mobile">
    <a href="/painting.html">Painting</a><a href="/remodeling.html">Remodeling</a><a href="/#work">Work</a><a href="/#contact">Contact</a>
  </nav>
  <p><a href="tel:${site.tel}">${site.phone}</a><br /><a href="tel:${site.telEs}" lang="es">En español: ${site.phoneEs}</a></p>
</div>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="wrap foot-in">
    <a class="foot-logo" href="/"><img src="/assets/media/logo.webp" width="720" height="381" alt="${amp(site.name)}" loading="lazy" /></a>
    <p><a href="/painting.html">House painting</a><br /><a href="/remodeling.html">Bathrooms &amp; remodeling</a><br /><a href="/#work">Our work</a></p>
    <p><a href="tel:${site.tel}">${site.phone}</a><br /><a href="tel:${site.telEs}" lang="es">Español ${site.phoneEs}</a><br /><a href="mailto:${site.email}">${site.email}</a></p>
    <p>1346 NW 4th St<br />Boca Raton, FL 33486<br />Mon to Fri 8 to 5, Sat 8 to 3</p>
  </div>
  <div class="wrap fine"><span>© ${new Date().getFullYear()} ${amp(site.name)}. Licensed and insured.</span><a href="https://charismaids.com/">Charis Maids, our cleaning company</a></div>
</footer>
</body>
</html>
`;
  return { file, path, html };
}

const contact = (h = "Tell us about the walls.") => `
<section class="contact" id="contact">
  <svg class="drip" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H1440V60C1420 60 1415 96 1396 96S1376 58 1350 58 1322 128 1298 128 1278 54 1240 52 1180 76 1158 76 1130 48 1080 48 1040 160 1012 160 992 50 950 48 880 70 850 70 820 44 770 44 730 112 704 112 684 46 640 46 560 66 530 66 500 42 450 42 415 142 388 142 368 48 320 48 250 78 226 78 200 46 150 46 110 104 86 104 66 52 40 52 14 70 0 70Z"/></svg>
  <div class="wrap contact-grid">
    <div class="contact-l">
      <h2 data-lines>${h}</h2>
      <p class="lead">Send the basics and we'll get back to you to talk it through. If it's easier, call. We answer in English and Spanish.</p>
      <dl class="facts">
        <div><dt>English</dt><dd><a href="tel:${site.tel}">${site.phone}</a></dd></div>
        <div lang="es"><dt>Español</dt><dd><a href="tel:${site.telEs}">${site.phoneEs}</a></dd></div>
        <div><dt>WhatsApp</dt><dd><a href="https://wa.me/15617100184" rel="noopener">Start a chat</a></dd></div>
        <div><dt>Email</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div>
        <div><dt>Office</dt><dd><a href="${amp(map)}" rel="noopener">1346 NW 4th St, Boca Raton, FL 33486</a></dd></div>
        <div><dt>Hours</dt><dd>Mon to Fri 8 to 5, Sat 8 to 3</dd></div>
        <div><dt>Owners</dt><dd>Jhon F. Cardona and Diana Cardona</dd></div>
      </dl>
    </div>
    <form class="card-form" id="estimate" action="${site.form}" method="POST">
      <div class="tape" aria-hidden="true"></div>
      <label>Name<input name="name" autocomplete="name" required /></label>
      <div class="two">
        <label>Phone<input name="phone" type="tel" autocomplete="tel" required /></label>
        <label>Email<input name="email" type="email" autocomplete="email" required /></label>
      </div>
      <label>What do you need?
        <select name="service" required>
          <option value="" disabled selected>Choose one</option>
          <option>Interior painting</option><option>Exterior painting</option><option>Remodeling &amp; renovation</option><option>Surface repair &amp; preparation</option><option>Custom design</option>
        </select></label>
      <label>About the job<textarea name="message" rows="4" placeholder="Rooms, colors, dates, anything that helps"></textarea></label>
      <input class="hp" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" />
      <button class="btn" type="submit">Send request</button>
      <p class="status" role="status"></p>
    </form>
  </div>
</section>`;

const chips = [
  ["Interior & exterior painting", "Ceilings, trim, doors, stucco. We mask first, roll second, and use paint that is made to last.", "exterior", "Two Charis painters on ladders repainting a white exterior wall", "#2f5fb3", "/painting.html"],
  ["Remodeling & renovation", "Kitchens, bathrooms, whole homes. From open studs to the last fixture.", "vanity", "Remodeled bathroom with navy vanity, marble floor and glass shower", "#22314f", "/remodeling.html"],
  ["Surface repair & preparation", "Patching, sanding and priming until the wall is ready. The finish depends on it.", "sanding", "Charis crew machine-sanding a ceiling from a rolling scaffold", "#b8432d", "/painting.html#prep"],
  ["Custom designs", "Color, tile and built-ins planned around your style, your needs and your budget.", "pinkbath", "Rose-colored bathroom with zellige tile and a capiz chandelier", "#8c3f5c", "/remodeling.html#bathrooms"],
  ["Clean, professional sites", "Floors covered, edges masked, rooms left tidy. You live there, and we work like we know it.", "masked", "Hallway fully masked with blue tape, plastic and drop cloths", "#4d6e4f", "/#contact"],
];
const steps = [
  ["Open it up", "If there is a problem behind the wall, this is when we deal with it.", "framing", "Bathroom wall opened to the studs with plumbing exposed"],
  ["Cover everything", "Paper, plastic, cloth and tape before a single can is opened.", "scaffold", "Scaffolding in a masked room"],
  ["Patch and sand", "Board, compound, sanding. Then again, until the light runs flat across it.", "drywall", "Vaulted room with freshly taped drywall seams"],
  ["Prime and paint", "Rolled by hand, cut by hand, from the ceiling down.", "ceiling", "Painter on a scaffold rolling a coffered ceiling"],
  ["Peel the tape", "Our favorite part. Yours too, probably.", "living", "Finished open living room with marble island and textured walls"],
];
const isBuild = new Set(["zellige", "marble", "bath-double", "shower", "tub", "stairs-done", "niche", "waterproof", "stairs-raw", "builtins"]);
const gallery = [
  ["zellige", "Freestanding tub against zellige tile"], ["marble", "Marble-look floor and a lit ceiling tray", 640, 853], ["exterior", "Painters on an exterior wall"], ["bath-double", "Double vanity with lit mirrors"],
  ["builtins", "White built-in cabinetry around a shuttered window", 640, 480], ["shower", "Marble shower with glass panel"], ["greatroom", "Great room with tray ceiling during painting", 640, 480], ["tub", "White tub against warm stone tile"],
  ["stairs-done", "Refinished oak stair treads", 640, 480], ["bedroom", "Bedroom painted in soft gray"], ["shiplap", "Shiplap walls being prepped"], ["niche", "Brass-framed shower niche in marble tile"],
  ["doors", "Double entry doors painted white"], ["patio", "Covered patio ceiling being painted"], ["waterproof", "Shower walls waterproofed before tile"], ["stairs-raw", "Staircase stripped to bare wood"],
];
const compare = (n, w, h, before, after, label) => `
<div class="cmp" data-cmp style="aspect-ratio:${w}/${h}">
  <img src="/assets/media/ba${n}b.webp" width="${w}" height="${h}" alt="Before: ${before}" loading="lazy" />
  <div class="cmp-a"><img src="/assets/media/ba${n}a.webp" width="${w}" height="${h}" alt="After: ${after}" loading="lazy" /></div>
  <div class="cmp-h" aria-hidden="true"><b></b><i></i></div>
  <input type="range" min="0" max="100" value="50" aria-label="${label}" />
</div>`;
const cmp1 = () => compare(1, 1024, 680, "a white primary bathroom with marble counters and a freestanding tub", "the same bathroom painted soft green, cabinets included", "Reveal the painted bathroom");
const cmp2 = () => compare(2, 925, 624, "a weathered window with paint splatter on the panes", "the same window with a clean, freshly painted frame", "Reveal the repainted window");

// Pared de azulejo: fotos y piezas esmaltadas en la misma cuadrícula
const mosaic = ({ id, h, ps, link, photos }) => `
<section class="mos" id="${id}">
  <div class="mos-g">
    <div class="mos-h"><h2 data-lines>${h}</h2></div>
    <div class="mos-t">${ps.map((p) => `<p>${p}</p>`).join("")}${link}</div>
    ${photos.map(([n, a, w = 640, hh = 853], i) => `<figure class="tl m${i + 1}">${pic(n, a, { w, h: hh, sizes: "(max-width:1000px) 96vw, 30vw" })}</figure>`).join("\n    ")}
    ${"abcdefgh".split("").map((c) => `<i class="tl gz ${c}"></i>`).join("")}
  </div>
</section>`;
// Cómo avanza un trabajo: fotos pegadas en zigzag
const process = (h, list) => `
<section class="pile"><div class="wrap">
  <h2 data-lines>${h}</h2>
  <ol>${list.map(([t, d, img, alt, w = 640, hh = 853]) => `<li><figure class="drop">${pic(img, alt, { sizes: "(max-width:920px) 92vw, 34vw", w, h: hh })}</figure><div><h3>${t}</h3><p>${d}</p></div></li>`).join("\n  ")}</ol>
</div></section>`;

const home = shell({
  file: "index.html", path: "/", hero: true,
  title: "House Painting & Remodeling in Boca Raton, FL | Charis",
  desc: "Interior and exterior painting, bathroom and kitchen remodeling and surface repair in Boca Raton, FL. Licensed, insured, owner-run. Call (561) 710-0184.",
  preload: `<link rel="preload" as="image" href="/assets/media/logo-mask.webp" crossorigin />\n`,
  body: `
<section class="hero" id="hero" data-hero="home">
  <picture class="poster"><source media="(max-width: 699px)" srcset="/assets/media/wall-end-m.webp" /><img src="/assets/media/wall-end.webp" alt="" width="1600" height="1000" /></picture>
  <script>${kept}</script>
  <canvas id="wall" aria-hidden="true"></canvas>
  <div class="hero-copy">
    <h1>Painting and remodeling in Boca&nbsp;Raton, crisp to the tape&nbsp;line.</h1>
    <div class="hero-side">
      <p>We roll the wall above and set the tile below. One licensed, insured team for both.</p>
      <div class="hero-cta"><a class="btn btn-y" href="#contact">Get an estimate</a><a class="link" href="tel:${site.tel}">Call ${site.phone}</a></div>
    </div>
  </div>
  <button class="skip-intro" type="button">Skip intro</button>
</section>

<section class="say">
  <div class="wrap">
    <p class="say-t">A good paint job is mostly the part you never see. The patching, the sanding, the masking, the second look. <mark>We do that part like it shows.</mark> Because it does.</p>
    <figure class="taped drop t1">${pic("sanding", "Two Charis painters sanding a ceiling on a yellow scaffold", { w: 640, h: 480, sizes: "(max-width:920px) 60vw, 30vw" })}</figure>
    <figure class="taped drop t2">${pic("tray", "Paint tray, roller and brush laid out on a drop cloth", { sizes: "(max-width:920px) 44vw, 22vw" })}</figure>
    <figure class="taped drop t3">${pic("masked", "Hallway masked with blue tape before painting", { sizes: "(max-width:920px) 40vw, 18vw" })}</figure>
  </div>
</section>
${mosaic({ id: "remodeling", h: "We take the wall down, too.", ps: ["Bathrooms, kitchens, stairs, built-ins. We open the wall, fix what's behind it, waterproof, set the tile and hang the mirror. Then our own painters finish it."], link: '<a class="btn btn-y" href="/remodeling.html">See our remodeling</a>', photos: [["pinkbath", "Rose bathroom with zellige tile and a capiz chandelier"], ["zellige", "Freestanding tub against handmade zellige tile"], ["marble", "Room with polished marble-look floor and lit tray ceiling"], ["niche", "Brass-framed shower niche in marble tile"], ["vanity", "Bathroom with navy vanity, marble floor and glass shower"], ["stairs-done", "Refinished oak stair treads in sunlight", 640, 480]] })}

<section class="fan" id="services" data-fan>
  <div class="wrap fan-in">
    <div class="fan-text">
      <h2 data-lines>What we do</h2>
      ${chips.map(([t, d, , , c, href], i) => `<details name="svc"${i ? "" : " open"} style="--c:${c}"><summary><h3>${amp(t)}</h3></summary><p>${d}</p><a class="link" href="${href}">${href.includes("contact") ? "Ask for an estimate" : "See how we do it"}</a></details>`).join("\n      ")}
    </div>
    <div class="fan-deck" aria-hidden="true">
      ${chips.map(([t, , img, , c]) => `<div class="chip" style="--c:${c}">${pic(img, "", { sizes: "(max-width:860px) 60vw, 26vw" })}<p>${amp(t)}</p></div>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="ba">
  <div class="wrap">
    <div class="ba-head"><h2 data-lines>Same room.<br />One color later.</h2><p>Drag the roller across. White walls and cabinets went to a soft green, and the marble finally had something to talk to.</p></div>
    ${cmp1()}
    <div class="ba-second">
      <p>And outside: an old window frame, scraped back, primed and painted on a cedar-shingle house.</p>
      ${cmp2()}
    </div>
  </div>
</section>
${process("How a job goes", steps)}

<section class="film">
  <div class="wrap film-grid">
    <div class="film-v drop"><video src="/assets/media/walk-gold.mp4" poster="/assets/media/walk-gold.jpg" muted loop playsinline preload="none" width="720" height="1280" aria-label="Walk through a finished interior with hand-painted gold trim"></video></div>
    <div class="film-t">
      <h2 data-lines>Walk through one we finished.</h2>
      <p>Gold on the baseboards, the chair rail and the mirror frames, and it had to agree with the wallpaper. Long lines like these leave a painter nowhere to hide.</p>
    </div>
    <div class="film-v small drop"><video src="/assets/media/walk-raw.mp4" poster="/assets/media/walk-raw.jpg" muted loop playsinline preload="none" width="720" height="1280" aria-label="Walk through a house in primer, before paint"></video><p>Where they start: a whole house in primer.</p></div>
  </div>
</section>

<section class="work" id="work">
  <div class="wrap work-h"><h2 data-lines>All ours. No stock photos.</h2>
    <div class="pick" role="group" aria-label="Filter photos"><button type="button" aria-pressed="true" data-show="all">Everything</button><button type="button" aria-pressed="false" data-show="paint">Painting</button><button type="button" aria-pressed="false" data-show="build">Remodeling</button></div></div>
  <div class="wall-g">
    ${gallery.map(([n, a, w = 640, h = 853]) => `<button type="button" data-kind="${isBuild.has(n) ? "build" : "paint"}" data-full="/assets/media/${n}-1200.webp">${pic(n, a, { w, h, sizes: "(max-width:920px) 48vw, 24vw" })}</button>`).join("\n    ")}
  </div>
  <dialog class="lb"><img alt="" /><button type="button" class="lb-x" aria-label="Close">Close</button><button type="button" class="lb-p" aria-label="Previous photo">←</button><button type="button" class="lb-n" aria-label="Next photo">→</button></dialog>
</section>

<section class="sister">
  <div class="wrap"><p>When the paint is dry, <a href="https://charismaids.com/">Charis Maids</a> can do the post-construction clean. Same family, same standards.</p></div>
</section>
${contact()}`,
});

const faqLd = (qs, url) => ({ "@type": "FAQPage", "@id": url + "#faq", mainEntity: qs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) });
const crumbs = (name, url) => ({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: site.url + "/" }, { "@type": "ListItem", position: 2, name, item: url }] });
const service = (name, type, desc, url) => ({ "@type": "Service", name, serviceType: type, description: desc, url, provider: { "@id": site.url + "/#business" }, areaServed: { "@type": "City", name: "Boca Raton" } });
const faqHtml = (qs) => `<section class="faq"><div class="wrap faq-grid"><h2 data-lines>Asked often</h2><div>${qs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></div></section>`;

const paintFaq = [
  ["Do you paint both interiors and exteriors?", "Yes. We paint interiors, exteriors, ceilings, trim, doors and cabinets in Boca Raton homes and businesses."],
  ["Are you licensed and insured?", "Yes, Charis Painting &amp; Remodeling is licensed and insured."],
  ["Do you repair the walls before painting?", "Yes. Surface repair and preparation is one of our core services: patching, sanding and priming happen before any finish coat."],
  ["Can I speak with someone in Spanish?", `Yes. Call <a href="tel:${site.telEs}">${site.phoneEs}</a> for Spanish or <a href="tel:${site.tel}">${site.phone}</a> for English.`],
];
const remodelFaq = [
  ["What do you remodel?", "Bathrooms, kitchens and full-home renovations, plus stairs, floors, built-ins and the drywall work that goes with them."],
  ["Can the same team paint after the remodel?", "Yes. Painting and remodeling are both ours, so the people who close the wall also finish it."],
  ["Do you help choose tile and color?", "Yes. Our custom design service plans color, tile and built-ins around your style, needs and budget."],
  ["Who cleans up after construction?", `Our sister company, <a href="https://charismaids.com/">Charis Maids</a>, offers post-construction cleaning.`],
];

const sub = ({ h1, lead, img, alt, w, h, mode }) => `
<section class="sub-hero ${mode}" data-hero="${mode}"><canvas aria-hidden="true"></canvas><div class="wrap sub-grid"><div><h1 data-lines>${h1}</h1><p class="lead">${lead}</p><div class="hero-cta"><a class="btn btn-y" href="#contact">Get an estimate</a><a class="link" href="tel:${site.tel}">Call ${site.phone}</a></div></div><figure class="taped drop">${pic(img, alt, { eager: true, w, h, sizes: "(max-width:920px) 86vw, 42vw" })}</figure></div></section>`;
const row = (id, h, ps, imgs, flip) => `<section class="row${flip ? " flip" : ""}"${id ? ` id="${id}"` : ""}><div class="wrap row-grid"><div class="row-t"><h2 data-lines>${h}</h2>${ps.map((p) => `<p>${p}</p>`).join("")}</div><div class="row-i n${imgs.length}">${imgs.map(([n, a, iw, ih]) => `<figure class="drop">${pic(n, a, { w: iw, h: ih, sizes: "(max-width:920px) 92vw, 32vw" })}</figure>`).join("")}</div></div></section>`;

const pUrl = site.url + "/painting.html", rUrl = site.url + "/remodeling.html";
const painting = shell({
  file: "painting.html", path: "/painting.html",
  title: "Interior & Exterior House Painters in Boca Raton, FL | Charis",
  desc: "Licensed, insured house painters in Boca Raton: walls, ceilings, trim, cabinets and exteriors, with full surface repair and prep. Call (561) 710-0184.",
  graph: [service("Interior and exterior painting", "House painting", "Interior and exterior painting with surface repair and preparation in Boca Raton, FL.", pUrl), faqLd(paintFaq, pUrl), crumbs("Painting", pUrl)],
  body: sub({ mode: "paint", h1: "House painters in Boca Raton who sweat the edges.", lead: "Interiors, exteriors, ceilings, trim and cabinets, with the prep work done before the color goes on.", img: "ceiling", alt: "Charis painter on a scaffold rolling a tall coffered ceiling", w: 640, h: 480 })
    + row("interior", "Inside", ["Tall ceilings, long walls, doors, crown and baseboard. We cover the floors and furniture, mask the lines, and work from the top down so nothing gets painted twice.", "Cabinets and built-ins count too. The green bathroom on our <a href=\"/#work\">home page</a> had its vanity painted to match the walls."], [["bedroom", "Bedroom with walls painted soft gray", 640, 853], ["builtins", "Built-in cabinets painted white", 640, 480]])
    + `<section class="ba tight"><div class="wrap"><div class="ba-head"><h2 data-lines>Drag it. Same bathroom.</h2><p>Walls, ceiling and cabinets, from white to a soft green. The marble stayed exactly where it was.</p></div>${cmp1()}</div></section>`
    + row("exterior", "Outside", ["Salt air, sun and rain are hard on a Boca Raton exterior. We scrape and repair what has failed, prime it, then paint walls, eaves, patio ceilings and window frames.", "Good exterior paint is protection first and color second. We treat it in that order."], [["exterior", "Painters on ladders repainting an exterior wall", 640, 853], ["patio", "Covered patio by a pool being painted", 640, 853]], true)
    + `<section class="ba tight end"><div class="wrap ba-second"><p>This window had paint spatter on the glass and a tired frame. Scraped back, primed and painted, it looks like it belongs to the house again.</p>${cmp2()}</div></section>`
    + `<div id="prep">${process("Before the paint", [["Cover", "Floors, furniture and doorways go under plastic, paper and cloth.", "hall", "Hallway sealed with plastic sheeting around a ladder"], ["Repair", "Holes get patched and seams get taped. We do our own drywall, so there's no waiting on someone else to fix the wall.", "drywall", "Drywall seams taped and ready to sand"], ["Sand", "Old edges, flat. Compound, flat. Machine-sanded, with the dust pulled out as we go.", "sanding", "Crew sanding a ceiling with dust extraction", 640, 480], ["Prime", "Then the first coat goes on, and the slow part starts paying off.", "scaffold", "Scaffolding in a masked and primed room"]])}</div>`
    + faqHtml(paintFaq) + contact("What are we painting?"),
});
const remodeling = shell({
  file: "remodeling.html", path: "/remodeling.html",
  title: "Bathroom & Kitchen Remodeling in Boca Raton, FL | Charis",
  desc: "Bathroom, kitchen and whole-home remodeling in Boca Raton, FL by a licensed, insured, owner-run team. See real projects and call (561) 710-0184.",
  graph: [service("Bathroom and home remodeling", "Remodeling", "Bathroom, kitchen and full-home remodeling in Boca Raton, FL.", rUrl), faqLd(remodelFaq, rUrl), crumbs("Remodeling", rUrl)],
  body: sub({ mode: "tile", h1: "Remodeling in Boca Raton, from open studs to brass fixtures.", lead: "Bathrooms, kitchens and full homes. One team takes the wall down, and the same team hangs the mirror.", img: "zellige", alt: "Remodeled bathroom with a freestanding tub against handmade zellige tile" })
    + mosaic({ id: "bathrooms", h: "Bathrooms, set one tile at a time.", ps: ["Handmade tile, marble showers, lit mirrors, freestanding tubs. We waterproof behind all of it, because the part you can't see is the part that leaks."], link: '<a class="btn btn-y" href="#contact">Plan yours with us</a>', photos: [["bath-double", "Double vanity with backlit mirrors"], ["pinkbath", "Rose bathroom with shell chandelier"], ["shower", "Marble shower with glass panel"], ["niche", "Brass-framed shower niche in marble tile"], ["tub", "White tub against warm stone tile"], ["vanity", "Navy vanity with brass handles and a lit mirror"]] })
    + row("homes", "Kitchens and whole homes", ["Islands, built-ins, ceilings with hidden light, new layouts. Bigger jobs run room by room so the house stays as livable as it can.", "Because painting is our other trade, the finish is planned from day one."], [["marble", "Room with marble floor and illuminated tray ceiling", 640, 853], ["living", "Open living room with marble island", 640, 960]], true)
    + process("Behind a new bathroom", [["Open the wall", "Down to the studs, so plumbing and wiring get fixed while we can see them.", "framing", "Bathroom wall opened to the studs with plumbing exposed"], ["Keep water out", "Every shower wall gets a waterproof membrane before the first tile.", "waterproof", "Shower walls coated in red waterproofing membrane"], ["Close it up", "New board, taped and sanded, ready for tile or paint.", "drywall", "Room with freshly taped drywall seams"], ["Set and finish", "Tile, glass, fixtures, mirror. Then paint, by the same company.", "vanity", "Finished bathroom with navy vanity and glass shower"]])
    + row("floors", "Stairs and floors", ["Worn treads stripped to bare wood and brought back. Oak floors sanded and finished. New steps built where the old ones didn't make sense."], [["stairs-raw", "Staircase stripped to bare wood", 640, 853], ["stairs-done", "Refinished oak steps in sunlight", 640, 480], ["floor", "Craftsman sanding a hardwood floor", 640, 853]])
    + faqHtml(remodelFaq) + contact("What are we rebuilding?"),
});

export const pages = [home, painting, remodeling];
