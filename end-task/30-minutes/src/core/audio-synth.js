// every sound name without a file gets a synthesised one: chosen by the words in it. Rendered once, three takes. (s85)
const cache=new Map(),turn={};
const K=[
 [/^slam-sub/,'sub'],[/^hold-tone/,'holdtone'],[/^hold-full/,'glint'],[/^glint/,'glint'],[/^slam-hurt/,'thud'],[/^heart/,'heart'],
 [/swing|whoosh|swoosh|swipe|slash|throw|dash|dodge|roll|fly|spin|wind/,'whoosh'],
 [/glass|shatter|window|pane|crystal/,'glass'],
 [/slam|stomp|impact|boom|land|crash|explo|blast|thud|smash|huge|quake|drop|collapse|break|hit|punch|smack|bump/,'slam'],
 [/clang|metal|clip|chrome|blade|parry|steel|wire|bell|gong|sword|coil|spring/,'metal'],
 [/error|deny|fail|wrong|crit/,'error'],[/join|chime|win|heal|success|ding|coin|reward|unlock|achiev/,'chime'],
 [/leave|end|lose|down|off|exit/,'down'],
 [/click|tick|tap|select|hover|ui|press|key|button|mouse|step/,'click'],
 [/beep|pop|msg|message|notif|blip|toast/,'pop'],
 [/paper|card|page|sheet|shuffle|print|eula|form/,'paper'],
 [/laser|zap|glitch|modem|static|bsod|data|scan|digital|dial|corrupt/,'zap'],
 [/charge|rise|riser|windup|raise|build|up/,'rise'],[/heart|pulse|sub/,'heart'],[/ghost|warn|alert|alarm|telegraph|glint/,'glint']];
