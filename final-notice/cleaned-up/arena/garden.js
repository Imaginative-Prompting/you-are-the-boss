import * as THREE from 'three';
import {contains} from '../combat/zones.js';

// The ten cloud pines. All branches, needle sprays and ceramic vessels are built here.
const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function sequence(seed) {
    return () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
}
function paint(size, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

// Draw individual clumps of needle fans. Sprays are deliberately uneven,
// dark and dense in the centre, with a few isolated sunlit tips.
function sprays() {
    const r = sequence(703);
    return paint(512, g => {
        g.lineCap = 'round';
        function twig(x,y,X,Y,w,c) {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); g.stroke();
        }
        for (let n = 0; n < 4; n++) {
            g.save();
            // Transparent gutters keep distant mip levels from sampling a
            // neighbouring spray, especially when viewed almost edge-on.
            g.translate(n%2 * 256 + 14, (n>>1)*256 + 14);
            g.scale(228/256,228/256);
            g.beginPath(); g.rect(1,1,254,254); g.clip();
            const fans = [];
            for (let k = 0; k < 14; k++) {
                const a = (k-6.5 + r()-.5)/6.5;
                const x = 128 + a*93;
                const y = 43 + 80*a*a + 53*r();
                const m = 128 + a*58, h = y + (235-y)*.51;
                twig(128,254,m,h,7,'#5b3828');
                twig(m,h,x,y,3,'#764932');
                for (let j=0; j<5; j++) {
                    const t=.27+.73*r();
                    const X = 128+(x-128)*t + (r()-.5)*29;
                    const Y = 246+(y-246)*t;
                    twig(m,h,X,Y,2,'#473124');
                    fans.push([X,Y, X*.007 - .9 + r()-.5]);
                }
                fans.push([x,y,a*.7]);
            }
            for (const [x,y,angle] of fans.sort((a,b)=>b[1]-a[1])) {
                const high = r();
                const c = high < .18 ? '#284438' : high < .6 ? '#407159' : '#65875b';
                for (let j=0; j<19; j++) {
                    const a = (r()-.5)*3.3 + angle;
                    const d = 8+r()*23;
                    const col = j>15 && high>.52 ? '#cbd373' : j>11 ? '#78a76a' : c;
                    twig(x, y, x+Math.sin(a)*d, y-Math.cos(a)*d,
                        j<9 ? 5.8 : 1.9+r(), col);
                }
            }
            g.restore();
        }
    });
}

// Irregular strands of bark, painted as ribbons that twist and split.
function cedar() {
    const r = sequence(505);
    return paint(256,(g,n)=>{
        g.fillStyle = '#c8b3a8'; g.fillRect(0,0,n,n);
        for (let i=0; i<480; i++) {
            const x = r()*276-10, y=r()*308-80, w=i<80 ? 5+r()*10 : .4+r()*3;
            const d = 22+r()*100, b=r()*24-12;
            g.strokeStyle = i<80 ? (r()>.5?'#6d50496f':'#fff8da88') :
                (r()>.5?'#311b1d67':'#fff0d47a');
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(x,y);
            g.bezierCurveTo(x-b*.4,y+d*.5,x+b,y+d*.7,x+b*.6,y+d);
            g.stroke();
        }
    });
}

