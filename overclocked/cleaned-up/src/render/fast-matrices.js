/**
 * three recomputes the matrix of every object in every pass, moved or not. With a few thousand objects
 * and three passes a frame that was a good part of the processor's work. Same result here, but an object
 * (and everything below it) is only recomputed when its position, rotation, scale or parent changed.
 */
import * as THREE from 'three';

const proto = THREE.Object3D.prototype;
let skipHidden = false;

/** The once-per-picture update: what is hidden isn't computed until it shows again. */
export function updateSceneMatrices(scene) {
  skipHidden = true;
  try {
    scene.updateMatrixWorld();
  } finally {
    skipHidden = false;
  }
}

if (!proto._fastMatrices) {
  proto._fastMatrices = true;
  proto.updateMatrixWorld = function updateMatrixWorld(force) {
    if (this.frozenMatrix === true) return;
    let dirty = force === true;
    if (skipHidden && this.visible === false) {
      this._staleMatrix = true;
      return;
    }
    if (this._staleMatrix === true) {
      this._staleMatrix = false;
      dirty = true;
    }
    if (this.matrixAutoUpdate) {
      const p = this.position;
      const q = this.quaternion;
      const s = this.scale;
      let c = this._trs;
      if (c === undefined) {
        c = this._trs = new Float64Array(10);
        c[0] = NaN;
      }
      if (
        p.x !== c[0] || p.y !== c[1] || p.z !== c[2] || q._x !== c[3] || q._y !== c[4] || q._z !== c[5] || q._w !== c[6] ||
        s.x !== c[7] || s.y !== c[8] || s.z !== c[9]
      ) {
        c[0] = p.x; c[1] = p.y; c[2] = p.z;
        c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w;
        c[7] = s.x; c[8] = s.y; c[9] = s.z;
        this.updateMatrix();
      }
    } else {
      dirty = true;
    }
    if (dirty || this.matrixWorldNeedsUpdate || this._trsParent !== this.parent) {
      this._trsParent = this.parent;
      if (this.matrixWorldAutoUpdate === true) {
        if (this.parent === null) this.matrixWorld.copy(this.matrix);
        else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      }
      this.matrixWorldNeedsUpdate = false;
      force = true;
    } else {
      force = false;
    }
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force);
  };
}
