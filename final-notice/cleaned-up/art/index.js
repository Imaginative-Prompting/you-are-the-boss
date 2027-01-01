// Actor light rig. Two soft strip lights travel with the lens, even on the call's
// second camera. The room supplies the actual sun, shadows and reflections.
import { Vector3, Vector4, MathUtils } from 'three';
import { makePhoto } from './photo.js';

const stageLight = /* glsl */`
  {
    float facing = saturate(dot(normal, geometryViewDir));
    float edge = 1.0 - facing;
    float velvet = edge * edge;
    float lip = velvet * velvet;

    // Broad cool edge on camera right, thin hot line down the left shoulder.
    float key = saturate(dot(normal, vec3(-.79,.55,.18)) + .06);
    float kicker = saturate(dot(normal, vec3(.91,.34,.13)));
    float top = saturate(normal.y + .18);
    float eclipse = halcyonRig.w;
    vec3 amber = mix(vec3(1.,.59,.29), vec3(1.25,.55,.12), eclipse);
    vec3 sky = mix(vec3(.27,.57,1.), vec3(.46,.34,1.), eclipse);
    vec3 foil = mix(vec3(1.), .3 + diffuseColor.rgb, metalnessFactor * .74);
    vec3 edgeColor = amber * key * (velvet * .35 + lip * 1.25)
                   + sky * kicker * (velvet * .22 + lip * .69);
    // Slightly lift cloth and skin towards camera without washing out black.
    vec3 bounce = diffuseColor.rgb * (1. - metalnessFactor)
                * (vec3(.11,.135,.18) * (facing + top * .5)
                  + amber * key * key * .21);
    outgoingLight += halcyonRig.x * (edgeColor * foil + bounce);

    // Local action light brightens in anticipation. Short, full-body response
    // on contact, followed by a longer coloured afterglow at the silhouette.
    outgoingLight += halcyonCue * (.036 + .68 * velvet + .14 * top);
    float energy = halcyonRig.y;
    float spark = energy * energy;
    if (energy > 0.) {
      // The same contact point as the sparks, measured separately through
      // each lens. The hot core spreads from the struck side over 0.2 s.
      vec3 offsetFromHit = vViewPosition + (viewMatrix * vec4(halcyonHit.xyz,1.)).xyz;
      float falloff = dot(offsetFromHit, offsetFromHit) * halcyonHit.w;
      float contact = 1. - smoothstep(.05, 1.8 - energy * .8, falloff);
      float clarity = mix(.18 + .82 * contact, 1., smoothstep(10.,18.,vViewPosition.z));
      float glint = spark * (.18 + velvet) * (.26 + .74 * clarity) + energy * lip * .46;
      outgoingLight += halcyonRig.z * (halcyonImpact * glint
                     + vec3(1.,.87,.67) * spark * spark * .73 * clarity);
    }
  }
`;

function rig(gain, impact) {
  return {
    halcyonRig: { value: new Vector4(gain,0,0,0) },
    halcyonHit: { value: new Vector4(0,0,0,0) },
    halcyonCue: { value: new Vector3() },
    halcyonImpact: { value: new Vector3(...impact) }
  };
}

