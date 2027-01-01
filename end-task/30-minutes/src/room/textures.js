// TEXTURES (s72): every surface of the game, baked on the GPU from GLSL in a few milliseconds. No image files.
//   mat('mahogany',{...})  ready material, cached      tex('carpet',{repeat}) -> {map,normalMap,roughnessMap,metalnessMap,aoMap}
//   fit(geo,'mahogany')    uv in metres                crash  shared uniforms of the blue-screen front that eats every surface
import * as THREE from 'three';

/* ───────────────────────── woven / printed 16x16 icons ───────────────────────── */
const ICONS = {
arrow:`#...............|##..............|###.............|####............|#####...........|######..........|#######.........|########........|#########.......|##########......|######..........|##.###..........|#...##..........|....###.........|.....##.........|................`,
glass:`.##############.|..#..........#..|..#..........#..|..#.########.#..|..#..######..#..|...#..####..#...|....#..##..#....|.....#....#.....|.....#.##.#.....|....#..##..#....|...#...##...#...|..#...####...#..|..#..######..#..|..#.########.#..|..############..|.##############.`,
clip:`.....######.....|....##....##....|...##......##...|...##.####.##...|...##.#..#.##...|...##.#..#.##...|...##.#..#.##...|...##.#..#.##...|...##.#..#.##...|...##.#..#.##...|...##.#..#......|...##.#..#......|...##....#......|....##..##......|.....####.......|................`,
mine:`.......##.......|.......##.......|..##.######.##..|..############..|...##########...|..####..######..|.####....######.|.####....######.|################|.######..######.|.##############.|..############..|...##########...|..############..|..##.######.##..|.......##.......`,
disk:`###############.|#..#.......##..#|#..#.......##..#|#..#.......##..#|#..#.......##..#|#..##########..#|#..............#|#..............#|#.############.#|#.#..........#.#|#.#.########.#.#|#.#..........#.#|#.#.########.#.#|#.#..........#.#|#.#..........#.#|################`,
spade:`.......##.......|......####......|.....######.....|....########....|...##########...|..############..|.##############.|################|################|################|.#####.##.#####.|..###..##..###..|.......##.......|......####......|.....######.....|................`,
pane:`################|################|##.....##.....##|##.....##.....##|##.....##.....##|##.....##.....##|##.....##.....##|################|################|##.....##.....##|##.....##.....##|##.....##.....##|##.....##.....##|##.....##.....##|################|################`,
heart:`................|..####....####..|.######..######.|################|################|################|################|.##############.|..############..|...##########...|....########....|.....######.....|......####......|.......##.......|................|................`};
export const icons = Object.fromEntries(Object.entries(ICONS).map(([k,v])=>[k,v.split('|')]));
const ICN = Object.keys(ICONS);
const icGL = `const uint IC[${ICN.length*16}]=uint[${ICN.length*16}](${ICN.flatMap(k=>icons[k].map(r=>parseInt(r.padEnd(16,'.').slice(0,16).replace(/#/g,'1').replace(/\./g,'0'),2)+'u')).join(',')});`;

/* ───────────────────────── GLSL library ───────────────────────── */
const HEAD = `#version 300 es
precision highp float;precision highp int;
in vec2 vUv;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
#define PI 3.14159265
#define TAU 6.2831853
#define sat(x) clamp(x,0.,1.)
#define ss smoothstep
${icGL}
struct S{vec3 c;float h,r,m,a;};
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(vec2 p,float s){ivec2 i=ivec2(floor(p+.5));return vec3(pcg(uvec3(uint(i.x+8192),uint(i.y+8192),uint(int(s)+11))))/4294967295.;}
float h1(vec2 p,float s){return h3(p,s).x;}
float vn(vec2 p,vec2 per,float s){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 a=mod(i,per),b=mod(i+1.,per);
 return mix(mix(h1(a,s),h1(vec2(b.x,a.y),s),f.x),mix(h1(vec2(a.x,b.y),s),h1(b,s),f.x),f.y);}
float gg(vec2 i,vec2 f,vec2 d,vec2 per,float s){return dot(h3(mod(i+d,per),s).xy*2.-1.,f-d);}
float gn(vec2 p,vec2 per,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 return .5+.72*mix(mix(gg(i,f,vec2(0),per,s),gg(i,f,vec2(1,0),per,s),u.x),mix(gg(i,f,vec2(0,1),per,s),gg(i,f,vec2(1),per,s),u.x),u.y);}
float fbm(vec2 u,vec2 fr,int n,float s){float a=.5,v=0.,w=0.;for(int i=0;i<n;i++){v+=a*gn(u*fr,fr,s+float(i)*17.);w+=a;a*=.5;fr*=2.;}return v/w;}
float ridge(vec2 u,vec2 fr,int n,float s){float a=.5,v=0.,w=0.;for(int i=0;i<n;i++){float q=1.-abs(gn(u*fr,fr,s+float(i)*13.)*2.-1.);v+=a*q*q;w+=a;a*=.5;fr*=2.;}return v/w;}
vec4 vor(vec2 u,vec2 fr,float s){vec2 p=u*fr,i=floor(p),f=p-i;vec4 r=vec4(9,9,0,0);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,fr);vec2 d=g+h3(c,s).xy-f;float l=dot(d,d);if(l<r.x){r.y=r.x;r.x=l;r.zw=c;}else if(l<r.y)r.y=l;}
 return vec4(sqrt(r.xy),r.zw);}
vec3 X(int h){return pow(vec3(h>>16&255,h>>8&255,h&255)/255.,vec3(2.2));}
float ic(int id,vec2 p){ivec2 i=ivec2(floor(p));if(i.x<0||i.y<0||i.x>15||i.y>15)return 0.;return float((IC[id*16+15-i.y]>>uint(15-i.x))&1u);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*sat(dot(q,d)/dot(d,d)));}
float arc(vec2 p,vec2 c,float r,float s){p-=c;return p.y*s>0.?abs(length(p)-r):9.;}
float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float pclip(vec2 p){float d=seg(p,vec2(-.10,.25),vec2(-.10,-.30));d=min(d,arc(p,vec2(.025,-.30),.125,-1.));d=min(d,seg(p,vec2(.15,-.30),vec2(.15,.40)));d=min(d,arc(p,vec2(-.025,.40),.175,1.));d=min(d,seg(p,vec2(-.20,.40),vec2(-.20,-.42)));d=min(d,arc(p,vec2(.025,-.42),.225,-1.));return min(d,seg(p,vec2(.25,-.42),vec2(.25,.20)));}
// wood: grain runs along v. ring = growth rings per tile
S wood(vec2 u,float ring,float s,vec3 dk,vec3 md,vec3 lt){
 float w=fbm(u,vec2(2,1),4,s)*1.5+fbm(u,vec2(8,1),3,s+5.)*.45;
 float g=.5+.5*sin(TAU*(u.x*ring+w*1.5));g=mix(.55,1.,g*g*(3.-2.*g));g=mix(g,.8,ss(.42,.66,fbm(u,vec2(4,1),3,s+44.))*.7);
 float fine=fbm(u,vec2(96,3),3,s+9.),fib=vn(u*vec2(512,24),vec2(512,24),s+3.);
 float po=ss(.70,.86,vn(u*vec2(300,14),vec2(300,14),s+2.))*ss(.25,.7,g+fine*.4);
 float fig=fbm(u,vec2(3,18),3,s+31.);
 vec3 c=mix(dk,md,sat(g*.75+fine*.55-.1));c=mix(c,lt,sat((fig-.46)*1.7)*.55*g);c*=.86+.28*fib;c=mix(c,dk*.45,po*.75);
 return S(c,(-po*.10+fine*.03+g*.02),.40+.22*(1.-g)*fine+po*.2,0.,1.-po*.3);}
S surf(vec2 u);
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){S s=surf(vUv);o0=vec4(enc(s.c),1);o1=vec4(sat(s.a),sat(s.r),sat(s.m),1);float h=floor(clamp((s.h+16.)/32.,0.,1.)*65535.),a=floor(h/256.);o2=vec4(a/255.,(h-a*256.)/255.,0.,1);}
`;

