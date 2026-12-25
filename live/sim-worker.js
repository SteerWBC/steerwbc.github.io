// Real-time 50 Hz MuJoCo WASM + ONNX Runtime Web Worker for SteerWBC live playground.

import loadMujoco from "./vendor/mujoco/mujoco.js";
import * as ort from "./vendor/ort/dist/ort.wasm.min.mjs";
import {
  SteerWBCController,
  trackedLinkPositions,
  add,
  sub,
  mul,
  clamp,
  norm3,
  rotate,
  qmul,
  quatFromYaw,
  geodesicAngleDeg,
} from "./controller.js";
import {
  DEFAULT_SCENARIO,
  GOAL_STEPS,
  SCENARIOS,
  buildWritingTrajectory,
  buildSketch,
  evaluateScenario,
} from "./scenarios.js?v=bb4d08a946";

let mj, model, data, config, glyphs, session, ctrl;
let qadr, vadr, bodies, actuators, rq, rv, geomIds;
let basePos, baseQuat;

let scenario = DEFAULT_SCENARIO.id;
let scenarioTime = 0;
let writingText = "G1";
let writingTraj = null;
let runId = 0, finished = false;
let paused = false;
let fallenMsg = null;
// A low pelvis alone is common in a supported squat. Require sustained
// collapse or a low, tipped upper body for eight consecutive physics reports.
let downFrames = 0;
function isDown(z,up,torsoUp,head,foot) {
  const supported = foot < .13 && head > .44 && up > .52 && torsoUp > .18;
  const down = !supported && (head < .36 || z < .14 ||
    (head < .55 && (up < .42 || torsoUp < .1)) || (up < .2 && torsoUp < .2));
  downFrames = down ? downFrames + 1 : 0;
  return downFrames >= 8;
}
function simulationProblem(state) {
  if(!state.joint_pos.every(Number.isFinite) || !state.joint_vel.every(Number.isFinite) ||
     !state.root_pos_w.every(Number.isFinite) || !state.root_quat_w.every(Number.isFinite))
    return 'Invalid simulation state. Reset to continue.';
  const up = data.xmat[bodies[0] * 9 + 8];
  const torsoUp = data.xmat[bodies[1] * 9 + 8];
  const p = state.link_pos_w;
  const head = p[1][2] + rotate(state.link_quat_w[1], config.head_top_offset)[2];
  const foot = Math.min(p[4][2], p[5][2]);
  if(![up,torsoUp,head,foot].every(Number.isFinite)) return 'Invalid simulation state. Reset to continue.';
  return isDown(p[0][2],up,torsoUp,head,foot) ? 'G1 fell. Reset to continue.' : null;
}


let desiredPos = null;
let smoothPos = null;
let smoothVel = null;
let targetQuat = null;
let pelvisYaw = 0;
let historyPos = null;
let keys = { w: false, a: false, s: false, d: false, q: false, e: false };
let running = false;
let stepTimer = null;
let stepping = false;
let generation = 0;

function getState() {
  return {
    joint_pos: qadr.map((i) => data.qpos[i]),
    joint_vel: vadr.map((i) => data.qvel[i]),
    root_pos_w: Array.from(data.xpos.slice(bodies[0] * 3, bodies[0] * 3 + 3)),
    root_quat_w: Array.from(data.xquat.slice(bodies[0] * 4, bodies[0] * 4 + 4)),
    root_ang_vel_b: Array.from(data.qvel.slice(rv + 3, rv + 6)),
    root_lin_vel_w: Array.from(data.qvel.slice(rv, rv + 3)),
    link_pos_w: bodies.map((i) => Array.from(data.xpos.slice(i * 3, i * 3 + 3))),
    link_quat_w: bodies.map((i) => Array.from(data.xquat.slice(i * 4, i * 4 + 4))),
  };
}

function packGeomTransforms() {
  const arr = new Float32Array(geomIds.length * 12);
  for (let i = 0; i < geomIds.length; i++) {
    const id = geomIds[i];
    arr.set(data.geom_xpos.slice(id * 3, id * 3 + 3), i * 12);
    arr.set(data.geom_xmat.slice(id * 9, id * 9 + 9), i * 12 + 3);
  }
  return arr;
}

