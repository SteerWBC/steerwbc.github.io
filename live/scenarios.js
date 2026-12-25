// Real-time multi-capability target generators & smooth trajectory planner
// for the SteerWBC 8-mode browser MuJoCo playground.

import { add, sub, clamp, rotate, qmul, quatFromYaw } from "./controller.js";

export const GOAL_STEPS = [-8, -4, -2, 0, 1, 2, 3, 4, 8, 16, 32];

export const MODE_META = [
  { id: "root_and_hand",       label: "Pelvis + Both Wrists", short: "P + L + R" },
  { id: "right_hand",          label: "Right Wrist",          short: "R" },
  { id: "left_hand",           label: "Left Wrist",           short: "L" },
  { id: "bimanual",            label: "Both Wrists",          short: "L + R" },
  { id: "root_and_right_hand", label: "Pelvis + Right Wrist", short: "P + R" },
  { id: "root_and_left_hand",  label: "Pelvis + Left Wrist",  short: "P + L" },
  { id: "root",                label: "Pelvis Only",          short: "P" },
  { id: "six_keypoints",       label: "Six-Point",            short: "All 6" },
];

export const SLOT_LABELS = ["Pelvis", "Head-top", "L Wrist", "R Wrist", "L Ankle", "R Ankle"];

// Smooth quintic easing
const ease = (u) => {
  const t = clamp(u, 0, 1);
  return t * t * t * (10 + t * (-15 + 6 * t));
};

function roundStroke(points) {
  const closed = points[0].every((v, i) => v === points[points.length - 1][i]);
  const out = closed ? [] : [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
    out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
  }
  out.push(closed ? out[0] : points[points.length - 1]);
  return out;
}

