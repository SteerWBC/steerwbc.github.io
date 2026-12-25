// Browser port of the SteerWBC inference interface.
// Normalization is baked into policy.onnx; supports all command modes and head_top_offset on slot 1.

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => a.map((v) => v * s);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const norm3 = (v) => Math.hypot(v[0], v[1], v[2]);

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const conjugate = (q) => [q[0], -q[1], -q[2], -q[3]];

export function rotate(q, v) {
  const xyz = [q[1], q[2], q[3]];
  const t = mul(cross(xyz, v), 2);
  return add(add(v, mul(t, q[0])), cross(xyz, t));
}

export const inverseRotate = (q, v) => rotate(conjugate(q), v);

export function qmul(a, b) {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}

export function quatFromYaw(yaw) {
  return [Math.cos(yaw / 2), 0, 0, Math.sin(yaw / 2)];
}

export function matrix(q) {
  const [w, x, y, z] = q;
  const s = 2 / (w * w + x * x + y * y + z * z);
  return [
    1 - s * (y * y + z * z), s * (x * y - z * w), s * (x * z + y * w),
    s * (x * y + z * w), 1 - s * (x * x + z * z), s * (y * z - x * w),
    s * (x * z - y * w), s * (y * z + x * w), 1 - s * (x * x + y * y),
  ];
}

export function axisAngle(input) {
  const q = input[0] < 0 ? mul(input, -1) : input;
  const mag = Math.hypot(q[1], q[2], q[3]);
  const angle = 2 * Math.atan2(mag, q[0]);
  const ratio = Math.abs(angle) > 1e-6 ? Math.sin(angle / 2) / angle : 0.5 - (angle * angle) / 48;
  return [q[1] / ratio, q[2] / ratio, q[3] / ratio];
}

export function geodesicAngleDeg(qa, qb) {
  const d = Math.abs(qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3]);
  return (2 * Math.acos(clamp(d, 0, 1)) * 180) / Math.PI;
}

export function heading(q) {
  const x = rotate(q, [1, 0, 0]);
  const z = rotate(q, [0, 0, 1]);
  const xy = Math.hypot(x[0], x[1]) > 0.1 ? x : mul(z, x[2] < 0 ? 1 : -1);
  const a = Math.atan2(xy[1], xy[0]) / 2;
  return [Math.cos(a), 0, 0, Math.sin(a)];
}

export function trackedLinkPositions(state, mask, headTopOffset) {
  const out = state.link_pos_w.map((p) => p.slice());
  if (mask[1] > 0.5 && headTopOffset) {
    out[1] = add(out[1], rotate(state.link_quat_w[1], headTopOffset));
  }
  return out;
}

export function packGoals(state, positions, quaternions, mask, headTopOffset) {
  const h = heading(state.root_quat_w);
  const hc = conjugate(h);
  const origin = [state.root_pos_w[0], state.root_pos_w[1], 0];
  const currentPos = trackedLinkPositions(state, mask, headTopOffset);
  const values = [];
  for (let link = 0; link < 6; link++) {
    if (mask[link] <= 0.5) {
      for (let k = 0; k < 105; k++) values.push(0);
      continue;
    }
    for (let knot = 0; knot < 11; knot++) {
      const pRel = inverseRotate(h, sub(positions[knot][link], origin));
      const m = matrix(qmul(hc, quaternions[knot][link]));
      values.push(pRel[0], pRel[1], pRel[2], m[0], m[1], m[2], m[3], m[4], m[5]);
    }
    const pErr = inverseRotate(h, sub(positions[3][link], currentPos[link]));
    const rErr = axisAngle(qmul(qmul(hc, quaternions[3][link]), conjugate(qmul(hc, state.link_quat_w[link]))));
    values.push(pErr[0], pErr[1], pErr[2], rErr[0], rErr[1], rErr[2]);
  }
  return Float32Array.from(values);
}

export class SteerWBCController {
  constructor(config, mode = "root_and_hand") {
    this.config = config;
    this.headTopOffset = config.head_top_offset || [0.00497153, 2.109e-5, 0.48657259];
    this.freeArmModes = new Set(config.free_arm_modes || ["root_and_feet"]);
    this.setMode(mode, null);
  }

