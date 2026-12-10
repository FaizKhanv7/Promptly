// The Agent Factory: an AI agent drawn as one machine on a metal plate.
// A request comes in at Goal, gets broken into steps at Planner, the agent
// calls tools at Tools, drafts an answer at Writer, and Checker verifies it
// before it ships. A conveyor carries one packet (the work in progress)
// between stations; the page drives it with promise-returning calls.
//
// Machinery (plate, rounded stations, spline conveyor with instanced slats,
// canvas-texture screens, cutaway clipping, camera presets) is adapted from
// Eugene Shilow's "Agentic Factory" three.js template. Everything is
// procedural: no models, no images.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type StationId = 'goal' | 'planner' | 'tools' | 'writer' | 'checker';
export type SceneMode = 'assembled' | 'cutaway' | 'stations';
export type SceneCamera = 'overview' | 'side' | 'top' | 'station' | 'follow';
export type Tone = 'normal' | 'muted' | 'good' | 'bad' | 'accent';
export type ScreenLine = { text: string; tone?: Tone };
export type ScreenContent = { title: string; lines: ScreenLine[]; status?: string; statusTone?: Tone };
export type StationState = 'idle' | 'active' | 'off' | 'bad' | 'good';
export type PacketLook = { label: string; sub?: string; tone: 'normal' | 'bad' | 'good' };

export type FactoryApi = {
  setMode: (mode: SceneMode) => void;
  setCamera: (camera: SceneCamera) => void;
  focusStation: (id: StationId) => void;
  setPaused: (paused: boolean) => void;
  setScreen: (id: StationId, content: ScreenContent) => void;
  resetScreens: () => void;
  setStationState: (id: StationId, state: StationState) => void;
  setPacketLook: (look: PacketLook) => void;
  dropPacket: (at: StationId) => Promise<void>;
  movePacket: (to: StationId, opts?: { backward?: boolean }) => Promise<void>;
  shipPacket: () => Promise<void>;
  wait: (seconds: number) => Promise<void>;
  /** Stops whatever the packet is doing, resolves every pending promise and hides it. */
  cancel: () => void;
};

export type SceneOptions = {
  onStation?: (id: StationId) => void;
  onCamera?: (camera: SceneCamera) => void;
  onError?: (message: string) => void;
  onReady?: () => void;
};

export const STATIONS: { id: StationId; name: string; desc: string }[] = [
  { id: 'goal', name: 'Goal', desc: 'The request comes in. The agent has to understand what you actually want.' },
  { id: 'planner', name: 'Planner', desc: 'Breaks the goal into small steps it can actually do.' },
  { id: 'tools', name: 'Tools', desc: 'Searches, calculates or runs code to get real information.' },
  { id: 'writer', name: 'Writer', desc: 'Turns the results into an answer. This is where a language model can make things up.' },
  { id: 'checker', name: 'Checker', desc: 'Compares every claim in the draft against what the tools found.' },
];

export const IDLE_SCREENS: Record<StationId, ScreenContent> = {
  goal: { title: 'GOAL', lines: [{ text: 'Waiting for a request…', tone: 'muted' }], status: 'IDLE' },
  planner: { title: 'PLAN', lines: [{ text: 'No plan yet.', tone: 'muted' }], status: 'IDLE' },
  tools: { title: 'TOOL CALLS', lines: [{ text: 'search()  calc()  code()', tone: 'muted' }], status: 'READY' },
  writer: { title: 'DRAFT', lines: [{ text: 'Nothing written yet.', tone: 'muted' }], status: 'IDLE' },
  checker: { title: 'FACT CHECK', lines: [{ text: 'Nothing to check.', tone: 'muted' }], status: 'ON' },
};

const TONE: Record<Tone, string> = {
  normal: '#e8e8dc',
  muted: '#8a9a93',
  good: '#7ee2a0',
  bad: '#ff7b6b',
  accent: '#ffb057',
};

type Vec3 = [number, number, number];

