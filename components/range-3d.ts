// Target rush 3D renderer (three.js). It only draws: the game rules (spawns, damage, score, rewards) live in
// target-rush.tsx, and the animations never change a result. Scene, bots and weapons are original models built
// from primitives and procedural textures — no map, character or weapon from any existing game.
import * as THREE from "three";
import { SPAWNS, botPosition, type Bot } from "@/lib/range-layout";

type WeaponId = "pistol" | "rifle" | "sniper";
export type Pick = { botId: number; head: boolean } | null;

const LAYER_VISUAL = 1; // drawn, never hit-tested
const LAYER_OFF = 2; // neither (hitboxes of downed bots)
const SCOPE_ZOOM = 2.6;

// ---------- procedural textures ----------
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}
function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, dark: string, light: string) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < 0.5 ? dark : light;
    g.globalAlpha = 0.05 + Math.random() * 0.12;
    const s = 1 + Math.random() * 3;
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
  g.globalAlpha = 1;
}
const plasterTex = (base: string) => canvasTex(256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 2600, "#5a4024", "#fff3da");
  // weathered patches and a few stone courses
  for (let i = 0; i < 7; i++) { g.fillStyle = "#7a5a34"; g.globalAlpha = 0.06; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 40, 10 + Math.random() * 25, 0, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 0.18; g.strokeStyle = "#6b4c2a"; g.lineWidth = 1.2;
  for (let y = 0; y < 256; y += 64) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(256, y + 0.5); g.stroke(); }
  g.globalAlpha = 1;
});
const groundTex = () => canvasTex(256, 256, (g) => {
  g.fillStyle = "#b89260"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const off = y % 2 ? 32 : 0;
    g.fillStyle = `hsl(33, ${30 + Math.random() * 10}%, ${50 + Math.random() * 8}%)`;
    g.fillRect(x * 64 + off + 2, y * 64 + 2, 60, 60);
    g.fillRect(x * 64 + off + 2 - 256, y * 64 + 2, 60, 60);
  }
  speckle(g, 256, 256, 3000, "#4a3418", "#f8e6c4");
});
const crateTex = () => canvasTex(256, 256, (g) => {
  g.fillStyle = "#8a5a2b"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#93622f" : "#7f5226"; g.fillRect(0, i * 43, 256, 41); }
  g.strokeStyle = "#5a3818"; g.lineWidth = 22;
  g.strokeRect(11, 11, 234, 234);
  g.beginPath(); g.moveTo(20, 20); g.lineTo(236, 236); g.stroke();
  g.strokeStyle = "#a8743c"; g.lineWidth = 16;
  g.beginPath(); g.moveTo(20, 20); g.lineTo(236, 236); g.stroke();
  speckle(g, 256, 256, 1500, "#2a1808", "#d9a66a");
}, false);
const skyTex = () => canvasTex(16, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#5d8fd1"); gr.addColorStop(0.55, "#a9c8ea"); gr.addColorStop(0.8, "#f1dcb8"); gr.addColorStop(1, "#e9cfa4");
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
}, false);
const glowTex = (inner: string, outer: string) => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(0.35, outer); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
}, false);
const plateTex = (tag: number, gold: boolean) => canvasTex(128, 64, (g) => {
  g.fillStyle = gold ? "#3a2a06" : "#111418"; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = gold ? "#f6d477" : "#ffa31a"; g.lineWidth = 6; g.strokeRect(3, 3, 122, 58);
  g.fillStyle = gold ? "#f6d477" : "#ffffff"; g.font = "900 30px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(`BOT ${String(tag).padStart(2, "0")}`, 64, 34);
}, false);

/** World-space planar UVs, so textures stay continuous across boxes of any size. */
function worldUV(geo: THREE.BufferGeometry, scale: number) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ax >= ay && ax >= az) uv.setXY(i, z / scale, y / scale);
    else if (ay >= az) uv.setXY(i, x / scale, z / scale);
    else uv.setXY(i, x / scale, y / scale);
  }
  uv.needsUpdate = true;
  return geo;
}

type Rect = { x0: number; x1: number; y0: number; y1: number };