function visualScene() {
  const meshes = {};
  const geoms = [];
  for (const id of geomIds) {
    const mesh = model.geom_dataid[id];
    const mat = model.geom_matid[id];
    if (!meshes[mesh]) {
      const va = model.mesh_vertadr[mesh];
      const vn = model.mesh_vertnum[mesh];
      const fa = model.mesh_faceadr[mesh];
      const fn = model.mesh_facenum[mesh];
      meshes[mesh] = {
        vertices: Float32Array.from(model.mesh_vert.slice(va * 3, (va + vn) * 3)),
        faces: Uint32Array.from(model.mesh_face.slice(fa * 3, (fa + fn) * 3)),
      };
    }
    const color =
      mat >= 0
        ? Array.from(model.mat_rgba.slice(mat * 4, mat * 4 + 4))
        : Array.from(model.geom_rgba.slice(id * 4, id * 4 + 4));
    geoms.push({ mesh, color });
  }
  return { meshes, geoms };
}

function initFreeTargetsFromState(st) {
  const cur = trackedLinkPositions(st, [1, 1, 1, 1, 1, 1], config.head_top_offset);
  desiredPos = cur.map((p) => p.slice());
  smoothPos = cur.map((p) => p.slice());
  smoothVel = Array.from({ length: 6 }, () => [0, 0, 0]);
  targetQuat = st.link_quat_w.map((q) => q.slice());
  pelvisYaw = 0;
  historyPos = Array.from({ length: 10 }, () => cur.map((p) => p.slice()));
}

function resetSimulation(nextMode, nextScenario) {
  generation++;
  finished = false;
  for (const k in keys) keys[k] = false;
  mj.mj_resetData(model, data);
  data.qpos.set(config.default_root_pos, rq);
  data.qpos.set([1, 0, 0, 0], rq + 3);
  qadr.forEach((a, i) => {
    data.qpos[a] = config.default_joint_pos[i];
    data.ctrl[actuators[i]] = config.default_joint_pos[i];
  });
  mj.mj_forward(model, data);

  const st = getState();
  basePos = trackedLinkPositions(st, [1, 1, 1, 1, 1, 1], config.head_top_offset);
  baseQuat = st.link_quat_w.map((q) => q.slice());
  ctrl = new SteerWBCController(config, nextMode || ctrl?.mode || DEFAULT_SCENARIO.mode);
  ctrl.reset(st);
  initFreeTargetsFromState(st);

  if (nextScenario) scenario = typeof nextScenario === "object" ? "sketch" : nextScenario;
  scenarioTime = 0;
  fallenMsg = null;
  downFrames = 0;

  if (scenario === "sketch") {
    writingTraj = buildSketch(nextScenario.strokes,nextScenario.speed,basePos[3],nextScenario.board);
    postMessage({ type:"sketch_plan", duration:writingTraj.duration, runId });
  } else if (scenario === "writing") {
    writingTraj = buildWritingTrajectory(writingText, glyphs, basePos[3], baseQuat[3]);
    postMessage({ type: "writing_paths", paths: writingTraj.previewPaths, text: writingText });
  } else {
    writingTraj = null;
    postMessage({ type: "writing_paths", paths: [], text: writingText });
  }
  emitFrame(st, desiredPos, null);
}

function applyKeyboardFreeMotion(dt) {
  if (scenario !== "free") return;
  const fwd = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
  const lat = (keys.a ? 1 : 0) - (keys.d ? 1 : 0);
  const turn = (keys.q ? 1 : 0) - (keys.e ? 1 : 0);
  if (!fwd && !lat && !turn) return;

  const speed = 0.42;
  const yawRate = 0.75;
  pelvisYaw += turn * yawRate * dt;
  const qYaw = quatFromYaw(pelvisYaw);
  const dLocal = [fwd * speed * dt, lat * speed * dt, 0];
  const dWorld = rotate(qYaw, dLocal);

  if (ctrl.mask[0] > 0.5) {
    desiredPos[0] = add(desiredPos[0], dWorld);
    targetQuat[0] = qmul(qYaw, baseQuat[0]);
    if (ctrl.mask[2] > 0.5) desiredPos[2] = add(desiredPos[2], dWorld);
    if (ctrl.mask[3] > 0.5) desiredPos[3] = add(desiredPos[3], dWorld);
  }
}

