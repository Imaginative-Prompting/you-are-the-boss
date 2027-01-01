import {makeRoster} from '../roster.js';

// Skin, hair, secondary fabric, relative stature and shoulder width.
// Base profile colors are shared with the illustrated call tiles.
const cut = [
  ['#c77c50','#42222a','#137c96',.965,.985],
  ['#e9a56c','#cb7830','#c7492d',1.025,1.05],
  ['#f9c3a0','#2c173f','#a2298c',.998,.975],
  ['#804935','#261a20','#1a8467',1.01,1.075],
  ['#d19362','#1e1724','#6d388f',1.02,1],
  ['#fab38b','#933c22','#293f66',1,1.01],
  ['#a25b42','#490f23','#9f173c',.997,.99],
  ['#ce8859','#c7c0bb','#9e6027',1.055,1.045]
];
const defaults = makeRoster();

export function profile(index=0, entry) {
  const id = entry?.id ?? index;
  const [skin,hair,accent,height,width] = cut[id] || cut[0];
  return {...(entry || defaults[id]), female:!(id%2), skin,hair,accent,height,width,
          ink:'#111626',ivory:'#fff0cf',gold:'#dba85c'};
}