/* ───────────────────────── the surfaces: size = metres per tile, h = millimetres ───────────────────────── */
const B = {
// Executive carpet. Every loop of wool is a pixel, so the icons of the operating system are woven into it.
carpet:{size:3,res:2048,k:1.5,src:`S surf(vec2 u){const float N=240.;vec2 q=u*N;q.x+=.18*sin(q.y*.7);vec2 c=mod(floor(q),N),f=fract(q)-.5;vec3 r=h3(c,3.);
 vec2 g=mod(c,40.),id=floor(c/40.);float e=min(min(g.x,39.-g.x),min(g.y,39.-g.y));
 float line=step(e,0.),line2=step(abs(e-3.),.1),pane=step(5.,e);vec2 m=abs(g-19.5);pane*=1.-step(min(m.x,m.y),.6);
 float chk=mod(id.x+id.y,2.);int k=int(mod(id.x*3.+id.y*5.+floor(id.x*id.y*.5),6.));float icn=chk*ic(k,g-12.);
 vec3 c0=X(0x0c1430),c1=X(0x121d45),c2=X(0x1a2a5e),au=X(0x8c6b2e);
 vec3 col=mix(c0,mix(c1,c0,chk*.6),pane);col=mix(col,c2,line2);col=mix(col,au,max(line*.75,icn*.55));
 float wear=fbm(u,vec2(3),4,8.);col*=.78+.3*r.x+.22*(wear-.5);
 float d=sat(1.-dot(f,f)*2.6),tw=.5+.5*sin((f.x*1.3+f.y+r.z)*13.);col*=.55+.55*d+.12*tw;
 return S(col,d*2.2+tw*.28+r.y*.7,.93-.1*icn-.08*line,0.,.45+.55*d);}`},
runner:{size:2,res:1024,k:1.5,src:`S surf(vec2 u){const float N=160.;vec2 q=u*N,c=mod(floor(q),N),f=fract(q)-.5;vec3 r=h3(c,4.);float e=min(c.x,N-1.-c.x);
 float b=step(abs(e-6.),1.)+step(abs(e-11.),.1)+step(abs(e-26.),.6);vec2 g=vec2(c.x-14.,mod(c.y,20.));float lr=step(80.,c.x);vec2 bp=vec2(e-12.,mod(c.y,20.)-10.);float key=step(abs(abs(bp.x-7.)+abs(bp.y)-6.),.6)+step(abs(bp.x-7.)+abs(bp.y),2.);key*=step(12.,e)*step(e,25.);
 vec2 m=vec2(c.x-28.,mod(c.y,40.));float row=floor(c.y/40.);float icn=0.;for(int i=0;i<4;i++){vec2 p=m-vec2(6.+float(i)*26.,mod(float(i),2.)*14.+4.);icn+=ic(int(mod(row*3.+float(i)*2.,6.)),p);}icn*=step(28.,e);
 vec3 col=mix(X(0x3a0a12),X(0x4d0f1a),step(28.,e));col=mix(col,X(0xa27a34),sat(b+key*.8+icn*.75));col*=.75+.4*r.x;
 float d=sat(1.-dot(f,f)*2.6);col*=.5+.6*d;return S(col,d*2.2+r.y*.6,.92,0.,.45+.55*d);}`},
mahogany:{size:1.6,res:1024,src:`S surf(vec2 u){return wood(u,9.,1.,X(0x20130d),X(0x40271a),X(0x664533));}`},
walnut:{size:1.6,res:1024,src:`S surf(vec2 u){return wood(u,10.,21.,X(0x1e130c),X(0x4a3120),X(0x7b573a));}`},
oak:{size:1.6,res:1024,src:`S surf(vec2 u){return wood(u,11.,41.,X(0x6d4a28),X(0xa67b4a),X(0xcaa470));}`},
parquet:{size:1.92,res:2048,src:`S surf(vec2 u){const float N=16.,n=4.;vec2 p=u*N,i=floor(p);float k=mod(i.x-i.y,2.*n);vec2 id,l;
 if(k<n){id=vec2(i.x-k,i.y);l=vec2(p.y-i.y,(p.x-id.x)/n);}else{id=vec2(i.x,i.y-(2.*n-1.-k))+77.;l=vec2(p.x-i.x,(p.y-(id.y-77.))/n);}
 vec3 r=h3(mod(id,N)+(k<n?0.:40.),5.);vec2 w=vec2((l.x+floor(r.x*9.))/9.,(l.y+floor(r.y*5.))/5.);
 S s=wood(fract(w+r.zx*0.),9.,51.,X(0x1f110a),X(0x55341d),X(0x86593a));s.c*=.62+.75*r.z;s.c=mix(s.c,s.c*vec3(1.15,.92,.8),r.x);
 vec2 e=min(l,1.-l)*vec2(1.,n);float d=min(e.x,e.y),gap=ss(.012,.03,d),bv=ss(0.,.05,d);s.h=s.h+bv*.7;s.c*=mix(.12,1.,gap);s.r=mix(.9,s.r*.72,gap);s.a=mix(.3,1.,gap);return s;}`},
marble:{size:3,res:1024,src:`S surf(vec2 u){vec2 w=vec2(fbm(u,vec2(2),5,1.),fbm(u,vec2(2),5,2.))-.5;vec2 p=u+w*.42;float a=pow(ridge(p,vec2(2,3),4,7.),7.)*2.2,b=pow(ridge(p+w*.2,vec2(5,6),4,12.),9.)*1.6,cl=fbm(p,vec2(3),5,20.);
 vec3 c=mix(X(0xe9e6df),X(0xc9c7c4),ss(.4,.75,cl));c=mix(c,X(0x6e6d70),sat(a)*.75);c=mix(c,X(0xa98a55),sat(b)*.45);return S(c,0.,.13+.1*sat(a)+.04*cl,0.,1.);}`},
marbleBlack:{size:3,res:1024,src:`S surf(vec2 u){vec2 w=vec2(fbm(u,vec2(2),5,31.),fbm(u,vec2(2),5,32.))-.5;vec2 p=u+w*.5;float a=pow(ridge(p,vec2(2,3),4,37.),11.)*3.2,b=pow(ridge(p+w*.3,vec2(6,5),4,42.),13.)*2.4,cl=fbm(p,vec2(4),5,50.);
 vec3 c=mix(X(0x08090c),X(0x1a1c22),ss(.35,.8,cl));c=mix(c,X(0xcbb27a),sat(a)*.85);c=mix(c,X(0xd9d9dc),sat(b)*.4);return S(c,0.,.09+.14*sat(a+b)+.05*cl,0.,1.);}`},
brushed:{size:.6,res:512,k:1.,src:`S surf(vec2 u){float a=fbm(u,vec2(2,200),3,1.),b=vn(u*vec2(3,256),vec2(3,256),6.),sm=fbm(u,vec2(3),4,9.);return S(vec3(.84+.16*a),a*.03+b*.012,.62+.5*(a-.5)+.55*(sm-.5),1.,1.);}`},
polished:{size:.8,res:512,k:1.,src:`S surf(vec2 u){float sm=fbm(u,vec2(3),5,9.),sc=0.;for(int i=0;i<3;i++){vec2 p=rot(float(i)*1.1+.3)*u;}float fp=pow(ridge(u,vec2(9),3,3.),5.);return S(vec3(.93+.07*sm),sm*.01,.45+.75*ss(.4,.8,sm)+.25*fp,1.,1.);}`},
aged:{size:.8,res:512,k:1.,src:`S surf(vec2 u){float a=fbm(u,vec2(4),5,3.),b=fbm(u,vec2(11),4,8.),p=ss(.5,.72,a*.6+b*.5);vec3 c=mix(vec3(1.),vec3(.34,.42,.36),p*.8);return S(c*(.75+.4*b),b*.08-p*.1,.5+.5*p+.3*(b-.5),1.-.75*p,1.-.3*p);}`},
hammered:{size:.4,res:512,k:1.,src:`S surf(vec2 u){vec4 v=vor(u,vec2(14),3.);float d=1.-v.x*v.x;return S(vec3(.8+.2*d),d*.9,.55+.3*(1.-d),1.,.6+.4*d);}`},
leather:{size:.5,res:1024,k:1.3,src:`S surf(vec2 u){vec2 w=vec2(fbm(u,vec2(6),3,1.),fbm(u,vec2(6),3,2.))-.5;vec2 p=u+w*.05;vec4 v=vor(p,vec2(64,58),4.),v2=vor(p,vec2(22,20),9.);float e=ss(.02,.34,v.y-v.x),e2=ss(0.,.18,v2.y-v2.x),cr=pow(ridge(u,vec2(3,4),4,6.),6.);
 float h=e*.22+e2*.14-cr*.35;vec3 c=vec3(.72+.28*e)*(.86+.2*fbm(u,vec2(5),4,12.));c*=1.-.35*cr;return S(c,h,.62-.2*e*e2+.2*cr,0.,.6+.4*e);}`},
plaster:{size:2,res:512,k:1.,src:`S surf(vec2 u){float a=fbm(u,vec2(40),3,1.),b=fbm(u,vec2(4),4,5.);return S(vec3(.9+.1*b)*(.96+.06*a),a*.9+b*.6,.86+.1*a,0.,1.);}`},
// Damask from across the room, paperclips from two metres. They are watching.
wallpaper:{size:1.2,res:1024,k:1.4,src:`float mot(vec2 p){float x=abs(p.x);float d=pclip(p*vec2(1,-1)*1.55)/1.55-.017;vec2 q=vec2(x,p.y)-vec2(.27,-.10);d=min(d,pclip(rot(-.75)*q*2.3)/2.3-.012);q=vec2(x,p.y)-vec2(.17,-.40);d=min(d,pclip(rot(-1.9)*q*3.)/3.-.010);d=min(d,length(vec2(x,p.y)-vec2(.0,.46))-.028);
 float ey=length((vec2(x,p.y-.17)-vec2(.055,0.))*vec2(1.,.8))-.042;d=max(d,-ey+.012);d=min(d,abs(ey)-.007);d=min(d,length(vec2(x-.05,p.y-.165))-.014);return d;}
 S surf(vec2 u){vec2 p=u*vec2(3,2);float d=9.;for(int k=0;k<2;k++){vec2 q=p+vec2(k)*.5;q=fract(q)-.5;d=min(d,mot(q*vec2(.80,1.18)/1.));}
 float x=abs(fract(p.x+.0)-.5),og=abs(x-(.25+.17*cos(TAU*p.y)))-.012;float x2=abs(fract(p.x+.5)-.5);og=min(og,abs(x2-(.25-.17*cos(TAU*p.y)))-.012);
 float m=ss(.006,-.004,d),l=ss(.006,-.004,og);float th=vn(u*vec2(700,90),vec2(700,90),2.),n=fbm(u,vec2(5),4,3.);
 vec3 a=X(0x0b2c2d),b=X(0x1c5554),au=X(0xa98848);vec3 c=mix(a,b,m*.9);c=mix(c,au,l*.6*(1.-m));c*=.82+.2*th+.24*(n-.5);
 return S(c,m*.55+l*.3+th*.05,mix(.74,.42,max(m*.7,l)),l*.5,1.);}`},
panel:{size:1.5,res:1024,k:1.2,src:`S surf(vec2 u){vec2 p=u-.5;float d=box(p,vec2(.36));float inrail=step(.36,abs(p.y))*step(abs(p.x),.36+.0);
 vec2 gu=inrail>.5?u.yx:u;S s=wood(gu,8.,inrail>.5?61.:1.,X(0x1b110c),X(0x3a2418),X(0x5e3f2e));
 float h=0.;h+=6.*ss(.03,.022,d)*ss(-.004,.006,d);h-=9.*ss(.004,-.004,d)*ss(-.055,-.045,d);float bev=ss(-.045,-.115,d);h+=(-9.+9.*bev)*step(d,-.045);h=mix(h,h,1.);
 float st=min(abs(abs(p.x)-.5),1.);float j=(1.-ss(.0,.004,st));j=max(j,(1.-ss(0.,.0025,abs(abs(p.x)-.36)))*step(.36,abs(p.y)));
 s.h=s.h+h-j*1.5;float ca=ss(.012,-.004,abs(d+.028)-.02);s.a*=1.-.55*ca;s.c*=1.-.5*ca-.6*j;s.r*=.85;return s;}`},
ceiling:{size:1.2,res:1024,k:1.,src:`S surf(vec2 u){vec2 g=fract(u*2.)-.5;float e=.5-max(abs(g.x),abs(g.y)),bar=1.-ss(.018,.021,e);float w=ridge(u,vec2(26,20),3,3.),fi=ss(.80,.9,w),ph=ss(.20,.12,vor(u,vec2(80),6.).x)*step(.4,h1(mod(floor(u*80.),80.),3.));float n=fbm(u,vec2(3),4,9.);
 float hole=max(fi,ph)*(1.-bar);vec3 c=mix(X(0xd9d6cc)*(.86+.2*n),X(0xc9cbcc),bar);c*=1.-.72*hole;c*=mix(ss(.018,.05,e)*.35+.65,1.,bar);return S(c,-hole*1.6+bar*5.*ss(.0,.006,.021-e),mix(.95,.4,bar),bar*.3,1.-.5*hole);}`},
concrete:{size:3,res:1024,k:1.3,src:`S surf(vec2 u){float a=fbm(u,vec2(3),6,1.),b=fbm(u,vec2(24),4,7.);vec4 v=vor(u,vec2(46),5.);float pit=ss(.16,.06,v.x)*step(.72,h1(v.zw,9.));float cr=ss(.965,.995,ridge(u+(.06*(b-.5)),vec2(3),3,11.));vec2 g=abs(fract(u*2.)-.5);float seam=1.-ss(0.,.005,.5-max(g.x,g.y)),tie=ss(.022,.018,length(abs(fract(u*2.)-.5)-.3));
 vec3 c=mix(X(0x5a5a58),X(0x97958f),sat(a*1.5-.25));c*=.88+.24*b;c*=1.-.6*pit-.7*cr-.45*seam-.6*tie;return S(c,b*.9+a*1.4-pit*2.5-cr*3.-seam*2.-tie*8.,.86+.1*b,0.,1.-.5*max(pit,tie));}`},
brick:{size:1.6,res:1024,k:1.2,src:`S surf(vec2 u){vec2 p=u*vec2(8,20);p.x+=.5*mod(floor(p.y),2.);vec2 i=mod(floor(p),vec2(8,20)),f=fract(p)-.5;vec3 r=h3(i,2.);float b=fbm(u,vec2(40),4,3.);float d=box(f*vec2(.2,.08),vec2(.094,.034))+.004*(b-.5);float m=ss(.002,-.003,d);vec3 c=mix(X(0x4b1f16),X(0x8a4330),r.x);c=mix(c,X(0x2d1a17),step(.86,r.y)*.7)*(.7+.6*b);c=mix(X(0x77726a)*(.7+.5*b),c,m);return S(c,m*7.+b*1.6,.9,0.,.5+.5*m);}`},
terrazzo:{size:2,res:1024,src:`S surf(vec2 u){vec3 c=X(0xd6d2c8);float k=0.;for(int i=0;i<3;i++){float fr=18.+float(i)*22.;vec4 v=vor(u,vec2(fr),float(i)*7.+2.);vec3 r=h3(v.zw,float(i)+20.);float s=ss(.10,.16,v.y-v.x)*step(.35,r.x);vec3 q=r.y<.3?X(0x30343c):r.y<.55?X(0x9b5b41):r.y<.75?X(0x2d6b6b):X(0xb9964e);c=mix(c,q*(.8+.4*r.z),s);k=max(k,s);}
 vec2 g=abs(fract(u*2.)-.5);float br=1.-ss(.002,.004,.5-max(g.x,g.y));c=mix(c,X(0xb08a42),br);return S(c,0.,.17+.06*k,br,1.);}`},
fabric:{size:.5,res:512,k:1.,src:`S surf(vec2 u){const float N=96.;vec2 q=u*N,c=floor(q),f=fract(q)-.5;float o=mod(c.x+c.y,2.);float d=o>.5?1.-f.x*f.x*3.2:1.-f.y*f.y*3.2;vec3 r=h3(mod(c,N),1.);float th=vn(q*vec2(o>.5?4.:1.,o>.5?1.:4.),vec2(N*4.),4.);return S(vec3(.5+.45*d)*(.7+.42*r.x)*(.88+.2*th),d*.5,.95,0.,.5+.5*d);}`},
knit:{size:.24,res:1024,k:1.1,src:`S surf(vec2 u){vec2 p=u*vec2(22,28);float col=floor(p.x);float x=fract(p.x)-.5,sx=sign(x);x=abs(x);float y=p.y-x*1.15;float i=floor(y);vec2 f=vec2(x-.25,fract(y)-.5);f.y+=0.;float d=1.-dot(f*vec2(3.3,1.55),f*vec2(3.3,1.55));d=sat(d);float ply=.5+.5*sin((f.y*2.2+f.x*3.4*1.)*11.);float fz=fbm(u,vec2(80),3,3.),r=h1(vec2(mod(col,22.)*2.+sx,mod(i,28.)),2.);
 float h=sqrt(d);return S(vec3(.32+.62*h)*(.85+.16*ply*h)*(.88+.2*r)*(.86+.28*fz),h*2.4+ply*.28*h+fz*.4,.97,0.,.35+.65*h);}`},
shirt:{size:.12,res:512,k:.8,src:`S surf(vec2 u){const float N=64.;vec2 q=u*N,c=floor(q),f=fract(q)-.5;float o=mod(c.x+c.y,2.);float d=1.-(o>.5?f.x*f.x:f.y*f.y)*3.;vec3 r=h3(mod(c,N),1.);return S(vec3(.80+.2*d)*(.95+.07*r.x),d*.10,.82,0.,.8+.2*d);}`},
suit:{size:.3,res:1024,k:.8,src:`S surf(vec2 u){const float N=128.;vec2 q=u*N;float t=fract((q.x+q.y)*.25),d=1.-pow(abs(t-.5)*2.,2.);float th=vn(q*vec2(1,3),vec2(N,N*3.),2.),ps=ss(.012,.006,abs(fract(u.x*6.)-.5)*.3)*(.6+.4*step(.5,fract(q.y*.5)));vec3 c=vec3(.55+.3*d)*(.85+.3*th);c=mix(c,vec3(2.6),ps*.55);return S(c*.42,d*.16+th*.05,.88,0.,.75+.25*d);}`},
denim:{size:.25,res:512,k:1.,src:`S surf(vec2 u){const float N=96.;vec2 q=u*N;float t=fract((q.x-q.y)/4.),d=1.-pow(abs(t-.5)*2.,2.);float th=vn(q*vec2(1,.5),vec2(N,N*.5),2.),sl=vn(u*vec2(60,3),vec2(60,3),8.);vec3 c=mix(X(0x9fb0c4),X(0x233a5e),sat(d*1.25+.1*th));return S(c*(.72+.3*th+.2*sl),d*.3,.92,0.,.7+.3*d);}`},
corduroy:{size:.2,res:512,k:1.,src:`S surf(vec2 u){float x=fract(u.x*20.)-.5,d=sqrt(sat(1.-x*x*4.4));float n=vn(u*vec2(160,160),vec2(160),1.);return S(vec3(.25+.7*d)*(.8+.3*n),d*1.8+n*.15,.95,0.,.4+.6*d);}`},
tweed:{size:.24,res:512,k:1.,src:`S surf(vec2 u){const float N=96.;vec2 q=u*N,c=floor(q);float cl=floor(q.x/12.),dr=mod(cl,2.)*2.-1.,t=fract((q.x*dr+q.y)*.25),d=step(.5,t);vec3 r=h3(mod(c,N),4.);vec3 k=mix(vec3(.30),vec3(.86),d)*(.75+.4*r.x);k=mix(k,r.y<.5?vec3(.9,.45,.2):vec3(.2,.55,.6),step(.965,r.z));return S(k,(1.-pow(abs(fract(t*2.)-.5)*2.,2.))*.4,.95,0.,1.);}`},
paper:{size:.3,res:512,k:.6,src:`S surf(vec2 u){float a=fbm(u,vec2(50),4,1.),b=ridge(u,vec2(30),2,5.),n=fbm(u,vec2(3),4,8.);return S(vec3(.93+.07*a)*(.97+.05*n),a*.08+b*.03,.88,0.,1.);}`},
cardboard:{size:.5,res:512,k:1.,src:`S surf(vec2 u){float c=.5+.5*sin(u.y*TAU*70.),a=fbm(u,vec2(8,60),4,1.),f=vn(u*vec2(60,220),vec2(60,220),3.),sp=step(.965,vn(u*200.,vec2(200),7.));vec3 k=mix(X(0x8a6440),X(0xb68d5e),a);k*=.9+.12*f+.05*c;k=mix(k,X(0x5a4028),sp*.6);return S(k,c*.12+f*.08,.93,0.,1.);}`},
cork:{size:.6,res:512,k:1.,src:`S surf(vec2 u){vec4 v=vor(u,vec2(44),1.),w=vor(u,vec2(20),6.);float r=h1(v.zw,3.),e=ss(0.,.2,v.y-v.x);vec3 c=mix(X(0x8c5c33),X(0xc79a63),r);c=mix(c,X(0x4a2c17),step(.86,h1(w.zw,8.))*.7*ss(.05,.2,w.y-w.x));return S(c*(.7+.3*e),e*.6+r*.4,.95,0.,.7+.3*e);}`},
whiteboard:{size:2,res:1024,k:1.,src:`S surf(vec2 u){float a=fbm(u,vec2(3,2),4,1.);float g=0.;for(int i=0;i<5;i++){vec2 p=u-.5-(h3(vec2(i,2),4.).xy-.5)*.7;p*=rot((h1(vec2(i,5),3.)-.5)*.5);g+=ss(.004,.0,abs(p.y+.03*sin(p.x*60.+float(i)))-.002)*ss(.2,.12,abs(p.x));}float sm=fbm(u,vec2(3,24),4,9.);vec3 c=mix(X(0xf1f3f4),X(0xc7d0da),g*.35+ss(.5,.8,sm)*.25);return S(c,0.,.08+.2*ss(.45,.8,sm)+.08*a,0.,1.);}`},
plastic:{size:.4,res:512,k:.8,src:`S surf(vec2 u){float a=vn(u*150.,vec2(150),1.)*.6+vn(u*300.,vec2(300),2.)*.4,b=fbm(u,vec2(3),4,5.);return S(vec3(.93+.05*a)*(.92+.14*b),a*.10,.62+.25*(b-.4)+.1*a,0.,1.);}`},
rubber:{size:.3,res:512,k:1.,src:`S surf(vec2 u){float a=fbm(u,vec2(60),3,1.);vec2 g=fract(u*12.)-.5;float t=ss(.38,.30,max(abs(g.x),abs(g.y)));return S(vec3(.75+.25*a),t*.8+a*.1,.88,0.,.6+.4*t);}`},
glass:{size:2.5,res:512,k:1.,src:`S surf(vec2 u){float a=fbm(u,vec2(3,5),5,1.),st=fbm(u,vec2(24,2),4,4.),fp=pow(ridge(u,vec2(30),2,6.),6.)*ss(.58,.7,fbm(u,vec2(5),3,8.));return S(vec3(1.),a*1.2,.05+.16*ss(.45,.8,st)+.35*fp,0.,1.);}`},
bevel:{size:1,res:512,k:1.,src:`S surf(vec2 u){vec2 p=floor(u*64.);float l=min(p.x,63.-p.y),d=min(63.-p.x,p.y);vec3 c=X(0xc0c0c0);float h=1.;if(l<1.){c=vec3(1.);}else if(d<1.)c=vec3(.0);else if(l<2.)c=X(0xdfdfdf);else if(d<2.)c=X(0x808080);float e=min(l,d);return S(c,min(e,2.)*6.,.55,0.,1.);}`},
teal:{size:2,res:256,near:1,k:1.,src:`S surf(vec2 u){vec2 p=floor(u*256.);return S(mod(p.x+p.y,2.)>.5?X(0x008080):X(0x007878),0.,.6,0.,1.);}`},
crt:{size:.06,res:128,k:1.,src:`S surf(vec2 u){vec2 p=fract(u*vec2(16,12));int k=int(p.x*3.);float a=ss(.5,.3,abs(fract(p.x*3.)-.5))*ss(.5,.32,abs(p.y-.5));return S((k==0?vec3(1,.12,.12):k==1?vec3(.12,1,.12):vec3(.12,.12,1))*(.15+a),0.,.2,0.,1.);}`},
holo:{size:.5,res:512,k:1.,src:`S surf(vec2 u){vec4 v=vor(u,vec2(12),1.);float r=h1(v.zw,2.);float t=fract(r+dot(u,vec2(3.,2.)));vec3 c=.55+.45*cos(TAU*(t+vec3(0,.33,.67)));return S(c,r*.6,.2+.15*r,1.,1.);}`},
cd:{size:1,res:1024,k:1.,src:`S surf(vec2 u){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);float t=r*2.2+.28*sin(a*2.)+.1*sin(a*6.+r*9.);vec3 c=.62+.38*cos(TAU*(t+vec3(0,.33,.67)));c=mix(vec3(.82),c,ss(.36,.42,r)*ss(.97,.93,r)*.8);float hub=ss(.34,.32,r)*ss(.13,.15,r);c=mix(c,vec3(.75,.78,.82),hub);float g=vn(vec2(r*420.,0.),vec2(4096.),2.);return S(c,g*.05,.16+.1*g,1.-.8*hub,1.);}`},
};