function buildWindow(st) {
  const dt = 0.02;
  if (scenario !== "free") {
    const positions = [];
    const quaternions = [];
    let curPos = null;
    let curQuat = null;
    let pen = null;
    for (let k = 0; k < GOAL_STEPS.length; k++) {
      const tk = Math.max(0, scenarioTime + GOAL_STEPS[k] * dt);
      const ev = evaluateScenario(scenario, tk, basePos, baseQuat, writingTraj);
      positions.push(ev.pos);
      quaternions.push(ev.quat);
      if (k === 3) {
        curPos = ev.pos;
        curQuat = ev.quat;
        pen = ev.pen;
      }
    }
    return { positions, quaternions, curPos, curQuat, pen };
  }

  applyKeyboardFreeMotion(dt);
  const wn = 9.0;
  const maxSpd = 0.85;
  for (let i = 0; i < 6; i++) {
    const err = sub(desiredPos[i], smoothPos[i]);
    const acc = [0, 1, 2].map((a) => wn * wn * err[a] - 2 * wn * smoothVel[i][a]);
    smoothVel[i] = [0, 1, 2].map((a) => smoothVel[i][a] + acc[a] * dt);
    const spd = norm3(smoothVel[i]);
    if (spd > maxSpd) smoothVel[i] = mul(smoothVel[i], maxSpd / spd);
    smoothPos[i] = add(smoothPos[i], mul(smoothVel[i], dt));
  }
  historyPos.unshift(smoothPos.map((p) => p.slice()));
  if (historyPos.length > 10) historyPos.pop();

  const positions = [];
  const quaternions = [];
  for (let k = 0; k < GOAL_STEPS.length; k++) {
    const step = GOAL_STEPS[k];
    if (step <= 0) {
      const idx = Math.min(-step, historyPos.length - 1);
      positions.push(historyPos[idx].map((p) => p.slice()));
    } else {
      const alpha = 1 - Math.exp(-step * dt * 5.0);
      positions.push(
        smoothPos.map((p, i) => [
          p[0] + (desiredPos[i][0] - p[0]) * alpha,
          p[1] + (desiredPos[i][1] - p[1]) * alpha,
          p[2] + (desiredPos[i][2] - p[2]) * alpha,
        ])
      );
    }
    quaternions.push(targetQuat.map((q) => q.slice()));
  }
  return { positions, quaternions, curPos: smoothPos, curQuat: targetQuat, pen: null };
}

function emitFrame(st, curTargetPos, pen) {
  const geomData = packGeomTransforms();
  const actualPos = trackedLinkPositions(st, ctrl.mask, config.head_top_offset);
  const errorsMm = [];
  const errorsDeg = [];
  for (let i = 0; i < 6; i++) {
    if (ctrl.mask[i] > 0.5) {
      errorsMm.push(norm3(sub(actualPos[i], curTargetPos[i])) * 1000);
      errorsDeg.push(geodesicAngleDeg(st.link_quat_w[i], targetQuat ? targetQuat[i] : st.link_quat_w[i]));
    } else {
      errorsMm.push(null);
      errorsDeg.push(null);
    }
  }
  const tipActual = pen ? actualPos[3] : null;
  postMessage(
    {
      type: "frame", runId,
      geoms: geomData,
      mask: ctrl.mask,
      mode: ctrl.mode,
      scenario,
      rootPos: st.root_pos_w,
      actualPos,
      targetPos: curTargetPos,
      desiredPos: scenario === "free" ? desiredPos : curTargetPos,
      errorsMm,
      errorsDeg,
      fallen: fallenMsg,
      pen: pen ? { tip: tipActual, target: pen.tip, ink: pen.ink, stroke: pen.stroke } : null,
      t: scenarioTime,
    },
    [geomData.buffer]
  );
}

