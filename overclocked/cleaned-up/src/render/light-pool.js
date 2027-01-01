/**
 * Fixed-size point light pool.
 *
 * three.js bakes the NUMBER of lights into every lit material. An attack that switches its own
 * PointLight on (or adds one) therefore rebuilt every material on screen: 50-120 programs, seconds of
 * standstill. Here the lights that attacks, effects and zones own are never handed to three directly.
 * They stay what they are for the code that moves and dims them, and once per frame the strongest ones
 * are copied into a constant number of pool lights. The count never changes, so nothing is rebuilt.
 *
 * No light in the pool ever jumps. Whatever its owner does (switched on at full power, hidden, removed, moved to the
 * next impact, pushed out by a stronger one), the pool light swells over a few pictures and fades over many, at the
 * place where it stood. And no light may burn the floor under it to white: its brightness down there has a ceiling.
 */
import * as THREE from 'three';

const registry = new Set();
const POOL_SIZE = 6;
const _pos = new THREE.Vector3();

const RISE = 0.05; // seconds, time constant of the swelling (about five pictures at 60 Hz)
const FALL = 0.17; // seconds, time constant of the fading (about twenty pictures)
const HANDOVER = 0.045; // the same for a light that has to make room for a stronger one
const MIN_HEIGHT = 1.1; // m above the floor: lower lights only make a small white spot
const FLOOR_KNEE = 3.2; // brightness on the floor below the light: up to here it's untouched ...
const FLOOR_TOP = 7.5; // ... and it never gets past this, however strong the light is
const FLOOR_SUM = 11; // all short-lived lights together

let installed = false;