/* name -> bake + material settings. Neutral bakes take any tint: mat('knit',{color:0x883322}) */
const M = {
carpet:{b:'carpet',macro:1,pile:1}, carpetRunner:{b:'runner',macro:1,pile:1},
mahogany:{b:'mahogany',roughness:.85,envMapIntensity:1.1}, mahoganyLacquer:{b:'mahogany',phys:1,roughness:.8,clearcoat:1,clearcoatRoughness:.07},
walnut:{b:'walnut'}, oak:{b:'oak'}, parquet:{b:'parquet',macro:1}, panel:{b:'panel',macro:1},
marble:{b:'marble',macro:1}, marbleBlack:{b:'marbleBlack',macro:1},
brass:{b:'brushed',color:0xd9a648,roughness:.52,metalness:1}, brassAged:{b:'aged',color:0xc08a3a,roughness:.7,metalness:1}, gold:{b:'polished',color:0xffc65a,roughness:.32,metalness:1},
chrome:{b:'polished',color:0xf2f5f8,roughness:.11,metalness:1}, steel:{b:'brushed',color:0xb9bec6,roughness:.55,metalness:1}, iron:{b:'hammered',color:0x4a4c52,roughness:.9,metalness:1}, copper:{b:'brushed',color:0xd07a50,roughness:.5,metalness:1}, aluminium:{b:'brushed',color:0xd4d8dc,roughness:.7,metalness:1},
leather:{b:'leather',color:0x7a4526,roughness:.9}, leatherBlack:{b:'leather',color:0x1b1a1c,roughness:.8,envMapIntensity:1.2},
plaster:{b:'plaster',color:0xd8d2c4,macro:1}, wallpaper:{b:'wallpaper',macro:1,metalness:1}, ceilingTile:{b:'ceiling',macro:1,metalness:1}, concrete:{b:'concrete',macro:1}, rebar:{b:'aged',color:0x7a4a34,roughness:1,metalness:.8}, brick:{b:'brick',macro:1}, terrazzo:{b:'terrazzo',macro:1,metalness:1},
fabric:{b:'fabric',color:0x5d7089}, knit:{b:'knit',color:0x7b1f2b}, shirt:{b:'shirt',color:0xffffff}, suit:{b:'suit',color:0x5a6684}, denim:{b:'denim'}, corduroy:{b:'corduroy',color:0x8a5a34}, tweed:{b:'tweed',color:0xb09a7c},
paper:{b:'paper',color:0xfbfaf4,side:THREE.DoubleSide}, cardboard:{b:'cardboard'}, cork:{b:'cork'}, whiteboard:{b:'whiteboard'},
beigePlastic:{b:'plastic',color:0xd6ccb2,roughness:.85}, blackPlastic:{b:'plastic',color:0x17181b,roughness:.8}, greyPlastic:{b:'plastic',color:0x8b9097,roughness:.8}, rubber:{b:'rubber',color:0x1a1a1c},
glass:{b:'glass',only:['roughnessMap','normalMap'],color:0x9fc6d4,transparent:true,opacity:.16,roughness:1,metalness:0,envMapIntensity:1.6,depthWrite:false,side:THREE.DoubleSide}, glassFrost:{b:'glass',only:['normalMap'],color:0xcfe3ea,transparent:true,opacity:.55,roughness:.65,depthWrite:false,side:THREE.DoubleSide},
bevel:{b:'bevel'}, teal:{b:'teal'}, crt:{b:'crt'}, holo:{b:'holo',metalness:1,roughness:.6,envMapIntensity:1.5}, cd:{b:'cd',metalness:1,envMapIntensity:1.8,side:THREE.DoubleSide},
};
export const names = Object.keys(M);
export const metres = n => (B[(M[n]||{}).b||n]||{size:1}).size;

