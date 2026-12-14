// 3D barbell scene (three.js). index.html falls back to its 2D drawing when this can't load or WebGL is missing.
// Units are metres; the platform top is y = 0.02. Plates are lathe-turned profiles, so rims, recesses and hubs catch light.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const KG = 2.20462, FLOOR = .02;
const SHAFT_R = .014, SLEEVE_R = .025, HALF = .655, IN = .685, OUT = 1.1; // Olympic bar: 2.2 m, sleeves from IN to OUT
const FULL_R = .225;                                                       // a full-size plate is 450 mm across
const BAR_Y = { bench: FLOOR + 1.0, rack: FLOOR + 1.35 };
const DIR = new THREE.Vector3(.5, .17, 1).normalize();                      // camera sits front-right, just above bar height
const back = t => { const c = 1.70158, d = t - 1; return 1 + (c + 1) * d ** 3 + c * d ** 2; }; // ease out with overshoot

function canvasTex(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// lettering painted round a plate: text on the top arc, text on the bottom arc, transparent elsewhere
function ringText(top, bottom, ink, rTop, rBot, size) {
  return canvasTex(512, 512, (x, S) => {
    x.translate(S / 2, S / 2); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    const arc = (txt, r, under) => {
      const ws = [...txt].map(ch => x.measureText(ch).width + size * .14), tot = ws.reduce((a, b) => a + b, 0);
      let a = -tot / 2 / r;
      [...txt].forEach((ch, i) => {
        const m = a + ws[i] / 2 / r; x.save();
        if (under) { x.rotate(-m); x.translate(0, r); } else { x.rotate(m); x.translate(0, -r); }
        x.fillText(ch, 0, 0); x.restore(); a += ws[i] / r;
      });
    };
    arc(top, S / 2 * rTop, false); arc(bottom, S / 2 * rBot, true);
  });
}
const woodTex = () => canvasTex(512, 1024, (x, w, h) => {
  x.fillStyle = '#c79d62'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#bf945a' : '#cfa76c'; x.fillRect(i * w / 7, 0, w / 7, h); } // boards
  x.globalAlpha = .18; x.strokeStyle = '#7a5530';
  for (let i = 0; i < 160; i++) { const X = Math.random() * w; x.lineWidth = Math.random() * 1.6 + .3; x.beginPath(); x.moveTo(X, 0); x.bezierCurveTo(X + 6, h * .3, X - 6, h * .7, X + 3, h); x.stroke(); }
  x.globalAlpha = .5; x.fillStyle = '#6b4a28'; for (let i = 1; i < 7; i++) x.fillRect(i * w / 7 - 1, 0, 2, h);
});
const tiles = () => { const t = canvasTex(512, 512, (x, w) => { x.fillStyle = '#0f1012'; x.fillRect(0, 0, w, w); x.fillStyle = '#18191c'; for (let i = 0; i < 2600; i++) x.fillRect(Math.random() * w, Math.random() * w, 1.5, 1.5); x.fillStyle = '#0b0c0d'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, w); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); return t; };
const speckle = (base, dot) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = dot;
  for (let i = 0; i < 1400; i++) x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
});
// knurled grip zones on the shaft: a checker that roughens and bumps the chrome; v runs along the bar
const knurl = () => canvasTex(64, 1024, (x, w, h) => {
  x.fillStyle = '#3a3a3a'; x.fillRect(0, 0, w, h);
  const zone = (a, b) => { for (let y = a; y < b; y += 4) for (let i = 0; i < w; i += 4) { x.fillStyle = ((y + i) / 4) % 2 ? '#9a9a9a' : '#d0d0d0'; x.fillRect(i, y, 4, 4); } };
  zone(h * .12, h * .40); zone(h * .60, h * .88);
}, false);

