const glyph={
 text:'M4 8V4h16v4M12 4v16M8 20h8',
 pen:'M15 5l4 4 M4 16L17 3a2 2 0 0 1 3 3L7 19l-5 2z M13 21h9',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 erase:'M7 19l-4-4a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 8H7zM7 8l8 8M10 19h12',
 undo:'M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12H9',
 redo:'M16 4l5 5-5 5M21 9H10a6 6 0 0 0 0 12h5',
 clear:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6M10 7v6M7 10h6',
 play:'M6 4L20 12L6 20Z',
 pause:'M8 5v14M16 5v14',
 stop:'M5 5h14v14H5z',
 again:'M3 4v6h6M3 10a9 9 0 1 1 1.2 7',
 star:'M12 2l3 6.45 7 .85-5.2 5 1.35 7-6.15-3.45-6.15 3.45 1.35-7-5.2-5 7-.85z',
 heart:'M12 21S2 14 2 8a5.45 5.45 0 0 1 10-2 5.45 5.45 0 0 1 10 2c0 6-10 13-10 13Z',
 infinity:'M12 12C8 5 2 5 2 12S8 19 12 12 22 5 22 12 16 19 12 12',
 control:'M3 6h7m4 0h7M3 18h11m4 0h3M3 12h1m4 0h13M10 4h4v4h-4zM14 16h4v4h-4zM4 10h4v4H4z',
};
const icon=key=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="ic-${key}"><path d="${glyph[key]}"/></svg>`;
function tool(key,title){
 return `<button type="button" data-tool="${key}" title="${title}" aria-label="${title}">${icon(key)}</button>`;
}
const topbar = `
  <div class="studio-head">
    <div class="studio-modes" role="group" aria-label="Playground modes">
      <button type="button" data-tab="draw" aria-pressed="true">${icon('pen')} Draw &amp; Execute</button>
      <button type="button" data-tab="write" aria-pressed="false">${icon('text')} Write</button>
      <button type="button" data-tab="free" aria-pressed="false">${icon('control')} Free Control</button>
    </div>
    <span class="studio-engine"><i></i>MuJoCo</span>
  </div>`;
const sketchOverlay=`
  <div class="sketch-hud">
    <div id="sk-bound-tools">
      <button type="button" id="sk-adjust" aria-pressed="false" aria-label="Resize and move board" title="Adjust board. Arrow keys move, Shift + arrows resize.">${icon('fit')}<span id="sk-dim"></span></button>
    </div>
    <div id="sk-grips" aria-hidden="true">
      ${['nw','ne','sw','se'].map(k=>`<span data-corner="${k}" title="Drag to resize"></span>`).join('')}
    </div>
    <div id="sk-layout" hidden>
      <button id="sk-restore" type="button">Reset size</button>
      <button id="sk-confirm" type="button">Done</button>
    </div>
    <div class="stroke-legend"><span>Target</span><span>G1 wrist</span></div>
    <button id="sk-zoom" type="button" title="Full-body view" aria-label="Full-body view">${icon('fit')}</button>
    <div id="sk-tools" role="group" aria-label="Drawing tools">
      ${tool('pen','Draw')}${tool('move','Move drawing')}${tool('erase','Erase stroke')}<i></i>
      ${tool('undo','Undo')}${tool('redo','Redo')}${tool('clear','Clear drawing')}
    </div>
  </div>`;
const sketchPanel=`
  <div id="sk-panel" class="studio-panel">
    <div class="sk-edit">
      <div class="sk-title"><strong id="sk-name">Freehand</strong><span id="sk-count"></span></div>
      <p id="sk-hint">Draw on the glass. Lift your finger or mouse to start a new stroke.</p>
    </div>
    <div class="sk-letters">
      <label for="sk-text">Text</label>
      <input type="text" id="sk-text" aria-label="Text to write" value="你好" placeholder="你好 · Hello" spellcheck="false" autocomplete="off">
      <label for="sk-font">Font</label>
      <select id="sk-font" aria-label="Font">
        <option value="sans">Sans</option>
        <option value="serif">Serif</option>
        <option value="script">Script</option>
        <option value="mono">Monospace</option>
      </select>
    </div>
    <div class="sk-shapes">
      <div class="sk-label">Try a shape</div>
      <div class="shape-bar" role="group" aria-label="Example drawings">${tool('heart','Heart')}${tool('star','Star')}${tool('infinity','Infinity')}</div>
    </div>
    <div class="sk-speed">
      <label class="sk-label" for="sk-speed">Speed limit <output id="sk-pace">0.28 m/s</output></label>
      <input type="range" min="12" max="42" step="2" value="28" id="sk-speed" aria-label="Maximum drawing speed in centimeters per second">
    </div>
    <div class="sk-report">
      <div class="sk-label"><span id="sk-metric">Wrist error</span><output id="sk-error">— mm</output></div>
      <div id="sk-progress" role="progressbar" aria-label="Drawing progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    </div>
    <div class="sk-actions">
      <button type="button" id="sk-go" disabled>${icon('play')}Execute</button>
      <button type="button" id="sk-stop" hidden>Stop</button>
    </div>
  </div>`;


// Native browser MuJoCo 3D interactive playground for SteerWBC.
// Visually unified with the white RoomEnvironment studio cyclorama and white-rimmed blue target dots.

import * as THREE from "three";
import { OrbitControls } from "./vendor/three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "./vendor/three/examples/jsm/environments/RoomEnvironment.js";
import { BOARD, boardPoint, DEFAULT_SCENARIO, MODE_META, SCENARIOS, SLOT_LABELS } from "./scenarios.js?v=bb4d08a946";

const SLOT_COLORS = [
  0x2b2f33, // 0: Pelvis
  0x1f78b4, // 1: Head-top
  0x1f78b4, // 2: Left Wrist
  0x1f78b4, // 3: Right Wrist
  0x1f78b4, // 4: Left Ankle
  0x1f78b4, // 5: Right Ankle
];

const DEFAULT_CAM_POS = [2.65, -1.30, 1.46];
const DEFAULT_CAM_TARGET = [0.06, 0.0, 0.72];

export class SteerWBCPlayground {
  constructor(rootEl) {
    this.root = rootEl;
    this.worker = null;
    this.ready = false;
    this.paused = false;
    this.inView = true;
    this.activeMode = DEFAULT_SCENARIO.mode;
    this.activeScenario = DEFAULT_SCENARIO.id;
    this.mask = [0, 0, 0, 1, 0, 0];
    this.targetPos = null;
    this.actualPos = null;
    this.lastRootXY = null;
    this.drag = null;
    this.hoveredSlot = -1;
    this.lastPen = null;
    this.keys = { w: false, a: false, s: false, d: false, q: false, e: false };

    this.drawMode=true;
    this.runId=0;
    this.buildDOM();
  }

  buildDOM() {
    this.root.innerHTML = `
      ${topbar}
      <div class="studio-content">
      <div class="mj-shell" id="mj-shell">
        ${sketchOverlay}
        <div class="mj-canvas-host" id="mj-canvas-host"></div>
        <button type="button" class="mj-wrist" id="mj-wrist" hidden
                aria-label="Move the right hand by dragging or using the arrow keys"></button>
        <div class="mj-slot-tip" id="mj-slot-tip" hidden></div>
        <div class="mj-alert" id="mj-alert" role="alert" hidden>
          <span id="mj-alert-text"></span>
          <button type="button" class="mj-chip" id="mj-alert-reset">Reset</button>
        </div>
        <div class="mj-loading" id="mj-loading" role="status">
          <span id="mj-loading-text">Preparing simulation…</span>
          <div class="mj-progress"><div class="mj-progress-fill" id="mj-progress-fill"></div></div>
        </div>
      </div>
      ${sketchPanel}
      <div class="mj-tools studio-panel" id="mj-tools" hidden>
        <div id="mj-options">
          <label class="sk-select">Motion <select id="mj-presets" aria-label="Motion preset"></select></label>
          <label class="sk-select" id="mj-mode-wrap">Targets <select id="mj-mode-select"></select></label>
        <div class="mj-demo-note" hidden id="mj-note">
          <strong id="mj-status-name"></strong>
          <p id="mj-hint" aria-live="polite"></p>
        </div>
          <div class="mj-readout" id="mj-readout" aria-label="Current target errors"></div>
        </div>
        <div class="mj-controls">
          <button type="button" class="mj-chip" id="mj-pause">Pause</button>
          <button type="button" class="mj-chip" id="mj-push" title="Apply a brief push to the simulated pelvis">Push G1</button>
          <button type="button" class="mj-chip" id="mj-reset">Reset</button>
          <button type="button" class="mj-chip" id="mj-view">Reset view</button>
        </div>
      </div>
      </div>
    `;
    const get = id => this.root.querySelector("#mj-" + id);
    this.elShell = get("shell");
    this.elHost = get("canvas-host");
    this.elWrist = get("wrist");
    this.elTip = get("slot-tip");
    this.elLoading = get("loading");
    this.elLoadingText = get("loading-text");
    this.elProgress = get("progress-fill");
    this.elTools = get("tools");
    this.advanced = false;
    this.elReadout = get("readout");
    this.elHint = get("hint");
    this.elPresets = get("presets");
    this.elModeWrap = get("mode-wrap");
    this.elModeSelect = get("mode-select");
    this.elAlert = get("alert");
    this.elAlertText = get("alert-text");
    this.elAlertReset = get("alert-reset");
    this.elPauseBtn = get("pause");
    for(const spec of SCENARIOS)this.elPresets.add(new Option(spec.label,spec.id));
    this.elPresets.addEventListener('change',()=>this.selectScenario(this.elPresets.value));
    for (const mode of MODE_META) this.elModeSelect.add(new Option(mode.label, mode.id));
    this.syncScenarioUI();
  }

  launch() {
    this.initThree();
    this.board=new DrawingBoard(this);
    this.bindUI();
    this.initWorker();
  }

  resetCamera() {
    if (!this.camera || !this.controls) return;
    const [x,y] = this.lastRootXY || [0,0];
    this.camera.position.set(...(this.activeScenario === "writing" || this.activeScenario === "figure8" ? [2.75,0,1.18] : DEFAULT_CAM_POS));
    this.controls.target.set(...DEFAULT_CAM_TARGET);
    this.camera.position.x += x;
    this.camera.position.y += y;
    this.controls.target.x += x;
    this.controls.target.y += y;
    this.controls.update();
    this.keyLight.position.set(2.2+x, -2.6+y, 5.2);
    this.keyLight.target.position.set(x, y, 0);
    this.lastRootXY = null;
  }

  initThree() {
    const BG = 0xeaf3fd;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BG);
    this.scene.fog = new THREE.Fog(BG, 9.5, 22);

    this.camera = new THREE.PerspectiveCamera(33, 16 / 9, 0.02, 35);
    this.camera.up.set(0, 0, 1);
    this.camera.position.set(...DEFAULT_CAM_POS);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.elHost.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...DEFAULT_CAM_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 0.75;
    this.controls.maxDistance = 6.5;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.update();

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    this.keyLight.position.set(2.2, -2.6, 5.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -2.4;
    this.keyLight.shadow.camera.right = 2.4;
    this.keyLight.shadow.camera.top = 2.4;
    this.keyLight.shadow.camera.bottom = -2.4;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.01;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const fill = new THREE.DirectionalLight(0xf2f5fa, 0.45);
    fill.position.set(-3.2, 1.8, 2.4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffffff, 0.72);
    rim.position.set(-1.2, 3.8, 3.6);
    this.scene.add(rim);

    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    shadowFloor.position.z = 0.0;
    shadowFloor.receiveShadow = true;
    this.scene.add(shadowFloor);
    const floorGuide = new THREE.GridHelper(58, 116, 0x6091b6, 0x6091b6);
    floorGuide.rotation.x = Math.PI / 2;
    floorGuide.material.transparent = true;
    floorGuide.material.opacity = .135;
    floorGuide.material.depthWrite = false;
    floorGuide.position.z = -.002;
    this.scene.add(floorGuide);

    this.robotGroup = new THREE.Group();
    this.scene.add(this.robotGroup);
    this.geoms = [];
    this.markers = [];
    this.tethers = [];
    for (let i = 0; i < 6; i++) {
      const grp = new THREE.Group();
      const col = SLOT_COLORS[i];
      const outerHairline = new THREE.Mesh(
        new THREE.RingGeometry(0.031, 0.0355, 32),
        new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true, opacity: 0.38 })
      );
      outerHairline.renderOrder = 5;
      const rimDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.031, 32),
        new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, opacity: 0.96 })
      );
      rimDisc.renderOrder = 6;
      const coreDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.021, 32),
        new THREE.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false, transparent: true, opacity: 1.0 })
      );
      coreDisc.renderOrder = 7;
      grp.add(outerHairline, rimDisc, coreDisc);
      grp.visible = false;
      grp.userData = { slot: i };
      this.scene.add(grp);
      this.markers.push(grp);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.42 })
      );
      line.visible = false;
      this.scene.add(line);
      this.tethers.push(line);
    }

    this.previewGroup = new THREE.Group();
    this.scene.add(this.previewGroup);
    this.ink = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.0024, 0.0024, 1, 6),
      new THREE.MeshStandardMaterial({ color: 0x1f78b4, roughness: 0.45, metalness: 0.0 }),
      48000
    );
    this.ink.count = 0;
    this.ink.frustumCulled = false;
    this.scene.add(this.ink);
    this.segObj = new THREE.Object3D();
    this.upVec = new THREE.Vector3(0, 1, 0);

    this.raycaster = new THREE.Raycaster();
    this.dragPlane = new THREE.Plane();
    this.domEl = this.renderer.domElement;
    this.controls.enabled = false;
    this.controls.enableZoom = false;
    this.domEl.tabIndex = -1;
    this.domEl.setAttribute("aria-label", "Interactive G1 simulation");
    this.domEl.addEventListener("pointerdown", (e) => this.onPointerDown(e), { capture: true });
    this.domEl.addEventListener("wheel", (e) => this.onWheel(e), { capture: true, passive: false });
    this.elWrist.addEventListener("pointerdown", (e) => this.onPointerDown(e, 3));
    this.elWrist.addEventListener("keydown", (e) => {
      if(this.drawMode)return;
      if (!this.targetPos || !e.key.startsWith("Arrow")) return;
      e.preventDefault();
      const pos = this.targetPos[3].slice();
      if (e.key === "ArrowUp") pos[2] += 0.025;
      if (e.key === "ArrowDown") pos[2] -= 0.025;
      if (e.key === "ArrowRight") pos[1] += 0.025;
      if (e.key === "ArrowLeft") pos[1] -= 0.025;
      this.moveWrist(new THREE.Vector3(...pos));
    });
    for (const el of [this.domEl, this.elWrist]) {
      el.addEventListener("pointermove", (e) => this.onPointerMove(e));
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
        el.addEventListener(ev, (e) => {
          if (this.drag?.pointerId !== e.pointerId) return;
          this.drag = null;
          this.controls.enabled = !this.drawMode;
          this.domEl.style.cursor = "grab";
        });
      }
    }

    new ResizeObserver(() => this.resize()).observe(this.elHost);
    this.resize();
    this.animate();
    // Leave CPU and graphics time for the real-world clips when scrolled away.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        this.inView = entries[entries.length-1].isIntersecting;
        this.syncPlayback();
      }).observe(this.elShell);
    }
    document.addEventListener("visibilitychange", () => this.syncPlayback());
  }

  syncPlayback() {
    // Resizing a long document can generate both exit and enter in one batch.
    // Recheck the current rect to avoid freezing a visible canvas after reflow.
    const rect = this.elHost.getBoundingClientRect();
    this.inView = rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
    const hidden = document.hidden || !this.inView;
    this.worker?.postMessage({ type: "pause", paused: this.paused || hidden });
    if (hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    } else if (this.raf === null) {
      this.forcePaint=true;
      this.animate();
    }
  }

  // A screen-space button gives the wrist a reliable touch target at any size.
  positionWrist() {
    if (this.drawMode || !this.ready || this.advanced || !this.targetPos || !this.elAlert.hidden) {
      this.elWrist.hidden = true;
      return;
    }
    const p = new THREE.Vector3(...this.targetPos[3]).project(this.camera);
    this.elWrist.style.left = `${(1 + p.x) * 50}%`;
    this.elWrist.style.top = `${(1 - p.y) * 50}%`;
    this.elWrist.hidden = false;
  }

  resize() {
    const r = this.elHost.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.camera.aspect = r.width / r.height;
    this.camera.fov = Math.max(33, 29 / this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(r.width, r.height);
    this.forcePaint=true;
    if(this.drawMode)this.board?.camera();
    if(this.ready) {
      this.syncPlayback();
      if(this.inView)this.renderer.render(this.scene,this.camera);
    }
  }

  updateSlotTooltip() {
    const activeSlot = this.advanced ? (this.drag?.slot ?? this.hoveredSlot) : -1;
    if (activeSlot < 0 || !this.targetPos || this.mask[activeSlot] <= 0.5) {
      this.elTip.hidden = true;
      return;
    }
    const rect = this.elHost.getBoundingClientRect();
    const v = new THREE.Vector3(...this.targetPos[activeSlot]).project(this.camera);
    const x = (v.x + 1) * 0.5 * rect.width;
    const y = (1 - v.y) * 0.5 * rect.height;
    this.elTip.textContent = SLOT_LABELS[activeSlot];
    this.elTip.style.left = `${x}px`;
    this.elTip.style.top = `${y - 22}px`;
    this.elTip.hidden = false;
  }

  animate() {
    this.raf = requestAnimationFrame(() => this.animate());
    // The sketch is static between pointer events. Avoid continuous WebGL
    // draws while idle, retaining full-rate 3D simulation and camera motion.
    if(this.drawMode && this.board && this.board.zoom===+this.board.wide &&
       !this.board.dirty && !this.forcePaint)return;
    this.forcePaint=false;
    if(this.drawMode) this.board?.tick();
    else if(!this.drag)this.controls.update();
    for (let i = 0; i < 6; i++) {
      const m = this.markers[i];
      if (m.visible) {
        m.quaternion.copy(this.camera.quaternion);
        const s = this.drag?.slot === i ? 1.28 : this.hoveredSlot === i ? 1.18 : 1.0;
        m.scale.setScalar(s*(this.activeScenario==="writing"||this.activeScenario==="figure8" ? .48 : 1));
      }
    }
    if(!this.drawMode){this.positionWrist();this.updateSlotTooltip()}
    this.renderer.render(this.scene, this.camera);
  }

  loadRobotMeshes(sceneData) {
    const geomMap = {};
    for (const [id, v] of Object.entries(sceneData.meshes)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(v.vertices, 3));
      g.setIndex(new THREE.BufferAttribute(v.faces, 1));
      g.computeVertexNormals();
      geomMap[id] = g;
    }
    for (const item of sceneData.geoms) {
      const col = new THREE.Color(...item.color.slice(0, 3));
      const lum = 0.299 * col.r + 0.587 * col.g + 0.114 * col.b;
      const mat = new THREE.MeshStandardMaterial({
        color: lum > 0.55 ? col.clone().multiplyScalar(0.81) : new THREE.Color(0x1a2330),
        roughness: lum > 0.55 ? 0.44 : 0.56,
        metalness: lum > 0.55 ? 0.15 : 0.24,
      });
      const mesh = new THREE.Mesh(geomMap[item.mesh], mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.robotGroup.add(mesh);
      this.geoms.push(mesh);
    }
  }

  initWorker() {
    this.worker?.terminate();
    this.elLoading.hidden = false;
    this.elAlert.hidden = true;
    const showError = (message) => {
      this.elLoading.hidden = true;
      this.elAlertText.textContent = this.ready ? message : "Could not load the simulation.";
      this.elAlertReset.textContent = this.ready ? "Reset" : "Retry";
      this.elAlert.hidden = false;
    };
    this.worker = new Worker(new URL("./sim-worker.js?v=34ad735d23", import.meta.url), { type: "module" });
    this.worker.onerror = (event) => showError(event.message);
    this.worker.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === "progress") {
        this.elLoadingText.textContent = msg.text;
        this.elProgress.style.width = `${msg.pct}%`;
      } else if (msg.type === "scene") {
        this.loadRobotMeshes(msg.scene);
      } else if (msg.type === "ready") {
        this.ready = true;
        this.syncPlayback();
        this.elLoading.hidden = true;
        this.root.dataset.ready="true";
        this.elTools.hidden = this.drawMode;
        this.board.sync();
        this.root.querySelector("#mj-note").hidden = false;
        this.positionWrist();

      } else if (msg.type==="sketch_plan"||msg.type==="sketch_end") {
        this.board.receive(msg);
      } else if (msg.type === "writing_paths") {
        this.renderPreviewPaths(msg.paths);
        this.clearInk();
      } else if (msg.type === "clear_ink") {
        this.clearInk();
      } else if (msg.type === "frame") {
        this.onFrame(msg);
      } else if (msg.type === "error") {
        showError(msg.message);
      }
    };
    this.worker.postMessage({ type: "init" });
  }

  bindUI() {

    this.elModeSelect.addEventListener("change", () => {
      this.activeMode = this.elModeSelect.value;
      this.syncScenarioUI();
      this.worker.postMessage({ type: "set_mode", mode: this.activeMode });
    });

    this.elPauseBtn.addEventListener("click", () => {
      this.paused = !this.paused;
      this.elPauseBtn.textContent = this.paused ? "Resume" : "Pause";
      this.root.querySelector("#mj-push").disabled = this.paused;
      this.syncPlayback();
    });
    this.root.querySelector("#mj-push").addEventListener("click", () => {
      this.worker.postMessage({ type: "push" });
    });
    this.root.querySelector("#mj-view").addEventListener("click", () => this.resetCamera());
    const reset = () => {
      if (!this.ready) {
        this.initWorker();
        return;
      }
      this.elAlert.hidden = true;
      this.paused = false;
      this.root.querySelector("#mj-push").disabled = false;
      this.elPauseBtn.textContent = "Pause";
      this.syncPlayback();
      this.clearInk();
      this.lastRootXY = null;
      this.resetCamera();
      this.worker.postMessage({ type: "reset" });
    };
    this.root.querySelector("#mj-reset").addEventListener("click", reset);
    this.elAlertReset.addEventListener("click", () => this.ready && this.drawMode ? this.board.edit() : reset());
    const updateKeys = (event) => {
      if (this.drawMode || !this.advanced || this.activeScenario !== "free" || !this.mask[0]) return;
      const key = event.key.toLowerCase();
      if (!Object.hasOwn(this.keys, key) || event.repeat) return;
      this.keys[key] = event.type === "keydown";
      this.worker.postMessage({ type: "keys", keys: this.keys });
    };
    this.domEl.addEventListener("keydown", updateKeys);
    this.domEl.addEventListener("keyup", updateKeys);
    this.domEl.addEventListener("blur", () => {
      for (const key in this.keys) this.keys[key] = false;
      this.worker.postMessage({ type: "keys", keys: this.keys });
    });
  }

  selectScenario(id) {
    if(id==='writing'){this.board.chooseMode('write');return}
    const spec = SCENARIOS.find((s) => s.id === id);
    if (!spec) return;
    this.activeScenario = id;
    this.ink.material=id==="writing"||id==="figure8"?this.board.inkMat:this.board.oldMat;
    this.ink.renderOrder=9;
    this.activeMode = spec.mode;
    this.paused = false;
    this.root.querySelector("#mj-push").disabled = false;
    this.elPauseBtn.textContent = "Pause";
    this.syncPlayback();
    this.syncScenarioUI();
    this.elAlert.hidden = true;
    this.clearInk();
    this.lastRootXY = null;
    this.resetCamera();
    this.worker.postMessage({
      type: "set_scenario", runId:++this.runId,
      scenario: id,
    });
  }

  syncScenarioUI() {
    this.advanced = this.activeMode !== 'right_hand' || this.activeScenario !== 'free';
    this.elShell.classList.toggle("mj-advanced", this.advanced);
    if(this.domEl){
      this.controls.enabled = !this.drawMode && !this.drag;
      this.controls.enableZoom = false;
      this.domEl.tabIndex = this.advanced ? 0 : -1;
      this.hoveredSlot = -1;
    }
    const spec = SCENARIOS.find((s) => s.id === this.activeScenario);
    this.elPresets.value=spec.id;
    this.root.querySelector("#mj-status-name").textContent = spec.label;
    this.elModeSelect.value = this.activeMode;
    this.elModeWrap.hidden = spec.id !== "free";
    this.elHint.textContent = spec.id === "free" && this.advanced
      ? (this.activeMode.startsWith("root") || this.activeMode === "six_keypoints"
        ? "Drag any dot, or click the scene and use WASD to walk and Q/E to turn."
        : "Drag a wrist target to move it. Scroll over a dot to change its depth.")
      : spec.desc;
  }

  renderPreviewPaths(paths) {
    for (const c of [...this.previewGroup.children]) {
      this.previewGroup.remove(c);
      c.geometry?.dispose();
      c.material?.dispose();
    }
    for (const path of paths || []) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(path.map((p) => new THREE.Vector3(...p))),
        new THREE.LineBasicMaterial({color:0x667890,transparent:true,opacity:.91,depthTest:false,depthWrite:false})
      );
      line.renderOrder=3;
      this.previewGroup.add(line);
    }
  }

  clearInk() {
    if (!this.ink) return;
    this.ink.count = 0;
    this.ink.instanceMatrix.needsUpdate = true;
    this.lastPen = null;
  }

  appendInk(pen) {
    if (!pen?.ink || !this.lastPen?.ink || pen.stroke !== this.lastPen.stroke || this.ink.count >= this.ink.instanceMatrix.count) {
      this.lastPen = pen;
      return;
    }
    const a = new THREE.Vector3(...this.lastPen.tip);
    const b = new THREE.Vector3(...pen.tip);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len > 1e-6) {
      this.segObj.position.copy(a).add(b).multiplyScalar(0.5);
      this.segObj.quaternion.setFromUnitVectors(this.upVec, dir.normalize());
      const width=this.drawMode?1.32:1;
      this.segObj.scale.set(width, len + (this.drawMode ? .0007 : 0),width);
      this.segObj.updateMatrix();
      this.ink.setMatrixAt(this.ink.count++, this.segObj.matrix);
      this.ink.instanceMatrix.needsUpdate = true;
    }
    this.lastPen = pen;
  }

  onFrame(msg) {
    if(msg.runId!==this.runId)return;
    this.forcePaint=true;
    const p = msg.geoms;
    for (let i = 0; i < this.geoms.length; i++) {
      const o = i * 12;
      const m = this.geoms[i];
      m.matrix.set(
        p[o + 3], p[o + 4], p[o + 5], p[o],
        p[o + 6], p[o + 7], p[o + 8], p[o + 1],
        p[o + 9], p[o + 10], p[o + 11], p[o + 2],
        0, 0, 0, 1
      );
      m.matrixWorldNeedsUpdate = true;
    }

    if(this.drawMode){
      this.board.receive(msg);
      if(msg.pen)this.appendInk(msg.pen);
      return;
    }
    // Smooth horizontal camera & shadow follow when pelvis moves far (e.g., Pelvis Walk / WASD)
    if (this.advanced && msg.rootPos && (msg.scenario === "pelvis_walk" || msg.scenario === "free")) {
      const rx = msg.rootPos[0];
      const ry = msg.rootPos[1];
      if (this.lastRootXY) {
        const dx = rx - this.lastRootXY[0];
        const dy = ry - this.lastRootXY[1];
        if (Math.hypot(dx, dy) < 0.4) {
          this.camera.position.x += dx;
          this.camera.position.y += dy;
          this.controls.target.x += dx;
          this.controls.target.y += dy;
          this.keyLight.position.x += dx;
          this.keyLight.position.y += dy;
          this.keyLight.target.position.x += dx;
          this.keyLight.target.position.y += dy;
          this.keyLight.target.updateMatrixWorld();
        }
      }
      this.lastRootXY = [rx, ry];
    } else {
      this.lastRootXY = null;
    }

    this.mask = msg.mask;
    this.actualPos = msg.actualPos;
    this.targetPos = msg.desiredPos || msg.targetPos;

    for (let i = 0; i < 6; i++) {
      const active = msg.mask[i] > 0.5;
      this.markers[i].visible = active && this.advanced;
      this.tethers[i].visible = active;
      if (active) {
        this.markers[i].position.fromArray(this.targetPos[i]);
        const posAttr = this.tethers[i].geometry.attributes.position;
        posAttr.setXYZ(0, msg.actualPos[i][0], msg.actualPos[i][1], msg.actualPos[i][2]);
        posAttr.setXYZ(1, this.targetPos[i][0], this.targetPos[i][1], this.targetPos[i][2]);
        posAttr.needsUpdate = true;
      }
    }

    if (msg.pen) this.appendInk(msg.pen);

    if ((!this.lastReadout || performance.now() - this.lastReadout > 120)) {
      this.lastReadout = performance.now();
      this.elReadout.textContent = msg.errorsMm
        .map((mm, i) => mm === null ? "" : `${SLOT_LABELS[i]} ${mm.toFixed(1)} mm`)
        .filter(Boolean).join(" · ");
    }

    if (msg.fallen) {
      this.elAlertText.textContent = msg.fallen;
      this.elAlert.hidden = false;
    }
  }

  pickSlot(clientX, clientY) {
    if (this.drawMode || !this.targetPos) return -1;
    const rect = this.domEl.getBoundingClientRect();
    let best = -1;
    let bestDist = 26;
    for (let i = 0; i < 6; i++) {
      if (this.mask[i] <= 0.5) continue;
      const v = new THREE.Vector3(...this.targetPos[i]).project(this.camera);
      const sx = rect.left + (v.x + 1) * 0.5 * rect.width;
      const sy = rect.top + (1 - v.y) * 0.5 * rect.height;
      const d = Math.hypot(clientX - sx, clientY - sy);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  intersectCameraPlane(clientX, clientY, anchorVec) {
    const rect = this.domEl.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const normal = new THREE.Vector3();
    this.camera.getWorldDirection(normal);
    this.dragPlane.setFromNormalAndCoplanarPoint(normal, anchorVec);
    const out = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.dragPlane, out);
  }

  onPointerDown(e, slot = this.pickSlot(e.clientX, e.clientY)) {
    if (this.drawMode || e.button !== 0 || this.drag) return;
    if (slot < 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this.controls.enabled = false;
    const anchor = new THREE.Vector3(...this.targetPos[slot]);
    const hit = this.intersectCameraPlane(e.clientX, e.clientY, anchor);
    this.drag = {
      slot,
      pointerId: e.pointerId,
      offset: hit ? anchor.clone().sub(hit) : new THREE.Vector3(),
      anchor,
    };
    this.domEl.style.cursor = "grabbing";
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  onPointerMove(e) {
    if (this.drawMode) return;
    if (!this.drag) {
      if (!this.advanced) return;
      const slot = this.pickSlot(e.clientX, e.clientY);
      this.hoveredSlot = slot;
      this.domEl.style.cursor = slot >= 0 ? "pointer" : "grab";
      return;
    }
    if (e.pointerId !== this.drag.pointerId) return;
    const hit = this.intersectCameraPlane(e.clientX, e.clientY, this.drag.anchor);
    if (!hit) return;
    if (this.activeScenario !== "free") {
      this.activeScenario = "free";
      this.clearInk();
      this.syncScenarioUI();
    }
    const next = hit.add(this.drag.offset);
    if (!this.advanced) return this.moveWrist(next);
    this.worker.postMessage({
      type: "drag_target",
      slot: this.drag.slot,
      pos: [next.x, next.y, next.z],
    });
  }

  moveWrist(point) {
    // Keep the handle in view during both keyboard moves and pointer capture.
    const screen = point.project(this.camera);
    screen.x = THREE.MathUtils.clamp(screen.x, -0.86, 0.86);
    screen.y = THREE.MathUtils.clamp(screen.y, -0.86, 0.86);
    this.worker.postMessage({
      type: "drag_target",
      slot: 3,
      pos: screen.unproject(this.camera).toArray(),
    });
  }

  onWheel(e) {
    if (this.drawMode) return;
    const slot = this.drag ? this.drag.slot : this.pickSlot(e.clientX, e.clientY);
    if (slot < 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const delta = -Math.sign(e.deltaY) * 0.035;
    const cur = new THREE.Vector3(...this.targetPos[slot]).addScaledVector(dir, delta);
    if (this.drag) this.drag.anchor.copy(cur);
    if (this.activeScenario !== "free") {
      this.activeScenario = "free";
      this.clearInk();
      this.syncScenarioUI();
    }
    this.worker.postMessage({
      type: "drag_target",
      slot,
      pos: [cur.x, cur.y, cur.z],
    });
  }
}

// Break long phrases into balanced rows, keeping short words intact.
// Minimize the longest measured row, then center the ink of each row.
function wrapWriting(chars,advance,em,board){
 const n=chars.length;
 const breaks=new Map();
 if(n<=16 && !chars.some(hanChar))return breaks;
 const width=[0];
 for(const c of chars)width.push(width.at(-1)+advance(c));
 const blank=c=>/\s/u.test(c);
 const joins=i=>i>0 && /[a-z0-9’'-]/i.test(chars[i-1]) && /[a-z0-9’'-]/i.test(chars[i]);
 let best=null;
 for(let lines=1;lines<=Math.min(12,n);lines++){
   const target=width[n]/lines;
   const cost=new Array(n+1).fill(Infinity),prev=new Array(n+1);
   cost[0]=0;
   for(let end=1;end<=n;end++){
     if(end<n && blank(chars[end]))continue;
     for(let a=0;a<end;a++){
       if(!isFinite(cost[a]))continue;
       const pen=joins(a)&&target>=em*2.7 ? .78:0;
       const badStart=/^[.,!?，。！？；、：)]$/u.test(chars[a])?1:0;
       const score=cost[a]+((width[end]-width[a]-target)/target)**2+pen+badStart+.04;
       if(score<cost[end]){cost[end]=score;prev[end]=a}
     }
   }
   const rows=[];
   for(let end=n;end>0;end=prev[end])rows.unshift([prev[end],end]);
   const longest=Math.max(...rows.map(([a,b])=>width[b]-width[a]));
   const cuts=rows.filter(([a])=>joins(a)).length;
   const score=Math.max(longest/board.width, (rows.length*1.24-.22)*em/board.height)*(1+cuts*.13);
   if(!best||score<best.score)best={score,rows};
 }
 if(best.rows.length===1)return breaks;
 for(const [row,[a,b]] of best.rows.entries()){
   let end=b;
   while(end>a&&blank(chars[end-1]))end--;
   breaks.set(a,[-(width[end]-width[a])/2, row*em*1.24]);
 }
 return breaks;
}

const WRITING_LIMIT=64;
function writingCharacters(text){
  const letters=Array.from(text.normalize('NFC').trim());
  if(letters.length>WRITING_LIMIT)throw new Error('Use up to '+WRITING_LIMIT+' characters.');
  return letters;
}
// Keep Hanzi Writer Data's ordered, directed stroke medians intact. Fetch only
// the shared codepoint blocks needed, with no remote API or user text in a URL.
const hanBlocks=new Map();
const hanChar = c => /\p{Script=Han}/u.test(c);
async function orderedHanzi(text) {
  const chars=[...new Set(writingCharacters(text).filter(hanChar))];
  const result=new Map();
  await Promise.all(chars.map(async c=>{
    const code=c.codePointAt(0)>>10;
    const missing=()=>new Error('No stroke order for “'+c+'”. Try another character.');
    if(code<11 || code===12 || code>39) throw missing();
    if(!hanBlocks.has(code)){
      const url=new URL('hanzi/'+code.toString(16)+'.json',import.meta.url);
      hanBlocks.set(code,fetch(url).then(r=>{
        if(!r.ok) throw new Error();
        return r.json();
      }).then(data=>data.characters).catch(()=>{
        hanBlocks.delete(code);
        throw new Error('Could not load the stroke data. Please try again.');
      }));
    }
    const paths=(await hanBlocks.get(code))[c];
    if(!paths?.length)throw missing();
    result.set(c,paths);
  }));
  return result;
}

// Hanzi coordinates are y-up on a 1024-unit em. Use a uniform geometric
// adjustment per face, never reorder, reverse or join handwritten strokes.
function hanziPoint(x,y,face) {
  const dx=x-512, dy=y-400;
  if(face==='mono')return [512+dx*.86,400+dy-.065*dx];
  if(face==='sans')return [512+dx*1.03,400+dy-.07*dx];
  if(face==='serif')return [512+dx*.96,400+dy*1.02];
  return [x,y]; // The script slant is applied to the complete line.
}


// Convert a line of text to pen-down centerlines in board coordinates.
// No font geometry or user input ever needs to leave the browser.
export function textToStrokes(text, font, bounds, hanzi = new Map(), face = 'sans') {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Enter some text to write.');
  if (/[\r\n\u2028\u2029]/.test(text)) throw new Error('Type one phrase. Long text wraps automatically.');
  const chars = writingCharacters(text);
  const {width,height}=bounds;
  if (![width,height].every(v=>Number.isFinite(v)&&v>0)) throw new Error('Adjust the drawing area first.');
  const em=160, size=320, origin=72, baseline=196;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if (!ctx) throw new Error('Text rendering is unavailable in this browser.');
  ctx.font=em+'px '+(font||'sans-serif');
  ctx.textAlign='left';
  ctx.textBaseline='alphabetic';
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const xy=i=>[i%size,Math.floor(i/size)];

  function raster(char) {
    ctx.clearRect(0,0,size,size);
    ctx.fillText(char,origin,baseline);
    const pixels=ctx.getImageData(0,0,size,size).data;
    const mask=new Uint8Array(size*size), ink=[];
    for (let i=0;i<mask.length;i++) {
      if (pixels[4*i+3]<86) continue;
      if (i%size<2 || i%size>=size-2 || i<2*size || i>=(size-2)*size)
        throw new Error('That glyph is too large. Try a different font.');
      ink.push(i); mask[i]=1;
    }
    return {mask,ink};
  }
  const missing=['\u0378','\uFFFD','\uDBFF\uDFFF','\u25A1'].map(c=>raster(c).ink);
  const dirs=[-size,-size+1,1,size+1,size,size-1,-1,-size-1];
  // Zhang-Suen thinning. Each subpass deletes its boundary pixels simultaneously.
  function thin(mask,ink) {
    let changed;
    const ring=new Uint8Array(8),erase=[];
    do {
      changed=false;
      for(let pass=0;pass<2;pass++) {
        erase.length=0;
        for(const i of ink) {
          if(!mask[i]) continue;
          let count=0, transitions=0;
          for(let k=0;k<8;k++) count+=(ring[k]=mask[i+dirs[k]]);
          if(count<2 || count>6) continue;
          for(let k=0;k<8;k++) if(!ring[k] && ring[(k+1)%8]) transitions++;
          if(transitions!==1) continue;
          const n=ring[0],e=ring[2],s=ring[4],w=ring[6];
          if(pass ? (n*w*(e+s)) : (e*s*(n+w))) continue;
          erase.push(i);
        }
        if(erase.length) changed=true;
        for(const i of erase) mask[i]=0;
      }
    } while(changed);
  }
  // Average away pixel stair-steps, then simplify within about 0.7% of an em.
  function simplify(line) {
    if(line.length<4) return line;
    const pts=line.map((p,i)=>{
      const w=Math.min(2,i,line.length-1-i);
      let x=0,y=0;
      for(let j=i-w;j<=i+w;j++){x+=line[j][0];y+=line[j][1]}
      return [x/(2*w+1),y/(2*w+1)];
    });
    const keep=new Uint8Array(pts.length),last=pts.length-1;
    keep[0]=keep[last]=1;
    const stack=[[0,last]];
    while(stack.length) {
      const [a,b]=stack.pop(),[x,y]=pts[a],dx=pts[b][0]-x,dy=pts[b][1]-y;
      const len2=dx*dx+dy*dy || 1;
      let best=1.15*1.15,at=-1;
      for(let j=a+1;j<b;j++) {
        const u=pts[j][0]-x,v=pts[j][1]-y;
        const t=Math.max(0,Math.min(1,(u*dx+v*dy)/len2));
        const d=(u-t*dx)**2+(v-t*dy)**2;
        if(d>best) {best=d;at=j}
      }
      if(at>0) {keep[at]=1;stack.push([a,at],[at,b])}
    }
    return pts.filter((p,i)=>keep[i]);
  }
  function trace({mask,ink}) {
    thin(mask,ink);
    const graph=new Map(),nodes=new Map(),dots=[];
    for(const i of ink) {
      if(!mask[i]) continue;
      const ns=[];
      for(let k=0;k<8;k++) {
        const j=i+dirs[k];
        // A diagonal is redundant when there is a two-step orthogonal route.
        if(!mask[j] || ((k&1)&&(mask[i+dirs[k-1]]||mask[i+dirs[(k+1)%8]]))) continue;
        ns.push(j);
      }
      graph.set(i,ns);
      if(ns.length!==2) nodes.set(i,xy(i));
    }
    // Fuse contiguous branch pixels, so paths arriving at a crossing share a center.
    const fused=new Set();
    for(const [i,ns] of graph) {
      if(ns.length<3 || fused.has(i)) continue;
      fused.add(i);
      const cluster=[i];
      for(const j of cluster) for(const k of graph.get(j)) {
        if(graph.get(k).length>=3 && !fused.has(k)){cluster.push(k);fused.add(k)}
      }
      const center=[0,0];
      for(const j of cluster) {center[0]+=nodes.get(j)[0];center[1]+=nodes.get(j)[1]}
      center[0]/=cluster.length; center[1]/=cluster.length;
      for(const j of cluster) nodes.set(j,center);
    }
    const used=new Set(),edges=[];
    const edge=(i,j)=>Math.min(i,j)*size*size+Math.max(i,j);
    function follow(first,next) {
      if(used.has(edge(first,next))) return;
      const line=[nodes.get(first)];
      let i=first,j=next;
      for(;;) {
        used.add(edge(i,j));
        if(nodes.has(j)) {line.push(nodes.get(j));break}
        line.push(xy(j));
        const [a,b]=graph.get(j);
        const k=a===i?b:a;
        i=j;j=k;
      }
      const openA=graph.get(first).length===1,openB=graph.get(j).length===1;
      if(line[0]===line.at(-1) && line.length<9) return;
      if(openA!==openB && line.length<7) return;
      if(openA&&openB&&line.length<5) {dots.push([line[line.length>>1]]);return}
      edges.push(line);
    }
    for(const [i,p] of nodes) {
      const ns=graph.get(i);
      if(!ns.length) dots.push([p]);
      for(const j of ns) follow(i,j);
    }
    // Closed contours, e.g. the letter O, have no endpoints.
    for(const [i,ns] of graph) {
      if(ns.length!==2 || used.has(edge(i,ns[0]))) continue;
      nodes.set(i,xy(i));follow(i,ns[0]);
    }
    // Match the straightest continuations through junctions. An edge can be
    // drawn only once. Pen lifts are kept between disconnected components.
    const incident=new Map(),mate=new Map(),drawn=new Set(),paths=[];
    for(let i=0;i<edges.length*2;i++) {
      const line=edges[i>>1],p=i&1?line.at(-1):line[0];
      const k=Math.min(9,line.length-1),q=i&1?line.at(-k-1):line[k];
      if(!incident.has(p)) incident.set(p,[]);
      const norm=distance(p,q)||1;
      incident.get(p).push({i,x:(q[0]-p[0])/norm,y:(q[1]-p[1])/norm});
    }
    for(const arcs of incident.values()) {
      const pairs=[];
      for(const a of arcs) for(const b of arcs) if(a.i<b.i) pairs.push([a.x*b.x+a.y*b.y,a.i,b.i]);
      pairs.sort((a,b)=>a[0]-b[0]);
      for(const [score,a,b] of pairs) {
        if(mate.has(a)||mate.has(b)||score>.42) continue;
        mate.set(a,b);mate.set(b,a);
      }
    }
    function walk(id) {
      const path=[];
      while(id!==undefined && !drawn.has(id>>1)) {
        drawn.add(id>>1);
        const line=edges[id>>1];
        if(id&1) line.reverse();
        if(path.length) path.pop();
        path.push(...line);
        id=mate.get(id^1);
      }
      if(path.length) paths.push(simplify(path));
    }
    for(let i=0;i<edges.length*2;i++) if(!mate.has(i)) walk(i);
    for(let i=0;i<edges.length;i++) walk(2*i);
    return paths.concat(dots);
  }
  const cache=new Map(),strokes=[];
  const lineStarts=wrapWriting(chars,c=>{
    if(hanChar(c))return em*(face==='mono' ? .934:1.034);
    return ctx.measureText(c).width+(/\s/u.test(c)?0:em*.034);
  },em,bounds);
  let cursor=0,rowOffset=0;
  for(const [index,c] of chars.entries()) {
    if(lineStarts.has(index))[cursor,rowOffset]=lineStarts.get(index);
    if(hanChar(c)){
      const paths=hanzi.get(c);
      if(!paths)throw new Error('No stroke order for “'+c+'”. Try another character.');
      const cell=em*(face==='mono' ? .9 : 1);
      for(const path of paths){
        strokes.push(path.map(([px,py])=>{
          const [x,y]=hanziPoint(px,py,face);
          return [cursor+cell/2+(x-512)*em/1024, baseline+rowOffset-y*em/1024];
        }));
      }
      cursor+=cell+em*.034;
      continue;
    }
    const advance=ctx.measureText(c).width;
    if(/\s/u.test(c)) {cursor+=advance||em*.32; continue}
    if(!cache.has(c)) {
      const image=raster(c);
      if(!image.ink.length || missing.some(sig=>sig.length===image.ink.length&&sig.every((v,i)=>v===image.ink[i])))
        throw new Error('A character is missing in this font. Try another font or different text.');
      const paths=trace(image);
      if(!paths.length) throw new Error('Could not trace a character. Try another font.');
      cache.set(c,paths);
    }
    // Finish each glyph before moving to the next. Pick the closest next endpoint.
    const pool=cache.get(c).map(line=>line.map(([x,y])=>[x-origin+cursor,y+rowOffset]));
    let pen=[cursor,baseline+rowOffset-em*.85];
    while(pool.length) {
      let at=0,flip=false,best=Infinity;
      for(let i=0;i<pool.length;i++) {
        const line=pool[i],a=distance(pen,line[0]),b=distance(pen,line.at(-1));
        if(Math.min(a,b)<best) {at=i;best=Math.min(a,b);flip=b<a}
      }
      const line=pool.splice(at,1)[0];
      if(flip) line.reverse();
      strokes.push(line);pen=line.at(-1);
    }
    cursor+=advance+em*.034;
  }
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const line of strokes) for(const [x,y] of line) {
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  const scale=.84*Math.min(width/Math.max(x1-x0,em*.33),height/Math.max(y1-y0,em*.6));
  return strokes.map(line=>line.map(([x,y])=>[
    .5+(x-(x0+x1)/2)*scale/width,
    .5+(y-(y0+y1)/2)*scale/height
  ]));
}


// The board, its pointer intersections, and the controller all use the same
// world-space plane. The texture is a guide, never the executed trace.
class DrawingBoard {
  constructor(view) {
    this.v=view;
    this.strokes=[];this.past=[];this.future=[];
    this.phase="edit";this.tool="pen";this.zoom=0;this.wide=false;
    this.get=id=>view.root.querySelector("#sk-"+id);
    this.go=this.get("go");this.stop=this.get("stop");this.speed=this.get("speed");
    this.hint=this.get("hint");
    this.hint.setAttribute("role","status");
    this.surface=document.createElement('canvas');
    this.surface.width=1296; this.surface.height=816;
    this.ctx=this.surface.getContext('2d');
    this.texture=new THREE.CanvasTexture(this.surface);
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.generateMipmaps=false;this.texture.minFilter=THREE.LinearFilter;
    this.plane=new THREE.Mesh(new THREE.PlaneGeometry(BOARD.width,BOARD.height),
      new THREE.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,toneMapped:false}));
    this.plane.setRotationFromMatrix(new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0)));
    this.plane.position.set(BOARD.x,BOARD.y,BOARD.z);
    this.plane.renderOrder=3;
    view.scene.add(this.plane);
    this.collide=new THREE.Plane(new THREE.Vector3(1,0,0),-BOARD.x);
    this.inkMat=new THREE.MeshBasicMaterial({color:0x0876d1,depthTest:false,depthWrite:false,transparent:true,toneMapped:false});
    this.oldMat=view.ink.material;
    this.dots=new THREE.Group();
    this.dotGeo=new THREE.SphereGeometry(.0036,12,10);
    view.scene.add(this.dots);
    this.cursor=new THREE.Mesh(new THREE.SphereGeometry(.009,24,18),this.inkMat);
    const rim=new THREE.Mesh(new THREE.SphereGeometry(.013,18,10),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,depthTest:false,toneMapped:false}));
    rim.renderOrder=11;
    this.cursor.add(rim);
    this.cursor.renderOrder=12;this.cursor.visible=false;view.scene.add(this.cursor);
    this.setupBoard();
    this.bindWriting();
    this.bind();
    this.enter(true);
  }
  // UV coordinates never change when the drawing plane moves. Capture the
  // camera for the whole drag so a zoom cannot feed back into a resize.
  setupBoard(){
    const v=this.v;
    this.adjusting=false;
    this.get('adjust').onclick=()=>this.adjust(!this.adjusting);
    this.get('confirm').onclick=()=>this.adjust(false);
    this.get('restore').onclick=()=>{
      if(this.pointer)return;
      this.checkpoint();this.setBounds({...BOARD});if(this.typing)this.previewText();this.sync();
    };
    this.get('adjust').addEventListener('keydown',e=>{
      if(!e.key.startsWith('Arrow') || !this.v.ready || this.phase!=='edit')return;
      e.preventDefault();this.adjust(true);
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const dz=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
      this.checkpoint();
      this.resizeBounds(this.bounds,e.shiftKey?'ne':'move',dx*.02,dz*.02);
      this.sync();
    });
    for(const node of v.root.querySelectorAll('[data-corner]')){
      node.addEventListener('pointerdown',e=>this.startBounds(e,node.dataset.corner));
      node.addEventListener('pointermove',e=>this.move(e));
      for(const ev of ['pointerup','lostpointercapture','pointercancel'])node.addEventListener(ev,e=>this.up(e));
    }
    this.setBounds({...BOARD});
  }
  adjust(enabled){
    if(this.pointer||this.phase!=='edit'||!this.v.ready)return;
    this.adjusting=enabled;
    if(!enabled && this.typing)this.previewText();
    this.frame(enabled);this.sync();this.dirty=true;
  }
  setBounds(b){
    this.bounds=b;
    this.plane.position.set(b.x,b.y,b.z);
    this.plane.scale.set(b.width/BOARD.width,b.height/BOARD.height,1);
    this.plane.updateMatrixWorld(true);
    this.get('dim').textContent=Math.round(b.width*100)+' × '+Math.round(b.height*100)+' cm';
    this.locateHandles();
    this.dirty=true;
  }
  locateHandles(){
    const v=this.v;
    for(const handle of v.root.querySelectorAll('[data-corner]')){
      const k=handle.dataset.corner;
      const uv=[+k.includes('e'),+k.includes('s')];
      const pos=new THREE.Vector3(...boardPoint(uv,this.bounds)).project(v.camera);
      handle.style.left=(50+pos.x*50)+'%';
      handle.style.top=(50-pos.y*50)+'%';
    }
  }
  startBounds(e,handle){
    const v=this.v;
    if(this.pointer || this.phase!=='edit' || !v.ready || e.button!==0 || !e.isPrimary||this.zoom!==+this.wide)return;
    e.stopImmediatePropagation();e.preventDefault();
    const pt=this.point(e);
    if(!pt)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    this.pointer={id:e.pointerId,handle,origin:boardPoint(pt,this.bounds),bounds:this.bounds,undoSaved:false};
    this.sync();
  }
  resizeBounds(b,corner,dy,dz){
    const clamp=THREE.MathUtils.clamp;
    let x0=b.y-b.width/2,x1=b.y+b.width/2,z0=b.z-b.height/2,z1=b.z+b.height/2;
    const left=-.80,right=.34,min=.34,max=1.26;
    if(corner==='move'){
      dy=clamp(dy,left-x0,right-x1);dz=clamp(dz,min-z0,max-z1);
      x0+=dy;x1+=dy;z0+=dz;z1+=dz;
    }else{
      if(corner.includes('w'))x0=clamp(x0+dy,left,x1-.20);
      if(corner.includes('e'))x1=clamp(x1+dy,x0+.20,right);
      if(corner.includes('s'))z0=clamp(z0+dz,min,z1-.14);
      if(corner.includes('n'))z1=clamp(z1+dz,z0+.14,max);
    }
    this.setBounds({x:b.x,y:(x0+x1)/2,z:(z0+z1)/2,width:x1-x0,height:z1-z0});
  }
  snap(){return {bounds:this.bounds,strokes:this.strokes}}
  sizeHint(){
    const b=this.bounds;
    return b.width>.78||b.height>.56||b.y+b.width/2>.20||b.z+b.height/2>1.18||b.y-b.width/2<-.64||b.z-b.height/2<.495;
  }

  bindWriting(){
    this.typing=false;
    this.textBox=this.get('text');
    this.typeface=this.get('font');
    this.textError='';
    this.textBox.addEventListener('input',e=>{
      if(!e.isComposing)this.previewText();
    });
    this.textBox.addEventListener('compositionend',()=>this.previewText());
    this.typeface.onchange=()=>this.previewText();
    this.textBox.addEventListener('keydown',e=>{
      if(e.key==='Enter' && !e.isComposing && e.keyCode!==229){
        e.preventDefault();
        if(this.phase!=='running' && !this.go.disabled)this.execute();
      }
    });
  }
  chooseMode(mode){
    if(this.pointer || !this.v.ready)return;
    if(mode==='write' && !this.typing){
      this.savedDrawing={strokes:this.strokes,past:this.past,future:this.future,bounds:this.bounds};
      this.strokes=[];this.past=[];this.future=[];
      this.typing=true;
    }else if(mode!=='write' && this.typing){
      this.typing=false;
      this.pendingText=null;
      const prev=this.savedDrawing;
      this.strokes=prev.strokes;this.past=prev.past;this.future=prev.future;
      this.setBounds(prev.bounds);
    }
    this.v.root.dataset.writing=String(this.typing);
    this.enter(mode!=='free');
    if(this.typing)this.previewText();
    this.v.resize();
  }
  async previewText(){
    if(!this.typing || this.phase==='running')return;
    if(this.phase==='done')this.edit(true);
    const fonts={
      sans:'Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
      serif:'"Times New Roman", "Songti SC", STSong, SimSun, "Noto Serif CJK SC", serif',
      script:'"Bradley Hand", "Segoe Print", "Kaiti SC", STKaiti, KaiTi, "Songti SC", cursive',
      mono:'"Courier New", Menlo, "PingFang SC", "Microsoft YaHei", monospace'
    };
    const key=this.typeface.value;
    const font=fonts[key];
    this.textBox.style.fontFamily=font;
    this.textError='';
    try{
      const text=this.textBox.value;
      const token={};
      this.pendingText=token;
      let hanzi;
      if(Array.from(text).some(hanChar)){
        this.strokes=[];
        this.textError='Loading stroke order…';
        this.sync();this.paint();
        try {
          hanzi=await orderedHanzi(text);
        }catch(e){
          if(this.pendingText!==token)return;
          throw e;
        }
        if(this.pendingText!==token || !this.typing)return;
      }
      this.textError='';
      this.strokes=textToStrokes(text,font,this.bounds,hanzi,key);
      // Add a rightward slant to the script face, also on devices without a cursive CJK face.
      if(key==='script'){
        const shear=.18*this.bounds.height/this.bounds.width;
        const shrink=Math.min(1,.96/(.84+.84*shear));
        this.strokes=this.strokes.map(s=>s.map(([u,v])=>[.5+shrink*(u-.5+shear*(.5-v)),.5+shrink*(v-.5)]));
      }
    }catch(e){
      this.strokes=[];
      this.textError=e.message;
    }
    this.pendingText=null;
    this.sync();this.paint();
  }

  bind(){
    const v=this.v;
    for(const b of v.root.querySelectorAll('[data-tab]')) b.onclick=()=>{
      if(b.getAttribute('aria-pressed')!=='true')this.chooseMode(b.dataset.tab);
    };
    for(const b of v.root.querySelectorAll('[data-tool]')) b.onclick=()=>this.use(b.dataset.tool);
    this.get('zoom').onclick=()=>{if(!this.pointer)this.frame(!this.wide)};
    this.speed.oninput=()=>{this.speed.style.setProperty('--fill',((this.speed.value-12)/30*100)+'%');this.get('pace').textContent=(this.speed.value/100).toFixed(2)+' m/s'};
    this.go.onclick=()=>{
      if(this.phase==='running'){
        v.paused=!v.paused;v.syncPlayback();this.sync();
      } else this.execute();
    };
    this.stop.onclick=()=>this.edit();
    const canvas=v.domEl;
    canvas.addEventListener("pointerdown",e=>this.down(e),true);
    canvas.addEventListener("pointermove",e=>this.move(e),true);
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])
      canvas.addEventListener(ev,e=>this.up(e),true);
    v.root.addEventListener("keydown",e=>{
      if(e.isComposing||e.target.closest('input,textarea,select,[contenteditable]')||this.typing)return;
      if(!v.drawMode || this.phase==='running' || this.pointer)return;
      if(this.adjusting&&(e.key==='Escape'||e.key==='Enter') && e.target===v.domEl){e.preventDefault();this.adjust(false);return}
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault();this.use(e.shiftKey?'redo':'undo');
      }
    });
  }
  resetInk(){
    this.v.clearInk();this.dots.clear();this.cursor.visible=false;
    this.sum=0;this.n=0;this.lastStroke=-1;this.lastUpdate=-1;
    this.get('error').textContent='— mm';
    this.get('metric').textContent='Wrist error';
    this.progress(0);
  }
  progress(n){
    const percent=Math.min(100,Math.max(0,n*100));
    this.get('progress').setAttribute('aria-valuenow',String(Math.round(percent)));
    this.get('progress').firstElementChild.style.width=percent+'%';
  }
  enter(draw) {
    const v=this.v;
    this.pointer=null;this.adjusting=false;
    v.drawMode=draw;v.root.dataset.page=draw?'draw':'free';
    v.root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===(draw?(this.typing?'write':'draw'):'free'))));
    v.drag=null;v.hoveredSlot=-1;v.elAlert.hidden=true;
    v.paused=false;v.ink.material=draw?this.inkMat:this.oldMat;
    v.ink.renderOrder=draw?9:0;
    v.lastRootXY=null;
    this.plane.visible=draw;
    this.resetInk();
    v.renderPreviewPaths([]);
    v.markers.forEach(m=>m.visible=false);v.tethers.forEach(m=>m.visible=false);
    v.elTip.hidden=v.elWrist.hidden=true;
    v.elTools.hidden=draw;
    if(draw){
      v.controls.enabled=false;
      v.domEl.tabIndex=0;
      v.domEl.setAttribute('aria-label',this.typing?'G1 writing preview':'Draw a freehand path on the glass in front of the G1');
      this.tool='pen';
      this.edit(true);
    }else{
      v.domEl.setAttribute('aria-label','Interactive G1 simulation');
      v.domEl.style.cursor="grab";
      v.camera.fov=33;
      v.resize();v.selectScenario('free');
    }
  }
  edit(immediate=false){
    const v=this.v;
    this.adjusting=false;this.phase='edit';v.paused=false;v.elAlert.hidden=true;
    v.controls.enabled=false;v.lastRootXY=null;
    v.keyLight.position.set(2.2,-2.6,5.2);v.keyLight.target.position.set(0,0,0);
    if(v.ready){
      v.worker.postMessage({type:'board',runId:++v.runId});
      v.syncPlayback();
    }
    this.resetInk();this.frame(false,immediate);this.sync();this.paint();
  }
  frame(wide,immediate=false){
    this.wide=wide;
    this.v.root.dataset.view=wide?'wide':'close';
    this.v.forcePaint=true;
    this.get('zoom').innerHTML=icon(wide?'zoom':'fit');
    const title=wide?'Zoom to drawing':'Full-body view';
    this.get('zoom').title=title;this.get('zoom').setAttribute('aria-label',title);
    this.blendFrom=this.zoom;this.blendStart=performance.now();
    if(immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) this.zoom=+wide;
    this.camera();
  }
  camera(){
    const v=this.v,cam=v.camera;
    const f=this.zoom;
    // A close, straight-on sketch view and a full-body execution view share
    // an optical axis. Perspective projection keeps the plane tied to G1.
    const b=this.bounds;
    const margin=Math.min(.33,118/Math.max(310,v.elHost.clientHeight));
    const fit=Math.max(.492,b.height/(1-margin),b.width/(cam.aspect*.909));
    const closeX=BOARD.x+Math.max(.434,fit*.88);
    const height=Math.max(fit,(1.326-b.z)*2*(closeX-BOARD.x)/(closeX-.057));
    const x=closeX+(2.83-closeX)*f;
    const centerY=b.y+(-.195-b.y)*f;
    const centerZ=b.z-height*.012+((this.adjusting ? .79 : .659)-(b.z-height*.012))*f;
    const wideH=Math.max(this.adjusting?1.65:1.48,1.31/cam.aspect);
    const h=height+(wideH-height)*f;
    cam.position.set(x,centerY,centerZ);
    cam.up.set(0,0,1);cam.lookAt(0,centerY,centerZ);
    cam.fov=2*Math.atan(h/2/(x-BOARD.x))*180/Math.PI;
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);this.locateHandles();
  }
  tick(){
    if(this.zoom!==+this.wide){
      const t=Math.min(1,(performance.now()-this.blendStart)/480);
      this.zoom=this.blendFrom+(+this.wide-this.blendFrom)*(t*t*(3-2*t));
      if(t>=1)this.zoom=+this.wide;
      this.camera();
    }
    if(this.dirty){this.paint();this.dirty=false}
  }
  point(e){
    const v=this.v,r=v.domEl.getBoundingClientRect();
    v.raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),v.camera);
    const w=v.raycaster.ray.intersectPlane(this.collide,new THREE.Vector3());
    if(!w)return null;
    const b=this.bounds;
    const u=(w.y-b.y)/b.width+.5,y=.5-(w.z-b.z)/b.height;
    return [u,y];
  }
  checkpoint(){
    this.past.push(this.snap());
    if(this.past.length>60)this.past.shift();
    this.future=[];
  }
  down(e){
    if(!this.v.drawMode||!this.v.ready||this.phase==='running'||this.pointer||e.button!==0||!e.isPrimary)return;
    const pt=this.point(e);
    if(!pt)return;
    if(this.phase==='edit'){
      const rect=this.v.domEl.getBoundingClientRect();
      const padding=(e.pointerType==='touch'?10:5)/rect.height;
      const scale=2*(this.v.camera.position.x-this.bounds.x)*Math.tan(this.v.camera.fov*Math.PI/360);
      const du=padding*scale/this.bounds.width,dv=padding*scale/this.bounds.height;
      const [u,v]=pt;
      const near=u>=-du&&u<=1+du&&v>=-dv&&v<=1+dv;
      if(near&&(this.adjusting||u<du||u>1-du||v<dv||v>1-dv))return this.startBounds(e,'move');
    }
    if(this.typing||pt.some(x=>x<0||x>1))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(this.phase==='done'){
      const wide=this.wide;
      this.edit(true);this.frame(wide,true);
    }
    if(this.zoom!==+this.wide)return;
    if(!this.v.inView)this.v.syncPlayback();
    this.v.domEl.focus({preventScroll:true});
    this.v.domEl.setPointerCapture(e.pointerId);
    this.pointer={id:e.pointerId,pt,prev:this.strokes,undoSaved:false};
    if(this.tool==='pen'){
      this.checkpoint();this.strokes=[...this.strokes,[pt]];
    }else if(this.tool==='move'){
      let x0=1,x1=0,y0=1,y1=0;
      for(const s of this.strokes)for(const [x,y] of s){
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      }
      this.pointer.bounds=[x0,x1,y0,y1];
    }else this.erase(pt);
    this.sync();this.dirty=true;
  }
  erase(p){
    const dist=(x,y)=>Math.hypot(x,y*this.bounds.height/this.bounds.width);
    const hit=this.strokes.findLastIndex(s=>s.some(([x,y],i)=>{
      const [a,b]=s[i+1]||[x,y],dx=a-x,dy=b-y;
      const t=THREE.MathUtils.clamp(((p[0]-x)*dx+(p[1]-y)*dy*(this.bounds.height/this.bounds.width)**2)/(dx*dx+dy*dy*(this.bounds.height/this.bounds.width)**2||1),0,1);
      return dist(x+t*dx-p[0],y+t*dy-p[1])<(this.v.elHost.clientWidth<530?.036:.019);
    }));
    if(hit<0)return;
    if(!this.pointer.undoSaved){this.checkpoint();this.pointer.undoSaved=true}
    this.strokes=this.strokes.filter((_,i)=>i!==hit);
  }
  move(e){
    if(!this.v.drawMode||this.pointer?.id!==e.pointerId)return;
    const p=this.pointer;
    if(p.handle){
      const pt=this.point(e);if(!pt)return;
      const [,y,z]=boardPoint(pt,this.bounds);
      const dy=y-p.origin[1],dz=z-p.origin[2];
      if(!p.undoSaved){
        if(Math.hypot(dy,dz)<.001)return;
        this.checkpoint();p.undoSaved=true;
      }
      this.resizeBounds(p.bounds,p.handle,dy,dz);return;
    }
    const batch=e.getCoalescedEvents?.()||[];
    for(const evt of batch.length?batch:[e]){
      const uv=this.point(evt);
      if(!uv)continue;
      const pt=uv.map(n=>THREE.MathUtils.clamp(n,0,1));
      if(this.tool==='erase')this.erase(pt);
      else if(this.tool==='move'){
        if(!p.undoSaved){this.checkpoint();p.undoSaved=true}
        const [l,r,t,b]=p.bounds;
        const dx=THREE.MathUtils.clamp(pt[0]-p.pt[0],-l,1-r);
        const dy=THREE.MathUtils.clamp(pt[1]-p.pt[1],-t,1-b);
        this.strokes=p.prev.map(s=>s.map(([u,v])=>[u+dx,v+dy]));
      }else{
        const line=this.strokes.at(-1);
        const a=line.at(-1);
        if(e.shiftKey)line.splice(1,line.length-1,pt);
        else if(Math.hypot(pt[0]-a[0],this.bounds.height/this.bounds.width*(pt[1]-a[1]))>.00165)line.push(pt);
      }
    }
    this.dirty=true;
  }
  up(e){
    if(!this.v.drawMode||this.pointer?.id!==e.pointerId)return;
    if(e.type==='pointerup')this.move(e);
    const changed=this.pointer.handle&&this.pointer.undoSaved;
    this.pointer=null;
    if(changed && this.typing)this.previewText();
    if(changed){this.camera();this.paint()}
    this.sync();this.dirty=true;
  }
  use(key){
    if(this.phase==='running'||this.pointer||!this.v.ready)return;
    if(this.phase==='done')this.edit();
    if(['pen','move','erase'].includes(key))this.tool=key;
    else if(key==='undo'||key==='redo'){
      const [a,b]=key==='undo'?[this.past,this.future]:[this.future,this.past];
      if(a.length){b.push(this.snap());const state=a.pop();this.strokes=state.strokes;this.setBounds(state.bounds);this.camera()}
    }else{
      this.checkpoint();
      this.strokes=key==='clear'?[]:[this.sample(key)];this.tool='pen';
    }
    if(!this.strokes.length)this.tool='pen';
    this.sync();this.paint();
  }
  sample(shape){
    const n=shape==='star'?10:160;
    const s=Array.from({length:n},(_,i)=>{
      const a=Math.PI*2*i/n;
      if(shape==='star'){
        const r=i%2?.172:.405;
        return [.5+.63*r*Math.sin(a),.535-r*Math.cos(a)];
      }
      if(shape==='heart')return [.5+.277*Math.sin(a)**3,.45-.026*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))];
      return [.5+.351*Math.sin(a),.5-.258*Math.sin(2*a)];
    });
    return [...s,s[0].slice()].map(([x,y])=>{
      const k=Math.min(this.bounds.width/1.59,this.bounds.height);
      return [.5+(x-.5)*1.59*k/this.bounds.width,.5+(y-.5)*k/this.bounds.height];
    });
  }
  paint(){
    // Isotropic texture pixels preserve stroke weight at arbitrary aspect ratios.
    const ratio=this.bounds.width/this.bounds.height;
    const w=Math.round(1320*Math.min(1,ratio)),h=Math.round(1320*Math.min(1,1/ratio));
    if(this.surface.width!==w||this.surface.height!==h){
      this.texture.dispose();
      this.surface.width=w;this.surface.height=h;
    }
    const c=this.ctx;
    const edit=this.phase==='edit';
    c.clearRect(0,0,w,h);
    c.lineCap=c.lineJoin='round';c.setLineDash([]);
    c.fillStyle=edit?'rgba(252,254,255,.68)':'rgba(249,253,255,.26)';
    c.fillRect(0,0,w,h);
    if(edit){
      c.fillStyle='rgba(92,135,166,.28)';
      for(let x=24;x<w;x+=48)for(let y=24;y<h;y+=48){
        c.beginPath();c.arc(x,y,1.65,0,Math.PI*2);c.fill();
      }
    }
    c.lineWidth=3;c.strokeStyle=edit?'#a3c1da':'#b2cddd';
    c.strokeRect(0,0,w,h);
    for(const x of [3,w-3])for(const y of [3,h-3]){
      c.beginPath();c.moveTo(x+(x<8?29:-29),y);c.lineTo(x,y);c.lineTo(x,y+(y<8?29:-29));
      c.strokeStyle='#3884bb';c.lineWidth=6;c.stroke();
    }
    if(!this.strokes.length&&!this.adjusting){
      c.textAlign='center';c.textBaseline='middle';
      c.font='500 '+Math.min(Math.round(w/5.5),this.v.elHost.clientWidth<500?61:43)+'px Inter, sans-serif';c.fillStyle='#496780';c.fillText(this.typing?'Type to preview':'Draw here',w/2,h*.53);
    }
    for(const stroke of this.strokes){
      c.beginPath();
      const [a,b]=stroke[0];c.moveTo(a*w,b*h);
      for(let i=1;i<stroke.length;i++)c.lineTo(stroke[i][0]*w,stroke[i][1]*h);
      if(stroke.length===1)c.lineTo(a*w+.01,b*h);
      c.setLineDash(edit?[]:[19,18]);
      c.strokeStyle='rgba(255,255,255,.89)';c.lineWidth=edit?14:16;c.stroke();
      c.strokeStyle=edit?'#244964':'#525f73';c.lineWidth=stroke.length===1?19:edit?8:10;c.stroke();
    }
    this.texture.needsUpdate=true;this.v.forcePaint=true;
  }
  execute(){
    if(!this.v.ready||this.pointer||!this.strokes.length)return;
    this.adjusting=false;this.resetInk();this.phase='running';this.v.paused=false;
    this.v.worker.postMessage({type:'execute',board:this.bounds,strokes:this.strokes,speed:this.speed.value/100,runId:++this.v.runId});
    this.v.syncPlayback();this.frame(true);this.paint();this.sync();
  }
  receive(msg){
    if(msg.runId!==this.v.runId)return;
    if(msg.type==='sketch_plan'){this.duration=msg.duration;return}
    if(msg.type==='sketch_end'){
      this.phase='done';this.cursor.visible=false;this.v.forcePaint=true;
      this.sync();
      if(msg.fallen){this.hint.textContent=msg.fallen;this.get('name').textContent='Stopped'}
      else this.progress(1);
      this.get('metric').textContent='Mean wrist error';
      this.get('error').textContent=this.n?(this.sum/this.n).toFixed(1)+' mm':'— mm';
      return;
    }
    if(!msg.pen||this.phase!=='running')return;
    this.cursor.visible=true;this.cursor.position.fromArray(msg.actualPos[3]);
    const a=msg.pen;
    if(a.ink){
      if(this.lastStroke!==a.stroke){
        if(this.typing)this.get('count').textContent='Stroke '+(a.stroke+1)+' / '+this.strokes.length;
        const dot=new THREE.Mesh(this.dotGeo,this.inkMat);
        dot.position.fromArray(msg.actualPos[3]);dot.renderOrder=10;this.dots.add(dot);
      }
      this.lastStroke=a.stroke;
      this.sum+=msg.errorsMm[3];this.n++;
    }
    if(!this.v.paused && (!this.lastUpdate || msg.t-this.lastUpdate>.085||msg.t<this.lastUpdate)){
      this.get('error').textContent=msg.errorsMm[3].toFixed(1)+' mm';
      this.get('name').textContent=this.typing?(a.ink?'Writing':'Pen up'):(a.ink?'Tracing':'Moving to position');
      this.progress(msg.t/this.duration);
      this.lastUpdate=msg.t;
    }
  }
  sync(){
    const v=this.v,running=this.phase==='running',done=this.phase==='done';
    const n=this.strokes.length;
    v.root.dataset.phase=this.phase;
    this.get('count').textContent=this.typing&&running&&this.lastStroke>=0
      ?'Stroke '+(this.lastStroke+1)+' / '+n
      :n?n+(n===1?' stroke':' strokes'):'';
    this.get('name').textContent=running?(v.paused?'Paused':'Tracing'):done?'Complete':'Freehand';
    this.hint.textContent=running?'The blue line follows the simulated right wrist.':done?'Edit your path or run it again.':this.tool==='move'?'Drag to move your drawing.':this.tool==='erase'?'Touch a stroke to remove it.':n?'Add another stroke or run the motion.':'Draw on the glass. Lift between strokes.';
    this.get('adjust').setAttribute('aria-pressed',String(this.adjusting));
    this.get('adjust').disabled=!v.ready||!!this.pointer;
    this.get('layout').hidden=!this.adjusting;
    this.get('zoom').hidden=this.adjusting;
    if(!running&&!done){
      this.get('name').textContent=this.adjusting?'Adjust board':'Freehand';
      if(this.adjusting)this.hint.textContent='Drag the board to move it. Pull a corner to resize.';
      else if(this.sizeHint())this.hint.textContent='Long reaches can increase tracking error.';
      else if(!n)this.hint.textContent='Draw on the glass. Drag a corner to resize.';
    }
    this.stop.hidden=!running&&!done;
    this.stop.textContent=done?'Edit':'Stop';
    this.get('tools').hidden=running||this.adjusting||this.typing;
    this.textBox.disabled=this.typeface.disabled=running;
    if(this.typing&&!running&&!done&&!this.adjusting){
      this.get('name').textContent='Write';
      this.hint.textContent=this.textError||'Chinese or English · '+Array.from(this.textBox.value.normalize('NFC').trim()).length+' / '+WRITING_LIMIT;
    }
    this.speed.disabled=running;
    this.go.disabled=!v.ready||!n||!!this.pointer;
    const main=running?(v.paused?['play','Resume']:['pause','Pause']):done?['again','Replay']:['play','Execute'];
    this.go.innerHTML=icon(main[0])+main[1];
    v.domEl.style.cursor=this.adjusting?'move':running||this.typing?'default':this.tool==='move'?'move':this.tool==='erase'?'cell':'crosshair';
    for(const btn of v.root.querySelectorAll('[data-tool]')){
      const k=btn.dataset.tool;
      if(['pen','move','erase'].includes(k))btn.setAttribute('aria-pressed',String(this.tool===k));
      btn.disabled=running||!v.ready||(k==='undo'&&!this.past.length)||(k==='redo'&&!this.future.length)||(!n&&['move','clear','erase'].includes(k));
    }
  }
}