/* ───────────────────────── GPU baker: own small context, result = ordinary textures (clone, repeat, share) ───────────────────────── */
let gl=null,cv=null,soft=false,dead=false;const progs=new Map();
function context(){
  if(gl||dead)return gl;
  try{
    cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(8,8):document.createElement('canvas');
    gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    if(!gl)throw 0;
    const x=gl.getExtension('WEBGL_debug_renderer_info');soft=/swiftshader|llvmpipe|software/i.test(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'');
    gl.bindVertexArray(gl.createVertexArray());
  }catch(e){dead=true;gl=null;}
  return gl;
}
// Every surface is computed ONCE (colour + occlusion/roughness/metal + height, three targets); one small shared program turns height into normals.
const VS=y=>'#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;vUv=p;gl_Position=vec4(p.x*2.-1.,('+y+'),0,1);}';
const OUTF='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;in vec2 vUv;out vec4 o;uniform sampler2D t;uniform float k;uniform int n,md;float H(ivec2 p){vec4 c=texelFetch(t,(p+n)%n,0);return (c.r*65280.+c.g*255.)/65535.*32.-16.;}void main(){ivec2 p=ivec2(vUv*float(n));if(md==0)o=texelFetch(t,p,0);else{float l=H(p-ivec2(1,0)),r=H(p+ivec2(1,0)),d=H(p-ivec2(0,1)),u=H(p+ivec2(0,1));o=vec4(normalize(vec3((l-r)*k,(d-u)*k,1.))*.5+.5,1.);}}';
let vA=null,out2=null,fb=null,fbN=0,fbT=null,idle=0;
const mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);return h;};
function start(name){ // compile without waiting: the driver works on all of them at once
  if(progs.has(name)||!B[name]||!context())return progs.get(name);
  vA||=mk(gl.VERTEX_SHADER,VS('p.y*2.-1.'));const p=gl.createProgram(),f=mk(gl.FRAGMENT_SHADER,HEAD+B[name].src);gl.attachShader(p,vA);gl.attachShader(p,f);gl.linkProgram(p);const r={p,f,ok:false};progs.set(name,r);return r;
}
function program(name){
  const r=start(name);if(!r.ok){r.ok=true;if(!gl.getProgramParameter(r.p,gl.LINK_STATUS))console.error('texture '+name+': '+gl.getShaderInfoLog(r.f)+gl.getProgramInfoLog(r.p));}return r;
}
function outProgram(){
  if(out2)return out2;const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,VS('1.-p.y*2.')));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,OUTF));gl.linkProgram(p);
  return out2={p,k:gl.getUniformLocation(p,'k'),n:gl.getUniformLocation(p,'n'),md:gl.getUniformLocation(p,'md')};
}
function freeTargets(){if(fbT)fbT.forEach(t=>gl.deleteTexture(t));if(fb)gl.deleteFramebuffer(fb);fb=fbT=null;fbN=0;}
function targets(n){
  if(fbN===n)return;freeTargets();fbN=n;fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  fbT=[0,1,2].map(i=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,n,n);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0);return t;});
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.COLOR_ATTACHMENT2]);
}
/** the ones the first picture needs: called when this file loads, so they are ready when somebody asks */
export function prime(list){for(const n of list)start((M[n]||{b:n}).b);if(gl)outProgram();}
function grab(){
  if(cv.transferToImageBitmap)return cv.transferToImageBitmap();
  const c=document.createElement('canvas');c.width=c.height=cv.width;c.getContext('2d').drawImage(cv,0,0);return c;
}
const baked=new Map();
function bake(name){
  if(baked.has(name))return baked.get(name);
  const d=B[name];let out=null;
  if(d&&context()){
    const t0=performance.now();let n=d.res||512;if(soft&&n>512)n=n>>1;
    if(typeof window!=='undefined'&&window.G&&window.G.lowTex&&n>512)n=n>>1;
    if(cv.width!==n){cv.width=n;cv.height=n;}
    const p=program(name),q=outProgram();targets(n);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,n,n);gl.useProgram(p.p);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(q.p);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(q.n,n);gl.uniform1f(q.k,(d.k||1)*1e-3*n/(2*d.size));
    const T=[];for(let i=0;i<3;i++){gl.bindTexture(gl.TEXTURE_2D,fbT[i===0?0:i===1?2:1]);gl.uniform1i(q.md,i===1?1:0);gl.drawArrays(gl.TRIANGLES,0,3);
      const t=new THREE.Texture(grab());t.name=name+i;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=d.near?THREE.NearestFilter:THREE.LinearFilter;
      if(i===0)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;T.push(t);}
    out={map:T[0],normalMap:T[1],roughnessMap:T[2],metalnessMap:T[2],aoMap:T[2]};
    clearTimeout(idle);idle=setTimeout(()=>{try{freeTargets();}catch(e){}},12000);
    stats.push([name,n,+(performance.now()-t0).toFixed(1)]);
  }
  baked.set(name,out);return out;
}
export const stats=[];
const texCache=new Map();
export function tex(name,o={}){
  const b=(M[name]||{b:name}).b,base=bake(b);if(!base)return{};
  if(!o.repeat&&!o.rot&&!o.offset)return base;
  const key=b+JSON.stringify(o);if(texCache.has(key))return texCache.get(key);
  const cl=new Map(),out={};for(const k in base){const s=base[k];if(!cl.has(s)){const c=s.clone();if(o.repeat)c.repeat.set(o.repeat[0],o.repeat[1]??o.repeat[0]);if(o.rot)c.rotation=o.rot;if(o.offset)c.offset.set(...o.offset);c.needsUpdate=true;cl.set(s,c);}out[k]=cl.get(s);}
  texCache.set(key,out);return out;
}