export function mount(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const cvs = renderer.domElement; cvs.className = 'c3d'; cvs.setAttribute('role', 'img');
  cvs.setAttribute('aria-label', 'Barbell loaded to your current PR. Drag sideways to turn it.');
  host.prepend(cvs);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(26, 2, .05, 60);

  // a spotlight over the platform pools light on the bar; key, rim and fill model it
  const spot = new THREE.SpotLight(0xfff4e6, 38, 9, .62, .7, 1.6); spot.position.set(.3, 3.6, 1.1); spot.target.position.set(0, .8, 0);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0004; spot.shadow.normalBias = .02; scene.add(spot, spot.target);
  const key = new THREE.DirectionalLight(0xfff0de, 1.4); key.position.set(2.2, 4.2, 2.6); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 12 });
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0x9db8ff, 1.4); rim.position.set(-3, 2.6, -3.2);
  const fill = new THREE.DirectionalLight(0xffffff, .35); fill.position.set(-2, 1.2, 3);
  scene.add(key, rim, fill, new THREE.HemisphereLight(0xffffff, 0x1a1a1a, .25));

  const M = {
    chrome: new THREE.MeshStandardMaterial({ color: 0xe2e6ea, metalness: 1, roughness: .14 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc7ccd2, metalness: 1, roughness: .28 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x161719, metalness: .5, roughness: .38, envMapIntensity: .9 }),
    coat: new THREE.MeshStandardMaterial({ color: 0x18191b, metalness: .4, roughness: .5, envMapIntensity: .7 }),
    pad: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: .72, envMapIntensity: .35 }),
    clip: { iron: new THREE.MeshStandardMaterial({ color: 0x2f62e0, metalness: .1, roughness: .35 }), bumper: new THREE.MeshStandardMaterial({ color: 0xd8232a, metalness: .1, roughness: .35 }) },
    wood: new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .62 }),
    mat: new THREE.MeshStandardMaterial({ map: speckle('#202124', '#2c2d31'), roughness: .95 }),
    floor: new THREE.MeshStandardMaterial({ map: tiles(), roughness: .95 }), // rubber gym tiles; the canvas edges fade into the page
  };
  const shaftMat = M.chrome.clone(); const kt = knurl(); kt.wrapS = THREE.RepeatWrapping; kt.repeat.set(5, 1);
  Object.assign(shaftMat, { roughness: .5, roughnessMap: kt, bumpMap: kt, bumpScale: 1.2 });
  const rubber = {}; const rubberOf = c => rubber[c] ||= new THREE.MeshStandardMaterial({ color: c, metalness: 0, roughness: .72 });
  M.wood.map.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
  const box = (w, h, d, m, x, y, z) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cylX = (r, a, b, m, seg = 48) => { const o = mesh(new THREE.CylinderGeometry(r, r, Math.abs(b - a), seg), m); o.rotation.z = Math.PI / 2; o.position.x = (a + b) / 2; return o; };

  // rubber-tiled gym floor; on it the platform: plywood centre, rubber either side
  const floor = mesh(new THREE.PlaneGeometry(8, 8), M.floor, false); floor.rotation.x = -Math.PI / 2; floor.position.z = -1;
  const platform = new THREE.Group();
  platform.add(box(1.0, FLOOR, 2.4, M.wood, 0, FLOOR / 2, .25), box(.75, FLOOR, 2.4, M.mat, -.875, FLOOR / 2, .25), box(.75, FLOOR, 2.4, M.mat, .875, FLOOR / 2, .25));
  scene.add(floor, platform);

  // ---- plates: lathe profiles turned round the local Y axis, then laid on the bar or on the stand
  const geo = {}, tex = {};
  function plateMesh(p, st) {
    const unit = st.unit, iron = st.style !== 'bumper', kg = unit === 'kg' ? p[0] : p[0] / KG;
    const R = FULL_R * (iron ? p[3] : p[2]), T = iron ? .016 + .0011 * kg : .028 + .0017 * kg, h = T / 2, hub = Math.max(R * .23, .042);
    const g = new THREE.Group(); g.userData.T = T; g.userData.R = R;
    const pts = (iron
      ? [[hub, -h], [hub * 1.18, -h], [hub * 1.3, -h * .6], [R * .8, -h * .6], [R * .86, -h], [R * .97, -h], [R, -h * .75], [R, h * .75], [R * .97, h], [R * .86, h], [R * .8, h * .6], [hub * 1.3, h * .6], [hub * 1.18, h], [hub, h], [hub, -h]]
      : [[hub, -h], [R * .9, -h], [R * .98, -h * .9], [R, -h * .6], [R, h * .6], [R * .98, h * .9], [R * .9, h], [hub, h], [hub, -h]]).map(([a, b]) => new THREE.Vector2(a, b));
    const k = `${iron}|${R.toFixed(4)}|${T.toFixed(4)}`;
    g.add(mesh(geo[k] ||= new THREE.LatheGeometry(pts, 96), iron ? M.iron : rubberOf(p[1])));
    // chrome insert round the hole, a little proud of the faces
    g.add(mesh(geo['hub' + k] ||= new THREE.LatheGeometry([[SLEEVE_R + .001, -h * 1.04], [hub, -h * 1.04], [hub, h * 1.04], [SLEEVE_R + .001, h * 1.04], [SLEEVE_R + .001, -h * 1.04]].map(([a, b]) => new THREE.Vector2(a, b)), 64), M.steel));
    const light = ['#f5c518', '#f1f1ee', '#c3c8ce'].includes(p[1]) && !iron;
    const tk = `${iron}|${p[0]}|${unit}|${light}`;
    const t = tex[tk] ||= ringText(`${+p[0]} ${unit.toUpperCase()}`, 'PR BAR', light ? '#1b1b1b' : '#eef0f2', iron ? .70 : .80, iron ? .73 : .82, iron ? 30 : 34);
    const dm = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const y = iron ? h * .6 + .0006 : h + .0006;
    for (const s of [1, -1]) {
      const d = new THREE.Mesh(geo['d' + R.toFixed(4)] ||= new THREE.CircleGeometry(R * .99, 72), dm);
      d.rotation.set(-s * Math.PI / 2, s * Math.PI / 2, 0, 'YXZ'); d.position.y = s * y; g.add(d);
    }
    return g;
  }

  // ---- the bar, loaded symmetrically; plates from index i0 on slide in from outside
  const anims = []; let raf = 0;
  function buildBar(st, y) {
    const g = new THREE.Group(); g.position.y = y;
    g.add(cylX(SHAFT_R, -HALF, HALF, shaftMat), cylX(.03, -IN, -HALF, M.steel), cylX(.03, HALF, IN, M.steel),
      cylX(SLEEVE_R, -OUT, -IN, M.chrome), cylX(SLEEVE_R, IN, OUT, M.chrome));
    for (const s of [1, -1]) { const cap = cylX(SLEEVE_R * .7, s * OUT, s * (OUT + .004), M.steel); g.add(cap); }
    const plates = st.plates.map(p => plateMesh(p, st)), total = plates.reduce((a, q) => a + q.userData.T + .002, 0);
    const room = OUT - IN - .05, k = Math.min(1, room / (total || 1));
    let off = IN, now = performance.now();
    plates.forEach((q, i) => {
      const T = q.userData.T * k + .002 * k;
      for (const s of [1, -1]) {
        const o = s === 1 ? q : q.clone(); o.scale.y = k; o.rotation.z = -s * Math.PI / 2;
        const x = s * (off + T / 2); o.position.x = x; g.add(o);
        if (i >= st.i0) { o.position.x = s * (OUT + .35); anims.push({ o, from: o.position.x, to: x, t0: now + (i - st.i0) * 110, dur: 520 }); }
      }
      off += T;
    });
    if (plates.length) for (const s of [1, -1]) {
      // lock collar clamping the outer plate, lever up
      const c = cylX(.042, s * off, s * (off + .036), M.clip[st.style === 'bumper' ? 'bumper' : 'iron']); g.add(c);
      g.add(box(.012, .05, .014, M.clip[st.style === 'bumper' ? 'bumper' : 'iron'], s * (off + .018), .055, 0));
    }
    return g;
  }

  // ---- setups: bench with uprights, squat rack, or nothing (deadlift from the floor)
  function upright(x, z, top) {
    const g = new THREE.Group();
    g.add(box(.05, top - FLOOR, .05, M.coat, x, (top + FLOOR) / 2, z));
    for (let y = FLOOR + .25; y < top - .05; y += .05) g.add(box(.052, .012, .02, M.pad, x, y, z + .016)); // hole row
    g.add(box(.08, .04, .5, M.coat, x, FLOOR + .02, z + .1)); // foot
    return g;
  }
  function hook(x, y) { // J-hook: back plate on the post, a cradle under the bar, a lip in front
    const g = new THREE.Group();
    g.add(box(.06, .08, .012, M.coat, x, y - .02, -.032), box(.06, .012, .07, M.coat, x, y - SHAFT_R - .006, 0), box(.06, .045, .012, M.coat, x, y + .002, .035));
    return g;
  }
  function rigBench(y) {
    const g = new THREE.Group();
    for (const s of [1, -1]) g.add(upright(s * .56, -.06, y + .12), hook(s * .56, y));
    const bench = new THREE.Group(), pad = mesh(new RoundedBoxGeometry(.29, .075, 1.2, 4, .025), M.pad); pad.position.set(0, FLOOR + .43, .44);
    bench.add(pad, box(.06, .06, 1.05, M.coat, 0, FLOOR + .36, .44));
    for (const z of [-.04, .92]) bench.add(box(.05, .34, .05, M.coat, 0, FLOOR + .19, z), box(.42, .04, .06, M.coat, 0, FLOOR + .02, z));
    benchG = bench; g.add(bench);
    return g;
  }
  function rigRack(y) {
    const g = new THREE.Group(), top = FLOOR + 2.05;
    for (const s of [1, -1]) g.add(upright(s * .56, -.06, top), hook(s * .56, y), box(.05, .05, .66, M.coat, s * .56, FLOOR + .95, .27));
    g.add(box(1.17, .06, .05, M.coat, 0, top, -.06));
    return g;
  }

  // ---- plate stand at the right, holding the plates still needed for the goal
  function buildStand(st) {
    const g = new THREE.Group(); g.position.set(-1.45, 0, -.6); // behind the left end, out of the bar's way
    g.add(mesh(new THREE.CylinderGeometry(.21, .23, .03, 64), M.coat), mesh(new THREE.CylinderGeometry(.018, .018, .6, 24), M.chrome));
    g.children[0].position.y = FLOOR + .015; g.children[1].position.y = FLOOR + .3;
    let y = FLOOR + .03;
    for (const p of st.need) { const q = plateMesh(p, st); y += q.userData.T / 2; q.position.y = y; y += q.userData.T / 2 + .002; g.add(q); }
    return g;
  }

  let content = new THREE.Group(), barG = null, benchG = null, standG = null, rigKind = '', last = '';
  // what the camera frames: the bar, the bench, the stand and the floor under the bar; a squat rack's top may run out of frame.
  // Corners of every part's own box, so the fit is tight even from an angle.
  const corners = objs => { const pts = [], b = new THREE.Box3();
    for (const root of objs) if (root) root.traverse(o => { if (!o.isMesh || !o.visible) return; b.setFromObject(o);
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z)); });
    return pts; };
  const focusPts = () => barG ? [...corners([barG, benchG, standG]), new THREE.Vector3(-.9, FLOOR, 0), new THREE.Vector3(.9, FLOOR, 0)]
    : [new THREE.Vector3(-1.2, 0, 0), new THREE.Vector3(1.2, 1.4, 0)];
  scene.add(content);
  const controls = new OrbitControls(camera, cvs);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: .08, rotateSpeed: .6 });
  cvs.style.touchAction = 'pan-y'; // sideways drags turn the scene, vertical swipes still scroll the page

  // place the camera along DIR so the content's box fills the view
  function fit(dir = DIR, pts = focusPts(), px = .9, py = .8) {
    const c = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
    let lo = .3, hi = 40;
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2; camera.position.copy(c).addScaledVector(dir, d); camera.lookAt(c); camera.updateMatrixWorld();
      const ok = pts.every(p => { const v = p.clone().project(camera); return Math.abs(v.x) < px && Math.abs(v.y) < py; });
      ok ? hi = d : lo = d;
    }
    camera.position.copy(c).addScaledVector(dir, hi); camera.lookAt(c); controls.target.copy(c);
    const sph = new THREE.Spherical().setFromVector3(dir);
    Object.assign(controls, { minPolarAngle: sph.phi, maxPolarAngle: sph.phi, minAzimuthAngle: sph.theta - 1.1, maxAzimuthAngle: sph.theta + 1.1 });
    controls.update();
  }

  function tick(t) {
    raf = 0; let busy = false;
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i], f = Math.min(1, Math.max(0, (t - a.t0) / a.dur));
      a.o.position.x = a.from + (a.to - a.from) * back(f);
      if (f >= 1) anims.splice(i, 1); else busy = true;
    }
    if (controls.update()) busy = true;
    renderer.render(scene, camera);
    if (busy) kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  controls.addEventListener('change', kick);

  function resize() {
    const w = host.clientWidth, h = cvs.clientHeight || w * .5;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); kick();
  }
  const ro = new ResizeObserver(resize); ro.observe(cvs);

  function update(st) {
    const k = JSON.stringify([st.plates.map(p => p[0]), st.need.map(p => p[0]), st.style, st.unit, st.rig]);
    if (k === last) return; last = k;
    anims.length = 0;
    scene.remove(content); content = new THREE.Group(); scene.add(content);
    const rmax = st.plates.length ? Math.max(...st.plates.map(p => FULL_R * (st.style === 'bumper' ? p[2] : p[3]))) : SLEEVE_R;
    const y = st.rig === 'floor' ? FLOOR + rmax : BAR_Y[st.rig] || BAR_Y.rack;
    barG = buildBar(st, y); standG = buildStand(st); benchG = null; content.add(barG, standG);
    if (st.rig === 'bench') content.add(rigBench(y)); else if (st.rig !== 'floor') content.add(rigRack(y));
    if (st.rig !== rigKind) { rigKind = st.rig; fit(); }
    kick();
  }

  // render a still: 'story' is the whole scene, 'sticker' the bar alone on a transparent ground
  function snapshot(kind, w, h) {
    for (const a of anims) a.o.position.x = a.to; anims.length = 0;
    const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
    const hide = kind === 'sticker' ? [floor, platform, ...content.children.filter(o => o !== barG)] : [];
    hide.forEach(o => o.visible = false);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (kind === 'sticker') fit(new THREE.Vector3(.35, .18, 1).normalize(), corners([barG]), .97, .9); else fit(DIR, focusPts(), .9, .78);
    renderer.render(scene, camera);
    const out = document.createElement('canvas'); out.width = w; out.height = h; const o = out.getContext('2d'); o.drawImage(cvs, 0, 0, w, h);
    if (kind === 'story') { // fade the edges, as the page does with CSS
      o.globalCompositeOperation = 'destination-in';
      for (const [x1, y1, a, b] of [[0, h, .08, .88], [w, 0, .05, .95]]) { const gr = o.createLinearGradient(0, 0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(a, '#000'); gr.addColorStop(b, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = gr; o.fillRect(0, 0, w, h); }
    }
    hide.forEach(o => o.visible = true);
    renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); camera.aspect = size.x / size.y; camera.updateProjectionMatrix();
    fit(); renderer.render(scene, camera); // back to the normal view
    return out;
  }

  return { update, snapshot };
}
