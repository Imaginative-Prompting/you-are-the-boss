// AudioWorklet: the sound of a computer that hangs. While 'hold' is 1 the last few milliseconds of the whole mix repeat for ever. (s85)
class Hang extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'hold',defaultValue:0,automationRate:'k-rate'},{name:'len',defaultValue:.065,automationRate:'k-rate'}];}
  constructor(){super();this.n=Math.round(sampleRate*.5);this.r=[new Float32Array(this.n),new Float32Array(this.n)];this.w=0;this.on=false;this.p=0;this.L=0;this.s=0;}
  process(inp,out,par){
    const I=inp[0],O=out[0],hold=par.hold[0]>.5;const N=O[0].length;
    if(hold&&!this.on){this.on=true;this.L=Math.max(64,Math.min(this.n-1,Math.round(par.len[0]*sampleRate)));this.s=(this.w-this.L+this.n)%this.n;this.p=0;}
    if(!hold)this.on=false;
    for(let c=0;c<O.length;c++){const x=I[c]||I[0],o=O[c],r=this.r[c]||this.r[0];
      if(this.on){let p=this.p;for(let i=0;i<N;i++){const e=Math.min(1,Math.min(p,this.L-p)/24);o[i]=r[(this.s+p)%this.n]*e;p=(p+1)%this.L;}if(c===O.length-1)this.p=p;}
      else if(x){let w=this.w;for(let i=0;i<N;i++){o[i]=x[i];r[w]=x[i];w=(w+1)%this.n;}if(c===O.length-1)this.w=w;}
      else o.fill(0);}
    return true;}
}
registerProcessor('hang',Hang);