/* ───────────────────────── crash wave: a blue screen of death that eats every surface ───────────────────────── */
const U={uCr:{value:new THREE.Vector4(0,0,0,-1)},uCr2:{value:new THREE.Vector4(0,0,0,0)},uPile:{value:null},uPileH:{value:new THREE.Vector2(18.5,13.75)}};
{const d=new THREE.DataTexture(new Uint8Array([128,128,0,0]),1,1);d.needsUpdate=true;U.uPile.value=d;}
export const crash={uniforms:U,
  get radius(){return U.uCr.value.w;},set radius(v){U.uCr.value.w=v;},           // metres the front has travelled. <0 = off
  get hole(){return U.uCr2.value.x;},set hole(v){U.uCr2.value.x=v;},              // surfaces inside this radius are gone (you see what is behind)
  get time(){return U.uCr2.value.y;},set time(v){U.uCr2.value.y=v;},
  get tint(){return U.uCr2.value.z;},set tint(v){U.uCr2.value.z=v;},              // 0 = 16 colours dither before the blue, 1 = stays normal until the front
  setCenter(x,y,z){U.uCr.value.x=x;U.uCr.value.y=y;U.uCr.value.z=z;},off(){U.uCr.value.w=-1;U.uCr2.value.x=0;}};
const PV=`varying vec3 vCrW;`;
const VM=`vec4 crw=vec4(transformed,1.);
#ifdef USE_BATCHING
crw=batchingMatrix*crw;
#endif
#ifdef USE_INSTANCING
crw=instanceMatrix*crw;
#endif
vCrW=(modelMatrix*crw).xyz;`;
const PF=`varying vec3 vCrW;uniform vec4 uCr,uCr2;
#ifdef CR_PILE
uniform sampler2D uPile;uniform vec2 uPileH;
#endif
float crh(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float crn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(crh(i),crh(i+vec3(1,0,0)),f.x),mix(crh(i+vec3(0,1,0)),crh(i+vec3(1,1,0)),f.x),f.y),mix(mix(crh(i+vec3(0,0,1)),crh(i+vec3(1,0,1)),f.x),mix(crh(i+vec3(0,1,1)),crh(i+vec3(1)),f.x),f.y),f.z);}
float crb(ivec2 p){p&=3;int v=((p.x^p.y)&1)*8+(p.y&1)*4+(((p.x>>1)^(p.y>>1))&1)*2+((p.y>>1)&1);return (float(v)+.5)/16.;}
void crashFx(inout vec4 col){
 vec3 q=vCrW-.002*vec3(1.,1.3,.7);float D=distance(vCrW,uCr.xyz);
 float j=crh(floor(q*4.)+3.)*1.1+crh(floor(q*1.25)+7.)*2.6;float d=uCr.w-D-j;
 if(uCr2.x>0.&&uCr2.x-D-j>0.)discard;
 if(d<-4.)return;
 vec3 n=normalize(cross(dFdx(vCrW),dFdy(vCrW)));vec2 u=abs(n.y)>.6?vCrW.xz*vec2(1,-1):vec2(abs(n.x)>.6?vCrW.z:vCrW.x,vCrW.y);
 float b=crb(ivec2(gl_FragCoord.xy)/3);vec3 c=col.rgb;
 float k=smoothstep(-4.,-.4,d)*(1.-uCr2.z);
 if(k>b){vec3 t=pow(c/(1.+c),vec3(.4545));t=floor(t*2.2+b*.95)/2.;c=pow(clamp(t,0.,1.),vec3(2.2))*1.15;}
 if(d>0.){vec2 g=u*vec2(9.,4.6);vec2 id=floor(g),f=fract(g);float len=crh(vec3(id.y,3.,1.))*26.+6.,x0=floor(crh(vec3(floor(id.x/34.),id.y,2.))*5.);
  float on=step(.42,crh(vec3(floor(f*vec2(6.,8.)),id.x*7.+id.y*3.+floor(uCr2.y*2.+crh(vec3(id,9.))*40.)*.0)));vec2 m=f*vec2(6.,8.);on*=step(m.x,5.)*step(1.,m.y)*step(mod(id.x,34.),len)*step(x0,mod(id.x,34.))*step(.3,crh(vec3(id.y,8.,4.)));on*=step(.16,crh(vec3(id,1.)));
  c=mix(vec3(.004,.012,.36),vec3(1.5,1.6,1.9),on);c+=vec3(0.,.02,.12)*sin(vCrW.y*40.+uCr2.y*9.);}
 c+=vec3(.35,.75,1.6)*5.*smoothstep(.30,.0,abs(d-.05));
 col.rgb=c;}`;