export class Range3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private gunScene = new THREE.Scene();
  private gunCam: THREE.PerspectiveCamera;
  private world = new THREE.Group(); // static, hit-testable
  private botsGroup = new THREE.Group();
  private holes = new THREE.Group();
  private puffs: { s: THREE.Sprite; at: number }[] = [];
  private bots = new Map<number, { g: THREE.Group; legs: THREE.Object3D[]; flash: THREE.Sprite; hit: THREE.Mesh[]; plate: THREE.MeshStandardMaterial; spawn: number }>();
  private raycaster = new THREE.Raycaster();
  private disposables: { dispose(): void }[] = [];
  private raf = 0;
  private ro: ResizeObserver;
  private size = { w: 1, h: 1 };
  private aim = { x: 0.5, y: 0.5 };
  private scoped = false;
  private now = 0;
  // viewmodel
  private guns: Record<WeaponId, THREE.Group>;
  private gunRig = new THREE.Group();
  private muzzle: THREE.Sprite;
  private weapon: WeaponId = "rifle";
  private kick = 0;
  private flashUntil = 0;
  private reloadFrom = 0;
  private reloadMs = 0;
  private switchAt = -1e9;
  // shared bot resources
  private mats: Record<string, THREE.Material> = {};
  private geos: Record<string, THREE.BufferGeometry> = {};
  private flashTex: THREE.Texture;
  private puffTex: THREE.Texture;

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.autoClear = false;
    const cv = this.renderer.domElement;
    cv.style.width = "100%"; cv.style.height = "100%"; cv.style.display = "block";
    host.appendChild(cv);

    this.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 200);
    this.camera.position.set(0, 1.65, 0);
    this.camera.layers.enable(LAYER_VISUAL);
    this.gunCam = new THREE.PerspectiveCamera(50, 16 / 9, 0.01, 10);

    this.flashTex = this.keep(glowTex("rgba(255,250,220,1)", "rgba(255,170,40,.85)"));
    this.puffTex = this.keep(glowTex("rgba(230,205,160,.9)", "rgba(200,170,120,.45)"));

    this.buildLights();
    this.buildWorld();
    this.buildBotKit();
    this.scene.add(this.world, this.botsGroup, this.holes);
    this.guns = { pistol: this.buildPistol(), rifle: this.buildRifle(), sniper: this.buildSniper() };
    this.muzzle = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.keep(this.muzzle.material);
    this.muzzle.visible = false;
    this.gunRig.add(this.guns.pistol, this.guns.rifle, this.guns.sniper, this.muzzle);
    this.gunRig.scale.setScalar(0.7);
    this.gunScene.add(this.gunRig);
    this.setWeapon("rifle", true);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    const loop = () => { this.raf = requestAnimationFrame(loop); this.render(); };
    this.raf = requestAnimationFrame(loop);
  }

  private keep<T extends { dispose(): void }>(x: T): T { this.disposables.push(x); return x; }
  private mat(p: THREE.MeshStandardMaterialParameters) { return this.keep(new THREE.MeshStandardMaterial(p)); }

  private resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.gunCam.aspect = w / h;
    this.gunCam.updateProjectionMatrix();
    this.applyView();
  }

  // ---------- world ----------
  private buildLights() {
    this.scene.background = this.keep(skyTex());
    this.scene.fog = new THREE.Fog(0xe7d2ae, 38, 110);
    this.scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x8a6a40, 1.15));
    const sun = new THREE.DirectionalLight(0xffe0b0, 2.6);
    sun.position.set(-16, 26, 8);
    sun.target.position.set(0, 0, -14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 80;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);
    const gl = new THREE.HemisphereLight(0xdfe6ff, 0x4a3a2a, 1.1);
    const gk = new THREE.DirectionalLight(0xffe6c4, 1.3);
    gk.position.set(-1, 2, 1.5);
    this.gunScene.add(gl, gk);
  }

  private box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material, uvScale = 2, parent: THREE.Object3D = this.world) {
    const geo = this.keep(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
    geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (uvScale > 0) worldUV(geo, uvScale);
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** A wall plane split into boxes around its openings. axis "z": wall facing +z at depth z; axis "x": facing +x at x. */
  private wall(axis: "x" | "z", at: number, thick: number, a0: number, a1: number, y0: number, y1: number, holes: Rect[], m: THREE.Material) {
    const xs = [...new Set([a0, a1, ...holes.flatMap((h) => [h.x0, h.x1])])].sort((p, q) => p - q);
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])])].sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < ys.length - 1; j++) {
        const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
        if (holes.some((h) => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue;
        if (axis === "z") this.box(xs[i], xs[i + 1], ys[j], ys[j + 1], at - thick, at, m);
        else this.box(at - thick, at, ys[j], ys[j + 1], xs[i], xs[i + 1], m);
      }
    }
  }

  private buildWorld() {
    const sand = this.mat({ map: this.keep(plasterTex("#d4b383")), roughness: 0.95 });
    const sand2 = this.mat({ map: this.keep(plasterTex("#c79f6c")), roughness: 0.95 });
    const sand3 = this.mat({ map: this.keep(plasterTex("#ddc39a")), roughness: 0.95 });
    const trim = this.mat({ color: 0x9a7a52, roughness: 0.9 });
    const dark = this.mat({ color: 0x1c1712, roughness: 1 });
    const wood = this.mat({ map: this.keep(crateTex()), roughness: 0.85 });
    const metal = this.mat({ color: 0x4d5560, roughness: 0.5, metalness: 0.6 });
    const cloth = this.mat({ color: 0xb4452d, roughness: 0.9, side: THREE.DoubleSide });
    const bag = this.mat({ color: 0xa89068, roughness: 1 });
    const stone = this.mat({ map: this.keep(plasterTex("#b6a185")), roughness: 0.9 });

    // ground
    const gt = this.keep(groundTex());
    const ground = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(120, 120)), this.mat({ map: gt, roughness: 1 }));
    gt.repeat.set(60, 60);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.world.add(ground);

    // back building: two windows and a doorway, dark rooms behind
    this.wall("z", -25, 0.5, -10, 10, 0, 9, [{ x0: -5, x1: -3.2, y0: 3.6, y1: 5.4 }, { x0: 3.2, x1: 5, y0: 3.6, y1: 5.4 }, { x0: -1.1, x1: 1.1, y0: 0, y1: 2.8 }], sand);
    this.box(-10, 10, 0, 9, -30, -29.5, dark);
    this.box(-10.5, -10, 0, 9, -30, -25, sand);
    this.box(10, 10.5, 0, 9, -30, -25, sand);
    this.box(-10.6, 10.6, 9, 9.5, -30.2, -24.6, trim);
    for (const x of [-4.1, 4.1]) {
      this.box(x - 1.1, x + 1.1, 3.45, 3.6, -25, -24.75, trim); // sill
      this.box(x - 1.05, x + 1.05, 5.4, 5.6, -25, -24.8, trim); // lintel
    }
    this.box(-1.4, 1.4, 2.8, 3.1, -25, -24.8, trim);
    // awning over the door
    const aw = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(3.2, 1.3)), cloth);
    aw.position.set(0, 3.35, -24.4); aw.rotation.x = -1.0; aw.castShadow = true;
    this.world.add(aw);

    // left building, door on its plaza side
    this.wall("x", -7, 0.5, -22, -8, 0, 7, [{ x0: -15.2, x1: -13.6, y0: 0, y1: 2.6 }], sand2);
    this.box(-13, -7.5, 0, 7, -8.5, -8, sand2);
    this.box(-13, -7.5, 0, 7, -22.5, -22, sand2);
    this.box(-13.4, -6.8, 7, 7.4, -22.6, -7.6, trim);
    this.box(-12.6, -12.1, 0, 7, -22, -8.5, dark);
    for (const z of [-10.5, -18.5]) this.box(-7.05, -6.95, 3.8, 5.2, z - 0.7, z + 0.7, dark); // shuttered windows
    this.box(-6.95, -6.75, 2.6, 2.8, -15.4, -13.4, trim);

    // right building, flat roof with a parapet (rooftop spawn)
    this.box(9, 14, 0, 5, -22, -6, sand3);
    this.box(9, 9.3, 5, 5.8, -22, -6, sand3);
    this.box(13.7, 14, 5, 5.8, -22, -6, sand3);
    this.box(9, 14, 5, 5.8, -6.3, -6, sand3);
    for (const z of [-9, -13, -19]) this.box(8.95, 9.05, 1.2, 3.2, z - 0.6, z + 0.6, dark);
    const aw2 = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1.2, 4)), this.mat({ color: 0x2f6e8a, roughness: 0.9, side: THREE.DoubleSide }));
    aw2.position.set(8.5, 3.6, -9); aw2.rotation.y = Math.PI / 2; aw2.rotation.x = 0; aw2.rotation.z = 0; aw2.rotateX(0.9); aw2.castShadow = true;
    this.world.add(aw2);

    // skyline behind
    this.box(-18, -12, 0, 15, -40, -34, sand2);
    this.box(12, 19, 0, 11, -38, -31, sand3);
    this.box(-4, 3, 9, 12, -34, -30, sand);
    const dome = new THREE.Mesh(this.keep(new THREE.SphereGeometry(3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), this.mat({ color: 0xd9c4a0, roughness: 0.8 }));
    dome.position.set(-15, 15, -37); this.world.add(dome);

    // cover: crates, a stone pillar, sandbags, barrels
    this.box(3.5, 5.7, 0, 2.2, -13.1, -10.9, wood, 0);
    this.box(6.5, 7.9, 0, 1.4, -10.2, -8.8, wood, 0);
    this.box(-3.8, -2.2, 0, 1.6, -6.8, -5.2, wood, 0);
    this.box(-3.55, -2.45, 1.6, 2.7, -6.55, -5.45, wood, 0);
    this.box(2.8, 4.0, 0, 3.2, -7.1, -5.9, stone);
    this.box(2.65, 4.15, 3.2, 3.45, -7.25, -5.75, trim);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5 - (row === 2 ? 1 : 0); i++) {
        const s = new THREE.Mesh(this.keep(new THREE.SphereGeometry(0.5, 14, 10)), bag);
        s.scale.set(0.78, 0.36, 0.5);
        s.position.set(-1.45 + i * 0.72 + (row % 2) * 0.36, 0.17 + row * 0.3, -3.6);
        s.castShadow = true; s.receiveShadow = true;
        this.world.add(s);
      }
    }
    const barrelGeo = this.keep(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 18));
    for (const [x, z] of [[-5.6, -11.5], [-6.3, -12.3], [6.4, -17.5]] as const) {
      const b = new THREE.Mesh(barrelGeo, metal);
      b.position.set(x, 0.575, z); b.castShadow = true; b.receiveShadow = true;
      this.world.add(b);
    }
    // overhead cables
    const cable = this.keep(new THREE.LineBasicMaterial({ color: 0x2b2420 }));
    for (const [a, b] of [[[-7, 6.2, -12], [9, 4.8, -16]], [[-7, 5.6, -19], [9, 4.6, -20]]] as const) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * k)); }
      this.scene.add(new THREE.Line(this.keep(new THREE.BufferGeometry().setFromPoints(pts)), cable));
    }
  }

  // ---------- bots ----------
  private buildBotKit() {
    const g = (k: string, geo: THREE.BufferGeometry) => { this.geos[k] = this.keep(geo); };
    g("leg", new THREE.BoxGeometry(0.17, 0.82, 0.2).translate(0, -0.41, 0));
    g("boot", new THREE.BoxGeometry(0.19, 0.1, 0.3).translate(0, -0.8, 0.04));
    g("hips", new THREE.BoxGeometry(0.42, 0.2, 0.24));
    g("torso", new THREE.BoxGeometry(0.5, 0.58, 0.28));
    g("vest", new THREE.BoxGeometry(0.54, 0.44, 0.33));
    g("arm", new THREE.BoxGeometry(0.13, 0.5, 0.14).translate(0, -0.22, 0));
    g("head", new THREE.SphereGeometry(0.16, 18, 14));
    g("helmet", new THREE.SphereGeometry(0.185, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2));
    g("visor", new THREE.BoxGeometry(0.25, 0.075, 0.06));
    g("plate", new THREE.PlaneGeometry(0.3, 0.15));
    g("gun", new THREE.BoxGeometry(0.07, 0.11, 0.62));
    g("hitHead", new THREE.BoxGeometry(0.42, 0.44, 0.42));
    g("hitBody", new THREE.BoxGeometry(0.62, 1.45, 0.45));
    const m = (k: string, p: THREE.MeshStandardMaterialParameters) => { this.mats[k] = this.mat(p); };
    m("pants", { color: 0x3b4048, roughness: 0.9 });
    m("boots", { color: 0x1d1f22, roughness: 0.8 });
    m("torso", { color: 0x50583f, roughness: 0.85 });
    m("vest", { color: 0x3f4a32, roughness: 0.75 });
    m("arm", { color: 0x5a6347, roughness: 0.85 });
    m("head", { color: 0x8c949e, roughness: 0.35, metalness: 0.7 });
    m("helmet", { color: 0x2c3238, roughness: 0.55, metalness: 0.3 });
    m("visor", { color: 0x0b1a1f, emissive: 0x38e0ff, emissiveIntensity: 2.2 });
    m("gun", { color: 0x16181b, roughness: 0.4, metalness: 0.6 });
    m("gold", { color: 0xf2c14e, roughness: 0.28, metalness: 0.85 });
    m("goldVisor", { color: 0x1f1404, emissive: 0xffa31a, emissiveIntensity: 2.4 });
    this.mats.hit = this.keep(new THREE.MeshBasicMaterial({ visible: false }));
  }

  private makeBot(b: Bot) {
    const G = this.geos, M = this.mats;
    const gold = b.gold;
    const g = new THREE.Group();
    const vis = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = g) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.layers.set(LAYER_VISUAL);
      parent.add(mesh);
      return mesh;
    };
    const legs: THREE.Object3D[] = [];
    for (const x of [-0.11, 0.11]) {
      const leg = new THREE.Group(); leg.position.set(x, 0.86, 0); g.add(leg); legs.push(leg);
      vis(G.leg, M.pants, 0, 0, 0, leg); vis(G.boot, M.boots, 0, 0, 0, leg);
    }
    vis(G.hips, M.pants, 0, 0.92, 0);
    vis(G.torso, gold ? M.gold : M.torso, 0, 1.25, 0);
    vis(G.vest, gold ? M.gold : M.vest, 0, 1.24, 0.01);
    const plate = this.keep(new THREE.MeshStandardMaterial({ map: this.keep(plateTex(b.tag, gold)), roughness: 0.6 }));
    vis(G.plate, plate, 0, 1.3, 0.18);
    const armL = new THREE.Group(); armL.position.set(-0.32, 1.5, 0); armL.rotation.x = -1.2; armL.rotation.z = 0.25; g.add(armL); vis(G.arm, M.arm, 0, 0, 0, armL);
    const armR = new THREE.Group(); armR.position.set(0.32, 1.5, 0); armR.rotation.x = -1.35; g.add(armR); vis(G.arm, M.arm, 0, 0, 0, armR);
    vis(G.gun, M.gun, 0.12, 1.3, 0.35);
    vis(G.head, gold ? M.gold : M.head, 0, 1.64, 0);
    vis(G.helmet, gold ? M.gold : M.helmet, 0, 1.68, -0.01);
    vis(G.visor, gold ? M.goldVisor : M.visor, 0, 1.65, 0.14);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.keep(flash.material);
    flash.scale.set(0.7, 0.7, 0.7); flash.position.set(0.12, 1.32, 0.75); flash.visible = false; flash.layers.set(LAYER_VISUAL);
    g.add(flash);
    // invisible hit zones (the only parts the shot ray can hit)
    const hitHead = new THREE.Mesh(G.hitHead, M.hit); hitHead.position.set(0, 1.66, 0.02); hitHead.userData = { botId: b.id, head: true };
    const hitBody = new THREE.Mesh(G.hitBody, M.hit); hitBody.position.set(0, 0.74, 0.02); hitBody.userData = { botId: b.id, head: false };
    g.add(hitHead, hitBody);
    this.botsGroup.add(g);
    const entry = { g, legs, flash, hit: [hitHead, hitBody], plate, spawn: b.spawn };
    this.bots.set(b.id, entry);
    return entry;
  }

  private dropBot(id: number) {
    const e = this.bots.get(id);
    if (!e) return;
    this.botsGroup.remove(e.g);
    e.plate.map?.dispose(); e.plate.dispose();
    (e.flash.material as THREE.SpriteMaterial).dispose();
    this.disposables = this.disposables.filter((d) => d !== e.plate && d !== e.plate.map && d !== e.flash.material);
    this.bots.delete(id);
  }

  /** Mirror the game state: positions, the fall of downed bots and their return-fire flashes. */
  sync(list: Bot[], t: number) {
    this.now = t;
    const seen = new Set<number>();
    for (const b of list) {
      seen.add(b.id);
      const e = this.bots.get(b.id) ?? this.makeBot(b);
      const [x, y, z] = botPosition(b, t);
      const run = SPAWNS[b.spawn].kind === "run";
      e.g.position.set(x, y, z);
      const face = Math.atan2(-x, -z);
      e.g.rotation.set(0, run && b.dead === null ? face + 0.9 * Math.sign(SPAWNS[b.spawn].b[0] - SPAWNS[b.spawn].a[0]) : face, 0);
      for (let i = 0; i < e.legs.length; i++) e.legs[i].rotation.x = run && b.dead === null ? Math.sin(t / 95 + i * Math.PI) * 0.7 : 0;
      if (b.dead !== null) {
        const k = Math.min(1, (t - b.dead) / 420);
        const ease = k * k;
        e.g.rotateX(-ease * 1.45);
        e.g.rotateZ(b.fall * ease * 0.35);
        for (const h of e.hit) h.layers.set(LAYER_OFF);
        e.flash.visible = false;
      } else {
        e.g.position.y += Math.sin(t / 260 + b.id) * 0.015;
        e.flash.visible = t < b.flash;
        if (e.flash.visible) e.flash.material.rotation = Math.random() * Math.PI;
      }
    }
    for (const id of [...this.bots.keys()]) if (!seen.has(id)) this.dropBot(id);
  }

  // ---------- aiming and shooting ----------
  /** Pointer position in pixels inside the canvas. */
  setAim(x: number, y: number) {
    this.aim = { x: x / this.size.w, y: y / this.size.h };
    this.applyView();
  }

  setScope(on: boolean) {
    this.scoped = on;
    this.applyView();
  }

  private applyView() {
    const ax = this.aim.x * 2 - 1, ay = this.aim.y * 2 - 1;
    this.camera.rotation.set(-ay * 0.03 + 0.04, -ax * 0.045, 0, "YXZ");
    const { w, h } = this.size;
    if (this.scoped) {
      const cx = this.aim.x * w, cy = this.aim.y * h;
      this.camera.setViewOffset(w, h, cx - cx / SCOPE_ZOOM, cy - cy / SCOPE_ZOOM, w / SCOPE_ZOOM, h / SCOPE_ZOOM);
    } else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /** Cast the shot through a screen point (pixels). Marks the wall it lands on; returns the bot zone it hit, if any. */
  pick(x: number, y: number): Pick {
    this.scene.updateMatrixWorld();
    const ndc = new THREE.Vector2((x / this.size.w) * 2 - 1, -(y / this.size.h) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    this.raycaster.layers.set(0);
    const hits = this.raycaster.intersectObjects([this.world, this.botsGroup], true);
    const first = hits.find((h) => h.object.type !== "Line");
    if (!first) return null;
    const ud = first.object.userData as { botId?: number; head?: boolean };
    if (ud.botId !== undefined) return { botId: ud.botId, head: !!ud.head };
    if (first.face) this.addHole(first.point, first.face.normal.clone().transformDirection(first.object.matrixWorld));
    return null;
  }

  private addHole(p: THREE.Vector3, n: THREE.Vector3) {
    if (!this.geos.hole) {
      this.geos.hole = this.keep(new THREE.CircleGeometry(0.045, 10));
      this.mats.hole = this.keep(new THREE.MeshBasicMaterial({ color: 0x1a120a, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    }
    const d = new THREE.Mesh(this.geos.hole, this.mats.hole);
    d.position.copy(p).addScaledVector(n, 0.01);
    d.lookAt(p.clone().add(n));
    d.layers.set(LAYER_VISUAL);
    this.holes.add(d);
    if (this.holes.children.length > 40) this.holes.remove(this.holes.children[0]);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puffTex, transparent: true, depthWrite: false }));
    s.position.copy(p).addScaledVector(n, 0.08);
    s.scale.setScalar(0.25);
    s.layers.set(LAYER_VISUAL);
    this.scene.add(s);
    this.puffs.push({ s, at: performance.now() });
  }

  /** Screen positions (pixels) of the heads still in play — used by the automated test page only. */
  debugHeads() {
    const out: { id: number; x: number; y: number }[] = [];
    this.scene.updateMatrixWorld();
    for (const [id, e] of this.bots) {
      const h = e.hit[0];
      if (h.layers.mask & (1 << LAYER_OFF)) continue;
      const v = h.getWorldPosition(new THREE.Vector3()).project(this.camera);
      if (v.z > 1) continue;
      out.push({ id, x: ((v.x + 1) / 2) * this.size.w, y: ((1 - v.y) / 2) * this.size.h });
    }
    return out;
  }

  // ---------- first-person weapons (original designs) ----------
  private gunMats() {
    if (!this.mats.gMetal) {
      this.mats.gMetal = this.mat({ color: 0x2a2e35, roughness: 0.35, metalness: 0.8 });
      this.mats.gPoly = this.mat({ color: 0x1a1c20, roughness: 0.7, metalness: 0.1 });
      this.mats.gAccent = this.mat({ color: 0xffa31a, roughness: 0.5, metalness: 0.2 });
      this.mats.gGlove = this.mat({ color: 0x2f3328, roughness: 0.9 });
      this.mats.gLens = this.mat({ color: 0x0a2230, roughness: 0.1, metalness: 0.9, emissive: 0x0b3a52, emissiveIntensity: 0.6 });
      this.mats.gTan = this.mat({ color: 0x8a7a5a, roughness: 0.8 });
    }
    return this.mats as Record<"gMetal" | "gPoly" | "gAccent" | "gGlove" | "gLens" | "gTan", THREE.Material>;
  }
  private part(g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0) {
    const mesh = new THREE.Mesh(this.keep(new THREE.BoxGeometry(w, h, d)), m);
    mesh.position.set(x, y, z); mesh.rotation.x = rx;
    g.add(mesh);
    return mesh;
  }
  private tube(g: THREE.Group, r: number, len: number, x: number, y: number, z: number, m: THREE.Material) {
    const mesh = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(r, r, len, 16)), m);
    mesh.rotation.x = Math.PI / 2; mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  }
  private hand(g: THREE.Group, x: number, y: number, z: number, rx: number) {
    const M = this.gunMats();
    this.part(g, 0.075, 0.09, 0.11, x, y, z, M.gGlove, rx);
    this.part(g, 0.085, 0.09, 0.5, x + 0.01, y - 0.06, z + 0.3, M.gTan, rx - 0.25); // sleeve
  }
  private buildPistol() {
    const M = this.gunMats(), g = new THREE.Group();
    this.part(g, 0.045, 0.05, 0.27, 0, 0.03, -0.05, M.gMetal); // slide
    this.part(g, 0.035, 0.012, 0.05, 0, 0.062, -0.16, M.gAccent); // front sight
    this.part(g, 0.04, 0.035, 0.22, 0, -0.01, -0.04, M.gPoly); // frame
    this.part(g, 0.04, 0.13, 0.06, 0, -0.08, 0.05, M.gPoly, -0.25); // grip
    this.tube(g, 0.012, 0.03, 0, 0.03, -0.195, M.gMetal);
    this.hand(g, 0, -0.1, 0.07, -0.25);
    g.userData.muzzle = new THREE.Vector3(0, 0.03, -0.23);
    return g;
  }
  private buildRifle() {
    const M = this.gunMats(), g = new THREE.Group();
    this.part(g, 0.06, 0.08, 0.36, 0, 0, 0, M.gMetal); // receiver
    this.part(g, 0.065, 0.07, 0.3, 0, -0.005, -0.32, M.gPoly); // handguard
    this.tube(g, 0.014, 0.24, 0, 0.005, -0.58, M.gMetal); // barrel
    this.part(g, 0.03, 0.03, 0.06, 0, 0.005, -0.7, M.gMetal); // muzzle brake
    this.part(g, 0.045, 0.16, 0.08, 0, -0.12, -0.06, M.gPoly, 0.3); // magazine
    this.part(g, 0.04, 0.12, 0.05, 0, -0.09, 0.12, M.gPoly, -0.35); // grip
    this.part(g, 0.05, 0.09, 0.26, 0, -0.02, 0.3, M.gPoly); // stock
    this.part(g, 0.02, 0.03, 0.2, 0, 0.055, -0.05, M.gAccent); // top rail
    this.part(g, 0.04, 0.035, 0.05, 0, 0.075, 0.02, M.gMetal); // rear sight
    this.hand(g, 0, -0.12, 0.14, -0.35);
    this.part(g, 0.08, 0.06, 0.1, -0.005, -0.06, -0.33, M.gGlove);
    g.userData.muzzle = new THREE.Vector3(0, 0.005, -0.76);
    return g;
  }
  private buildSniper() {
    const M = this.gunMats(), g = new THREE.Group();
    this.part(g, 0.065, 0.085, 0.42, 0, 0, 0, M.gTan); // chassis
    this.tube(g, 0.016, 0.62, 0, 0.01, -0.5, M.gMetal); // long barrel
    this.part(g, 0.035, 0.035, 0.09, 0, 0.01, -0.83, M.gMetal);
    this.tube(g, 0.032, 0.3, 0, 0.11, -0.02, M.gMetal); // scope
    this.tube(g, 0.042, 0.06, 0, 0.11, -0.18, M.gMetal);
    this.tube(g, 0.038, 0.05, 0, 0.11, 0.14, M.gMetal);
    this.part(g, 0.06, 0.012, 0.012, 0, 0.11, -0.211, M.gLens);
    this.part(g, 0.02, 0.05, 0.03, 0, 0.065, -0.08, M.gMetal);
    this.part(g, 0.02, 0.05, 0.03, 0, 0.065, 0.06, M.gMetal);
    this.part(g, 0.02, 0.02, 0.08, 0.05, 0.02, 0.1, M.gAccent); // bolt handle
    this.part(g, 0.045, 0.13, 0.06, 0, -0.1, 0.13, M.gPoly, -0.3);
    this.part(g, 0.06, 0.11, 0.3, 0, -0.02, 0.36, M.gTan);
    this.hand(g, 0, -0.13, 0.15, -0.3);
    this.part(g, 0.08, 0.06, 0.1, -0.005, -0.065, -0.28, M.gGlove);
    g.userData.muzzle = new THREE.Vector3(0, 0.01, -0.88);
    return g;
  }

  setWeapon(w: WeaponId, instant = false) {
    this.weapon = w;
    for (const k of Object.keys(this.guns) as WeaponId[]) this.guns[k].visible = k === w;
    this.reloadMs = 0;
    this.switchAt = instant ? -1e9 : performance.now();
  }
  fire() {
    this.kick = Math.min(1.4, this.kick + (this.weapon === "sniper" ? 1.4 : this.weapon === "pistol" ? 0.8 : 0.55));
    this.flashUntil = performance.now() + 55;
  }
  reload(ms: number) { this.reloadFrom = performance.now(); this.reloadMs = ms; }
  cancelReload() { this.reloadMs = 0; }

  private posGun(t: number, dt: number) {
    this.kick = Math.max(0, this.kick - dt * (this.weapon === "sniper" ? 2.2 : 7));
    const ax = this.aim.x * 2 - 1, ay = this.aim.y * 2 - 1;
    let dip = 0, tilt = 0;
    if (this.reloadMs) {
      const k = (t - this.reloadFrom) / this.reloadMs;
      if (k >= 1) this.reloadMs = 0;
      else { const s = Math.sin(Math.min(1, k) * Math.PI); dip = s * 0.18; tilt = s * 0.7; }
    }
    const sw = Math.min(1, (t - this.switchAt) / 350);
    dip += (1 - sw) * 0.35;
    const bob = Math.sin(t / 700) * 0.004;
    const base = this.weapon === "pistol" ? [0.17, -0.15, -0.36] : this.weapon === "rifle" ? [0.19, -0.17, -0.36] : [0.2, -0.18, -0.34];
    this.gunRig.position.set(base[0] + ax * 0.02, base[1] - dip + bob - ay * 0.012, base[2] + this.kick * 0.06);
    this.gunRig.rotation.set(this.kick * 0.12 - ay * 0.12 - tilt * 0.4, -ax * 0.22 + 0.04, tilt * 0.6, "YXZ");
    const m = this.guns[this.weapon].userData.muzzle as THREE.Vector3;
    this.muzzle.position.copy(m);
    this.muzzle.visible = t < this.flashUntil;
    if (this.muzzle.visible) { this.muzzle.scale.setScalar(this.weapon === "pistol" ? 0.16 : 0.24); this.muzzle.material.rotation = Math.random() * Math.PI; }
  }

  private last = performance.now();
  private render() {
    const t = performance.now();
    const dt = Math.min(0.1, (t - this.last) / 1000);
    this.last = t;
    this.posGun(t, dt);
    for (const p of this.puffs) {
      const k = (t - p.at) / 450;
      p.s.scale.setScalar(0.25 + k * 0.5);
      p.s.material.opacity = Math.max(0, 0.8 * (1 - k));
    }
    this.puffs = this.puffs.filter((p) => { if (t - p.at > 450) { this.scene.remove(p.s); p.s.material.dispose(); return false; } return true; });
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (!this.scoped) { this.renderer.clearDepth(); this.renderer.render(this.gunScene, this.gunCam); }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    for (const id of [...this.bots.keys()]) this.dropBot(id);
    for (const p of this.puffs) p.s.material.dispose();
    for (const d of this.disposables) d.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