// The planter frieze repeats the three-line fan and diamond of the company seal.
function glaze() {
    return paint(256, (g,s) => {
        const grad = g.createLinearGradient(0,0,0,s);
        grad.addColorStop(0,'#464254'); grad.addColorStop(.12,'#182036');
        grad.addColorStop(.87,'#0f1625'); grad.addColorStop(1,'#06070b');
        g.fillStyle = grad; g.fillRect(0,0,s,s);
        for (let x = 0; x < s; x+=16) {
            g.fillStyle = '#d3cdff1a'; g.fillRect(x,0,5,s);
            g.fillStyle = '#00031c52'; g.fillRect(x+6,0,6,s);
        }
        g.strokeStyle = '#dba85c'; g.lineWidth = 2.5;
        for (let i=0; i<3; i++) {
            const d = i*7;
            g.beginPath();
            g.moveTo(0, 84+d); g.lineTo(63-d,28); g.lineTo(128,142+d);
            g.lineTo(193+d,28); g.lineTo(256,84+d); g.stroke();
            g.fillStyle = '#dfb676'; g.fillRect(0,7+d,s,2); g.fillRect(0,247-d,s,2);
        }
        g.beginPath(); g.moveTo(128,35); g.lineTo(143,68);
        g.lineTo(128,107); g.lineTo(113,68); g.closePath(); g.fill();
    });
}

// The branches and fans bend together from just above the soil line.
const bend = `
    vec2 kick = pineKicks[int(pineAnchor.z)];
    float reach = smoothstep(1.,4.,position.y);
    float dt = max(0.,pineTime-kick.x-.04*reach);
    float response = sin(dt*16.)*exp(-dt*3.95)*kick.y;
    float wind = sin(pineTime*1.3+pineAnchor.x*2.)*(.012+pinePhase*.028);
    transformed.xz += pineAnchor.xy*(reach/16.95)*(.55*response+wind);
    transformed.y -= .13*reach*abs(response);
`;
const flutter = `
    float breeze = sin(pineTime*1.85+position.y*1.8+position.z*.53);
    float flutter = sin(pineTime*3.4+position.x*2.-position.z*1.35);
    float tip = fract(uv.y*2.);
    transformed.xz += (.021+pinePhase*.035+abs(response)*.16)*tip*vec2(breeze,flutter*.53);
`;

// A separate clock lets leaves finish falling across multi-hit combos. During
// ascension the same particles unwind in gilded upward spirals along the glass.
const shed = `
    vec2 pulse = pineSheds[int(pineAnchor.z)];
    float ascent = pulse.y;
    float seed = dot(position,vec3(17.3,19.1,21.2));
    float r = fract(sin(seed)*273.19);
    float t = max(0.,pineTime-pulse.x-r*.19);
    float progress = clamp(t/mix(1.88,3.1,ascent),0.,1.);
    float radius = (.073+.051*r)*smoothstep(0.,.064,t)*(1.-smoothstep(.78,1.,progress));
    vec2 radial = pineAnchor.xy/16.95;
    vec2 across = vec2(radial.y,-radial.x);
    float a = seed+t*(4.+5.*r);
    float theta = t*(3.+r)+seed;
    float drift = (r-.5)*t*1.8+.31*sin(a);
    transformed.xz += across*mix(drift,1.3*cos(theta),ascent)*smoothstep(0.,.5,t);
    transformed.xz += radial*mix(.58*sin(2.8*t),.69*sin(theta),ascent)*smoothstep(0.,.36,t);
    transformed.y += mix(max(-position.y+.13,(.78+r*2.)*t-2.6*t*t),
                         (1.9+1.2*r)*t+.31*t*t,ascent);
    transformed.xz += radius*(across*(uv.y*sin(a)+.37*uv.x*cos(a)) + radial*.38*uv.x*sin(theta));
    transformed.y += radius*(uv.y*cos(a)-.37*uv.x*sin(a));
`;