function patch(sh){
  sh.uniforms.uCr=U.uCr;sh.uniforms.uCr2=U.uCr2;sh.uniforms.uPile=U.uPile;sh.uniforms.uPileH=U.uPileH;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+PV).replace('#include <project_vertex>','#include <project_vertex>\n'+VM);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+PF)
   .replace('#include <map_fragment>',`#include <map_fragment>
#ifdef CR_MACRO
 float crm=crn(vCrW*.35)*.6+crn(vCrW*1.3+9.)*.4;diffuseColor.rgb*=.80+.42*crm;
#endif
#ifdef CR_PILE
 vec4 crp=texture2D(uPile,vCrW.xz/(2.*uPileH)+.5);vec2 crd=crp.rg*2.-1.;vec3 crv=normalize(cameraPosition-vCrW);
 diffuseColor.rgb*=1.+1.15*dot(crd,normalize(crv.xz+1e-4))*(1.-.35*crv.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.004,.0035,.003),crp.b*.93);
#endif`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef CR_MACRO
 roughnessFactor=clamp(roughnessFactor*(.82+.4*crm),.03,1.);
#endif`)
   .replace('#include <opaque_fragment>','#include <opaque_fragment>\n if(uCr.w>0.)crashFx(gl_FragColor);');
}
/** let any built-in material (employees, props, boss) be eaten by the crash wave too */
export function crashable(m){
  if(!m||m.userData.crash||m.isShaderMaterial||m.isSpriteMaterial||m.isPointsMaterial||m.isLineBasicMaterial)return m;
  m.userData.crash=1;const old=m.onBeforeCompile,has=old&&old!==THREE.Material.prototype.onBeforeCompile;
  if(has){const k=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=function(s,r){old.call(this,s,r);patch(s);};m.customProgramCacheKey=()=>'crash+'+k;}
  else{m.onBeforeCompile=patch;m.customProgramCacheKey=()=>'crash';}
  m.needsUpdate=true;return m;
}
export function crashScene(root){root.traverse(o=>{if(o.material&&!o.userData.noCrash)(Array.isArray(o.material)?o.material:[o.material]).forEach(crashable);});}