async function stepOnce() {
  if (!running || paused || fallenMsg || stepping || finished || scenario === "board") return;
  stepping = true;
  try {
    const st = getState();
    const cycle = generation;
    const win = buildWindow(st);
    const inputs = ctrl.inputs(st, win.positions, win.quaternions);

    const feeds = {
      policy: new ort.Tensor("float32", inputs.policy, [1, 556]),
      command: new ort.Tensor("float32", inputs.command, [1, 630]),
      link_mask: new ort.Tensor("float32", inputs.link_mask, [1, 6]),
    };
    const res = await session.run(feeds);
    const raw = Array.from(res.action.data);
    feeds.policy.dispose();
    feeds.command.dispose();
    feeds.link_mask.dispose();
    res.action.dispose();

    if (cycle !== generation) return;
    ctrl.accept(raw);
    for (let s = 0; s < 4; s++) {
      const target = ctrl.substep(s);
      for (let j = 0; j < 29; j++) data.ctrl[actuators[j]] = target[j];
      mj.mj_step(model, data);
    }
    mj.mj_forward(model, data);
    scenarioTime += 0.02;

    if (scenario === "figure8" && scenarioTime >= 9) {
      scenarioTime = 0;
      postMessage({type:"clear_ink"});
    }
    if (scenario === "writing" && writingTraj && scenarioTime > writingTraj.duration + 0.5) {
      scenarioTime = 0;
      postMessage({ type: "clear_ink" });
    }

    const after = getState();
    fallenMsg = simulationProblem(after);
    // Compare the simulation state and command at the same physics time.
    if (scenario === "sketch") {
      const at=writingTraj.sample(scenarioTime);
      const current=basePos.slice();
      current[3]=at.wrist;
      emitFrame(after,current,at);
      if(scenarioTime+1e-8>=writingTraj.duration || fallenMsg) {
        finished=true;
        postMessage({type:"sketch_end",runId,fallen:fallenMsg});
      }
    } else if (scenario !== "free") {
      const now=evaluateScenario(scenario,scenarioTime,basePos,baseQuat,writingTraj);
      emitFrame(after,now.pos,now.pen);
    } else emitFrame(after, win.curPos, win.pen);
  } catch (err) {
    fallenMsg = err?.message || String(err);
    postMessage(scenario==="sketch" ? {type:"sketch_end",runId,fallen:fallenMsg} : { type: "error", message: fallenMsg });
  } finally {
    stepping = false;
  }
}

async function init() {
  try {
    postMessage({ type: "progress", text: "Preparing simulation…", pct: 15 });
    const [mjMod, cfgRes, filesRes, glyphsRes] = await Promise.all([
      loadMujoco({ locateFile: (f) => new URL(`vendor/mujoco/${f}`, import.meta.url).href }),
      fetch(new URL("config.json", import.meta.url)).then((r) => r.json()),
      fetch(new URL("asset-files.json", import.meta.url)).then((r) => r.json()),
      fetch(new URL("glyphs.json", import.meta.url)).then((r) => r.json()),
    ]);
    mj = mjMod;
    config = cfgRes;
    glyphs = glyphsRes;

    mj.FS.mkdir("/work");
    mj.FS.mkdir("/work/meshes");
    let loaded = 0;
    await Promise.all(
      filesRes.map(async (f) => {
        const res = await fetch(new URL(`assets/${f}`, import.meta.url));
        if (!res.ok) throw new Error(`Failed to fetch ${f}`);
        mj.FS.writeFile(`/work/${f}`, new Uint8Array(await res.arrayBuffer()));
        loaded++;
        if (loaded % 12 === 0 || loaded === filesRes.length) {
          postMessage({
            type: "progress",
            text: "Loading the robot…",
            pct: 15 + Math.round((loaded / filesRes.length) * 45),
          });
        }
      })
    );

    model = mj.MjModel.from_xml_path("/work/scene.xml");
    data = new mj.MjData(model);

    const ids = (names, type) =>
      names.map((n) => {
        const i = mj.mj_name2id(model, type, n);
        if (i < 0) throw new Error(`Missing MuJoCo name: ${n}`);
        return i;
      });
    const joints = ids(config.joint_names, 3);
    qadr = joints.map((i) => model.jnt_qposadr[i]);
    vadr = joints.map((i) => model.jnt_dofadr[i]);
    bodies = ids(config.goal_link_names, 1);
    actuators = ids(config.joint_names.map((n) => `${n}_servo`), 19);
    const free = Array.from(model.jnt_type).findIndex((t) => t === 0);
    rq = model.jnt_qposadr[free];
    rv = model.jnt_dofadr[free];
    geomIds = [];
    for (let i = 0; i < model.ngeom; i++) {
      if (model.geom_group[i] === 2 && model.geom_type[i] === 7) geomIds.push(i);
    }

    postMessage({ type: "progress", text: "Starting the controller…", pct: 75 });
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = new URL("vendor/ort/dist/", import.meta.url).href;
    session = await ort.InferenceSession.create(new URL("policy.onnx", import.meta.url).href, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    });

    const scene = visualScene();
    postMessage({ type: "scene", scene });
    resetSimulation(DEFAULT_SCENARIO.mode, "board");
    postMessage({ type: "ready" });

    running = true;
    stepTimer = setInterval(stepOnce, 20);
  } catch (err) {
    postMessage({ type: "error", message: err?.message || String(err) });
  }
}