// Shared world-space batches with per-vertex planter origins for camera cutaway.
class Batch {
    vertices=[]; colors=[]; uvs=[]; indices=[]; origins=[]; smooth=[];
    tint = new THREE.Color();
    vertex(p,color,u=0,v=0) {
        const c = this.tint.set(color);
        this.vertices.push(p.x,p.y,p.z);
        this.colors.push(c.r,c.g,c.b);
        this.uvs.push(u,v);
        this.origins.push(this.origin.x,this.origin.z,this.tree);
        return this.vertices.length/3-1;
    }
    quad(a,b,c,d) { this.indices.push(a,b,c,a,c,d); }
    finish(scene, name, material, uniforms, kind='') {
        const geo = new THREE.BufferGeometry();
        for (const [key,data,size] of [['position',this.vertices,3],['color',this.colors,3],
               ['uv',this.uvs,2],['pineAnchor',this.origins,3]]) {
            geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
        }
        geo.setIndex(this.indices);
        geo.computeVertexNormals();
        const normal = geo.getAttribute('normal'), vec = V(), other = V();
        for (const [a,b] of this.smooth) {
            vec.fromBufferAttribute(normal,a).add(other.fromBufferAttribute(normal,b)).normalize();
            normal.setXYZ(a,vec.x,vec.y,vec.z);
            normal.setXYZ(b,vec.x,vec.y,vec.z);
        }
        material.vertexColors = true;
        material.onBeforeCompile = s => {
            Object.assign(s.uniforms, uniforms);
            s.vertexShader = `
                attribute vec3 pineAnchor;
                varying float pineCut;
                uniform float pineTime, pinePhase;
                uniform vec2 pineKicks[10], pineSheds[10];
            `+s.vertexShader.replace('#include <begin_vertex>',`
                #include <begin_vertex>
                ${kind==='leaf' ? bend+flutter : kind==='wood' ? bend : kind==='shed' ? shed : ''}
                float cameraRadius=length(cameraPosition.xz);
                vec2 projectedCamera=cameraPosition.xz*(17./max(cameraRadius,17.));
                float cutaway = clamp(5.7 + .87*(cameraRadius-17.),5.7,10.);
                float proximity = distance(projectedCamera,pineAnchor.xy);
                pineCut = (1.-smoothstep(cutaway,cutaway+2.25,proximity))
                     * smoothstep(12.6,14.9,cameraRadius)
                     * (1.-smoothstep(8.,10.,cameraPosition.y));
                if(pineCut>=1.) transformed=vec3(0.,-12.,0.);
            `);
            // Screen-space dithering dissolves the entire tree together without
            // making every layer of the canopy transparent to the depth buffer.
            s.fragmentShader = 'varying float pineCut;\n'+s.fragmentShader.replace(
                '#include <clipping_planes_fragment>',`
                    #include <clipping_planes_fragment>
                    if(pineCut>0.) {
                        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
                        if(grain<pineCut) discard;
                    }
                `);
            if (kind==='shed') {
                s.fragmentShader = 'uniform float pinePhase;\n'+
                    s.fragmentShader.replace('#include <color_fragment>',`
                        #include <color_fragment>
                        diffuseColor.rgb *= mix(vec3(.22,.49,.18),vec3(2.3,1.3,.5),pinePhase);
                    `);
            }
            if (kind==='leaf') {
                s.fragmentShader = 'uniform float pinePhase;\n'+
                    s.fragmentShader.replace('#include <color_fragment>',`
                        #include <color_fragment>
                        diffuseColor.rgb = mix(diffuseColor.rgb,
                            vec3(2.6,1.,.21)*diffuseColor.g,pinePhase);
                    `).replace('#include <opaque_fragment>',`
                        // Sky transmitted through the needles, even on the unlit side.
                        outgoingLight += diffuseColor.rgb*vec3(.27,.36,.43);
                        #include <opaque_fragment>
                    `);
            }
        };
        material.customProgramCacheKey = () => 'cloud-pines-'+name;
        const mesh = new THREE.Mesh(geo,material);
        mesh.name = 'Cloud pines • '+name;
        scene.add(mesh);
        return mesh;
    }
}

