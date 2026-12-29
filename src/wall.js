// Escena 3D: arriba un rodillo pinta la pared y al despegar la cinta queda el logo;
// abajo se coloca una pared de azulejo. Pintura y remodelación en el mismo plano.
// Al terminar se deja de dibujar: la escena queda fija y no gasta GPU.
// mode: "home" (logo + azulejo), "paint" (solo rodillo), "tile" (solo azulejo)
import {
  AmbientLight, BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color,
  CylinderGeometry, DoubleSide, Group, HalfFloatType, HemisphereLight, InstancedMesh, LinearFilter, Mesh,
  MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, OrthographicCamera, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SpotLight, SRGBColorSpace,
  TextureLoader, TorusGeometry, TubeGeometry, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import gsap from "gsap";

const W = 44, H = 15, FLOOR = -7, CY = FLOOR + H / 2, ROLL = 2.5, R = 0.42;
const FOV = 32;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
`;

/* ---------- El logo real, recortado en cinta ----------
   logo-mask.webp: R y G = distancia al borde (0.5 = borde; dos grupos para que las piezas no se pisen), B = tono.
   Al guardar distancia y no silueta, el borde sale nítido a cualquier tamaño */
const MW = 2096, MH = 1132, PAD = 24;
const PIECES = [ // [canal, x0, y0, x1, y1]
  [0, 2, 304, 868, 1084], [1, 744, 0, 1818, 530], [0, 892, 588, 1200, 889], [0, 1232, 583, 1488, 881],
  [0, 1518, 491, 1624, 881], [0, 1661, 582, 1936, 888], [1, 1856, 436, 2046, 687], [1, 738, 925, 1928, 1035],
].map(([ch, a, b, c, d]) => ({ ch, x: a + PAD - 5, y: b + PAD - 5, w: c - a + 10, h: d - b + 10 }));
function buildWord(tex, w) { const k = w / MW; return { tex, letters: PIECES, w, h: MH * k, k, cw: MW, ch: MH }; }

/* ---------- Luz de ventana con hojas de palma ---------- */
function gobo() {
  const N = 256, a = document.createElement("canvas"), b = document.createElement("canvas"); a.width = a.height = b.width = b.height = N;
  const g = a.getContext("2d"); g.fillStyle = "#6d747e"; g.fillRect(0, 0, N, N); g.scale(N / 1024, N / 1024);
  g.save(); g.translate(500, 500); g.transform(1, 0.16, -0.22, 1, 0, 0); g.fillStyle = "#fffaf0";
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(-330 + i * 225, -330 + j * 215, 205, 195);
  g.restore();
  const frond = (x, y, rot, len) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = "rgba(112,120,132,.9)"; g.lineCap = "round"; g.lineWidth = 9; 
    for (let i = 0; i < 26; i++) {
      const t = i / 26, px = t * len, py = t * t * len * 0.35, l = Math.sin(Math.PI * (0.15 + t * 0.8)) * len * 0.42;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + l * 0.4, py + s * l * 0.55, px + l * 0.75, py + s * l * 0.8 + l * 0.25); g.stroke(); }
    }
    g.restore();
  };
  frond(930, 180, 2.7, 560); frond(990, 420, 3.05, 500); frond(860, 80, 2.2, 520);
  const h = b.getContext("2d"); h.filter = "blur(2.4px)"; h.drawImage(a, 0, 0); // un solo desenfoque
  const t = new CanvasTexture(b); t.colorSpace = SRGBColorSpace; return t;
}

const curlGLSL = /* glsl */ `
uniform float uPeel; uniform vec2 uDir; uniform vec2 uRange; varying float vCurl;
vec3 curl(vec3 p, out float ang){
  float R=.34; float s=dot(p.xy,uDir);
  float f=mix(uRange.x-.02,uRange.y+R*3.6,uPeel);
  float d=max(f-s,0.); ang=min(d/R,3.14159);
  float s2=d<=0.?s:(d<3.14159*R?f-R*sin(ang):f+(d-3.14159*R));
  float z=d<=0.?0.:(d<3.14159*R?R*(1.-cos(ang)):2.*R+(d-3.14159*R)*.12);
  p.xy+=uDir*(s2-s); p.z+=z; return p;
}`;

// Estudio mínimo para los reflejos: tres paneles de luz. Mucho más rápido que un cuarto completo.
function studio() {
  const s = new Scene(); s.background = new Color(0.42, 0.44, 0.47);
  for (const [x, y, z, w, h, v] of [[0, 9, 2, 12, 8, 9], [-10, 2, 4, 5, 9, 5], [9, 3, 6, 4, 7, 7], [0, -8, 0, 16, 16, 0.25]]) {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(v, v, v * 0.97), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  return s;
}

export const loadLogo = () => new TextureLoader().loadAsync("/assets/media/logo-mask.webp");

export function createWall(canvas, { color = "#2f5fb3", logo, mode = "home", line = 0.62, onStill } = {}) {
  const home = mode === "home"; if (logo) logo.anisotropy = 8;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.background = new Color("#c9ccca");
  const cam = new PerspectiveCamera(FOV, 1, 0.1, 120);
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio()).texture;
  scene.environmentIntensity = 0.3;

  scene.add(new HemisphereLight("#f4f8ff", "#c8bda9", 0.55), new AmbientLight("#ffffff", 0.12));
  const sun = new SpotLight("#fff6ea", 1560, 0, 0.56, 0.6, 2);
  sun.position.set(11, 11, 17); sun.target.position.set(0.5, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5; sun.shadow.camera.near = 6; sun.shadow.camera.far = 50;
  sun.map = gobo();
  scene.add(sun, sun.target);

  /* ---------- Lienzo de pintura (GPU) ---------- */
  const small = Math.min(innerWidth, innerHeight) < 600;
  const rt = new WebGLRenderTarget(small ? 2048 : 3072, small ? 698 : 1047, {
    type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
  });
  const paintCam = new OrthographicCamera(-W / 2, W / 2, CY + H / 2, CY - H / 2, -1, 1);
  const paintScene = new Scene();
  const paintColor = new Color(color);
  const brush = new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uColor: { value: paintColor }, uHalf: { value: new Vector2() }, uDirY: { value: new Vector2(0, 1) }, uLoad: { value: 1 }, uSeed: { value: 0 } },
    vertexShader: `varying vec2 vL; varying vec2 vW; uniform vec2 uHalf;
      void main(){ vL=position.xy*2.*uHalf; vec4 w=modelMatrix*vec4(position.xy*2.*uHalf,0.,1.); vW=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `varying vec2 vL; varying vec2 vW; uniform vec3 uColor; uniform vec2 uHalf,uDirY; uniform float uLoad,uSeed;
      void main(){
        vec2 ax=vec2(uDirY.y,-uDirY.x); vec2 q=vec2(dot(vW,ax),dot(vW,uDirY));
        float e=uHalf.x-abs(vL.x);
        float rag=vn(vec2(q.x*9.+uSeed,q.y*1.4))*.11+vn(q*vec2(26.,5.))*.05;
        float a=smoothstep(rag,rag+.045,e);
        float dry=vn(vec2(q.x*13.,q.y*1.1)+uSeed)*.6+vn(q*vec2(34.,9.))*.4;
        a*=smoothstep(1.02-uLoad,1.2-uLoad,dry+.14);
        float v=.965+.07*vn(vec2(q.x*7.+uSeed,q.y*.5));
        gl_FragColor=vec4(uColor*v,a);
      }`,
  });
  const stampMesh = new Mesh(new PlaneGeometry(1, 1), brush);
  stampMesh.frustumCulled = false; paintScene.add(stampMesh);
  const clearPaint = () => {
    const c = new Color(); renderer.getClearColor(c); const a = renderer.getClearAlpha();
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.setRenderTarget(null); renderer.setClearColor(c, a);
  };

  /* ---------- Pared ---------- */
  const U = {
    tPaint: { value: rt.texture }, tWord: { value: null }, uWord: { value: new Vector4(0, 0, 1, 1) },
    uSize: { value: new Vector2(W, H) }, uWet: { value: 1 }, uTaped: { value: 1 },
  };
  const wallMat = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 });
  wallMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWu;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWu=uv;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec2 vWu; uniform sampler2D tPaint,tWord; uniform vec4 uWord; uniform vec2 uSize; uniform float uWet;` + NOISE + `
        float wordAt(vec2 uv){ vec2 p=(uv-.5)*uSize; vec2 w=(p-uWord.xy)/uWord.zw+.5;
          if(w.x<0.||w.x>1.||w.y<0.||w.y>1.) return 0.; vec4 t=texture2D(tWord,w); return uWord.x>90.?0.:max(t.r,t.g); }
        float gE=.02; // medio píxel de pantalla, en unidades de distancia
        float inside(vec2 uv,float e){ return smoothstep(.5-e,.5+e,wordAt(uv)); }
        float covAt(vec2 uv){ return texture2D(tPaint,uv).a*(1.-inside(uv,max(gE,.17))); } // labio redondeado de la pintura
        float hgt(vec2 uv){ vec2 p=uv*uSize; float a=covAt(uv);
          float plaster=fbm(p*vec2(.9,1.6))*.04+vn(p*vec2(3.,11.))*.007+vn(p*38.)*.0022;
          float nap=(vn(p*19.)*.6+vn(p*37.)*.4)*.0048;
          return mix(plaster,plaster*.4+nap+.035,a); }`)
      .replace("#include <map_fragment>", `
        { vec2 sw=fwidth(vWu)*uSize/uWord.zw*vec2(2096.,1132.)/24.; gE=clamp(max(sw.x,sw.y)*.75,.006,.3); }
        vec4 pt=texture2D(tPaint,vWu); float cov=pt.a*(1.-inside(vWu,gE)); vec2 wp=vWu*uSize;
        float cloud=fbm(wp*.55+3.); float trowel=vn(wp*vec2(1.3,5.)+9.);
        vec3 raw=mix(vec3(.70,.71,.70),vec3(.84,.845,.835),cloud)*(.965+.05*trowel);
        { vec2 lw=((vWu-.5)*uSize-uWord.xy)/uWord.zw+.5; float in_=inside(vWu,gE)*pt.a;
          raw=mix(raw,vec3(.93,.935,.92)*texture2D(tWord,clamp(lw,0.,1.)).b,smoothstep(.3,.7,in_)); }
        raw*=1.-.05*smoothstep(.75,.9,vn(wp*vec2(14.,9.)));
        diffuseColor.rgb=mix(raw,pt.rgb/max(pt.a,.001),smoothstep(.15,.75,cov));`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor=mix(.93,mix(.55,.27,uWet),cov);`)
      .replace("#include <normal_fragment_maps>", `
        { vec2 e=vec2(.012)/uSize; float h0=hgt(vWu);
          vec3 nt=normalize(vec3(-(hgt(vWu+vec2(e.x,0.))-h0)/.012,-(hgt(vWu+vec2(0.,e.y))-h0)/.012,1.));
          normal=normalize((viewMatrix*vec4(nt,0.)).xyz); }`);
  };
  const wall = new Mesh(new PlaneGeometry(W, H), wallMat);
  wall.position.y = CY; wall.receiveShadow = true; scene.add(wall);

  /* ---------- Habitación ---------- */
  const std = (c, r = 0.6, m = 0) => new MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const add = (geo, mat, p, parent = scene, rot) => {
    const m = new Mesh(geo, mat); m.position.set(...p); if (rot) m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  /* ---------- Azulejo ---------- */
  const TW = 0.96, dummy = new Object3D(); let tiles = null, spec = [], tileV = 0;
  const tileMat = new MeshStandardMaterial({ color: "#ffffff", roughness: home ? 0.22 : 0.34, envMapIntensity: home ? 1.3 : 0.75 });
  tileMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWu;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWu=(instanceMatrix*vec4(position,1.)).xy;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vWu;" + NOISE)
      .replace("#include <map_fragment>", "diffuseColor.rgb*=.9+.2*fbm(vWu*1.7);")
      .replace("#include <normal_fragment_maps>", "{vec2 p=vWu*2.3;float n0=fbm(p);normal=normalize(normal-vec3(fbm(p+vec2(.12,0.))-n0,fbm(p+vec2(0.,.12))-n0,0.)*.55);}");
  };
  const grout = new Mesh(new PlaneGeometry(1, 1), std("#2c3a58", 0.9)); grout.receiveShadow = true; grout.visible = false; scene.add(grout);
  const edge = new Mesh(new BoxGeometry(1, 0.075, 0.2), std("#f0b92a", 0.3, 0.35)); edge.castShadow = edge.receiveShadow = true; edge.visible = false; scene.add(edge);
  function buildTiles() {
    if (mode === "paint") return;
    if (tiles) { scene.remove(tiles); tiles.dispose(); }
    const ts = view.vw < 8 ? 0.86 : TW + 0.04, hw = view.vw / 2 + ts, y0 = home ? view.vh / 2 - view.vh * line : view.vh / 2 + ts * 0.3, yb = -view.vh / 2 - ts * 0.6;
    const cols = Math.ceil((hw * 2) / ts), rows = Math.ceil((y0 - yb) / ts), rnd = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
    tiles = new InstancedMesh(new RoundedBoxGeometry(ts * 0.95, ts * 0.95, 0.13, 2, 0.035), tileMat, cols * rows); tiles.castShadow = tiles.receiveShadow = true; tiles.frustumCulled = false; scene.add(tiles);
    spec = []; const c = new Color();
    for (let i = 0; i < cols * rows; i++) {
      const cx = i % cols, cy = Math.floor(i / cols), a = rnd(i + 1), b = rnd(i + 57), d = rnd(i + 131);
      spec.push({ x: -((cols - 1) / 2) * ts + cx * ts, y: y0 - ts * (cy + 0.5) - 0.04, a, b, d, at: (cx / cols) * 0.5 + (cy / rows) * 0.12 + a * 0.1 });
      tiles.setColorAt(i, c.set(a > 0.8 ? "#2b4a86" : a > 0.45 ? "#24365c" : "#1f2e4d"));
    }
    grout.scale.set(hw * 2 + 2, y0 - yb + 2, 1); grout.position.set(0, y0 - (y0 - yb + 2) / 2, 0.035);
    edge.userData.w = hw * 2 + 1; edge.position.set(0, y0 + 0.02, 0.07);
    placeTiles(tileV);
  }
  function placeTiles(v) {
    tileV = v; if (!tiles) return;
    spec.forEach((q, i) => {
      const t = clamp((v - q.at) / 0.28), e = 1 - Math.pow(1 - t, 3), k = 1 - e;
      dummy.position.set(q.x + (q.a - 0.5) * 3 * k, q.y - 3.4 * k, 0.085 + 6.5 * k);
      dummy.rotation.set((q.b - 0.5) * 0.035 + (q.a - 0.3) * 3.4 * k, (q.d - 0.5) * 0.035 + (q.b - 0.5) * 4 * k, (q.d - 0.5) * 2.4 * k);
      dummy.scale.setScalar(t > 0 ? 1 : 0.0001); dummy.updateMatrix(); tiles.setMatrixAt(i, dummy.matrix);
    });
    tiles.instanceMatrix.needsUpdate = true; tiles.visible = v > 0 || mode === "tile";
    const g = home ? smooth(0, 0.35, v) : 1; grout.visible = edge.visible = g > 0; edge.visible = home && g > 0;
    edge.scale.x = edge.userData.w * g; edge.position.x = (-edge.userData.w * (1 - g)) / 2; if (home) grout.position.x = edge.position.x * 2 + (g < 1 ? 0 : 0);
  }

  /* ---------- Rodillo ---------- */
  const roller = new Group(); scene.add(roller);
  const napMat = std(color, 0.55);
  napMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWu;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWu=uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vWu;" + NOISE)
      .replace("#include <normal_fragment_maps>", `{vec2 p=vWu*vec2(46.,44.);float n0=vn(p)+vn(p*2.3)*.5;
        vec3 g=vec3(vn(p+vec2(.3,0.))+vn(p*2.3+vec2(.7,0.))*.5-n0,vn(p+vec2(0.,.3))+vn(p*2.3+vec2(0.,.7))*.5-n0,0.);normal=normalize(normal-g*.75);}`);
  };
  const spin = new Group(); spin.rotation.z = Math.PI / 2; roller.add(spin);
  const nap = new Mesh(new CylinderGeometry(R, R, ROLL, 56, 1), napMat); nap.castShadow = true; spin.add(nap);
  for (const s of [-1, 1]) {
    add(new TorusGeometry(R - 0.05, 0.05, 12, 48), napMat, [0, s * ROLL / 2, 0], spin, [Math.PI / 2, 0, 0]);
    add(new CylinderGeometry(R * 0.55, R * 0.55, 0.06, 32), std("#26314a", 0.4), [0, s * (ROLL / 2 + 0.03), 0], spin);
  }
  const chrome = std("#dfe4ea", 0.18, 1);
  const hx = ROLL / 2;
  const path = new CatmullRomCurve3([
    [hx - 0.1, 0, 0], [hx + 0.2, 0, 0], [hx + 0.34, -0.12, 0.03], [hx + 0.34, -0.7, 0.2], [hx + 0.2, -0.92, 0.28],
    [0.3, -1.12, 0.42], [0.04, -1.24, 0.47], [0, -1.5, 0.55], [0, -2.1, 0.75],
  ].map((p) => new Vector3(...p)), false, "catmullrom", 0.35);
  add(new TubeGeometry(path, 90, 0.065, 12), chrome, [0, 0, 0], roller);
  const grip = new Group(); grip.position.set(0, -2.05, 0.73); grip.rotation.x = -0.32; roller.add(grip);
  add(new CylinderGeometry(0.17, 0.13, 0.35, 24), std("#efb81f", 0.4), [0, -0.05, 0], grip);
  add(new CapsuleGeometry(0.19, 1.15, 10, 24), std("#22314f", 0.5), [0, -0.85, 0], grip);
  for (let i = 0; i < 4; i++) add(new TorusGeometry(0.195, 0.018, 8, 28), std("#efb81f", 0.5), [0, -0.5 - i * 0.2, 0], grip, [Math.PI / 2, 0, 0]);
  add(new CylinderGeometry(0.1, 0.1, 9, 18), std("#e8e3d6", 0.5), [0, -5.9, 0], grip);

  /* ---------- Cinta ---------- */
  let word, tapes = [], view = {};
  const tapeGroup = new Group(); scene.add(tapeGroup);
  function buildTape() {
    tapes.forEach((t) => { tapeGroup.remove(t.mesh); t.mesh.geometry.dispose(); t.mat.dispose(); });
    tapes = [];
    word.letters.forEach((l, i) => {
      const w = l.w * word.k, h = l.h * word.k;
      const geo = new PlaneGeometry(w, h, 44, 56), uv = geo.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, (l.x + uv.getX(j) * l.w) / word.cw, 1 - (l.y + (1 - uv.getY(j)) * l.h) / word.ch);
      const x = view.wx - word.w / 2 + (l.x + l.w / 2) * word.k, y = view.wy + word.h / 2 - (l.y + l.h / 2) * word.k;
      const dir = new Vector2(i % 2 ? -0.75 : -0.55, i % 2 ? -0.66 : -0.84).normalize();
      const ext = Math.abs(dir.x) * w / 2 + Math.abs(dir.y) * h / 2;
      const u = { uPeel: { value: 0 }, uDir: { value: dir }, uRange: { value: new Vector2(-ext, ext) } };
      const mat = new MeshStandardMaterial({ map: word.tex, alphaTest: 0.5, alphaToCoverage: true, side: DoubleSide, roughness: 0.55 }), chan = l.ch ? "g" : "r";
      const patchV = (s, normals) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + curlGLSL + "\nvarying vec2 vWall;");
        if (normals) s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>",
          "float ca; vec3 cp=curl(position,ca); vec3 objectNormal=normalize(vec3(uDir*sin(ca),cos(ca)));");
        s.vertexShader = s.vertexShader.replace("#include <begin_vertex>",
          (normals ? "" : "float ca; vec3 cp=curl(position,ca);") + `vec3 transformed=cp; vCurl=ca; vWall=(position.xy+vec2(${x.toFixed(4)},${(y - CY).toFixed(4)}))/vec2(${W}.,${H}.)+.5;`);
      };
      mat.onBeforeCompile = (s) => {
        patchV(s, true); s.uniforms.tPaint = U.tPaint;
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vWall; varying float vCurl; uniform sampler2D tPaint;" + NOISE)
          .replace("#include <map_fragment>", `float la=texture2D(map,vMapUv).${chan}; diffuseColor.a=la;
            vec4 pt=texture2D(tPaint,vWall); vec2 wp=vWall*vec2(${W}.,${H}.);
            vec3 tape=vec3(.93,.66,.09)*(.94+.1*vn(wp*vec2(3.,60.)));
            diffuseColor.rgb=gl_FrontFacing?mix(tape,pt.rgb/max(pt.a,.001),smoothstep(.15,.75,pt.a)):vec3(.96,.80,.36)*(.95+.07*vn(wp*vec2(60.,3.)));`);
      };
      mat.customProgramCacheKey = () => "tape" + i + (word.letters.length + word.k);
      const mesh = new Mesh(geo, mat);
      mesh.position.set(x, y, 0.025); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      const dm = new MeshDepthMaterial({ map: word.tex, alphaTest: 0.5, side: DoubleSide });
      dm.onBeforeCompile = (s) => { patchV(s, false); s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `diffuseColor.a=texture2D(map,vMapUv).${chan};`); }; dm.customProgramCacheKey = () => "taped" + i + word.k;
      mesh.customDepthMaterial = dm;
      tapeGroup.add(mesh); tapes.push({ mesh, mat, u, home: mesh.position.clone() });
    });
  }

  /* ---------- Cámara y medidas ---------- */
  let portrait = null;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, asp = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75));
    renderer.setSize(w, h, false);
    cam.aspect = asp; cam.updateProjectionMatrix();
    const p = asp < 0.85, vh = p ? 11 : 9.4;
    view = { vh, vw: vh * asp, dist: vh / 2 / Math.tan((FOV * Math.PI) / 360) };
    view.wx = 0; const maxW = p ? view.vw * 0.92 : Math.min(view.vw * 0.8, 8.9);
    const key = p + maxW.toFixed(1);
    if (!home) { U.uWord.value.set(99, 99, 1, 1); U.tWord.value = rt.texture; }
    else if (key !== portrait) {
      portrait = key; word = buildWord(logo, maxW);
      view.wy = p ? vh / 2 - word.h / 2 - vh * 0.17 : vh / 2 - word.h / 2 - vh * 0.09;
      U.tWord.value = word.tex; U.uWord.value.set(view.wx, view.wy - CY, word.w, word.h);
      buildTape(); tapes.forEach((t) => (t.mesh.visible = !peeled));
    } else view.wy = U.uWord.value.y + CY;
    buildTiles();
  }

  /* ---------- Pintar ---------- */
  const tool = { x: -20, y: -8, lift: 0, ang: 0, load: 1, press: false };
  const prev = new Vector2(tool.x, tool.y);
  let seed = 0, peeled = false;
  function stamp(ax, ay, bx, by, ang) {
    const dx = bx - ax, dy = by - ay, c = Math.cos(ang), s = Math.sin(ang);
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    stampMesh.position.set((ax + bx) / 2, (ay + by) / 2, 0); stampMesh.rotation.z = ang;
    brush.uniforms.uHalf.value.set(ROLL / 2 + 0.06 + Math.abs(lx) / 2, Math.abs(ly) / 2 + 0.13);
    brush.uniforms.uDirY.value.set(-s, c); brush.uniforms.uLoad.value = tool.load; brush.uniforms.uSeed.value = seed;
    renderer.setRenderTarget(rt); renderer.autoClear = false; renderer.render(paintScene, paintCam);
    renderer.autoClear = true; renderer.setRenderTarget(null);
  }
  function moveTool() {
    const d = Math.hypot(tool.x - prev.x, tool.y - prev.y);
    if (d > 0.0005) {
      if (tool.press && d < 6) {
        const n = Math.ceil(d / 0.8); let px = prev.x, py = prev.y;
        for (let i = 1; i <= n; i++) { const x = lerp(prev.x, tool.x, i / n), y = lerp(prev.y, tool.y, i / n); stamp(px, py, x, y, tool.ang); px = x; py = y; }
      }
      const ly = -(tool.x - prev.x) * Math.sin(tool.ang) + (tool.y - prev.y) * Math.cos(tool.ang);
      spin.rotation.x -= ly / R; prev.set(tool.x, tool.y);
    }
    roller.position.set(tool.x, tool.y, R + 0.02 + tool.lift); roller.rotation.set(-tool.lift * 0.06, 0, tool.ang);
  }

  // Zigzag de pintor: columnas verticales que suben y bajan
  function strokes(x0, x1, ymin, ymax) {
    const n = Math.max(2, Math.ceil((x1 - x0) / (ROLL * 0.86))), step = (x1 - x0) / n;
    // go(): recorre el trazo en pasos cortos aunque caigan los cuadros por segundo
    let done = 0;
    return { n, go(p) { const d = 1 / (n * 14); while (p - done > d) { done += d; this.at(done); moveTool(); } done = p; this.at(p); }, at(p) {
      const q = Math.min(p * n, n - 1e-4), k = Math.floor(q), f = q - k;
      const yy = -Math.cos(Math.PI * f) * (k % 2 ? -1 : 1);
      const s = k + (f > 0.84 ? 0.5 * smooth(0.84, 1, f) : 0) - (f < 0.16 ? 0.5 * (1 - smooth(0, 0.16, f)) : 0);
      tool.x = x0 + (s + 0.5) * step; tool.y = (ymin + ymax) / 2 + (yy * (ymax - ymin)) / 2;
      tool.ang = Math.sin(q * 2.1) * 0.05; tool.load = 1.05;
    } };
  }

  let auto = false, tl;
  function heroPose() { return { x: 0, y: 0, z: view.dist, tx: 0, ty: 0 }; }
  const C = { x: 0, y: 0, z: 16, tx: 0, ty: 0 };

  function peel(t, at) {
    tapes.forEach((tp, i) => {
      const s = at + i * 0.13, side = i / (tapes.length - 1) - 0.5;
      t.to(tp.u.uPeel, { value: 1, duration: 1.25, ease: "power2.in" }, s)
        .to(tp.mesh.position, { z: 7 + (i % 3), y: "-=13", x: `+=${side * 5}`, duration: 1.5, ease: "power2.in" }, s + 0.72)
        .to(tp.mesh.rotation, { x: -1.2, y: side * 2.4, z: (i % 2 ? 1 : -1) * 1.3, duration: 1.5, ease: "power1.in" }, s + 0.72);
    });
    t.call(() => { peeled = true; tapes.forEach((tp) => (tp.mesh.visible = false)); }, null, at + tapes.length * 0.13 + 2.2);
  }

  const rewind = () => { tapes.forEach((t) => { t.u.uPeel.value = 0; t.mesh.position.copy(t.home); t.mesh.rotation.set(0, 0, 0); t.mesh.visible = true; }); peeled = false; };
  const strokesAll = (m = 0.7) => { const hw = view.vw / 2 + m; return strokes(-hw, hw, -view.vh / 2 - 0.9, view.vh / 2 + 0.9); };
  const cover = () => { const st = strokesAll(); st.at(0); prev.set(tool.x, tool.y); tool.press = true; tool.lift = 0; for (let i = 1; i <= st.n * 14; i++) { st.at(i / (st.n * 14)); moveTool(); } tool.press = false; };
  const park = () => { tool.x = view.vw / 2 + 7; tool.y = 0; tool.lift = 2.4; tool.press = false; prev.set(tool.x, tool.y); };
  const main = new Color(color), base = new Color("#22314f");

  const api = {
    canvas, renderer,
    // Primer cuadro de la entrada: se dibuja bajo el loader para que no haya saltos
    prime() {
      tl?.kill(); clearPaint(); auto = false; U.uWet.value = 1; paintColor.copy(main); Object.assign(C, heroPose());
      if (home) {
        rewind(); const st = strokesAll(), hw = view.vw / 2 + 0.7; st.at(0); prev.set(tool.x, tool.y); tool.lift = 0;
        Object.assign(C, view.vw < view.vh * 0.85 ? { x: -1.4, y: -2.6, z: 13, tx: -0.3, ty: 0.6 } : { x: -hw + 0.2, y: -2.2, z: 9.6, tx: -hw + 3.4, ty: 0.5 });
        placeTiles(1); frame(16); placeTiles(0); // compila todo antes de empezar
      } else if (mode === "paint") { paintColor.copy(base); cover(); paintColor.copy(main); const st = strokesAll(); st.at(0); tool.lift = 0; prev.set(tool.x, tool.y); }
      else { cover(); park(); placeTiles(1); frame(16); placeTiles(0); }
      frame(16); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    },
    play({ onReveal, onDone } = {}) {
      auto = true; const st = strokesAll(), p = { v: 0 }, h = heroPose(), hw = view.vw / 2 + 0.7;
      tl = gsap.timeline({ onComplete: () => { auto = false; still = 4; onDone?.(); } });
      if (mode === "tile") { tl.to({ v: 0 }, { v: 1.02, duration: 1.7, ease: "power1.inOut", onUpdate() { placeTiles(this.targets()[0].v); } }, 0.05); return start(), tl; }
      tool.press = true;
      const dur = home ? (view.vw < view.vh * 0.85 ? 2.2 : clamp(st.n * 0.37, 2.3, 3.4)) : clamp(st.n * 0.26, 1.3, 2.3);
      tl.to(p, { v: 1, duration: dur, ease: "sine.inOut", onUpdate: () => st.go(p.v) }, 0.05)
        .call(() => { tool.press = false; }, null, 0.06 + dur)
        .to(tool, { lift: 2.4, duration: 0.7, ease: "power2.out" }, 0.06 + dur)
        .to(tool, { x: hw + 6, duration: 0.9, ease: "power2.in" }, 0.15 + dur);
      if (home) {
        tl.to(C, { x: h.x, z: h.z, tx: 0, y: h.y, ty: h.ty, duration: dur * 0.96, ease: "power2.inOut" }, 0.15);
        const at = dur + 0.12; peel(tl, at);
        tl.to({ v: 0 }, { v: 1.02, duration: 1.75, ease: "power1.inOut", onUpdate() { placeTiles(this.targets()[0].v); } }, at + 0.35);
        tl.call(() => onReveal?.(), null, at + 1.35);
      }
      return start(), tl;
    },
    settle() {
      tl?.kill(); clearPaint(); paintColor.copy(main); cover(); park(); peeled = true; tapes.forEach((t) => (t.mesh.visible = false));
      placeTiles(1.02); Object.assign(C, heroPose()); auto = false; U.uWet.value = 0.4; still = 3; start();
    },
    set line(v) { line = v; }, hurry() { tl?.timeScale(4); }, get busy() { return auto; }, resize, stop, render: () => frame(16),
  };

  let raf = 0, last = 0, still = 0;
  function frame(dt) {
    if (mode !== "tile") moveTool();
    U.uWet.value = lerp(U.uWet.value, 0.3, 0.0035 * Math.min(dt / 16.7, 3));
    cam.position.set(C.x, C.y, C.z); cam.lookAt(C.tx, C.ty, 0); renderer.render(scene, cam);
  }
  function loop(t) { raf = 0; const dt = Math.min(60, t - last || 16); last = t; frame(dt); if (auto || still-- > 0) raf = requestAnimationFrame(loop); else polish(); }
  // Quieta ya, se dibuja una última vez con más muestras por píxel: bordes sin escalones y sin costo después
  function polish() {
    const w = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(Math.max(2, (devicePixelRatio || 1) * 1.5), Math.sqrt(8.5e6 / (w * h)));
    if (r > renderer.getPixelRatio()) { renderer.setPixelRatio(r); renderer.setSize(w, h, false); }
    frame(0); onStill?.();
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  resize(); clearPaint();
  api.ready = renderer.compileAsync(scene, cam).catch(() => {});
  return api;
}