export function init(ctx) {
  const photo = ctx.root && ctx.canvas ? makePhoto(ctx) : null;
  const suit = rig(1, [1.55,.07,.035]);
  const team = rig(1.2, [1.75,.59,.09]);
  const wrapped = new Map();
  let lastBoss, lastStaff, mode, index, poll=0;
  let eclipse = 0, commit = 0;
  const suitContact = new Vector4(0,0,0,0);
  const teamContact = new Vector4(0,0,0,0);
  const releaseOff = ctx.on('release', () => { commit = 1; });
  const hitOff = ctx.on('hit', ({target,yaw=0,phase}) => {
    const incoming = target === 'boss';
    const reach = incoming ? .45 : .18;
    const height = incoming ? phase===2 ? 1.73 : 1.16 : 1.21;
    const point = incoming ? suitContact : teamContact;
    point.set(Math.sin(yaw)*reach, height, Math.cos(yaw)*reach,
      incoming ? phase===2 ? .67 : .88 : 1.4);
  });

  function patch(mat, uniforms) {
    if (!mat?.isMeshStandardMaterial || mat.userData.noRim || wrapped.has(mat)) return;
    const before = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey;
    const variant = key.call(mat) + '|halcyonLighting1';
    const decorate = function(shader, renderer) {
      before.call(this, shader, renderer);
      if (!shader.fragmentShader.includes('#include <opaque_fragment>')) return;
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader =
        'uniform vec4 halcyonRig, halcyonHit;\nuniform vec3 halcyonImpact, halcyonCue;\n'
        + shader.fragmentShader.replace('#include <opaque_fragment>', stageLight + '\n#include <opaque_fragment>');
    };
    wrapped.set(mat,{before,key,decorate});
    mat.onBeforeCompile = decorate;
    mat.customProgramCacheKey = () => variant;
    mat.needsUpdate = true;
    mat.addEventListener('dispose', forget);
  }

  function forget({target}) {
    const orig = wrapped.get(target);
    if (orig && target.onBeforeCompile === orig.decorate) {
      target.onBeforeCompile = orig.before;
      target.customProgramCacheKey = orig.key;
    }
    target.removeEventListener('dispose', forget);
    wrapped.delete(target);
  }

  function wrap(root, uniforms) {
    root?.traverse(o => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) o.material.forEach(m=>patch(m, uniforms));
      else patch(o.material, uniforms);
    });
  }

  function attachFlash(actor, rig, offset, live) {
    const energy = live ? actor.flash || 0 : 0;
    rig.halcyonRig.value.y = energy;
    if (energy) rig.halcyonHit.value.set(
      actor.x + offset.x, offset.y, actor.z + offset.z, offset.w
    );
  }

  function update(dt) {
    const s = ctx.state;
    const boss = s.boss || {};
    const staff = s.enemy || {};
    poll -= dt;
    if (poll <= 0 || lastBoss !== ctx.bossRoot || lastStaff !== ctx.staffRoot ||
        mode !== s.mode || index !== s.index) {
      lastBoss = ctx.bossRoot;
      lastStaff = ctx.staffRoot;
      mode = s.mode;
      index = s.index;
      wrap(lastBoss, suit);
      wrap(lastStaff, team);
      poll = 1;
    }
    if (s.mode === 'pause') { photo?.update(dt); return; }
    eclipse += ((s.phase === 2 ? 1 : 0) - eclipse) * (1 - Math.exp(-dt * 9));
    const live = s.mode === 'fight';
    const impact = s.reduceFX ? .34 : 1;
    suit.halcyonRig.value.z = impact * (s.phase === 2 ? .74 : 1);
    team.halcyonRig.value.z = impact;
    attachFlash(boss, suit, suitContact, live);
    attachFlash(staff, team, teamContact, live);
    suit.halcyonRig.value.w = team.halcyonRig.value.w = eclipse;
    const charge = live && boss.action === 'attack' ? boss.charge || 0 : 0;
    const gold = charge * charge * .52 + commit * .95 * impact;
    suit.halcyonCue.value.set(gold,gold*.53,gold*.09);
    commit = live ? Math.max(0, commit - dt * 4) : 0;
    const cue = team.halcyonCue.value;
    cue.set(0,0,0);
    if (!live) return;
    if (staff.action === 'heal') cue.set(.01,.71,.72);
    else if (staff.action === 'attack') {
      const t = (staff.actionTime || 0) - (staff.windup || (staff.actionDuration || .6) * .5);
      const power = MathUtils.smoothstep(t,-.26,-.06) * (1-MathUtils.smoothstep(t,.02,.22));
      cue.set(.9,.044,.015).multiplyScalar(power);
    }
  }
  update(0);
  return {
    update,
    // Light everybody who stands by before their shaders are built.
    rehearse() { wrap(ctx.bossRoot, suit); wrap(ctx.staffRoot, team); },
    dispose() {
      photo?.dispose();
      releaseOff?.();
      hitOff?.();
      for (const target of wrapped.keys()) {
        forget({target});
        target.needsUpdate = true;
      }
    }
  };
}
