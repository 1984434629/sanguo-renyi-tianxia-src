import { createTapPlatform } from "../src/tap-platform.js";
import { createCanvasDOM } from "../src/canvas-dom.js";
import { createBrowserBridge } from "../src/browser-bridge.js";

const calls = [];
function makeCtx() {
  return new Proxy({
    scale(...a){ calls.push(["scale", ...a]); },
    clearRect(){}, fillRect(){}, strokeRect(){}, drawImage(){},
    createImageData(w,h){ return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}; },
    getImageData(x,y,w,h){ return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}; },
    putImageData(){},
    createLinearGradient(){ return {addColorStop(){}}; },
    createRadialGradient(){ return {addColorStop(){}}; },
    measureText(){ return {width:10}; },
    save(){}, restore(){}, translate(){}, rotate(){}, setTransform(){},
    beginPath(){}, closePath(){}, moveTo(){}, lineTo(){}, rect(){}, arc(){},
    clip(){}, fill(){}, stroke(){}, fillText(){}, quadraticCurveTo(){},
    bezierCurveTo(){}, roundRect(){}, ellipse(){}, setLineDash(){},
    createPattern(){ return {}; },
    getTransform(){ return {a:1,b:0,c:0,d:1,e:0,f:0}; }
  }, {
    get(target,key) {
      if (key in target) return target[key];
      if (typeof key === "string" && key.startsWith("set")) return (...a)=>{};
      return target[key];
    },
    set(target,key,value){ target[key]=value; return true; }
  });
}
function makeCanvas() {
  const ctx = makeCtx();
  return {width:360,height:800,getContext(type){ if(type!=="2d") return null; return ctx; },ctx};
}
class FakeImage {
  constructor(){ this.width=128; this.height=128; this.onload=null; this.onerror=null; }
  set src(value){ this._src=value; queueMicrotask(()=>this.onload?.()); }
  get src(){ return this._src; }
}
let showListener, hideListener, touchStartListener;
let nextId=0;
const rafQueue = new Map();
const store = {};
const audioContext = {
  state:"running", currentTime:1, destination:{},
  decodeAudioData(data,ok){ const b={duration:1}; ok(b); return Promise.resolve(b); },
  createBufferSource(){ return {connect(){},start(){},stop(){},loop:false}; },
  createGain(){ return {gain:{value:1},connect(){}}; },
  createOscillator(){ return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){},disconnect(){}}; },
  resume(){return Promise.resolve();}
};
const tap = {
  getSystemInfoSync(){return {screenWidth:360,screenHeight:800,pixelRatio:2,safeArea:{left:0,top:0,right:360,bottom:800}};},
  createCanvas(){return makeCanvas();},
  createImage(){return new FakeImage();},
  onShow(fn){showListener=fn;}, onHide(fn){hideListener=fn;},
  onTouchStart(fn){touchStartListener=fn;}, onTouchMove(){}, onTouchEnd(){}, onTouchCancel(){},
  getStorageSync(k){return store[k];},
  setStorageSync(k,v){store[k]=v;},
  removeStorageSync(k){delete store[k];},
  clearStorageSync(){for(const k of Object.keys(store)) delete store[k];},
  getStorageInfoSync(){return {keys:Object.keys(store)};},
  createWebAudioContext(){return audioContext;},
  createInnerAudioContext(options){
    calls.push(["inner-audio-options", options]);
    return {
      src:"", loop:false, volume:1, currentTime:0, duration:1,
      onEnded(fn){this._ended=fn;}, onError(fn){this._error=fn;},
      onCanplay(fn){this._canplay=fn;}, onPlay(fn){this._play=fn;},
      onPause(fn){this._pause=fn;}, onTimeUpdate(fn){this._timeupdate=fn;},
      play(){this._play?.();return Promise.resolve();},
      pause(){this._pause?.();}, seek(v){this.currentTime=v;},
      destroy(){this.destroyed=true;}
    };
  },
  request(opts){ queueMicrotask(()=>opts.success({data:new ArrayBuffer(8)})); return {}; },
  vibrateShort(){}
};
globalThis.requestAnimationFrame = fn => { const id=++nextId; rafQueue.set(id,fn); return id; };
globalThis.cancelAnimationFrame = id => rafQueue.delete(id);

const screen = tap.createCanvas();
const platform = createTapPlatform(screen,tap);
if(platform.width!==360 || platform.height!==800 || platform.pixelRatio!==2) throw Error("screen sizing");
if(screen.width!==720 || screen.height!==1600) throw Error("physical canvas sizing");
platform.localStorage.setItem("rytx-v4","save-data");
if(platform.localStorage.getItem("rytx-v4")!=="save-data") throw Error("Tap storage adapter");
let touched=0; platform.onTouchStart(()=>touched++);
touchStartListener({touches:[{clientX:20,clientY:30}]});
if(touched!==1) throw Error("Tap touch adapter");
let hidden=0, visible=0;
platform.lifecycle.addHide(()=>hidden++);
platform.lifecycle.addShow(()=>visible++);
hideListener({}); showListener({});
if(hidden!==1||visible!==1) throw Error("Tap lifecycle adapter");

const dom = createCanvasDOM({ctx:screen.getContext("2d"),width:platform.width,height:platform.height,createCanvas:platform.createCanvas,resolveImage:()=>null});
const bridge = createBrowserBridge(dom,platform,{assetResolver:(p)=>p});
const restore = bridge.install(globalThis);
if(globalThis.window!==bridge.window || globalThis.document!==dom.document) throw Error("browser globals");
const audio = new globalThis.Audio("assets_png/audio/hit.wav");
await audio.play();
if(!audioContext.createBufferSource) throw Error("Tap WebAudio");
if(!calls.some(c=>c[0]==="inner-audio-options" && c[1]?.useWebAudioImplement===true)) throw Error("Tap native InnerAudioContext not used");
const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
if(!AC || !(new AC())) throw Error("Tap AudioContext bridge");
restore();
console.log("TapTap adapter smoke passed", JSON.stringify({
  screen:[platform.width,platform.height,platform.pixelRatio],
  physical:[screen.width,screen.height],
  storageKeys:platform.localStorage.length,
  touch:touched, lifecycle:[hidden,visible], audio:"Tap InnerAudioContext + WebAudioContext"
}));