export function buildWritingTrajectory(text, glyphs, startWrist, wristQuat, box = {}) {
  const clean = Array.from((text || "SteerWBC").trim()).slice(0, 20).join("") || "SteerWBC";
  // Typed writing and freehand drawing use the right wrist as their common
  // task frame. No virtual tool offset is added to the measured position.
  const bounds={x:.33,y:-.216,z:.97,width:box.width??.45,height:box.height??.224};
  const strokes = [];
  [...clean].forEach((ch, col) => {
    for (const encoded of glyphs[ch] || []) {
      let pts = encoded.split(" ").map((p) => p.split(",").map(Number));
      pts = roundStroke(pts);
      strokes.push(pts.map(([px, py]) => [px + 0.82 * col, py]));
    }
  });
  if (!strokes.length) {
    return buildWritingTrajectory("SteerWBC", glyphs, startWrist, wristQuat, box);
  }
  const all = strokes.flat();
  const minX = Math.min(...all.map((p) => p[0]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const maxY = Math.max(...all.map((p) => p[1]));
  const scale=Math.min(.92*bounds.width/Math.max(maxX-minX,.05),.92*bounds.height/Math.max(maxY-minY,.05));
  const uv=strokes.map(stroke=>stroke.map(([px,py])=>[
    .5+(px-(minX+maxX)/2)*scale/bounds.width,
    .5-(py-(minY+maxY)/2)*scale/bounds.height
  ]));
  const plan=buildSketch(uv,box.speed??.19,startWrist,bounds);
  plan.previewPaths=uv.map(stroke=>stroke.map(pt=>boardPoint(pt,bounds)));
  return plan;
}

export function evaluateScenario(scenario, t, basePos, baseQuat, writingTraj) {
  const pos = basePos.map((p) => p.slice());
  const quat = baseQuat.map((q) => q.slice());
  let pen = null;

  // Repeating target paths, evaluated for every entry of the policy preview window.
  // Interpolation starts and ends at rest at the original pose.
  const track = (period, knots) => {
    const phase = Math.max(0, t) % period;
    let i = 0;
    while (i + 2 < knots.length && knots[i + 1][0] < phase) i++;
    const [a, p] = knots[i], [b, q] = knots[i + 1];
    const u = ease((phase - a) / (b - a));
    return p.map((x, j) => x + u * (q[j] - x));
  };
  if (scenario === "sidestep") {
    const [delta] = track(7.6, [[0,[0]], [1.67,[0]], [3.62,[0.59]], [4.14,[0.59]], [6.24,[0]], [7.6,[0]]]);
    pos[0][1] += delta;
    for (const [slot, sign] of [[2,1], [3,-1]]) {
      const hold = [0.325, 0.152 * sign, 0.932];
      pos[slot] = track(7.6, [[0,basePos[slot]], [.42,basePos[slot]], [1.64,hold], [6.22,hold], [7.54,basePos[slot]]]);
      pos[slot][1] += delta;
    }
  } else if (scenario === "high_low") {
    pos[2] = track(7.8, [[0,basePos[2]], [.5,basePos[2]], [2,[.35,.40,1.235]], [4,[.39,-.075,.64]], [5.96,[.323,.355,1.145]], [7.65,basePos[2]]]);
  } else if (scenario === "approach") {
    const [x] = track(8, [[0,[0]],[.45,[0]],[3.5,[1.04]],[4.5,[1.04]],[7.64,[0]]]);
    pos[0][0] += x;
    pos[3] = track(8, [[0,basePos[3]],[.42,basePos[3]],[1.85,[.265,-.24,.86]],[3.9,[.479,-.24,1.212]],[4.24,[.48,-.24,1.215]],[5.68,[.32,-.21,.87]],[7.45,basePos[3]]]);
    pos[3][0] += x;
  } else if (scenario === "axes") {
    const ts = Math.max(0,t) % 6.8;
    const u = clamp((ts-1.48)/4,0,1);
    const blend = ease((ts-.42)/1.24)-ease((ts-5.25)/1.26);
    const l = [.319,.278+.184*Math.sin(4*Math.PI*u)*Math.sqrt(Math.max(0,Math.sin(Math.PI*u))),.993];
    const r = [.32,-.226,.974+.224*Math.sin(2*Math.PI*u)];
    pos[2] = l.map((v,j) => basePos[2][j]+blend*(v-basePos[2][j]));
    pos[3] = r.map((v,j) => basePos[3][j]+blend*(v-basePos[3][j]));
  } else if (scenario === "figure8") {
    const ts = Math.max(0,t) % 9;
    const phase = 2*Math.PI*ease((ts-1.3)/6.4);
    const blend = ease(ts/1.3)-ease((ts-7.7)/1.3);
    const target = [.355,-.16+.185*Math.sin(phase),.946+.106*Math.sin(2*phase)];
    pos[3] = target.map((v,j) => basePos[3][j]+blend*(v-basePos[3][j]));
    pen = {ink:ts>=1.3 && ts<=7.7, tip:pos[3], stroke: Math.floor(t/9)};
  } else if (scenario === "reach") {
    const period = 9.0;
    const phase = (Math.max(0, t) % period) / period;
    const p0 = basePos[3];
    const wps = [
      { t: 0.00, p: [p0[0] + 0.08, p0[1],        p0[2] + 0.02] },
      { t: 0.25, p: [0.34,         -0.14,        0.30] },
      { t: 0.50, p: [0.28,         -0.18,        1.34] },
      { t: 0.75, p: [0.44,          0.08,        0.86] },
      { t: 1.00, p: [p0[0] + 0.08, p0[1],        p0[2] + 0.02] },
    ];
    let k = 0;
    while (k < wps.length - 2 && phase > wps[k + 1].t) k++;
    const u = ease((phase - wps[k].t) / (wps[k + 1].t - wps[k].t));
    pos[3] = [0, 1, 2].map((i) => (1 - u) * wps[k].p[i] + u * wps[k + 1].p[i]);
  } else if (scenario === "steady_squat") {
    const ts = Math.max(0, t);
    const handRamp = ease(ts / 0.9);
    const bodyT = Math.max(0, ts - 0.9);
    const bodyRamp = ease(bodyT / 0.9);
    const w = (2 * Math.PI) / 4.6;
    const dip = 0.5 * (1 - Math.cos(w * bodyT)) * bodyRamp;
    const dx = -0.045 * dip;
    const dz = -0.16 * dip;
    const dy = 0.065 * Math.sin(0.5 * w * bodyT) * bodyRamp;
    const yaw = 0.09 * Math.sin(0.5 * w * bodyT) * bodyRamp;
    pos[0] = [basePos[0][0] + dx, basePos[0][1] + dy, basePos[0][2] + dz];
    quat[0] = qmul(quatFromYaw(yaw), baseQuat[0]);
    pos[2] = [basePos[2][0] + 0.11 * handRamp, basePos[2][1] + 0.02 * handRamp, basePos[2][2] + 0.04 * handRamp];
    pos[3] = [basePos[3][0] + 0.11 * handRamp, basePos[3][1] - 0.02 * handRamp, basePos[3][2] + 0.04 * handRamp];
  } else if (scenario === "bimanual") {
    const ts = Math.max(0, t);
    const ramp = ease(ts / 1.0);
    const w = (2 * Math.PI) / 4.8;
    const s = Math.sin(w * ts) * ramp;
    const c = (1 - Math.cos(w * ts)) * 0.5 * ramp;
    const s2 = Math.sin(2 * w * ts) * ramp;
    pos[2] = [basePos[2][0] + 0.16 * ramp + 0.06 * c, basePos[2][1] + 0.03 * ramp + 0.07 * s, basePos[2][2] + 0.06 * ramp + 0.17 * s];
    pos[3] = [basePos[3][0] + 0.16 * ramp + 0.06 * c, basePos[3][1] - 0.03 * ramp + 0.07 * s, basePos[3][2] + 0.06 * ramp - 0.14 * s2];
  } else if (scenario === "head_bow") {
    const ts = Math.max(0, t);
    const ramp = ease(ts / 1.0);
    const w = (2 * Math.PI) / 4.4;
    const sway = Math.sin(w * ts) * ramp;
    const dip = 0.5 * (1 - Math.cos(w * ts)) * ramp;
    pos[0] = [basePos[0][0], basePos[0][1] + 0.06 * sway, basePos[0][2] - 0.09 * dip];
    pos[1] = [basePos[1][0] + 0.09 * dip, basePos[1][1] + 0.10 * sway, basePos[1][2] - 0.12 * dip];
    pos[2] = [basePos[2][0] + 0.12 * ramp, basePos[2][1] + 0.05 * sway, basePos[2][2] + 0.10 * dip];
    pos[3] = [basePos[3][0] + 0.12 * ramp, basePos[3][1] + 0.05 * sway, basePos[3][2] + 0.10 * dip];
  } else if (scenario === "pelvis_walk") {
    const ts = Math.max(0, t);
    const accelT = 1.2;
    const v = 0.48;
    let xDist;
    if (ts <= accelT) {
      const u = ts / accelT;
      xDist = v * accelT * (2.5 * u ** 4 - 3 * u ** 5 + u ** 6);
    } else {
      xDist = v * accelT * 0.5 + v * (ts - accelT);
    }
    const ramp = ease(ts / 1.4);
    const lat = 0.14 * Math.sin(0.95 * Math.max(0, ts - 0.6)) * ramp;
    const yaw = 0.14 * Math.cos(0.95 * Math.max(0, ts - 0.6)) * ramp;
    pos[0] = [basePos[0][0] + xDist, basePos[0][1] + lat, basePos[0][2] - 0.015 * ramp];
    quat[0] = qmul(quatFromYaw(yaw), baseQuat[0]);
  } else if ((scenario === "writing" || scenario === "sketch") && writingTraj) {
    const sample = writingTraj.sample(t);
    pos[3] = sample.wrist;
    pen = sample;
  }

  return { pos, quat, pen };
}

export const DEFAULT_SCENARIO = {
  id: "free", label: "Free drag", mode: "right_hand",
  desc: "Drag the blue wrist target or move it with the arrow keys.",
};

export const SCENARIOS = [
  DEFAULT_SCENARIO,
  {id:"reach", label:"Low to high", mode:"right_hand", desc:"Only the right wrist is guided. Watch the knees bend as the hand goes low."},
  {id:"high_low", label:"Cross reach", mode:"left_hand", desc:"The left wrist sweeps across the body. Watch the torso turn to extend the reach."},
  {id:"axes", label:"Split motion", mode:"bimanual", desc:"The left hand moves sideways while the right hand moves up and down."},
  {id:"bimanual", label:"Two hands", mode:"bimanual", desc:"Each wrist follows its own path. Drag either target to take over."},
  {id:"steady_squat", label:"Steady squat", mode:"root_and_hand", desc:"Keep an eye on both wrists as the hips lower and sway."},
  {id:"sidestep", label:"Side step", mode:"root_and_hand", desc:"The robot steps sideways while keeping its hands level."},
  {id:"approach", label:"Step & reach", mode:"root_and_right_hand", desc:"The pelvis moves forward while the right wrist reaches up. The left arm is free."},
  {id:"pelvis_walk", label:"Walking", mode:"root", desc:"Only the pelvis is guided. The policy chooses where to step."},
  {id:"head_bow", label:"Six points", mode:"six_keypoints", desc:"Watch the upper body sway while the ankle targets stay in place."},
  {id:"figure8", label:"Figure eight", mode:"right_hand", desc:"The blue trail follows the actual wrist as it draws a figure eight."},
  {id:"writing", label:"Air writing", mode:"right_hand", desc:"The blue line traces the right wrist. The gray line shows the target."},
];


// A point on the board is a right-wrist command in world space, in meters.
// UV stays attached to the plane when the camera moves or the viewport changes.
export const BOARD = { x:.33, y:-.225, z:.90, width:.66, height:.38 };
export const boardPoint = ([u,v],board=BOARD) => [
  board.x, board.y + (u-.5)*board.width, board.z + (.5-v)*board.height
];
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const mixPoint = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t);
function atArc(points,arc,t,hint) {
  let j=hint.i;
  while(j+2<arc.length && arc[j+1]<t) j++;
  hint.i=j;
  return mixPoint(points[j],points[j+1],clamp((t-arc[j])/Math.max(1e-9,arc[j+1]-arc[j]),0,1));
}
function distances(points) {
  const ss=[0];
  for (let i=1;i<points.length;i++) ss.push(ss[i-1]+distance(points[i-1],points[i]));
  return ss;
}
// Plan along arc length, not pointer event time. Ease around corners by
// limiting tangential acceleration in both directions and normal acceleration.
function planStroke(stroke,speed,board) {
  const pts=stroke.map(uv=>boardPoint(uv,board)), arc=distances(pts), len=arc.at(-1);
  if (len<.0002) return Array(6).fill(pts[0]);
  const n=Math.max(3,Math.ceil(len/.003)), hint={i:0};
  const eq=Array.from({length:n+1},(_,i)=>atArc(pts,arc,len*i/n,hint));
  const path=eq.map((a,i)=>i>0&&i<n ? mixPoint(a,mixPoint(eq[i-1],eq[i+1],.5),.4) : a);
  const ss=distances(path);
  let v=path.map((a,i)=>{
    if(i===0 || i===n) return 0;
    const b=path[Math.max(i-3,0)],c=path[Math.min(i+3,n)];
    const delta=distance(mixPoint(b,c,.5),a);
    const curvature=2*delta/Math.max(.00001,distance(b,a)*distance(a,c));
    return Math.min(speed,Math.sqrt(1.16/(curvature+.005)));
  });
  for(let j=1;j<=n;j++) v[j]=Math.min(v[j], Math.sqrt(v[j-1]**2+2*1.45*(ss[j]-ss[j-1])));
  for(let j=n-1;j>=0;j--) v[j]=Math.min(v[j], Math.sqrt(v[j+1]**2+2*1.45*(ss[j+1]-ss[j])));
  const times=[0];
  for(let i=1;i<=n;i++) times.push(times[i-1]+2*(ss[i]-ss[i-1])/Math.max(.025,v[i]+v[i-1]));
  const frames=Math.max(4,Math.ceil(times[n]*50)),idx={i:0};
  return Array.from({length:frames+1},(_,i)=>atArc(path,times,times[n]*i/frames,idx));
}

export function buildSketch(strokes, speed, rest, board=BOARD) {
  const frames=[];
  let current=rest.slice();
  const addFrame=(xyz,id=-1)=>{
    if(frames.length>=48000) throw new Error('This path is too long. Split it into smaller drawings.');
    frames.push({wrist:xyz,tip:xyz,ink:id>=0,stroke:id});
    current=xyz;
  };
  if(!strokes.length) throw new Error('Draw a stroke first.');
  const travel=(dst,first=false,last=false)=>{
    const from=current, len=distance(from,dst);
    const n=Math.ceil(50*Math.max(first ? .88 : .39,1.78*len/.59,Math.sqrt(5.8*len/2.45)));
    for(let j=1;j<=n;j++){
      const t=j/n,xyz=mixPoint(from,dst,ease(t));
      if(!first&&!last) xyz[0]-=.036*Math.sin(Math.PI*t)**2;
      addFrame(xyz);
    }
  };
  for(let i=0;i<13;i++) addFrame(current);
  strokes.forEach((stroke,id)=>{
    if(!stroke.length || !stroke.every(p=>p.length===2&&p.every(a=>Number.isFinite(a)&&a>=0&&a<=1)))
      throw new Error('A stroke lies outside the board.');
    const path=planStroke(stroke,clamp(speed,.12,.42),board);
    travel(path[0],id===0);
    for(let i=0;i<4;i++) addFrame(current);
    for(const xyz of path) addFrame(xyz,id);
    for(let i=0;i<3;i++) addFrame(current,id);
  });
  travel(rest,false,true);
  for(let j=0;j<18;j++) addFrame(rest);
  const duration=(frames.length-1)/50;
  return {duration, sample(t){return frames[clamp(Math.round(t*50),0,frames.length-1)]}};
}