export function createFactoryScene(root: HTMLElement, options: SceneOptions): { api: FactoryApi; dispose: () => void } | null {
  const cleanups: (() => void)[] = [];
  const listen = (target: EventTarget, type: string, handler: (e: never) => void) => {
    const fn = handler as unknown as EventListener;
    target.addEventListener(type, fn);
    cleanups.push(() => target.removeEventListener(type, fn));
  };
  const fontFamily = getComputedStyle(root).fontFamily || 'system-ui, sans-serif';
  const W = () => root.clientWidth;
  const H = () => root.clientHeight;
  const TAU = Math.PI * 2;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    options.onError?.('WebGL is not available. Turn on hardware acceleration in your browser settings and reload.');
    return null;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, Math.max(1, W()) / Math.max(1, H()), 0.1, 150);
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, W() < 900 ? 1.5 : 1.75));
  renderer.setSize(Math.max(1, W()), Math.max(1, H()));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  root.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 7;
  controls.maxDistance = 55;
  controls.minPolarAngle = 0.09;
  controls.maxPolarAngle = Math.PI * 0.475;
  controls.rotateSpeed = 0.48;
  controls.zoomSpeed = 0.7;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xdbe5f4, 0x29211a, 2));
  const key = new THREE.DirectionalLight(0xfff1d8, 4.2);
  key.position.set(-4, 12, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 0.5, far: 35 });
  key.shadow.normalBias = 0.035;
  key.shadow.bias = -0.0002;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc4d4ed, 3.1);
  rim.position.set(3, 7, -8);
  scene.add(rim);
  const warm = new THREE.PointLight(0xffbd42, 28, 20, 2);
  warm.position.set(-4, 5, 3);
  scene.add(warm);
  const front = new THREE.DirectionalLight(0xffffff, 1);
  front.position.set(5, 3, 10);
  scene.add(front);

  const mat = (color: number, metalness = 0.1, roughness = 0.4, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const M = {
    body: mat(0x30363f, 0.75, 0.29),
    base: mat(0x292f37, 0.85, 0.32),
    edge: mat(0x707986, 0.85, 0.24),
    chrome: mat(0xc3cad0, 0.92, 0.18),
    dark: mat(0x12171d, 0.45, 0.38),
    rubber: mat(0x0b1015, 0.1, 0.6),
    amber: mat(0xff7a1a, 0.52, 0.28),
    ivory: mat(0xe0ded4, 0.48, 0.26),
    copper: mat(0xc57e45, 0.85, 0.3),
    light: mat(0xff7a1a, 0.2, 0.25, { emissive: 0xff7a1a, emissiveIntensity: 1.5 }),
    green: mat(0xc6d9a1, 0.1, 0.3, { emissive: 0x3eea80, emissiveIntensity: 0.9 }),
    glass: mat(0x9fc3d6, 0.3, 0.08, { transparent: true, opacity: 0.28, depthWrite: false }),
  };

  // ---- primitive helpers ----------------------------------------------------
  const geometries = new Map<string, THREE.BufferGeometry>();
  const boxGeo = (w: number, h: number, d: number, r = 0.04) => {
    const k = `b${w},${h},${d},${r}`;
    if (!geometries.has(k))
      geometries.set(k, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)) : new THREE.BoxGeometry(w, h, d));
    return geometries.get(k)!;
  };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = M.body, r = 0.04) => {
    const o = new THREE.Mesh(boxGeo(w, h, d, r), m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const cyl = (p: THREE.Object3D, r: number, h: number, x: number, y: number, z: number, m: THREE.Material = M.chrome, r2 = r, seg = 24) => {
    const k = `c${r},${r2},${h},${seg}`;
    if (!geometries.has(k)) geometries.set(k, new THREE.CylinderGeometry(r, r2, h, seg));
    const o = new THREE.Mesh(geometries.get(k)!, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const ball = (p: THREE.Object3D, r: number, x: number, y: number, z: number, m: THREE.Material = M.chrome) => {
    const k = `s${r}`;
    if (!geometries.has(k)) geometries.set(k, new THREE.SphereGeometry(r, 16, 12));
    const o = new THREE.Mesh(geometries.get(k)!, m);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };
  const tube = (p: THREE.Object3D, pts: Vec3[], r: number, m: THREE.Material = M.chrome) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)));
    const o = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 7), r, 8, false), m);
    o.castShadow = true;
    p.add(o);
    return o;
  };
  const screw = (p: THREE.Object3D, x: number, y: number, z: number) => {
    cyl(p, 0.055, 0.026, x, y, z, M.chrome, 0.055, 12);
    box(p, 0.068, 0.005, 0.009, x, y + 0.014, z, M.dark, 0);
  };
  const canvasTexture = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return { texture, ctx, w, h };
  };
  type Painted = ReturnType<typeof canvasTexture>;
  const print = (ctx: CanvasRenderingContext2D, txt: string, x: number, y: number, size = 20, color = '#f4f1ea', weight = 500) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    ctx.fillText(txt, x, y);
  };
  const screen = (p: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, tex: THREE.Texture) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };

  // ---- plate ------------------------------------------------------------------
  const machine = new THREE.Group();
  scene.add(machine);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.ShadowMaterial({ opacity: 0.23 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.43;
  floor.receiveShadow = true;
  scene.add(floor);
  {
    const shadow = canvasTexture(128, 128);
    const g = shadow.ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.8)');
    g.addColorStop(0.55, 'rgba(0,0,0,.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    shadow.ctx.fillStyle = g;
    shadow.ctx.fillRect(0, 0, 128, 128);
    shadow.texture.needsUpdate = true;
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 13),
      new THREE.MeshBasicMaterial({ map: shadow.texture, transparent: true, depthWrite: false, opacity: 0.65 }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = -0.415;
    scene.add(contact);
  }
  box(machine, 12.8, 0.38, 8.25, 0, -0.09, 0, M.base, 0.17);
  box(machine, 12.6, 0.055, 8.08, 0, 0.13, 0, M.edge, 0.11);
  box(machine, 12.49, 0.09, 7.96, 0, 0.19, 0, M.body, 0.1);
  box(machine, 12.55, 0.027, 8.02, 0, -0.19, 0, M.dark, 0.06);
  box(machine, 11.9, 0.026, 0.032, 0, -0.17, 4.115, M.light, 0.01);
  for (const x of [-5.6, 5.6])
    for (const z of [-3.35, 3.35]) {
      cyl(machine, 0.39, 0.25, x, -0.31, z, M.rubber);
      cyl(machine, 0.29, 0.09, x, -0.4, z, M.dark);
    }
  for (const x of [-6.02, 6.02]) for (const z of [-3.73, 3.73]) screw(machine, x, 0.255, z);

  // Faint drafting rings under the machine.
  {
    const pts: THREE.Vector3[] = [];
    for (const r of [7.5, 8.1])
      for (let i = 0; i < 120; i++)
        for (const j of [i, i + 1]) {
          const a = (j / 120) * TAU;
          pts.push(new THREE.Vector3(Math.cos(a) * r, -0.4, Math.sin(a) * r * 0.72));
        }
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * TAU;
      const len = i % 4 === 0 ? 0.16 : 0.07;
      pts.push(
        new THREE.Vector3(Math.cos(a) * 8.1, -0.395, Math.sin(a) * 8.1 * 0.72),
        new THREE.Vector3(Math.cos(a) * (8.1 + len), -0.395, Math.sin(a) * (8.1 + len) * 0.72),
      );
    }
    scene.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x69717a, transparent: true, opacity: 0.12 }),
      ),
    );
  }

  // ---- stations ---------------------------------------------------------------
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
  const shell = <T extends THREE.Material>(m: T): T => {
    const s = m.clone() as T;
    s.clippingPlanes = [cutPlane];
    s.clipShadows = true;
    s.side = THREE.DoubleSide;
    return s;
  };
  const S = { body: shell(M.body), ivory: shell(M.ivory), amber: shell(M.amber) };

  const gears: { g: THREE.Group; axis: 'y' | 'z'; speed: number }[] = [];
  const gear = (p: THREE.Object3D, x: number, y: number, z: number, r = 0.3, vertical = false, speed = 1.1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    const inner = new THREE.Group();
    if (vertical) inner.rotation.x = Math.PI / 2;
    g.add(inner);
    cyl(inner, r, 0.09, 0, 0, 0, M.copper);
    cyl(inner, r * 0.66, 0.105, 0, 0, 0, M.dark);
    cyl(inner, r * 0.22, 0.14, 0, 0, 0, M.chrome);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const b = box(inner, r * 0.26, 0.085, r * 0.2, Math.cos(a) * r, 0, Math.sin(a) * r, M.copper, 0.008);
      b.rotation.y = -a;
    }
    g.userData.moving = true;
    gears.push({ g, axis: vertical ? 'z' : 'y', speed });
    return g;
  };

  // Stations sit on an ellipse round the belt; the packet visits them in order.
  const STATION_ANGLES: Record<StationId, number> = { goal: 162, planner: 234, tools: 306, writer: 18, checker: 90 };
  type Station = {
    id: StationId;
    name: string;
    desc: string;
    index: number;
    group: THREE.Group;
    base: THREE.Vector3;
    glowMat: THREE.MeshStandardMaterial;
    label: HTMLDivElement;
    screen: Painted;
    content: ScreenContent;
    state: StationState;
  };
  const stations: Station[] = [];

  const labels = document.createElement('div');
  labels.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;';
  root.appendChild(labels);
  cleanups.push(() => labels.remove());

  const tooltip = document.createElement('div');
  tooltip.style.cssText =
    'position:absolute;pointer-events:none;z-index:10;opacity:0;transition:opacity .15s;padding:10px 13px;border:1px solid #ffffff1a;background:#171a20ed;backdrop-filter:blur(12px);border-radius:8px;max-width:240px;color:#f4f1ea;font-size:12px;line-height:1.45;';
  root.appendChild(tooltip);
  cleanups.push(() => tooltip.remove());

  const paintScreen = (st: Station) => {
    const { ctx, w, h, texture } = st.screen;
    const c = st.content;
    const accent = st.state === 'bad' ? '#ff6b57' : st.state === 'good' ? '#5fe08f' : st.state === 'off' ? '#55606a' : '#ff7a1a';
    ctx.fillStyle = st.state === 'off' ? '#0d1114' : '#111b20';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 8, h);
    print(ctx, c.title, 30, 50, 26, '#c7d2cf', 650);
    if (c.status) {
      ctx.font = `600 18px ${fontFamily}`;
      const tw = ctx.measureText(c.status).width;
      ctx.fillStyle = '#1d2a2e';
      ctx.beginPath();
      ctx.roundRect(w - tw - 52, 24, tw + 28, 34, 17);
      ctx.fill();
      print(ctx, c.status, w - tw - 38, 48, 18, TONE[c.statusTone ?? 'accent'], 600);
    }
    ctx.fillStyle = '#26363a';
    ctx.fillRect(30, 72, w - 60, 2);
    // Word-wrapped lines.
    let y = 112;
    const maxW = w - 70;
    ctx.font = `500 24px ${fontFamily}`;
    for (const line of c.lines) {
      const words = line.text.split(' ');
      let row = '';
      const rows: string[] = [];
      for (const word of words) {
        const next = row ? `${row} ${word}` : word;
        if (ctx.measureText(next).width > maxW && row) {
          rows.push(row);
          row = word;
        } else row = next;
      }
      if (row) rows.push(row);
      for (const r of rows) {
        if (y > h - 18) break;
        if (line.tone === 'bad') {
          ctx.fillStyle = 'rgba(255,107,87,0.16)';
          ctx.font = `500 24px ${fontFamily}`;
          ctx.fillRect(28, y - 24, ctx.measureText(r).width + 8, 32);
        }
        print(ctx, r, 32, y, 24, TONE[line.tone ?? 'normal'], 500);
        y += 33;
      }
      y += 8;
    }
    texture.needsUpdate = true;
  };

  STATIONS.forEach((def, i) => {
    const a = THREE.MathUtils.degToRad(STATION_ANGLES[def.id]);
    const pos = new THREE.Vector3(Math.cos(a) * 4.85, 0.29, Math.sin(a) * 3.0);
    const group = new THREE.Group();
    group.position.copy(pos);
    machine.add(group);
    const glowMat = M.light.clone();
    glowMat.emissiveIntensity = 0.5;
    box(group, 2.05, 0.12, 1.78, 0, 0.03, 0, M.dark, 0.1);
    box(group, 1.97, 0.03, 1.7, 0, 0.12, 0, glowMat, 0.09);
    box(group, 2.03, 0.17, 1.75, 0, 0.215, 0, M.body, 0.1);
    for (const x of [-0.85, 0.85]) for (const z of [-0.7, 0.7]) screw(group, x, 0.311, z);
    // Inside every shell: gears and a heat sink, shown by the cutaway.
    gear(group, -0.35, 0.45, 0, 0.27);
    gear(group, 0.22, 0.45, 0.12, 0.21);
    box(group, 0.6, 0.15, 0.36, 0.52, 0.47, -0.33, M.dark);
    for (let j = 0; j < 6; j++) box(group, 0.025, 0.16, 0.37, 0.3 + j * 0.08, 0.47, -0.33, M.edge, 0.004);
    tube(group, [[-0.7, 0.4, -0.4], [-0.55, 0.48, 0.4], [0.35, 0.45, 0.6], [0.7, 0.58, 0.23]], 0.023, M.light);
    const plaque = canvasTexture(512, 116);
    plaque.ctx.fillStyle = '#151a20';
    plaque.ctx.fillRect(0, 0, 512, 116);
    print(plaque.ctx, String(i + 1).padStart(2, '0'), 24, 76, 42, '#ff7a1a', 550);
    print(plaque.ctx, def.name.toUpperCase(), 111, 73, 35, '#d7d9d7', 550);
    plaque.texture.needsUpdate = true;
    screen(group, 1.54, 0.345, 0, 0.27, 0.891, plaque.texture);

    const label = document.createElement('div');
    label.style.cssText = 'position:absolute;left:0;top:0;opacity:0;transition:opacity .3s;will-change:transform;min-width:130px;';
    label.innerHTML = `<div style="height:22px;width:1px;margin-left:10px;background:linear-gradient(#ff7a1a00,#ff7a1a90)"></div><div style="background:#14171bee;border:1px solid #ff7a1a40;border-radius:6px;padding:8px 12px;color:#f4f1ea"><div style="font-weight:600;font-size:12px;white-space:nowrap"><span style="color:#ff7a1a;font-size:10px;margin-right:8px">${String(i + 1).padStart(2, '0')}</span>${def.name}</div><div style="font-size:10px;color:#9aa0a8;margin-top:4px;max-width:180px;white-space:normal">${def.desc}</div></div>`;
    labels.appendChild(label);

    stations.push({
      ...def,
      index: i,
      group,
      base: pos.clone(),
      glowMat,
      label,
      screen: canvasTexture(640, 400),
      content: IDLE_SCREENS[def.id],
      state: 'idle',
    });
  });
  const byId = (id: StationId) => stations.find((s) => s.id === id)!;

  // 01 Goal: an inbox cabinet with a request screen and a beacon.
  const goal = byId('goal');
  let beacon: THREE.Mesh;
  {
    const g = goal.group;
    box(g, 1.75, 1.6, 1.02, 0, 1.15, -0.13, S.body, 0.12);
    box(g, 1.58, 0.13, 1.09, 0, 1.99, -0.13, S.amber, 0.04);
    box(g, 1.5, 0.95, 0.055, 0, 1.25, 0.405, M.dark, 0.025);
    screen(g, 1.42, 0.888, 0, 1.25, 0.44, goal.screen.texture);
    box(g, 1.27, 0.075, 0.29, 0, 0.6, 0.55, M.chrome, 0.02);
    cyl(g, 0.03, 0.6, 0.6, 2.35, -0.3, M.chrome);
    beacon = ball(g, 0.08, 0.6, 2.69, -0.3, M.light.clone());
    beacon.userData.moving = true;
    tube(g, [[0.69, 0.43, -0.2], [0.89, 0.65, -0.2], [0.89, 1.7, -0.2], [0.65, 1.9, -0.2]], 0.033, M.chrome);
  }

  // 02 Planner: a console with a checklist screen and flip switches.
  const planner = byId('planner');
  const toggles: THREE.Mesh[] = [];
  {
    const g = planner.group;
    box(g, 1.9, 0.66, 1.36, 0, 0.67, -0.04, S.body, 0.11);
    const top = new THREE.Group();
    top.position.set(0, 1.01, -0.08);
    top.rotation.x = -0.32;
    g.add(top);
    box(top, 1.76, 0.12, 1.27, 0, 0, 0, S.ivory, 0.04);
    const s = screen(top, 1.56, 0.975, 0, 0.067, -0.12, planner.screen.texture);
    s.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const x = -0.57 + i * 0.38;
      cyl(top, 0.074, 0.035, x, 0.1, 0.5, M.dark);
      const t = cyl(top, 0.025, 0.15, x, 0.19, 0.5, M.chrome);
      t.userData.moving = true;
      toggles.push(t);
    }
    cyl(g, 0.075, 0.06, 0.77, 1.05, -0.62, M.green);
    for (let i = 0; i < 7; i++) box(g, 0.55, 0.027, 0.02, 0, 0.46 + i * 0.05, 0.655, M.dark, 0.003);
  }

  // 03 Tools: exposed gears, a search dish and a results board.
  const tools = byId('tools');
  let dish: THREE.Group;
  {
    const g = tools.group;
    box(g, 1.8, 0.6, 1.3, 0, 0.62, 0.05, S.ivory, 0.1);
    box(g, 1.85, 1.15, 0.14, 0, 1.55, -0.5, S.body, 0.05);
    box(g, 1.7, 1.03, 0.04, 0, 1.55, -0.42, M.dark, 0.02);
    screen(g, 1.62, 1.0, 0, 1.55, -0.395, tools.screen.texture);
    gear(g, -0.55, 1.0, 0.25, 0.3, false, 1.6);
    gear(g, 0.02, 1.0, 0.38, 0.22, false, -2.2);
    gear(g, -0.3, 1.0, 0.65, 0.16, false, 3);
    dish = new THREE.Group();
    dish.position.set(0.62, 1.0, 0.35);
    dish.userData.moving = true;
    g.add(dish);
    cyl(dish, 0.04, 0.5, 0, 0.25, 0, M.chrome);
    const cone = cyl(dish, 0.32, 0.12, 0, 0.55, 0, M.chrome, 0.06, 32);
    cone.rotation.x = 0.6;
    ball(dish, 0.05, 0, 0.62, 0.08, M.light);
    for (const x of [-0.85, 0.85]) cyl(g, 0.045, 1.15, x, 1.55, -0.5, M.chrome);
  }

  // 04 Writer: a sheet of paper with a print head typing across it.
  const writer = byId('writer');
  let printhead: THREE.Group;
  {
    const g = writer.group;
    box(g, 1.74, 0.42, 1.33, 0, 0.55, -0.05, S.ivory, 0.13);
    box(g, 1.82, 1.18, 0.12, 0, 1.43, -0.42, S.body, 0.05);
    screen(g, 1.66, 1.04, 0, 1.43, -0.355, writer.screen.texture);
    for (const x of [-0.95, 0.95]) {
      cyl(g, 0.065, 1.9, x, 1.3, -0.2, M.chrome);
    }
    box(g, 2.06, 0.18, 0.28, 0, 2.18, -0.2, S.amber, 0.045);
    box(g, 1.85, 0.05, 0.05, 0, 2.06, -0.06, M.chrome, 0.01);
    printhead = new THREE.Group();
    printhead.position.set(0, 1.98, -0.12);
    printhead.userData.moving = true;
    g.add(printhead);
    box(printhead, 0.32, 0.22, 0.3, 0, 0, 0, M.body, 0.04);
    cyl(printhead, 0.07, 0.12, 0, -0.15, 0.03, M.chrome, 0.03);
    box(printhead, 0.18, 0.035, 0.02, 0, 0.05, 0.155, M.light, 0.008);
    for (let i = 0; i < 5; i++) box(g, 0.08, 0.03, 0.22, -0.38 + i * 0.19, 0.775, 0.25, M.edge, 0.005);
  }

  // 05 Checker: an arch with a sweeping magnifier and a verdict lamp.
  const checker = byId('checker');
  let magnifier: THREE.Group;
  const lampMat = M.light.clone();
  {
    const g = checker.group;
    box(g, 1.9, 0.38, 1.3, 0, 0.5, -0.05, S.body, 0.1);
    for (const x of [-0.88, 0.88]) box(g, 0.16, 1.7, 0.16, x, 1.5, -0.45, S.ivory, 0.04);
    box(g, 1.92, 0.16, 0.2, 0, 2.38, -0.45, S.ivory, 0.04);
    box(g, 1.46, 0.95, 0.1, 0, 1.45, -0.48, S.body, 0.04);
    screen(g, 1.38, 0.86, 0, 1.45, -0.425, checker.screen.texture);
    ball(g, 0.12, 0, 2.6, -0.45, lampMat);
    magnifier = new THREE.Group();
    magnifier.userData.moving = true;
    magnifier.position.set(0, 1.25, 0.25);
    g.add(magnifier);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 10, 40), M.chrome);
    magnifier.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), M.glass);
    magnifier.add(lens);
    const handle = cyl(magnifier, 0.035, 0.42, 0.26, -0.26, 0, M.dark);
    handle.rotation.z = Math.PI / 4;
  }

  // ---- conveyor -----------------------------------------------------------------
  const pathPts: THREE.Vector3[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    pathPts.push(new THREE.Vector3(Math.cos(a) * 3.1, 0.84, Math.sin(a) * 1.45));
  }
  const path = new THREE.CatmullRomCurve3(pathPts, true, 'catmullrom', 0.5);
  const belt = new THREE.Group();
  machine.add(belt);
  const frameMesh = new THREE.Mesh(new THREE.TubeGeometry(path, 150, 0.35, 8, true), M.dark);
  frameMesh.scale.y = 0.3;
  frameMesh.position.y = 0.51;
  belt.add(frameMesh);
  const beltCount = 120;
  const beltSlats = new THREE.InstancedMesh(boxGeo(0.135, 0.065, 0.63, 0.012), M.body, beltCount);
  beltSlats.receiveShadow = true;
  beltSlats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  belt.add(beltSlats);
  const dummy = new THREE.Object3D();
  const pVec = new THREE.Vector3();
  const tVec = new THREE.Vector3();
  const updateBelt = (offset: number) => {
    for (let i = 0; i < beltCount; i++) {
      const u = (((i / beltCount + offset) % 1) + 1) % 1;
      path.getPointAt(u, pVec);
      path.getTangentAt(u, tVec);
      dummy.position.copy(pVec);
      dummy.rotation.set(0, -Math.atan2(tVec.z, tVec.x), 0);
      dummy.updateMatrix();
      beltSlats.setMatrixAt(i, dummy.matrix);
    }
    beltSlats.instanceMatrix.needsUpdate = true;
  };
  updateBelt(0);
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      path.getPointAt(i / 160, pVec);
      path.getTangentAt(i / 160, tVec);
      pts.push(pVec.clone().add(new THREE.Vector3(-tVec.z * 0.36 * side, 0.09, tVec.x * 0.36 * side)));
    }
    belt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.028, 6, false), M.chrome));
  }
  for (let i = 0; i < 12; i++) {
    const p = path.getPointAt(i / 12);
    cyl(belt, 0.045, 0.43, p.x, 0.53, p.z, M.chrome);
  }
  // Copper lines between neighbouring station footings.
  for (let i = 0; i < stations.length; i++) {
    const a = stations[i].base;
    const b = stations[(i + 1) % stations.length].base;
    const mid = a.clone().lerp(b, 0.5).multiplyScalar(0.82);
    const curve = new THREE.CatmullRomCurve3([a.clone().setY(0.36), mid.setY(0.34), b.clone().setY(0.36)]);
    machine.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.045, 8, false), M.copper));
  }

  const nearestPort = (x: number, z: number) => {
    let best = 0;
    let dist = Infinity;
    for (let i = 0; i < 400; i++) {
      const p = path.getPointAt(i / 400);
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < dist) {
        dist = d;
        best = i / 400;
      }
    }
    return best;
  };
  const ports = Object.fromEntries(stations.map((s) => [s.id, nearestPort(s.base.x, s.base.z)])) as Record<StationId, number>;

  // ---- the packet ---------------------------------------------------------------
  const packet = new THREE.Group();
  packet.userData.moving = true;
  packet.visible = false;
  machine.add(packet);
  const packetFrameMat = M.ivory.clone();
  box(packet, 0.56, 0.78, 0.045, 0, 0, 0, packetFrameMat, 0.024);
  const packetTex = canvasTexture(256, 352);
  const packetFace = screen(packet, 0.52, 0.715, 0, 0, 0.026, packetTex.texture);
  (packetFace.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.44, 48), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.4;
  packet.add(halo);
  const packetLight = new THREE.PointLight(0xff7a1a, 0, 4, 2);
  packetLight.position.set(0, 0.2, 0.5);
  packet.add(packetLight);
  let packetTone: PacketLook['tone'] = 'normal';
  const paintPacket = (look: PacketLook) => {
    const { ctx } = packetTex;
    const color = look.tone === 'bad' ? '#ff6b57' : look.tone === 'good' ? '#5fe08f' : '#ff7a1a';
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, 256, 352);
    ctx.fillStyle = color;
    ctx.fillRect(16, 16, 224, 150);
    print(ctx, look.label, 22, 214, look.label.length > 10 ? 24 : 30, '#2a2f2c', 700);
    if (look.sub) {
      const words = look.sub.split(' ');
      let row = '';
      let y = 252;
      ctx.font = `500 17px ${fontFamily}`;
      for (const w of words) {
        const next = row ? `${row} ${w}` : w;
        if (ctx.measureText(next).width > 212 && row) {
          print(ctx, row, 22, y, 17, '#5d6560');
          y += 24;
          row = w;
        } else row = next;
      }
      if (row) print(ctx, row, 22, y, 17, '#5d6560');
    }
    // A simple glyph per tone.
    ctx.strokeStyle = '#1f2523';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (look.tone === 'good') {
      ctx.moveTo(90, 92);
      ctx.lineTo(118, 120);
      ctx.lineTo(170, 64);
    } else if (look.tone === 'bad') {
      ctx.moveTo(98, 60);
      ctx.lineTo(158, 120);
      ctx.moveTo(158, 60);
      ctx.lineTo(98, 120);
    } else {
      for (let i = 0; i < 3; i++) {
        ctx.moveTo(78, 60 + i * 30);
        ctx.lineTo(178 - i * 22, 60 + i * 30);
      }
    }
    ctx.stroke();
    packetTex.texture.needsUpdate = true;
    packetTone = look.tone;
    const hex = look.tone === 'bad' ? 0xff5040 : look.tone === 'good' ? 0x3eea80 : 0xff7a1a;
    haloMat.color.setHex(hex);
    packetLight.color.setHex(hex);
    packetFrameMat.emissive.setHex(look.tone === 'normal' ? 0x000000 : hex);
    packetFrameMat.emissiveIntensity = look.tone === 'normal' ? 0 : 0.45;
  };
  paintPacket({ label: 'REQUEST', tone: 'normal' });

  // Packet motion. Every move resolves a promise when it lands.
  type Motion =
    | { kind: 'idle' }
    | { kind: 'move'; from: number; to: number; t: number; dur: number; resolve: () => void }
    | { kind: 'drop'; at: StationId; t: number; dur: number; resolve: () => void }
    | { kind: 'ship'; t: number; dur: number; resolve: () => void };
  let motion: Motion = { kind: 'idle' };
  let packetU = 0;
  const waits: { until: number; resolve: () => void }[] = [];

  // ---- state ----------------------------------------------------------------------
  let mode: SceneMode = 'assembled';
  let cameraMode: SceneCamera = 'overview';
  let paused = false;
  let simTime = 0;
  let spread = 0;
  let selected: StationId = 'goal';
  let hovered: StationId | null = null;
  let beltOffset = 0;
  let width = W();
  let height = H();
  let mobile = width <= 700;
  let lastInteraction = performance.now();
  let dragging = false;
  let wasDragged = false;
  let downX = 0;
  let downY = 0;
  let cameraAnimating = true;
  let visible = true;
  let contextLost = false;
  let sized = false;
  let readySent = false;
  let baseDistance = 25;
  const desiredPosition = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3(0, 1, 0);
  const viewDirection = new THREE.Vector3(10.5, 10.8, 17).normalize();

  stations.forEach(paintScreen);

  function setCameraGoal() {
    const expand = mode === 'stations' ? 1.2 : 1;
    if (cameraMode === 'station') {
      const s = byId(selected);
      desiredTarget.copy(s.group.position).add(new THREE.Vector3(0, 1.25, 0));
      desiredPosition.copy(desiredTarget).addScaledVector(viewDirection, mobile ? 8 : 10);
    } else if (cameraMode === 'follow' && packet.visible) {
      desiredTarget.copy(packet.position);
      desiredPosition.copy(desiredTarget).addScaledVector(viewDirection, mobile ? 11 : 14);
    } else {
      desiredTarget.set(0, 1, 0);
      const d = baseDistance * expand;
      if (cameraMode === 'side') desiredPosition.set(13, 5, 20).normalize().multiplyScalar(d).add(desiredTarget);
      else if (cameraMode === 'top') desiredPosition.set(0.01, d, 0.8).add(desiredTarget);
      else desiredPosition.copy(viewDirection).multiplyScalar(d).add(desiredTarget);
    }
  }

  function layoutCamera() {
    if (!W() || !H()) return;
    const first = !sized;
    sized = true;
    width = W();
    height = H();
    mobile = width <= 700;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const horizontal = 14.5 / (2 * tanHalf * camera.aspect * (mobile ? 0.95 : 0.8));
    const vertical = 10.5 / (2 * tanHalf * 0.8);
    baseDistance = Math.max(horizontal, vertical);
    controls.maxDistance = Math.max(55, baseDistance * 1.6);
    camera.updateProjectionMatrix();
    setCameraGoal();
    cameraAnimating = true;
    if (first) {
      camera.position.copy(desiredPosition);
      controls.target.copy(desiredTarget);
      controls.update();
      cameraAnimating = false;
    }
  }
  layoutCamera();
  listen(window, 'resize', layoutCamera);
  const resizeObserver = new ResizeObserver(() => layoutCamera());
  resizeObserver.observe(root);
  cleanups.push(() => resizeObserver.disconnect());

  controls.addEventListener('start', () => {
    dragging = true;
    cameraAnimating = false;
    lastInteraction = performance.now();
  });
  controls.addEventListener('end', () => {
    dragging = false;
    lastInteraction = performance.now();
  });

  // ---- picking ----------------------------------------------------------------
  stations.forEach((s) => s.group.traverse((o) => (o.userData.station = s.id)));
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const local = (e: PointerEvent) => {
    const r = root.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const hitStation = (x: number, y: number) => {
    pointer.set((x / width) * 2 - 1, (-y / height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(stations.map((s) => s.group), true);
    return hits.length ? stations.find((s) => s.id === hits[0].object.userData.station) ?? null : null;
  };
  listen(renderer.domElement, 'pointermove', (e: PointerEvent) => {
    const [x, y] = local(e);
    if (Math.hypot(x - downX, y - downY) > 5) wasDragged = true;
    if (dragging) return;
    const s = hitStation(x, y);
    hovered = s ? s.id : null;
    renderer.domElement.style.cursor = s ? 'pointer' : 'grab';
    tooltip.style.opacity = s ? '1' : '0';
    if (s) {
      tooltip.innerHTML = `<strong style="font-weight:600"><span style="color:#ff7a1a;font-size:10px;margin-right:8px">${String(s.index + 1).padStart(2, '0')}</span>${s.name}</strong><div style="color:#9ba0a8;font-size:11px;margin-top:5px">${s.desc}</div>`;
      tooltip.style.left = `${Math.min(width - 255, Math.max(10, x + 16))}px`;
      tooltip.style.top = `${Math.max(10, Math.min(height - 95, y - 65))}px`;
    }
  });
  listen(renderer.domElement, 'pointerleave', () => {
    hovered = null;
    tooltip.style.opacity = '0';
  });
  listen(renderer.domElement, 'pointerdown', (e: PointerEvent) => {
    [downX, downY] = local(e);
    wasDragged = false;
    tooltip.style.opacity = '0';
  });
  listen(renderer.domElement, 'pointerup', (e: PointerEvent) => {
    if (wasDragged) return;
    const [x, y] = local(e);
    const s = hitStation(x, y);
    if (!s) return;
    api.focusStation(s.id);
    options.onStation?.(s.id);
  });
  listen(document, 'visibilitychange', () => {
    visible = !document.hidden;
    lastFrame = performance.now();
  });
  const io = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting && !document.hidden;
    lastFrame = performance.now();
  }, { threshold: 0.01 });
  io.observe(renderer.domElement);
  cleanups.push(() => io.disconnect());
  listen(renderer.domElement, 'webglcontextlost', (e: Event) => {
    e.preventDefault();
    contextLost = true;
    options.onError?.('The graphics context was interrupted. It comes back on its own once WebGL is available again.');
  });
  listen(renderer.domElement, 'webglcontextrestored', () => {
    contextLost = false;
    lastFrame = performance.now();
  });

  // ---- merge static geometry ---------------------------------------------------
  const compact = (group: THREE.Object3D) => {
    for (const child of [...group.children]) if ((child as THREE.Group).isGroup && !child.userData.moving) compact(child);
    const buckets = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
    for (const object of group.children) {
      const child = object as THREE.Mesh<THREE.BufferGeometry, THREE.Material> & { isInstancedMesh?: boolean };
      if (!child.isMesh || child.isInstancedMesh || child.userData.moving || Array.isArray(child.material)) continue;
      const k = child.material.uuid;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k)!.push(child);
    }
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => {
        m.updateMatrix();
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        return g.applyMatrix4(m.matrix);
      });
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, list[0].material);
      mesh.castShadow = list.some((x) => x.castShadow);
      mesh.receiveShadow = list.some((x) => x.receiveShadow);
      list.forEach((m) => group.remove(m));
      group.add(mesh);
    }
  };
  compact(machine);
  stations.forEach((s) => s.group.traverse((o) => (o.userData.station = s.id)));

  // ---- animation -----------------------------------------------------------------
  const anchor = new THREE.Vector3();
  const scratch = new THREE.Vector3();
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  let lastFrame = performance.now();
  let rafId = 0;
  let frameCount = 0;
  let measureTime = 0;
  let pixelRatio = renderer.getPixelRatio();

  const placeOnBelt = (u: number) => {
    path.getPointAt((((u % 1) + 1) % 1), packet.position);
    packet.position.x *= 1 + spread * 0.12;
    packet.position.z *= 1 + spread * 0.15;
    packet.position.y += 0.47;
    packet.rotation.set(0, 0, 0);
  };

  function animate(now: number) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.max(0, Math.min((now - lastFrame) / 1000, 0.045));
    lastFrame = now;
    if (!visible || contextLost) return;
    if (!paused) simTime += dt;
    const t = simTime;
    const smooth = 1 - Math.exp(-dt * 5);
    const step = paused ? 0 : dt;

    // Waits run on the scene clock, so pausing pauses the story too.
    for (let i = waits.length - 1; i >= 0; i--) {
      if (simTime >= waits[i].until) {
        const w = waits.splice(i, 1)[0];
        w.resolve();
      }
    }

    spread = THREE.MathUtils.lerp(spread, mode === 'stations' ? 1 : 0, smooth);
    cutPlane.constant = THREE.MathUtils.lerp(cutPlane.constant, mode === 'cutaway' ? 0.99 : 10, smooth);
    stations.forEach((s, i) => {
      s.group.position.copy(s.base);
      s.group.position.x *= 1 + spread * 0.22;
      s.group.position.z *= 1 + spread * 0.3;
      s.group.position.y += spread * (i % 2 ? 0.32 : 0.55);
      const pulse = Math.pow(Math.max(0, Math.sin((t * TAU) / 4 - i * 0.9)), 7);
      let target = 0.55 + pulse * 0.65;
      if (s.state === 'active') target = 3.2 + Math.sin(t * 6) * 0.6;
      if (s.state === 'off') target = 0.04;
      if (s.state === 'bad' || s.state === 'good') target = 3;
      if (hovered === s.id || (cameraMode === 'station' && selected === s.id)) target = Math.max(target, 3.5);
      s.glowMat.emissiveIntensity = THREE.MathUtils.lerp(s.glowMat.emissiveIntensity, target, smooth);
      const hex = s.state === 'bad' ? 0xff4a3a : s.state === 'good' ? 0x3eea80 : 0xff7a1a;
      s.glowMat.emissive.setHex(hex);
      s.glowMat.color.setHex(hex);
    });
    belt.scale.set(1 + spread * 0.12, 1, 1 + spread * 0.15);

    const busy = (id: StationId) => byId(id).state === 'active';
    gears.forEach(({ g, axis, speed }, i) => {
      const boost = g.parent === tools.group && busy('tools') ? 4 : 1;
      g.rotation[axis] += step * speed * boost * (i % 2 ? -1 : 1);
    });
    toggles.forEach((o, i) => (o.rotation.x = Math.sin(t * (busy('planner') ? 9 : 1.6) + i) > 0 ? -0.4 : 0.4));
    printhead.position.x = Math.sin(t * (busy('writer') ? 7 : 1.5)) * 0.72;
    printhead.position.y = 1.98 + Math.sin(t * 3) * 0.03;
    dish.rotation.y = t * (busy('tools') ? 3 : 0.5);
    const checking = busy('checker');
    magnifier.position.x = Math.sin(t * (checking ? 2.6 : 0.7)) * 0.55;
    magnifier.position.y = 1.35 + Math.cos(t * (checking ? 3.4 : 0.9)) * 0.22;
    const checkerState = checker.state;
    lampMat.emissive.setHex(checkerState === 'off' ? 0x111111 : checkerState === 'bad' ? 0xff3b2b : checkerState === 'good' ? 0x3eea80 : 0xff7a1a);
    lampMat.color.copy(lampMat.emissive);
    lampMat.emissiveIntensity = checkerState === 'off' ? 0 : 1.2 + (checking ? Math.sin(t * 10) * 0.8 : 0);
    (beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = busy('goal') ? 1.5 + Math.sin(t * 12) * 1.2 : 0.8 + Math.sin(t * 2) * 0.4;

    // Packet.
    let beltSpeed = 0.012;
    if (motion.kind === 'move') {
      motion.t += step;
      const f = motion.dur ? Math.min(1, motion.t / motion.dur) : 1;
      packetU = THREE.MathUtils.lerp(motion.from, motion.to, ease(f));
      placeOnBelt(packetU);
      beltSpeed = (motion.to - motion.from) / Math.max(0.2, motion.dur);
      if (f >= 1) {
        const done = motion.resolve;
        motion = { kind: 'idle' };
        done();
      }
    } else if (motion.kind === 'drop') {
      motion.t += step;
      const f = motion.dur ? Math.min(1, motion.t / motion.dur) : 1;
      const s = byId(motion.at);
      packetU = ports[motion.at];
      placeOnBelt(packetU);
      scratch.copy(s.group.position).add(new THREE.Vector3(0, 2.4, 0.5));
      packet.position.lerp(scratch, 1 - ease(f));
      packet.rotation.z = Math.sin(f * Math.PI) * -0.25;
      packet.scale.setScalar(0.3 + 0.7 * Math.min(1, f * 2));
      if (f >= 1) {
        packet.scale.setScalar(1);
        const done = motion.resolve;
        motion = { kind: 'idle' };
        done();
      }
    } else if (motion.kind === 'ship') {
      motion.t += step;
      const f = motion.dur ? Math.min(1, motion.t / motion.dur) : 1;
      placeOnBelt(packetU);
      packet.position.y += ease(f) * 2.6;
      packet.rotation.y = f * TAU;
      packet.scale.setScalar(Math.max(0.01, 1 - f * 0.9));
      if (f >= 1) {
        packet.visible = false;
        packet.scale.setScalar(1);
        const done = motion.resolve;
        motion = { kind: 'idle' };
        done();
      }
    } else if (packet.visible) {
      placeOnBelt(packetU);
      packet.position.y += Math.sin(t * 2.4) * 0.03;
    }
    halo.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    packetLight.intensity = packet.visible && packetTone !== 'normal' ? 5 + Math.sin(t * 8) * 2 : 0;
    beltOffset += step * beltSpeed;
    updateBelt(beltOffset);

    if (cameraMode === 'follow' && packet.visible && !dragging) {
      setCameraGoal();
      cameraAnimating = true;
    } else if (cameraMode === 'station' && cameraAnimating) setCameraGoal();
    if (cameraAnimating && !dragging) {
      const speed = 1 - Math.exp(-dt * (cameraMode === 'follow' ? 2.2 : 3));
      camera.position.lerp(desiredPosition, speed);
      controls.target.lerp(desiredTarget, speed);
      if (cameraMode !== 'follow' && camera.position.distanceTo(desiredPosition) < 0.015 && controls.target.distanceTo(desiredTarget) < 0.015)
        cameraAnimating = false;
    }
    controls.autoRotate =
      !paused && !reduceMotion && !dragging && !cameraAnimating && cameraMode === 'overview' && now - lastInteraction > 6500;
    controls.autoRotateSpeed = 0.24;
    controls.update(dt);

    stations.forEach((s, i) => {
      const show = mode === 'stations';
      s.label.style.opacity = show ? '1' : '0';
      if (!show) return;
      anchor.copy(s.group.position).add(new THREE.Vector3(0, 2.6, 0)).project(camera);
      const offsets = [[-60, -10], [-30, -40], [10, -40], [20, -10], [-20, 30]];
      const x = THREE.MathUtils.clamp((anchor.x * 0.5 + 0.5) * width - 40 + offsets[i][0], 8, width - 200);
      const y = THREE.MathUtils.clamp((-anchor.y * 0.5 + 0.5) * height - 60 + offsets[i][1], 8, height - 110);
      s.label.style.transform = `translate(${x}px,${y}px)`;
    });

    renderer.render(scene, camera);
    if (!readySent && sized) {
      readySent = true;
      options.onReady?.();
    }
    if (!paused) {
      frameCount++;
      measureTime += dt;
      if (measureTime > 4) {
        if (frameCount / measureTime < 43 && pixelRatio > 1) {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          renderer.setPixelRatio(pixelRatio);
        }
        frameCount = 0;
        measureTime = 0;
      }
    }
  }

  const dur = (seconds: number) => (reduceMotion ? 0 : seconds);
  const settleMotion = () => {
    if (motion.kind !== 'idle') {
      const done = motion.resolve;
      motion = { kind: 'idle' };
      done();
    }
  };

  const api: FactoryApi = {
    setMode(next) {
      mode = next;
      lastInteraction = performance.now();
      setCameraGoal();
      cameraAnimating = true;
    },
    setCamera(next) {
      cameraMode = next;
      lastInteraction = performance.now();
      setCameraGoal();
      cameraAnimating = true;
      options.onCamera?.(next);
    },
    focusStation(id) {
      selected = id;
      api.setCamera('station');
    },
    setPaused(next) {
      paused = next;
    },
    setScreen(id, content) {
      const s = byId(id);
      s.content = content;
      paintScreen(s);
    },
    resetScreens() {
      stations.forEach((s) => {
        s.content = IDLE_SCREENS[s.id];
        s.state = 'idle';
        paintScreen(s);
      });
    },
    setStationState(id, state) {
      const s = byId(id);
      s.state = state;
      paintScreen(s);
    },
    setPacketLook: paintPacket,
    dropPacket(at) {
      settleMotion();
      packet.visible = true;
      return new Promise((resolve) => {
        motion = { kind: 'drop', at, t: 0, dur: dur(1.1), resolve };
      });
    },
    movePacket(to, opts) {
      settleMotion();
      const cur = ((packetU % 1) + 1) % 1;
      const target = ports[to];
      const delta = opts?.backward ? -((cur - target + 1) % 1) : (target - cur + 1) % 1;
      packetU = cur;
      return new Promise((resolve) => {
        motion = { kind: 'move', from: cur, to: cur + delta, t: 0, dur: dur(Math.max(0.8, Math.abs(delta) * 9)), resolve };
      });
    },
    shipPacket() {
      settleMotion();
      return new Promise((resolve) => {
        motion = { kind: 'ship', t: 0, dur: dur(1.4), resolve };
      });
    },
    wait(seconds) {
      return new Promise((resolve) => {
        waits.push({ until: simTime + (reduceMotion ? Math.min(seconds, 0.15) : seconds), resolve });
      });
    },
    cancel() {
      settleMotion();
      waits.splice(0).forEach((w) => w.resolve());
      packet.visible = false;
      packet.scale.setScalar(1);
    },
  };

  rafId = requestAnimationFrame(animate);
  renderer.compile(scene, camera);

  const dispose = () => {
    api.cancel();
    cancelAnimationFrame(rafId);
    for (const fn of cleanups.reverse()) fn();
    cleanups.length = 0;
    controls.dispose();
    const textures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const list = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
      for (const material of list) {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
        material.dispose();
      }
    });
    geometries.forEach((g) => g.dispose());
    textures.forEach((tx) => tx.dispose());
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };

  return { api, dispose };
}