/* ───────────────────────── materials ───────────────────────── */
const mats=new Map();
export function mat(name,o={}){
  const key=name+JSON.stringify(o,(k,v)=>v&&v.isTexture?v.uuid:v);if(mats.has(key))return mats.get(key);
  const d=M[name];if(!d){console.warn('no material '+name);}
  const {b,phys,macro,pile,only,...set}=d||{b:'plastic'};const {repeat,rot,offset,normal,plain,...over}=o;
  const t=tex(name,repeat||rot||offset?{repeat,rot,offset}:{}),use={};
  for(const k of only||['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(t[k])use[k]=t[k];
  const p={roughness:1,metalness:0,...use,...set,...over};
  const m=phys||over.clearcoat||over.sheen||over.iridescence?new THREE.MeshPhysicalMaterial(p):new THREE.MeshStandardMaterial(p);
  if(normal!=null)m.normalScale.setScalar(normal);
  m.name=name;m.defines=m.defines||{};if(macro&&!plain)m.defines.CR_MACRO='';if(pile&&!plain)m.defines.CR_PILE='';
  crashable(m);mats.set(key,m);return m;
}
/** uv in metres by dominant axis. Call on boxes, planes, merged geometry (after translate/scale). */
export function fit(geo,name='',o={}){
  const s=1/(typeof name==='number'?name:metres(name))*(o.scale||1),p=geo.attributes.position;if(!geo.attributes.normal)geo.computeVertexNormals();
  const n=geo.attributes.normal,uv=new Float32Array(p.count*2),ox=o.offset?o.offset[0]:0,oy=o.offset?o.offset[1]:0;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));let u,v;
    if(b>=a&&b>=c){u=x;v=-z*Math.sign(n.getY(i)||1);}else if(a>=c){u=-z*Math.sign(n.getX(i)||1);v=y;}else{u=x*Math.sign(n.getZ(i)||1);v=y;}
    if(o.turn){const q=u;u=v;v=q;}uv[i*2]=(u+ox)*s;uv[i*2+1]=(v+oy)*s;}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));return geo;
}
export const carpet=o=>tex('carpet',o),mahogany=o=>tex('mahogany',o),brass=o=>tex('brass',o),marble=o=>tex('marble',o),ceilingTiles=o=>tex('ceilingTile',o),concrete=o=>tex('concrete',o),leather=o=>tex('leather',o);

if(typeof window!=='undefined'&&typeof document!=='undefined'&&!/tex\.html/.test(location.pathname))prime(['mahogany','walnut','brushed','marbleBlack','ceiling','leather','plastic']);

export function create(){return{group:new THREE.Group(),update(){},mat,tex,fit,crash,crashable,crashScene,icons,names,stats};}
export default {mat,tex,fit,crash,crashable,crashScene};
