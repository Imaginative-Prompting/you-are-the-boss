import * as T from 'three';
import {createRig, createMaterials, batchRig} from './shared.js';
import {plateFatigue} from './fatigue.js';
import {contrails} from './trails.js';
import {tireMarks} from './skid.js';
import {phaseTransition} from './transition.js';

import {build as chair} from './chair.js';
import {build as legs} from './legs.js';
import {build as suit} from './suit.js';
import {build as face} from './face.js';
import {build as pose} from './pose.js';
import {build as seraph} from './seraph.js';
import {build as wings} from './wings.js';

export function init(ctx) {
  const rig = ctx.bossRig = createRig();
  const root = ctx.bossRoot = rig.root;
  const m = createMaterials(), mech = createMaterials();

  // Bind the geometry at 1:1. Pose owns the joints and goes first on
  // update so details like fingers, lapels and casters follow the limbs.
  const details = [chair(rig,m),legs(rig,m),suit(rig,m),face(rig,m)];
  const updates = [pose(rig,m),...details,seraph(rig,mech),wings(rig,mech)]
    .filter(tick => typeof tick === 'function');
  rig.human.scale.setScalar(1.6);
  batchRig(root);
  root.updateMatrixWorld(true);
  const fatigue = plateFatigue(rig);
  const transition = phaseTransition(rig);
  ctx.scene.add(root);
  const tires = tireMarks(ctx.scene,rig);
  const trails = contrails(ctx.scene,rig);

  const frame = {dt:0, time:0, state:ctx.state, boss:ctx.state.boss, rig, ctx, shift:0};
  function update(dt) {
    const state = ctx.state, boss = state.boss;
    if (!boss || state.mode==='pause' || state.paused) return;
    const time = state.modeTime;
    root.visible = state.mode !== 'victory' || time < 1.4;
    const empty = state.mode === 'defeat' && time >= 1.4;
    const alone = state.mode === 'win' && time >= 2.6;
    const seated = empty || alone;
    root.position.set(seated ? 0 : boss.x,0,seated ? 0 : boss.z);
    root.rotation.y = seated ? 0 : boss.yaw;
    const progress = state.mode === 'transform' ? time / (state.modeDuration || 5)
      : state.phase === 2 && !seated ? 1 : 0;
    fatigue(state);
    transition(progress);
    rig.hips.visible = rig.chest.visible = !empty;
    frame.dt = dt;
    frame.time = state.time;
    frame.state = state;
    frame.boss = boss;
    frame.shift = T.MathUtils.smoothstep(progress,.32,.68);
    for (const tick of updates) tick(frame);
    if (empty) {
      rig.seat.rotation.set(0,0,0);
      rig.spin.rotation.set(0,0,0);
      rig.spin.position.set(0,0,0);
      rig.seat.position.set(0,.5,0);
    }
    root.updateMatrixWorld(true);
    tires.update(state);
    trails.update(state);
  }

  function dispose() {
    tires.dispose();
    trails.dispose();
    root.removeFromParent();
    const disposed = new Set();
    root.traverse(o => {
      for (const resource of [o.geometry,o.skeleton].concat(o.material)) {
        if (!resource || disposed.has(resource)) continue;
        disposed.add(resource);
        resource.dispose?.();
      }
    });
  }
  return {update,dispose,rig};
}
