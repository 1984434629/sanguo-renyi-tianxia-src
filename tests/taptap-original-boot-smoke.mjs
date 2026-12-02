import { bootTapTapGame } from "../src/tap-bootstrap.js";

const rafQueue = new Map();
let rafId = 0;
let hideListener = null;
let showListener = null;
let touchStart = null;
let touchEnd = null;
let intervalId = 0;
let imageLoads = 0;
let audioRequests = 0;
let innerAudioContexts = 0;
const storage = {};

function makeContext(canvas) {
  const target = {
    canvas,
    scale(){}, clearRect(){}, fillRect(){}, strokeRect(){}, drawImage(){},
    createImageData(w,h){ return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}; },
    getImageData(x,y,w,h){ return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}; },
    putImageData(){},
    createLinearGradient(){ return {addColorStop(){}}; },
    createRadialGradient(){ return {addColorStop(){}}; },
    createPattern(){ return {}; },
    measureText(text){ return {width:String(text).length*7}; },
    getTransform(){ return {a:1,b:0,c:0,d:1,e:0,f:0}; },
    save(){}, restore(){}, translate(){}, rotate(){}, setTransform(){},
    resetTransform(){}, beginPath(){}, closePath(){}, moveTo(){}, lineTo(){},
    rect(){}, arc(){}, ellipse(){}, clip(){}, fill(){}, stroke(){},
    fillText(){}, strokeText(){}, quadraticCurveTo(){}, bezierCurveTo(){},
    roundRect(){}, setLineDash(){}, isPointInPath(){return false;},
    createConicGradient(){return {addColorStop(){}};}
  };
  return new Proxy(target, {
    get(obj,key) {
      if (key in obj) return obj[key];
      return (...args)=>{};
    },
    set(obj,key,value){ obj[key]=value; return true; }
  });
}
function makeCanvas() {
  const canvas = {width:360,height:800,style:{},getContext(type){
    if(type!=="2d") return null;
    this._ctx ||= makeContext(this);
    return this._ctx;
  }};
  return canvas;
}
class FakeImage {
  constructor(){this.width=256;this.height=256;this.onload=null;this.onerror=null;}
  set src(value){this._src=value;imageLoads++;queueMicrotask(()=>this.onload?.());}
  get src(){return this._src;}
}
const audioContext = {
  state:"running",currentTime:0,destination:{},
  decodeAudioData(data,ok){const b={duration:0.2};ok(b);return Promise.resolve(b);},
  createBufferSource(){return {buffer:null,loop:false,connect(){},start(){},stop(){},};},
  createGain(){return {gain:{value:1},connect(){}};},
  createOscillator(){return {type:"sine",frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){},disconnect(){}};},
  resume(){return Promise.resolve();}
};
const tap = {
  getSystemInfoSync(){return {screenWidth:360,screenHeight:800,pixelRatio:2,safeArea:{left:0,top:0,right:360,bottom:800}};},
  createCanvas(){return makeCanvas();},
  createImage(){return new FakeImage();},
  onShow(fn){showListener=fn;},onHide(fn){hideListener=fn;},
  onTouchStart(fn){touchStart=fn;},onTouchMove(){},onTouchEnd(fn){touchEnd=fn;},onTouchCancel(){},
  getStorageSync(k){return storage[k];},setStorageSync(k,v){storage[k]=v;},
  removeStorageSync(k){delete storage[k];},clearStorageSync(){for(const k of Object.keys(storage))delete storage[k];},
  getStorageInfoSync(){return {keys:Object.keys(storage)};},
  createWebAudioContext(){return audioContext;},
  createInnerAudioContext(options){
    innerAudioContexts++;
    return {
      src:"",loop:false,volume:1,currentTime:0,duration:1,
      onEnded(fn){this._ended=fn;},onError(fn){this._error=fn;},
      onCanplay(fn){this._canplay=fn;},onPlay(fn){this._play=fn;},
      onPause(fn){this._pause=fn;},onTimeUpdate(fn){this._timeupdate=fn;},
      play(){this._play?.();return Promise.resolve();},pause(){this._pause?.();},
      seek(v){this.currentTime=v;},destroy(){this.destroyed=true;}
    };
  },
  request(opts){audioRequests++;queueMicrotask(()=>opts.success({data:new ArrayBuffer(16),statusCode:200}));return {};},
  vibrateShort(){}
};
globalThis.tap=tap;
globalThis.requestAnimationFrame=fn=>{const id=++rafId;rafQueue.set(id,fn);return id;};
globalThis.cancelAnimationFrame=id=>rafQueue.delete(id);
globalThis.setInterval=()=>++intervalId;
globalThis.clearInterval=()=>{};
const app = await bootTapTapGame({tapApi:tap,enableLogin:false});
const field = app.runtime.document.getElementById("field");
if(!field) throw Error("original battle canvas #field not found");
if(!field.getContext("2d")) throw Error("original canvas context missing");
if(!app.runtime.document.getElementById("app")) throw Error("original #app missing");
if(rafQueue.size<1) throw Error("original game loop did not request animation frame");
const nodeCount = app.runtime.body.childNodes.length;
const march = app.runtime.document.getElementById("march");
const marchBefore = march?.textContent;
const marchRect = march?.getBoundingClientRect();
if (!marchRect || marchRect.width <= 0 || marchRect.height <= 0) {
  throw Error("original #march button has no hit area: " + JSON.stringify(marchRect));
}
const clickX = marchRect.x + marchRect.width / 2;
const clickY = marchRect.y + marchRect.height / 2;
touchStart({touches:[{clientX:clickX,clientY:clickY}],identifier:1});
touchEnd({changedTouches:[{clientX:clickX,clientY:clickY}],identifier:1});
const homeDialog = app.runtime.document.getElementById("homeDialog");
const marchAfter = march?.textContent;
const homeDialogHiddenAfterTap = homeDialog?.hidden;
const hud = app.runtime.document.getElementById("hud");
const hudHiddenAfterTap = hud?.hidden;
if (!homeDialog) throw Error("original home dialog disappeared after tap");
app.dispose();
console.log("TapTap original game boot smoke passed",JSON.stringify({
  field:!!field, nodeCount, queuedFrames:rafQueue.size,
  imageLoads, audioRequests, innerAudioContexts,
  marchBefore, marchAfter, marchHitArea:[marchRect.width,marchRect.height], homeDialogHiddenAfterTap, hudHiddenAfterTap,
  tapCanvasWidth:app.canvas.width,
  hasOriginalRuntime:true
}));