export default function build({scene,on,emit}) {
    const brass = new Batch(), ceramic = new Batch(), wood = new Batch();
    const foliage = new Batch(), contact = new Batch();
    const loose = new Batch(), roots = [];
    const all = [brass,ceramic,wood,foliage,contact,loose];
    const rnd = sequence(1931), scatter = sequence(7764);
    function pine(deg) {
        const a = deg*Math.PI/180, s = Math.sin(a), c = Math.cos(a);
        const root = V(16.95*s,0,16.95*c);
        for (const batch of all) {
            batch.origin = root;
            batch.tree = roots.length;
        }
        roots.push(root);
        const mirror = Math.sign(a);
        const at = (x,y,z) => V(root.x + c*x*mirror + s*z,y,root.z - s*x*mirror + c*z);
        const around = (i,y,d) => V(root.x+d*Math.sin(i),y,root.z+d*Math.cos(i));
        const gold = 0xdba85c, rim = 0xffdfa6, shade = 0x8f5831;
        const n = 16;
        function rings(batch,profile) {
            const j0 = batch.vertices.length/3;
            const step = profile.length*2;
            for (let i=0;i<n;i++) {
                const theta = TAU*i/n;
                let prev0,prev1;
                for (const [d,y,color,v=0] of profile) {
                    const b = batch.vertex(around(theta,y,d),color,i%2*.5,v);
                    const t = batch.vertex(around(theta+TAU/n,y,d),color,i%2*.5+.5,v);
                    if (prev0!=null) batch.quad(prev0,prev1,t,b);
                    prev0=b; prev1=t;
                }
                for (let j=0;j<step;j+=2) {
                    batch.smooth.push([j0+i*step+j+1,j0+(i+1)%n*step+j]);
                }
            }
        }
        rings(brass,[[.60,.01,shade],[.67,.05,gold],[.67,.12,rim],[.57,.146,shade],
            [.57,.21,gold],[.61,.24,rim]]);
        rings(ceramic,[[.61,.24,0xffffff,0],[.76,.869,0xffffff,1]]);
        rings(brass,[[.75,.862,shade],[.79,.89,rim],[.79,.96,gold],[.76,.99,rim],[.67,.99,gold],[.65,.92,shade]]);
        rings(wood,[[.655,.92,0x303224],[.02,1.04,0x63553b,1]]);

        const base = contact.vertex(around(Math.PI*1.25,.024,1.98),0xffffff,0,0);
        contact.vertex(around(Math.PI*.75,.024,1.98),0xffffff,1,0);
        contact.vertex(around(Math.PI*.25,.024,1.98),0xffffff,1,1);
        contact.vertex(around(-Math.PI*.25,.024,1.98),0xffffff,0,1);
        contact.quad(base,base+3,base+2,base+1);

        function branch(points,radii,seg) {
            const bark = [0x785640,0xb68967,0x87634c,0x836154,0xc69d77,0x775036,0x9c6a45];
            let axis = V(s,0,c), start;
            for (let i=0;i<points.length;i++) {
                const tangent = points[Math.min(i+1,points.length-1)].clone()
                    .sub(points[Math.max(0,i-1)]).normalize();
                const side = V().crossVectors(tangent,axis).normalize();
                axis = V().crossVectors(side,tangent).normalize();
                const j0 = wood.vertices.length/3;
                for (let k=0;k<seg;k++) {
                    const t = TAU*k/seg+i*.10, d = radii[i]*(.88+rnd()*.24);
                    const p = points[i].clone().addScaledVector(axis,Math.cos(t)*d)
                        .addScaledVector(side,Math.sin(t)*d);
                    wood.vertex(p,bark[k],k/seg,i/(points.length-1));
                }
                const pos=wood.vertices;
                wood.vertex(V(pos[j0*3],pos[j0*3+1],pos[j0*3+2]),bark[0],1,i/(points.length-1));
                wood.smooth.push([j0,j0+seg]);
                if (i) for(let k=0;k<seg;k++) {
                    const l=k+1;
                    wood.quad(start+k,start+l,j0+l,j0+k);
                }
                start=j0;
            }
        }

        // A layered cloud canopy carried on the ends of long, trained branches.
        function fan(p, yaw, tilt, w, h, color) {
            const dir = V(Math.sin(yaw),0,Math.cos(yaw));
            const tangent = V(Math.cos(yaw),0,-Math.sin(yaw));
            const top = p.clone().addScaledVector(dir,h*Math.cos(tilt));
            top.y += h*Math.sin(tilt);
            const u = (rnd()<.5 ? 14 : 270)/512, v = (rnd()<.5 ? 14 : 270)/512;
            const tile = 228/512;
            const base = new THREE.Color(color).multiplyScalar(.44);
            const tip = new THREE.Color(color).multiplyScalar(1.4);
            const k = foliage.vertex(p.clone().addScaledVector(tangent,-.50*w),base,u,v);
            foliage.vertex(p.clone().addScaledVector(tangent,.50*w),base,u+tile,v);
            foliage.vertex(top.clone().addScaledVector(tangent,.5*w),tip,u+tile,v+tile);
            foliage.vertex(top.clone().addScaledVector(tangent,-.5*w),tip,u,v+tile);
            foliage.quad(k,k+1,k+2,k+3);
        }
        function cloud(p,size) {
            // Flat, wind-shaped pillows with a bushier crown and a ragged outline.
            const turn = rnd()*TAU;
            for(let j=0;j<22;j++) {
                const theta = turn+j*2.4;
                const level = j/22;
                fan(p,theta,.28+level*1.17+(rnd()-.5)*.29,
                    size*(.66+rnd()*.24),size*(.77+rnd()*.31-level*.47),
                    level<.24 ? 0xa7bd9e : level<.62 ? 0xcfe9cd : 0xffefb7);
            }
            for (let k=0;k<2;k++) {
                const pos = p.clone().add(V(scatter()-.5,scatter()*.3,scatter()*.56-.28));
                const tint = scatter()<.3 ? 0xffffd2 : 0xb3d592;
                const j = loose.vertex(pos,tint,0,-1);
                loose.vertex(pos,tint,-1,0);
                loose.vertex(pos,tint,0,1);
                loose.vertex(pos,tint,1,0);
                loose.quad(j,j+1,j+2,j+3);
            }
        }
        const style = .82+.27*rnd(), H = 2.72+Math.abs(Math.sin(a*4))*.47+.24*rnd();
        const lean = (.24+.26*rnd())*(Math.cos(a*2)>.1?1:-1);
        const trunk = [];
        for (let i=0; i<=14; i++) {
            const t=i/14;
            const X=lean*t + style*.34*Math.sin(t*6.8-.3);
            trunk.push(at(X,.91+t*H,.19*Math.sin(t*7)));
        }
        branch(trunk,[.36,.22,.180,.154,.147,.139,.123,.116,.103,.097,.081,.068,.054,.041,.017],7);
        const plan = [
            [3, .92,-.1], [4,-.66,.51], [5,.27,-.74], [6,-.95,-.24],
            [7,.56,.67], [8,.79,-.36], [10,-.67,.27], [11,.00,-.40]
        ];
        for (const [i,x,z] of plan) {
            const start=trunk[i];
            const end=at(x*(.81+rnd()*.3),start.y+.37+rnd()*.24,z);
            const elbow=start.clone().lerp(end,.19);
            elbow.y+=.12;
            const outward=end.clone().sub(start).setY(0).normalize();
            const lateral=V(outward.z,0,-outward.x);
            const dip=start.clone().lerp(end,.69).addScaledVector(lateral,rnd()*.24-.12);
            dip.y-=.06;
            const tip=end.clone().addScaledVector(outward,.07);
            tip.y+=.13;
            const points=new THREE.CatmullRomCurve3([start,elbow,dip,end,tip]).getPoints(6);
            branch(points,[.088,.073,.063,.053,.045,.033,.012],4);
            cloud(end,.91+rnd()*.18-i*.02);
        }
        cloud(trunk[13],1.04);
        for (let i=0;i<36;i++) {
            const phi = i*2.4, d=.14+rnd()*.29;
            fan(around(phi,1.024-d*.17,d), phi,rnd()*.76+.38,.31+rnd()*.18,
                .22+rnd()*.16,0xc0cf98);
        }
    }
    for (const d of [25,56,90,124,155]) {pine(d); pine(-d);}
    const clock={value:0}, phase={value:0};
    const kicks = new Float32Array(roots.length*2);
    const sheds = new Float32Array(roots.length*2);
    const uniforms = {
        pineTime:clock, pinePhase:phase, pineKicks:{value:kicks}, pineSheds:{value:sheds}
    };
    let showUntil=0, gilded=false;
    function reset({phase:p=1}={}) {
        for (let j=0;j<kicks.length;j+=2) {
            kicks[j]=sheds[j]=-20;
            kicks[j+1]=sheds[j+1]=0;
        }
        showUntil=0;
        gilded=p===2;
        phase.value=gilded?1:0;
    }
    function impact(tree,strength,ascend=false) {
        const i=tree*2;
        kicks[i]=clock.value;
        kicks[i+1]=strength;
        if (ascend || clock.value-sheds[i]>1.82) {
            sheds[i]=clock.value;
            sheds[i+1]=ascend?1:0;
            showUntil=Math.max(showUntil,clock.value+(ascend?3.3:2.08));
        }
    }
    reset();
    const stopDuel=on?.('duel', reset);
    const stopStrike=on?.('strike', ({zones=[],hit})=>{
        for (let j=0;j<roots.length;j++) {
            const p=roots[j];
            if (zones.some(zone => contains(zone,p.x,p.z,1.38))) {
                impact(j, Math.min(1,.41+(hit?.damage??20)*.018));
                emit?.('pineHit',{tree:j});
            }
        }
    });
    const shadowTex = paint(64, (g,n)=>{
        const fade = g.createRadialGradient(32,32,10,32,32,32);
        fade.addColorStop(0,'#000e'); fade.addColorStop(.40,'#0007');
        fade.addColorStop(1,'#0000');
        g.fillStyle=fade; g.fillRect(0,0,n,n);
    });
    const motes = loose.finish(scene,'leaf shower',new THREE.MeshBasicMaterial({
        side:THREE.DoubleSide}),uniforms,'shed');
    motes.visible=false;
    const meshes = [
        motes,
        brass.finish(scene,'chased brass',new THREE.MeshStandardMaterial({
            metalness:.86,roughness:.26}),uniforms),
        ceramic.finish(scene,'fluted glaze',new THREE.MeshStandardMaterial({
            map:glaze(),metalness:.42,roughness:.28}),uniforms),
        wood.finish(scene,'twisted cedar',new THREE.MeshStandardMaterial({
            map:cedar(),metalness:.08,roughness:.83}),uniforms,'wood'),
        foliage.finish(scene,'needle fans',new THREE.MeshLambertMaterial({
            map:sprays(),alphaTest:.35,side:THREE.DoubleSide}),uniforms,'leaf'),
        contact.finish(scene,'contact shadows',new THREE.MeshBasicMaterial({
            map:shadowTex,transparent:true,depthWrite:false}),uniforms)
    ];
    return {
        update(state,dt) {
            // Leave the title portrait silhouetted against open sky.
            const visible = state.mode!=='menu';
            for (const mesh of meshes) mesh.visible=visible;
            clock.value+=dt;
            if (state.phase===2 && !gilded) {
                for (let i=0;i<roots.length;i++) impact(i,1,true);
            }
            gilded=state.phase===2;
            motes.visible=visible && clock.value<showUntil;
            phase.value = THREE.MathUtils.damp(phase.value,gilded?1:0,5,dt);
        },
        dispose() {
            stopDuel?.();
            stopStrike?.();
            for (const mesh of meshes) {
                scene.remove(mesh);
                mesh.geometry.dispose();
                mesh.material.map?.dispose();
                mesh.material.dispose();
            }
        }
    };
}