  setMode(mode, currentState) {
    const mask = this.config.modes[mode];
    if (!mask) throw new Error(`Unknown control mode: ${mode}`);
    this.mode = mode;
    this.mask = mask.slice();
    this.freeArms = this.freeArmModes.has(mode);
    if (currentState && this.anchor) {
      for (const [side, slot] of [["left", 2], ["right", 3]]) {
        if (!this.mask[slot] && !this.freeArms) {
          for (const idx of this.config.arm_indices[side]) {
            this.anchor[idx] = 0;
          }
        }
      }
    }
  }

  clipIdle(action) {
    const a = Array.from(action);
    if (this.freeArms) return a;
    for (const [side, slot] of [["left", 2], ["right", 3]]) {
      if (!this.mask[slot]) {
        for (const i of this.config.arm_indices[side]) {
          a[i] = clamp(a[i], -0.15, 0.15);
        }
      }
    }
    return a;
  }

  measured(state) {
    return {
      ang: state.root_ang_vel_b,
      gravity: inverseRotate(state.root_quat_w, [0, 0, -1]),
      q: state.joint_pos,
      dq: state.joint_vel,
      vel: inverseRotate(state.root_quat_w, this.velocity).map((x) => clamp(x, -4, 4)),
    };
  }

  reset(state) {
    this.positionQueue = [state.root_pos_w.slice(), state.root_pos_w.slice()];
    this.lastPosition = state.root_pos_w.slice();
    this.velocity = state.root_lin_vel_w.slice();
    this.anchor = new Array(29).fill(0);
    this.history = {};
    for (const [k, v] of Object.entries(this.measured(state))) {
      this.history[k] = Array.from({ length: 17 }, () => v.slice());
    }
    const warm = this.clipIdle(
      state.joint_pos.map((q, i) => (q - this.config.default_joint_pos[i]) / this.config.action_scale[i])
    );
    this.actions = Array.from({ length: 3 }, () => warm.slice());
    this.applied = warm.slice();
    this.first = true;
    this.next = 4;
  }

  inputs(state, positions, quaternions) {
    if (this.next !== 4) throw new Error("Complete four physics substeps before next observation");
    if (this.first) {
      this.first = false;
    } else {
      this.positionQueue.unshift(state.root_pos_w.slice());
      this.positionQueue.pop();
      const delayed = this.positionQueue[1];
      this.velocity = add(mul(sub(delayed, this.lastPosition), 0.35 / 0.02), mul(this.velocity, 0.65));
      this.lastPosition = delayed.slice();
      for (const [k, v] of Object.entries(this.measured(state))) {
        this.history[k].unshift(v.slice());
        this.history[k].pop();
      }
    }
    const h = this.config.state_history_steps;
    const policy = [];
    for (const k of ["ang", "gravity", "q", "dq"]) {
      for (const i of h) policy.push(...this.history[k][i]);
    }
    for (const a of this.actions) policy.push(...a);
    for (const i of h) policy.push(...this.history.vel[i]);
    if (policy.length !== 556) throw new Error(`Policy obs dim mismatch: ${policy.length}`);
    return {
      policy: Float32Array.from(policy),
      command: packGoals(state, positions, quaternions, this.mask, this.headTopOffset),
      link_mask: Float32Array.from(this.mask),
    };
  }

  accept(raw) {
    if (raw.length !== 29 || !Array.from(raw).every(Number.isFinite)) {
      throw new Error("Policy returned invalid actions");
    }
    const composed = Array.from(raw);
    if (!this.freeArms) {
      for (const [side, slot] of [["left", 2], ["right", 3]]) {
        if (!this.mask[slot]) {
          for (const i of this.config.arm_indices[side]) {
            composed[i] = this.anchor[i] + 0.15 * clamp(raw[i], -1, 1);
          }
        }
      }
    }
    this.actions.unshift(composed);
    this.actions.pop();
    this.next = 0;
  }

  substep(index) {
    if (index !== this.next || index > 3) throw new Error("Invalid action substep order");
    this.applied = this.clipIdle(this.applied);
    const delayed = this.actions[index < 2 ? 1 : 0];
    this.applied = this.applied.map((a, i) => a + 0.9 * (delayed[i] - a));
    this.next++;
    return this.applied.map(
      (a, i) => this.config.default_joint_pos[i] + this.config.action_scale[i] * a
    );
  }
}