function install() {
  if (installed) return;
  installed = true;
  // `this.isLight = true` in three's Light constructor lands in this setter: every light registers itself.
  Object.defineProperty(THREE.Light.prototype, 'isLight', {
    configurable: true,
    get() {
      return !(this.isPointLight === true && this.poolOwned !== true);
    },
    set() {
      registry.add(this);
    },
  });
  // Lights that are off or out of reach cost next to nothing: skip their BRDF.
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  if (chunk && !chunk.includes('directLight.visible )')) {
    THREE.ShaderChunk.lights_fragment_begin = chunk.replace(
      /RE_Direct\(\s*directLight\s*,/g,
      'if ( directLight.visible ) RE_Direct( directLight,'
    );
  }
}
install();

/** Mark a PointLight as belonging to the constant rig (rendered directly, must never be hidden). */
export function markRigLight(light) {
  light.poolOwned = true;
  registry.delete(light);
  return light;
}

/** What a light may give so that the floor below it keeps its color. */
function tame(intensity, height, decay) {
  const reach = Math.pow(Math.max(height, MIN_HEIGHT), decay || 2);
  const e = intensity / reach;
  if (e <= FLOOR_KNEE) return intensity;
  const room = FLOOR_TOP - FLOOR_KNEE;
  return (FLOOR_KNEE + room * (1 - Math.exp(-(e - FLOOR_KNEE) / room))) * reach;
}

export class LightPool {
  constructor(size = POOL_SIZE) {
    this.group = new THREE.Group();
    this.group.name = 'PointLightPool';
    this.slots = [];
    this._active = [];
    for (let i = 0; i < size; i++) {
      const l = markRigLight(new THREE.PointLight(0x000000, 0, 10, 2));
      l.name = `PoolLight_${i}`;
      l.poolSlot = true;
      this.slots.push({ light: l, owner: null, level: 0, speed: 0, hurry: false, floor: 0 });
      this.group.add(l);
    }
  }

  _release(slot, hurry) {
    if (slot.owner) slot.owner._poolSlot = null;
    slot.owner = null;
    slot.hurry = !!hurry;
  }

  /** Let the pool lights follow the strongest visible lights of the scene. `dt` is real time, not slowed-down time. */
  sync(scene, fx = 0, fy = 1.4, fz = 0, dt = 1 / 60) {
    const step = Math.min(Math.max(dt || 0, 0), 0.05);
    const waiting = this._active;
    waiting.length = 0;
    for (const l of registry) {
      if (l.isPointLight !== true) {
        registry.delete(l);
        continue;
      }
      l._poolOn = false;
      if (!(l.intensity > 0.0005)) continue;
      const c = l.color;
      const lum = c.r * 0.3 + c.g * 0.5 + c.b * 0.2;
      if (lum <= 0) continue;
      let o = l;
      let top = null;
      while (o && o.visible) {
        top = o;
        o = o.parent;
      }
      if (o || top !== scene) continue;
      l.updateWorldMatrix(true, false);
      _pos.setFromMatrixPosition(l.matrixWorld);
      const d2 = (_pos.x - fx) ** 2 + (_pos.y - fy) ** 2 + (_pos.z - fz) ** 2;
      l._poolX = _pos.x;
      l._poolY = _pos.y < MIN_HEIGHT ? MIN_HEIGHT : _pos.y;
      l._poolZ = _pos.z;
      l._poolOn = true;
      l._poolWant = tame(l.intensity, l._poolY, l.decay);
      l._poolScore = (l._poolWant * lum) / (6 + d2 * 0.12);
      if (!l._poolSlot) waiting.push(l);
    }

    // Who still has its light? A light that jumps to another place is a new one: the old one fades where it was.
    const far = Math.max(1.6, step * 70);
    for (const s of this.slots) {
      const l = s.owner;
      if (!l) continue;
      const p = s.light.position;
      if (!l._poolOn) this._release(s, false);
      else if (Math.abs(l._poolX - p.x) + Math.abs(l._poolZ - p.z) + Math.abs(l._poolY - p.y) > far) {
        if (s.level > 0.05) {
          this._release(s, false);
          waiting.push(l);
        }
      }
    }

    // Free places go to the strongest ones waiting; if there's none, the weakest place is cleared, quickly but not at once
    if (waiting.length > 1) waiting.sort((a, b) => b._poolScore - a._poolScore);
    let coming = 0;
    for (const s of this.slots) if (!s.owner && s.hurry) coming++;
    for (const l of waiting) {
      let slot = null;
      for (const s of this.slots) if (!s.owner && s.level < 0.02) { slot = s; break; }
      if (slot) {
        slot.owner = l;
        l._poolSlot = slot;
        slot.level = 0;
        slot.speed = 0;
        slot.hurry = false;
        slot.light.position.set(l._poolX, l._poolY, l._poolZ);
        slot.light.color.copy(l.color);
        continue;
      }
      if (coming > 0) {
        coming--;
        continue;
      }
      let weakest = null;
      for (const s of this.slots) {
        const score = s.owner ? s.owner._poolScore : 0;
        if (!s.hurry && (!weakest || score < (weakest.owner ? weakest.owner._poolScore : 0))) weakest = s;
      }
      if (weakest && (!weakest.owner || weakest.owner._poolScore * 1.35 < l._poolScore)) this._release(weakest, true);
    }

    let sum = 0;
    for (const s of this.slots) {
      const l = s.owner;
      const p = s.light;
      const want = l ? l._poolWant : 0;
      if (l) {
        p.position.set(l._poolX, l._poolY, l._poolZ);
        p.color.lerp(l.color, 1 - Math.exp(-step / 0.06));
        p.distance = l.distance;
        p.decay = l.decay;
      }
      if (want > s.level) {
        // Starts softly, is quickest in the middle and arrives softly
        const w = 2 / (RISE * 2);
        const x = w * step;
        const k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
        const gap = s.level - want;
        const t = (s.speed + w * gap) * step;
        s.speed = (s.speed - w * t) * k;
        s.level = want + (gap + t) * k;
        if (s.level > want) { s.level = want; s.speed = 0; }
      } else {
        s.speed = 0;
        s.level += (want - s.level) * (1 - Math.exp(-step / (s.hurry ? HANDOVER : FALL)));
        if (!l && s.level < 0.02) s.level = 0;
      }
      s.floor = s.level > 0 ? s.level / Math.pow(Math.max(p.position.y, MIN_HEIGHT), p.decay || 2) : 0;
      sum += s.floor;
    }
    // Several blows at once don't add up to a white room
    const share = sum > FLOOR_SUM ? FLOOR_SUM / sum : 1;
    for (const s of this.slots) s.light.intensity = s.level * share;
  }
}