onmessage = (e) => {
  const msg = e.data;
  if (!msg) return;
  if (msg.type === "init") {
    init();
  } else if (msg.type === "board" || msg.type === "execute") {
    if (!ctrl) return;
    runId=msg.runId;
    try {
      resetSimulation("right_hand",msg.type==="board" ? "board" : msg);
    } catch (err) {
      finished=true;
      postMessage({type:"sketch_end",runId,fallen:String(err.message||err)});
    }
  } else if (msg.type === "set_scenario") {
    runId=msg.runId || 0;
    const spec = SCENARIOS.find((s) => s.id === msg.scenario);
    if (!spec) return;
    if (msg.text) writingText = msg.text;
    resetSimulation(spec.mode, spec.id);
  } else if (msg.type === "set_mode") {
    if (!ctrl || !config.modes[msg.mode]) return;
    scenario = "free";
    finished = false;
    const st = getState();
    generation++;
    ctrl.setMode(msg.mode, st);
    initFreeTargetsFromState(st);
    postMessage({ type: "writing_paths", paths: [], text: writingText });
    emitFrame(st, desiredPos, null);
  } else if (msg.type === "drag_target") {
    if (!desiredPos) return;
    if (scenario !== "free") {
      const st = getState();
      scenario = "free";
      initFreeTargetsFromState(st);
      postMessage({ type: "writing_paths", paths: [], text: writingText });
    }
    const idx = msg.slot;
    const p = msg.pos;
    const zMin = idx === 0 ? 0.36 : idx === 1 ? 0.72 : (idx === 4 || idx === 5) ? 0.04 : 0.14;
    const zMax = idx === 0 ? 0.90 : idx === 1 ? 1.55 : (idx === 4 || idx === 5) ? 0.40 : 1.52;
    const [x, y] = getState().root_pos_w;
    desiredPos[idx] = [
      clamp(p[0], x-1.8, x+1.8),
      clamp(p[1], y-1.8, y+1.8),
      clamp(p[2], zMin, zMax),
    ];
  } else if (msg.type === "set_writing_text") {
    writingText = Array.from((msg.text || "SteerWBC").trim()).slice(0, 64).join("") || "SteerWBC";
    resetSimulation("right_hand", "writing");
  } else if (msg.type === "push") {
    if (!data || fallenMsg) return;
    const angle = Math.random() * Math.PI * 2;
    const mag = 0.52;
    data.qvel[rv + 0] += Math.cos(angle) * mag;
    data.qvel[rv + 1] += Math.sin(angle) * mag;
  } else if (msg.type === "reset") {
    resetSimulation(ctrl ? ctrl.mode : DEFAULT_SCENARIO.mode, scenario);
  } else if (msg.type === "keys") {
    keys = { ...keys, ...msg.keys };
  } else if (msg.type === "pause") {
    paused = Boolean(msg.paused);
  }
};