export function kindOf(n){n=n.toLowerCase();for(const[r,k]of K)if(r.test(n))return k;return 'thud';}
export function synth(c,name,k0){const kind=k0||kindOf(name);const i=(turn[kind]=((turn[kind]??-1)+1)%3);const key=kind+i;if(cache.has(key))return cache.get(key);const b=render(c,kind,i+1);cache.set(key,b);return b;}
export function render(c,kind,seed=1){
  const sr=c.sampleRate;let s=seed*7919+kind.length*131;const R=()=>{s=(s*16807)%2147483647;return s/1073741823.5-1;},r=(a,b)=>a+(R()*.5+.5)*(b-a);
  const len={whoosh:.42,glass:1.3,slam:1.1,metal:1.6,error:.45,chime:1.1,down:.6,click:.05,pop:.16,paper:.3,zap:.5,rise:1.1,heart:.5,glint:.7,thud:.35,sub:.75,holdtone:2,join:1.3,left:.9,hand:.7,msg:.35}[kind]||.4;
  const n=Math.round(len*sr),b=c.createBuffer(1,n,sr),d=b.getChannelData(0),T=6.283185;
  let lp=0,bp1=0,bp2=0,ph=0,ph2=0;const v=r(.92,1.08);
  const part=(f,dec,a)=>{let p=0;for(let i=0;i<n;i++){const t=i/sr;p+=T*f/sr;d[i]+=Math.sin(p)*a*Math.exp(-t/dec);}};
  const svf=(x,f,q)=>{const g=2*Math.sin(Math.PI*Math.min(f,sr*.2)/sr);bp2+=g*bp1;const h=x-bp2-q*bp1;bp1+=g*h;return bp1;};
  if(kind==='whoosh')for(let i=0;i<n;i++){const k=i/n,e=Math.pow(Math.sin(Math.PI*Math.pow(k,.7)),2.2);d[i]=svf(R(),(260+1500*Math.sin(Math.PI*k))*v,.55)*e*1.1;}
  else if(kind==='slam')for(let i=0;i<n;i++){const t=i/sr;ph+=T*(34+150*Math.exp(-t*26))*v/sr;const a=1-Math.exp(-T*(2600*Math.exp(-t*9)+140)/sr);lp+=a*(R()-lp);d[i]=Math.tanh((Math.sin(ph)*Math.exp(-t*4.6)*1.25+lp*1.9*Math.exp(-t*7)+(t<.004?R()*.8:0))*1.5)*.85;}
  else if(kind==='thud')for(let i=0;i<n;i++){const t=i/sr;ph+=T*(60+90*Math.exp(-t*40))*v/sr;lp+=.12*(R()-lp);d[i]=Math.sin(ph)*Math.exp(-t*13)*.8+lp*1.4*Math.exp(-t*22);}
  else if(kind==='glass'){let h=0;for(let i=0;i<n;i++){const t=i/sr,x=R();h=x-lp;lp+=.45*(x-lp);d[i]=h*(Math.exp(-t*16)*.55+.1*Math.exp(-t*3.2)*(R()>.55?1:.2));}for(let k=0;k<26;k++){const f=r(2300,8800),o=Math.round(Math.pow(r(0,1),1.7)*.75*sr),dec=r(.02,.11),a=r(.04,.17);let p=0;for(let i=o;i<n;i++){const t=(i-o)/sr;if(t>dec*6)break;p+=T*f/sr;d[i]+=Math.sin(p)*a*Math.exp(-t/dec);}}}
  else if(kind==='metal'){const f=r(300,520);for(const[m,q,a]of[[1,.5,.3],[2.76,.36,.3],[5.4,.22,.22],[8.93,.12,.16],[1.51,.6,.14],[3.9,.28,.13]])part(f*m,q,a);for(let i=0;i<sr*.006;i++)d[i]+=R()*.7;}
  else if(kind==='error'){for(let i=0;i<n;i++){const t=i/sr;for(const[f,a]of[[196,.3],[233.1,.22],[293.7,.2],[98,.3]])d[i]+=Math.sin(T*f*t+1.6*Math.sin(T*f*2*t)*Math.exp(-t*9))*a*Math.exp(-t*6)*Math.min(1,t*900);}}
  else if(kind==='chime'){for(const[f,o]of[[587.3,0],[880,.085],[1174.7,.17]]){const s0=Math.round(o*sr);for(let i=s0;i<n;i++){const t=(i-s0)/sr;d[i]+=(Math.sin(T*f*t+1.1*Math.sin(T*f*3.01*t)*Math.exp(-t*7))*.3)*Math.exp(-t*4.4)*Math.min(1,t*500);}}}
  else if(kind==='down'){for(const[f,o]of[[698.5,0],[466.2,.12],[293.7,.24]]){const s0=Math.round(o*sr);for(let i=s0;i<n;i++){const t=(i-s0)/sr;d[i]+=Math.sin(T*f*t+.8*Math.sin(T*f*2*t)*Math.exp(-t*8))*.3*Math.exp(-t*7)*Math.min(1,t*500);}}}
  else if(kind==='click')for(let i=0;i<n;i++){const t=i/sr;d[i]=R()*Math.exp(-t*900)*.7+Math.sin(T*1900*v*t)*Math.exp(-t*220)*.35;}
  else if(kind==='pop')for(let i=0;i<n;i++){const t=i/sr;ph+=T*(420+520*Math.min(1,t*14))*v/sr;d[i]=Math.sin(ph)*Math.exp(-t*24)*Math.min(1,t*400)*.6;}
  else if(kind==='paper')for(let i=0;i<n;i++){const t=i/sr,x=R();const h=x-lp;lp+=.6*(x-lp);const fl=.35+.65*Math.abs(Math.sin(T*(17+seed*3)*t+Math.sin(t*41)*2));d[i]=h*fl*Math.exp(-t*11)*Math.min(1,t*120)*.8;}
  else if(kind==='zap'){let hold=0,ct=0;for(let i=0;i<n;i++){const t=i/sr;if(--ct<=0){hold=R();ct=Math.round(sr/(900+2400*Math.abs(Math.sin(t*31*v))));}ph+=T*(180+1100*Math.exp(-t*6)*(1+.4*hold))/sr;d[i]=(Math.sign(Math.sin(ph))*.32+hold*.4)*Math.exp(-t*7);}}
  else if(kind==='rise')for(let i=0;i<n;i++){const k=i/n;ph+=T*(70*Math.pow(6,k))/sr;ph2+=T*(70.9*Math.pow(6,k))/sr;d[i]=(svf(R(),300+3800*k*k,.3)*.5+(ph/T%1-.5)*.3+(ph2/T%1-.5)*.3)*k*k*Math.min(1,(1-k)*40);}
  else if(kind==='heart')for(let i=0;i<n;i++){const t=i/sr;const h=(o,a)=>{const x=t-o;return x<0?0:Math.sin(T*(46*x+3.2*(1-Math.exp(-x*30))))*Math.exp(-x*15)*a;};d[i]=h(0,1)+h(.17,.7);}
  else if(kind==='sub')for(let i=0;i<n;i++){const t=i/sr;ph+=T*(31+72*Math.exp(-t*17))/sr;d[i]=Math.tanh(Math.sin(ph)*2.1)*Math.exp(-t*6.2)*Math.min(1,t*700);}
  else if(kind==='holdtone')for(let i=0;i<n;i++){const t=i/sr;let x=0;for(const[f,a]of[[73.5,.5],[110,.34],[147,.3],[220.5,.16],[293.5,.1],[440,.05]]){const p=T*f*t;x+=a*Math.sin(p+1.4*Math.sin(p*1.0)+.5*Math.sin(T*3*t));}d[i]=x*(.8+.2*Math.sin(T*12*t));}
  else if(kind==='join'||kind==='left'||kind==='hand'||kind==='msg'){const N={join:[[392,0,.5],[587.3,.11,.7],[784,.22,.9]],left:[[587.3,0,.5],[440,.12,.6]],hand:[[659.3,0,.3],[880,.07,.5]],msg:[[1046.5,0,.12],[1318.5,.05,.2]]}[kind];for(const[f,o,q]of N){const s0=Math.round(o*sr);for(let i=s0;i<n;i++){const t=(i-s0)/sr;d[i]+=(Math.sin(T*f*t)+.35*Math.sin(T*f*2*t)*Math.exp(-t*9)+.16*Math.sin(T*f*4.02*t)*Math.exp(-t*22))*.3*Math.exp(-t/q*3.2)*Math.min(1,t*260);}}}
  else if(kind==='glint'){for(const[f,a]of[[2349,.2],[3520,.17],[4699,.12],[7040,.07]]){let p=0;for(let i=0;i<n;i++){const t=i/sr;p+=T*f*(1+.012*Math.exp(-t*20))/sr;d[i]+=Math.sin(p)*a*Math.exp(-t*6.5)*Math.min(1,t*180);}}}
  let pk=0;for(let i=0;i<n;i++){const a=Math.abs(d[i]);if(a>pk)pk=a;}const g=(kind==='click'||kind==='pop'||kind==='paper'?.55:.85)/(pk||1);const fo=kind==='holdtone'?0:Math.round(sr*.012);for(let i=0;i<n;i++)d[i]*=g*(i>n-fo?(n-i)/fo:1);
  return b;
}
