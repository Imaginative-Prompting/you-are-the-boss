// look of every full-screen state of the call (S79). Dark theme, same measures as the real thing.
import {UI_FONT} from './font.js';
export const CSS = `
#callbg{position:fixed;inset:0;background:#141414;opacity:0;transition:opacity .35s;pointer-events:none}
#callbg.on{opacity:1}
#gl.docked{box-shadow:0 0 0 1px rgba(255,255,255,.08)}
body.callfull #ui>*:not(#callfull):not([data-over]){opacity:0!important;pointer-events:none!important;transition:opacity .2s}
body.callfull #cine .bar,body.callfull #cine .sub{opacity:0!important}
body.callfull,body.callfull #gl{cursor:default!important}
#callfull{position:absolute;left:0;top:0;height:1080px;transform-origin:0 0;font-family:${UI_FONT};color:#fff;pointer-events:none;z-index:60;font-size:16px;line-height:1.35;letter-spacing:0}
#callfull *{box-sizing:border-box}
#callfull .scr{position:absolute;inset:0;opacity:0;transition:opacity .32s}
#callfull .scr.on{opacity:1;pointer-events:auto}
#callfull .bar{position:absolute;left:0;right:0;top:0;height:44px;background:#1f1f1f;display:flex;align-items:center;padding:0 0 0 16px;font-size:14px;color:#d6d6d6}
#callfull .bar svg.app{width:20px;height:20px;margin-right:11px}
#callfull .bar .wb{margin-left:auto;display:flex;height:44px}
#callfull .bar .wb i{width:52px;height:44px;display:flex;align-items:center;justify-content:center}
#callfull .bar .wb svg{width:12px;height:12px;stroke:#d6d6d6;fill:none;stroke-width:1.1}
#callfull .tools{position:absolute;left:0;right:0;top:44px;height:66px;background:#1f1f1f;display:flex;align-items:center;padding:0 20px;border-bottom:1px solid #2b2b2b}
#callfull .tools .clock{display:flex;align-items:center;gap:12px;font-size:16px;font-variant-numeric:tabular-nums;color:#fff}
#callfull .tools .clock svg{width:20px;height:20px;stroke:#d6d6d6;fill:none;stroke-width:1.4}
#callfull .tools .r{margin-left:auto;display:flex;align-items:center}
#callfull .tl{width:68px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px;color:#d6d6d6;position:relative}
#callfull .tl svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
#callfull .tl.off{color:#5c5c5c}
#callfull .tl.sep{width:1px;height:32px;background:#3d3d3d;margin:0 10px}
#callfull .tl.leave svg{stroke:none;fill:#e37d80}
#callfull .tl.leave{color:#e37d80}
#callfull .tl.leave.off svg{fill:#5c5c5c}
#callfull .tl.leave.off{color:#5c5c5c}
#callfull .tl b{position:absolute;left:44px;top:6px;font-weight:400;font-size:14px}
#callfull .hole{position:absolute;border-radius:10px}
#callfull .tag{position:absolute;left:14px;bottom:14px;background:rgba(20,20,20,.72);border-radius:4px;padding:6px 11px;font-size:16px;font-weight:600;display:flex;gap:8px;align-items:center}
#callfull .tag svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round}
#callfull .tag em{font-style:normal;font-weight:400;color:#c7c7c7}
#callfull .ring{position:absolute;inset:-4px;border:4px solid #7f85f5;border-radius:14px;animation:cfring 1.5s infinite alternate ease-in-out}
@keyframes cfring{from{border-color:#7f85f5}to{border-color:#9ea2ff55}}
#callfull h1{font-size:46px;line-height:1.14;font-weight:600;margin:0;letter-spacing:-.01em}
#callfull h2{font-size:20px;font-weight:600;margin:0}
#callfull p{margin:0}
#callfull .sub{color:#c8c8c8;font-size:18px;margin-top:14px;line-height:1.45}
#callfull .sub b{color:#fff;font-weight:600}
#callfull .btns{display:flex;gap:12px;margin-top:28px;flex-wrap:wrap}
#callfull .over{color:#c4c4c4;font-size:16px;margin-top:12px}
#callfull .b{appearance:none;border:1px solid #666;background:#292929;color:#fff;font:600 16px/1 ${UI_FONT};height:44px;padding:0 20px;border-radius:5px;display:inline-flex;align-items:center;gap:10px;cursor:pointer;pointer-events:auto;transition:background .12s,transform .12s,box-shadow .12s;white-space:nowrap}
#callfull .b.pri{background:#5b5fc7;border-color:#5b5fc7;min-width:168px;justify-content:center}
#callfull .b.red{background:#c4314b;border-color:#c4314b}
#callfull .b:hover{background:#3d3d3d}
#callfull .b.pri:hover{background:#6a6fdc}
#callfull .b.red:hover{background:#d64560}
#callfull .b.f,#callfull [data-b].f{box-shadow:0 0 0 2px #141414,0 0 0 4px #fff;outline:none}
#callfull .b:active,#callfull .b.press{transform:scale(.965)}
#callfull .b kbd{font:600 12px/1 ${UI_FONT};border:1px solid rgba(255,255,255,.42);border-radius:4px;padding:4px 6px 4px;color:rgba(255,255,255,.88);min-width:22px;text-align:center}
#callfull .card{background:#1f1f1f;border:1px solid #2e2e2e;border-radius:8px}
#callfull .b.lnk{border-color:transparent;background:none;color:#9ea2ff;font-weight:400;padding:0 8px;margin:14px 0 0 -8px;height:38px}
#callfull .b.lnk:hover{background:#292929}
#callfull .b.lnk svg{width:20px;height:20px;fill:none;stroke:#9ea2ff;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
#callfull .coach{margin-top:28px;padding:18px 20px 6px}
#callfull .coach .hd{display:flex;align-items:center;gap:10px;font-weight:600;font-size:16px}
#callfull .coach .hd span{margin-left:auto;font-weight:400;font-size:13px;color:#8f8f8f}
#callfull .coach .hd svg,#callfull .ins svg{width:20px;height:20px;fill:none;stroke:#9ea2ff;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}
#callfull .ins{display:flex;gap:14px;padding:15px 0;border-top:1px solid #2e2e2e;margin-top:14px}
#callfull .ins+.ins{margin-top:0}
#callfull .ins b{font-weight:600;font-size:18px;display:block;line-height:1.35}
#callfull .ins p{color:#d0d0d0;font-size:16.5px;margin-top:3px;line-height:1.42}
#callfull .people{position:absolute;left:72px;right:72px;bottom:48px;height:142px;padding:16px 22px}
#callfull .people .hd{display:flex;align-items:baseline;gap:14px;font-weight:600;font-size:16px}
#callfull .people .hd span{font-weight:400;color:#adadad;font-size:15px}
#callfull .ppl{display:flex;margin-top:15px;gap:10px;justify-content:space-between}
#callfull .pp{flex:1;min-width:0;display:flex;align-items:center;gap:10px;position:relative}
#callfull .av{width:52px;height:52px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:18px;color:#fff;position:relative;background:#444;overflow:hidden}
#callfull .av canvas,#callfull .av img{position:absolute;inset:0;width:100%;height:100%}
#callfull .pp .av{overflow:visible}
#callfull .pp .av canvas{border-radius:50%}
#callfull .pp .av i{position:absolute;right:-3px;bottom:-3px;width:19px;height:19px;border-radius:50%;background:#1f1f1f;display:flex;align-items:center;justify-content:center;z-index:2}
#callfull .pp .av i svg{width:15px;height:15px}
#callfull .pp div.nm{min-width:0;font-size:14px;line-height:1.3}
#callfull .pp div.nm b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#callfull .pp div.nm span{color:#8f8f8f;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}
#callfull .pp.gone .av{filter:grayscale(1) brightness(.72)}
#callfull .pp.gone .nm b{color:#8f8f8f;text-decoration:line-through;text-decoration-color:#666}
#callfull .pp.won .av{box-shadow:0 0 0 3px #1f1f1f,0 0 0 6px #7f85f5}
#callfull .pp.not .av{background:#292929;color:#5c5c5c;border:1px dashed #4a4a4a}
#callfull .pp.not .nm b{color:#707070}
#callfull .pp.best:after{content:'your best';position:absolute;left:0;top:-15px;font-size:11px;color:#9ea2ff}

/* pop-ups over the fight */
#callfull .pops{z-index:5;position:absolute;right:26px;top:26px;width:392px;display:flex;flex-direction:column;gap:12px;align-items:stretch;transition:top .35s}
body.cine #callfull .pops{top:calc(11.6% + 15px)}body.cine #callfull .pops[data-who=marketing]{top:calc(11.6% + 64px)}
#callfull .pop{background:rgba(36,36,36,.97);border:1px solid #3d3d3d;border-radius:8px;box-shadow:0 14px 40px rgba(0,0,0,.55);padding:14px 16px;transform:translateX(430px);opacity:0;transition:transform .38s cubic-bezier(.16,1,.3,1),opacity .25s,margin .3s;font-size:15px}
#callfull .pop.on{transform:none;opacity:1}
#callfull .pop.out{transform:translateX(430px);opacity:0;transition:transform .28s cubic-bezier(.7,0,.84,0),opacity .28s}
#callfull .pop .row{display:flex;gap:13px;align-items:center}
#callfull .pop .av{width:44px;height:44px;font-size:16px}
#callfull .pop b{font-weight:600}
#callfull .pop small{display:block;color:#adadad;font-size:13px;margin-top:2px}
#callfull .pop .btns{margin-top:13px;gap:8px;justify-content:flex-end}
#callfull .pop .b{height:34px;font-size:14px;padding:0 14px;min-width:88px;justify-content:center}
#callfull .pop.slim{padding:11px 16px;color:#d6d6d6}

/* recap */
#callfull .recap{position:absolute;left:0;right:0;top:44px;bottom:0;background:#141414;padding:34px 72px 0}
#callfull .recap .top{display:flex;align-items:flex-end;gap:26px}
#callfull .recap .top .btns{margin:0 0 4px auto}
#callfull .recap .meta{color:#adadad;font-size:16px;margin-top:8px}
#callfull .tabs{display:flex;gap:30px;border-bottom:1px solid #2e2e2e;margin-top:22px;font-size:16px;color:#adadad}
#callfull .tabs i{font-style:normal;padding:0 2px 12px;cursor:pointer;pointer-events:auto}
#callfull .tabs i.on{color:#fff;font-weight:600;border-bottom:3px solid #7f85f5}
#callfull .cols{display:grid;grid-template-columns:1.32fr 1fr;gap:24px;margin-top:24px}
#callfull .col{display:flex;flex-direction:column;gap:20px;min-width:0}
#callfull .cc{padding:20px 24px}
#callfull table{width:100%;border-collapse:collapse;font-size:15px;margin-top:12px}
#callfull th{font-weight:400;color:#8f8f8f;text-align:left;font-size:13px;padding:6px 8px 6px 0}
#callfull td{padding:7px 8px 7px 0;border-top:1px solid #292929;white-space:nowrap}
#callfull td .av{width:34px;height:34px;font-size:13px}
#callfull td.n{display:flex;gap:12px;align-items:center;font-weight:600}
#callfull td.n span{font-weight:400;color:#8f8f8f}
#callfull tr.gone td{color:#8f8f8f}
#callfull tr.won td{color:#fff}
#callfull tr.won td:last-child{color:#9ea2ff}
#callfull .nums{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 18px;margin-top:14px}
#callfull .nums div b{display:block;font-size:30px;font-weight:600;line-height:1.1;font-variant-numeric:tabular-nums}
#callfull .nums div span{color:#adadad;font-size:14px}
#callfull .word{display:grid;grid-template-columns:190px 1fr 120px;gap:14px;align-items:center;font-size:15px;margin-top:9px}
#callfull .word .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#callfull .word .g{height:10px;border-radius:5px;background:#2b2b2b;overflow:hidden;position:relative}
#callfull .word .g i{position:absolute;left:0;top:0;bottom:0;background:#4f52b2;border-radius:5px}
#callfull .word .g u{position:absolute;left:0;top:0;bottom:0;background:#9ea2ff;border-radius:5px}
#callfull .word .v{color:#adadad;font-size:14px;text-align:right}
#callfull .task{display:flex;gap:13px;padding:11px 0;border-top:1px solid #292929;font-size:16px;line-height:1.4}
#callfull .task:first-of-type{margin-top:12px}
#callfull .task i{flex:none;width:18px;height:18px;border:1.5px solid #8f8f8f;border-radius:3px;margin-top:2px}
#callfull .task b{font-weight:600}
#callfull .task span{color:#cacaca;display:block;font-size:16px}
#callfull .rate{display:flex;align-items:center;gap:22px}
#callfull .stars{display:flex;gap:8px;margin-left:auto}
#callfull .stars svg{width:36px;height:36px;stroke:#adadad;fill:none;stroke-width:1.1;cursor:pointer;pointer-events:auto;transition:transform .12s;border-radius:6px}
#callfull .stars svg.y{fill:#eaa300;stroke:#eaa300}
#callfull .stars svg:hover{transform:scale(1.12)}

/* win: the room full of people who left */
#callfull .stage{position:absolute;left:0;right:0;top:110px;bottom:0}
#callfull .gt{position:absolute;border-radius:8px;background:#1f1f1f;overflow:hidden;display:flex;align-items:center;justify-content:center;transition:left .7s cubic-bezier(.2,.8,.2,1),top .7s cubic-bezier(.2,.8,.2,1),width .7s cubic-bezier(.2,.8,.2,1),height .7s cubic-bezier(.2,.8,.2,1),opacity .4s,transform .4s}
#callfull .gt.me{background:none;overflow:visible}
#callfull .gt.bye{opacity:0;transform:scale(.86)}
#callfull .gt .av{width:96px;height:96px;font-size:34px}
#callfull .gt .av{filter:grayscale(.75) brightness(.62)}
#callfull .gt .tag{font-size:14px;left:10px;bottom:10px;font-weight:400}
#callfull .only{position:absolute;left:0;right:0;text-align:center;font-size:34px;font-weight:600;opacity:0;transition:opacity 1.6s;text-shadow:0 2px 18px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.8);pointer-events:none}
#callfull .only.on{opacity:1}
#callfull .only small{display:block;font-size:18px;font-weight:400;color:#c7c7c7;margin-top:8px;opacity:0;transition:opacity 1.2s}
#callfull .only small.on{opacity:1}
#callfull .dlg{position:absolute;left:50%;top:50%;width:560px;margin-left:-280px;margin-top:-130px;background:#292929;border:1px solid #3d3d3d;border-radius:10px;box-shadow:0 30px 90px rgba(0,0,0,.7);padding:26px 28px;opacity:0;transform:translateY(16px) scale(.98);transition:opacity .28s,transform .28s;pointer-events:none}
#callfull .scr[data-name=alone] .dlg{left:min(calc(50% + 180px),calc(100% - 600px));margin-left:0}   /* he sits in the middle of the picture: the box beside him, never on him */
#callfull .dlg.on{opacity:1;transform:none;pointer-events:auto}
#callfull .dlg p{color:#c7c7c7;font-size:17px;margin-top:10px;line-height:1.5}
#callfull .dlg .btns{justify-content:flex-end;margin-top:24px}

/* before you join */
#callfull .pj{position:absolute;inset:44px 0 0;display:flex;flex-direction:column;align-items:center}
#callfull .pj h2{font-size:32px;margin-top:74px}
#callfull .pj .o{display:flex;gap:28px;margin-top:40px}
#callfull .pj .prev{width:1120px;position:relative}
#callfull .pj .hole{position:absolute;left:0;top:0;width:100%}
#callfull .pj .side{width:400px;padding:8px 0}
#callfull .pj .opt{display:flex;gap:14px;align-items:center;padding:19px 20px;font-size:17px;border-bottom:1px solid #2e2e2e}
#callfull .pj .opt:last-child{border:0}
#callfull .pj .opt svg{width:24px;height:24px;fill:none;stroke:#d6d6d6;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}
#callfull .pj .opt small{display:block;color:#8f8f8f;font-size:14px}
#callfull .pj .opt u{margin-left:auto;width:20px;height:20px;border-radius:50%;border:1.5px solid #8f8f8f;flex:none}
#callfull .pj .opt.sel u{border:6px solid #7f85f5}
#callfull .pj .ctr{display:flex;gap:26px;align-items:center;justify-content:center;position:absolute;left:0;right:0;bottom:0;height:70px;background:linear-gradient(transparent,rgba(0,0,0,.82));border-radius:0 0 10px 10px;font-size:15px}
#callfull .pj .ctr svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;vertical-align:-6px;margin-right:9px}
#callfull .tog{display:inline-block;width:40px;height:20px;border-radius:10px;background:#7f85f5;position:relative;vertical-align:-5px;margin-left:9px}
#callfull .tog:after{content:'';position:absolute;right:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#1f1f1f}
#callfull .tog.off{background:none;border:1px solid #8f8f8f}
#callfull .tog.off:after{right:auto;left:3px;top:2px;background:#adadad}
#callfull .cur{position:absolute;width:26px;height:30px;left:0;top:0;z-index:9;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6));transition:transform .75s cubic-bezier(.45,.05,.2,1)}
`;
