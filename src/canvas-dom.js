import { createCSSMotion } from "./css-motion.js";
import { createCSSCascade, matchesSelector } from "./css-cascade.js";
/**
 * Minimal Canvas-backed DOM compatibility layer for the V12.8.0 migration.
 *
 * Supported: createElement, append/appendChild, remove/removeChild,
 * textContent, innerHTML (basic HTML subset), className/classList, dataset,
 * style, hidden, attributes, querySelector/querySelectorAll for simple
 * selectors, add/removeEventListener, click dispatch, basic flex/absolute
 * layout, text/background/image rendering and touch hit testing.
 *
 * Not a full browser DOM or CSS engine. Unsupported CSS and layout semantics
 * must be added against original screen-by-screen reference tests.
 */
const VOID = new Set(["img","input","br","hr"]);
const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const mutationObservers=new Set();
function notifyMutation(target,record){
  for(const observer of mutationObservers){
    if(!observer.target||!(observer.target===target||(observer.options?.subtree&&isDescendant(target,observer.target))))continue;
    if(record.type==="attributes"&&!observer.options?.attributes)continue;
    if(record.type==="childList"&&!observer.options?.childList)continue;
    if(record.type==="attributes"&&observer.options.attributeFilter&&!observer.options.attributeFilter.includes(record.attributeName))continue;
    observer.records.push(record);
    const batch=observer.records.splice(0);
    observer.callback(batch,observer);
  }
}
function isDescendant(node,ancestor){for(let n=node;n;n=n.parentNode)if(n===ancestor)return true;return false;}
export class MiniMutationObserver{
  constructor(callback){this.callback=callback;this.target=null;this.options=null;this.records=[];}
  observe(target,options={}){this.target=target;this.options={...options};mutationObservers.add(this);}
  disconnect(){mutationObservers.delete(this);this.target=null;this.records=[];}
  takeRecords(){const records=this.records.slice();this.records=[];return records;}
}
function parseStyle(text, target) {
  for (const part of String(text || "").split(";")) {
    const i=part.indexOf(":"); if(i<0) continue;
    const k=part.slice(0,i).trim().replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
    const v=part.slice(i+1).trim(); if(k) target[k]=v;
  }
}
function selectorMatch(node, selector) {
  selector=selector.trim();
  if(!selector || node.nodeType!==1) return false;
  const attr=[...selector.matchAll(/\[([\w-]+)(?:=["']?([^\]"']+)["']?)?\]/g)];
  selector=selector.replace(/\[[^\]]+\]/g,"");
  const id=selector.match(/#([\w-]+)/); if(id && node.id!==id[1]) return false;
  const classes=[...selector.matchAll(/\.([\w-]+)/g)].map(x=>x[1]);
  if(classes.some(c=>!node.classList.contains(c))) return false;
  const tag=selector.match(/^[a-z][\w-]*/i);
  if(tag && node.tagName.toLowerCase()!==tag[0].toLowerCase()) return false;
  for(const [,key,value] of attr){
    const actual=node.getAttribute(key);
    if(actual===null || (value!==undefined && actual!==value)) return false;
  }
  return !!(tag||id||classes.length||attr.length);
}
function walk(root, fn) { for(const child of root.childNodes){if(child.nodeType===1) fn(child);walk(child,fn);} }
class MiniEvent {
  constructor(type, init={}) {
    this.type=type; Object.assign(this,init);
    this.target=null; this.currentTarget=null; this.defaultPrevented=false;
    this.bubbles=init.bubbles!==false; this.cancelBubble=false;
    this.eventPhase=0; this._immediateStopped=false; this._passive=false;
    this.timeStamp=Number(init.timeStamp)||0;
  }
  preventDefault(){if(!this._passive)this.defaultPrevented=true;}
  stopPropagation(){this.cancelBubble=true;}
  stopImmediatePropagation(){this._immediateStopped=true;this.cancelBubble=true;}
}
class MiniNode {
  constructor(tagName="div", nodeType=1, text="") {
    this.nodeType=nodeType; this.tagName=tagName.toUpperCase(); this.parentNode=null;
    this.childNodes=[]; this.attributes={}; this.dataset={}; this._text=text;
    this._className=""; this._style={}; this._listeners={}; this._hidden=false;
    this._rect={x:0,y:0,width:0,height:0}; this._computed={}; this._canvas=null;
    this.onpointerdown=null; this.onpointermove=null; this.onpointerup=null; this.onpointercancel=null;
    this.scrollTop=0; this.scrollLeft=0; this.scrollHeight=0; this.scrollWidth=0;
    this._capturedPointerIds=new Set();
    const self=this;
    this.classList={
      add(...cs){const s=new Set(self.className.split(/\s+/).filter(Boolean));cs.forEach(c=>s.add(c));self.className=[...s].join(" ");},
      remove(...cs){const s=new Set(self.className.split(/\s+/).filter(Boolean));cs.forEach(c=>s.delete(c));self.className=[...s].join(" ");},
      contains(c){return self.className.split(/\s+/).includes(c);},
      toggle(c,force){const has=this.contains(c), add=force===undefined?!has:!!force;if(add)this.add(c);else this.remove(c);return add;}
    };
    this.style=new Proxy(this._style,{set:(o,k,v)=>{if(k==="cssText"){for(const key of Object.keys(o))delete o[key];parseStyle(v,o);}else{o[k]=String(v);}return true;},get:(o,k)=>k==="setProperty"?(a,b)=>{o[a.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(b);}:k==="getPropertyValue"?(a)=>o[a.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]||"":o[k]});
  }
  get isConnected(){let n=this;while(n.parentNode)n=n.parentNode;return n.tagName==="BODY"||n.tagName==="HTML";}
  get offsetWidth(){return this._rect.width||0;} get offsetHeight(){return this._rect.height||0;}
  get className(){return this._className;} set className(v){this._className=String(v||"");}
  get width(){const value=Number(this.getAttribute("width"));return Number.isFinite(value)&&this.hasAttribute("width")?value:(this._canvas?.width??300);}
  set width(value){const n=Math.max(0,Number(value)||0);this.attributes.width=String(n);if(this._canvas)this._canvas.width=n;}
  get height(){const value=Number(this.getAttribute("height"));return Number.isFinite(value)&&this.hasAttribute("height")?value:(this._canvas?.height??150);}
  set height(value){const n=Math.max(0,Number(value)||0);this.attributes.height=String(n);if(this._canvas)this._canvas.height=n;}
  getContext(type){
    if(this.tagName!=="CANVAS")return null;
    if(!this._canvas){
      this._canvas=this._canvasFactory?.();
      if(this._canvas){
        if(this.hasAttribute("width"))this._canvas.width=this.width;
        if(this.hasAttribute("height"))this._canvas.height=this.height;
      }
    }
    return this._canvas?.getContext?.(type)||null;
  }
  set _canvasFactory(fn){this.__canvasFactory=fn;} get _canvasFactory(){return this.__canvasFactory;}
  get closestSelectorRoot(){return this.parentNode;}
  closest(selector){let n=this;while(n){if(selectorMatch(n,selector))return n;n=n.parentNode;}return null;}
  get id(){return this.getAttribute("id")||"";} set id(v){this.setAttribute("id",v);}
  get hidden(){return this._hidden;} set hidden(v){const next=!!v,old=this._hidden;this._hidden=next;if(old!==next)notifyMutation(this,{type:"attributes",target:this,attributeName:"hidden",oldValue:old?"":null});}
  get children(){return this.childNodes.filter(n=>n.nodeType===1);}
  get firstChild(){return this.childNodes[0]||null;}
  get textContent(){return this.nodeType===3?this._text:this.childNodes.map(n=>n.textContent).join("");}
  set textContent(v){this.childNodes=[];this._text=String(v??"");if(this.nodeType===1&&this._text)this.appendChild(new MiniNode("#text",3,this._text));}
  get innerHTML(){return this.childNodes.map(n=>n.outerHTML||esc(n._text)).join("");}
  set innerHTML(markup){this.childNodes=[];parseHTML(String(markup??""),this);}
  get outerHTML(){if(this.nodeType===3)return esc(this._text);const attrs=Object.entries(this.attributes).map(([k,v])=>` ${k}="${esc(v)}"`).join("");return `<${this.tagName.toLowerCase()}${attrs}>${this.innerHTML}</${this.tagName.toLowerCase()}>`;}
  setAttribute(k,v){const oldValue=this.getAttribute(k);this.attributes[k]=String(v);if(this.tagName==="CANVAS"&&k==="width"&&this._canvas)this._canvas.width=Math.max(0,Number(v)||0);if(this.tagName==="CANVAS"&&k==="height"&&this._canvas)this._canvas.height=Math.max(0,Number(v)||0);if(k==="class")this.className=v;if(k==="hidden")this.hidden=true;if(k.startsWith("data-"))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);if(k!=="hidden"&&oldValue!==String(v))notifyMutation(this,{type:"attributes",target:this,attributeName:k,oldValue});}
  getAttribute(k){return Object.prototype.hasOwnProperty.call(this.attributes,k)?this.attributes[k]:null;}
  hasAttribute(k){return Object.prototype.hasOwnProperty.call(this.attributes,k);}
  removeAttribute(k){const oldValue=this.getAttribute(k);delete this.attributes[k];if(k==="hidden")this.hidden=false;if(k!=="hidden"&&oldValue!==null)notifyMutation(this,{type:"attributes",target:this,attributeName:k,oldValue});}
  appendChild(node){if(node.parentNode)node.parentNode.removeChild(node);node.parentNode=this;const doc=this.ownerDocument;if(doc)assignOwnerDocument(node,doc);this.childNodes.push(node);notifyMutation(this,{type:"childList",target:this,addedNodes:[node],removedNodes:[]});return node;}
  append(...nodes){for(const n of nodes)this.appendChild(typeof n==="string"?new MiniNode("#text",3,n):n);}
  removeChild(node){const i=this.childNodes.indexOf(node);if(i>=0){this.childNodes.splice(i,1);node.parentNode=null;notifyMutation(this,{type:"childList",target:this,addedNodes:[],removedNodes:[node]});}return node;}
  remove(){this.parentNode?.removeChild(this);}
  replaceChildren(...nodes){this.childNodes=[];this.append(...nodes);}
  addEventListener(type,fn,options={}){
    if(!fn)return;
    const opts=typeof options==="boolean"?{capture:options}:options||{};
    const list=this._listeners[type]??=[];
    if(list.some(x=>x.fn===fn&&x.capture===!!opts.capture))return;
    const entry={fn,capture:!!opts.capture,once:!!opts.once,passive:!!opts.passive,signal:opts.signal||null};
    if(entry.signal?.aborted)return;
    if(entry.signal?.addEventListener)entry.signal.addEventListener("abort",()=>this.removeEventListener(type,fn,{capture:entry.capture}),{once:true});
    list.push(entry);
  }
  removeEventListener(type,fn,options={}){
    const capture=typeof options==="boolean"?options:!!options?.capture;
    this._listeners[type]=(this._listeners[type]||[]).filter(x=>x.fn!==fn||x.capture!==capture);
  }
  dispatchEvent(event){
    event=event instanceof MiniEvent?event:new MiniEvent(event.type||event,event);
    if(!event.target)event.target=this;
    const path=[];for(let n=this;n;n=n.parentNode)path.push(n);
    const invoke=(node,capture,phase)=>{
      event.currentTarget=node;event.eventPhase=phase;event._immediateStopped=false;
      const list=[...(node._listeners[event.type]||[])];
      for(const entry of list){
        if(entry.capture!==capture||entry.signal?.aborted)continue;
        event._passive=entry.passive;
        if(typeof entry.fn==="function")entry.fn.call(node,event);
        else entry.fn?.handleEvent?.(event);
        event._passive=false;
        if(entry.once)node.removeEventListener(event.type,entry.fn,{capture:entry.capture});
        if(event._immediateStopped)break;
      }
      if(!capture&&typeof node["on"+event.type]==="function"&&!event._immediateStopped)node["on"+event.type].call(node,event);
    };
    for(let i=path.length-1;i>0&&!event.cancelBubble;i--)invoke(path[i],true,1);
    if(!event.cancelBubble){invoke(this,true,2);if(!event._immediateStopped)invoke(this,false,2);}
    if(event.bubbles&&!event.cancelBubble)for(let i=1;i<path.length&&!event.cancelBubble;i++)invoke(path[i],false,3);
    event.currentTarget=null;event.eventPhase=0;event._passive=false;
    return !event.defaultPrevented;
  }
  click(){this.dispatchEvent(new MiniEvent("click"));}
  querySelectorAll(selector){const sels=String(selector).split(",").map(x=>x.trim());const out=[];walk(this,n=>{if(sels.some(sel=>matchesSelector(n,sel)))out.push(n);});return out;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  get clientWidth(){return this._rect.width||0;} get clientHeight(){return this._rect.height||0;}
  get scrollWidthValue(){return this.scrollWidth;} get scrollHeightValue(){return this.scrollHeight;}
  setPointerCapture(pointerId){this._capturedPointerIds.add(pointerId);}
  releasePointerCapture(pointerId){this._capturedPointerIds.delete(pointerId);}
  hasPointerCapture(pointerId){return this._capturedPointerIds.has(pointerId);}
  getBoundingClientRect(){const r=this._rect;return {left:r.x,top:r.y,right:r.x+r.width,bottom:r.y+r.height,width:r.width,height:r.height,x:r.x,y:r.y};}
  scrollIntoView(){this._scrollRequested=true;}
  focus(){this.ownerDocument&&(this.ownerDocument.activeElement=this);this.dispatchEvent(new MiniEvent("focus",{bubbles:false}));}
  showModal(){this.setAttribute("open","");this.hidden=false;this.dispatchEvent(new MiniEvent("toggle",{bubbles:false}));}
  show(){this.setAttribute("open","");this.hidden=false;this.dispatchEvent(new MiniEvent("toggle",{bubbles:false}));}
  close(returnValue=""){this.returnValue=String(returnValue);this.removeAttribute("open");this.dispatchEvent(new MiniEvent("close",{bubbles:false}));}
}
function assignOwnerDocument(node,doc){node.ownerDocument=doc;for(const child of node.childNodes||[])assignOwnerDocument(child,doc);}
function parseHTML(html,parent){
  const token=/<\/?([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g; const stack=[parent];let m;
  while((m=token.exec(html))){
    if(m[3]){const text=m[3].replace(/&nbsp;/g," ");if(text)stack[stack.length-1].appendChild(new MiniNode("#text",3,text));continue;}
    const closing=html[m.index+1]==="/",tag=m[1].toLowerCase();
    if(closing){for(let i=stack.length-1;i>0;i--){if(stack[i].tagName.toLowerCase()===tag){stack.length=i;break;}}continue;}
    const el=new MiniNode(tag);
    const attrs=m[2]||"";const ar=/([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;let a;
    while((a=ar.exec(attrs))){const key=a[1],val=a[2]??a[3]??a[4]??"";el.setAttribute(key,val);if(key==="style")parseStyle(val,el.style);}
    stack[stack.length-1].appendChild(el);
    if(!VOID.has(tag)&&!m[2].trimEnd().endsWith("/"))stack.push(el);
  }
}
let VIEWPORT={width:0,height:0};
function lengthAtom(token,base){
  const s=String(token).trim(),n=parseFloat(s);
  if(!Number.isFinite(n))return null;
  if(s.endsWith("%"))return base*n/100;
  if(s.endsWith("dvh")||s.endsWith("vh"))return VIEWPORT.height*n/100;
  if(s.endsWith("vw"))return VIEWPORT.width*n/100;
  if(s.endsWith("rem")||s.endsWith("em"))return n*16;
  return n;
}
function evalCalcExpression(expression,base){
  // Small arithmetic parser for CSS length expressions; no eval/Function.
  const tokens=String(expression).replace(/\s+/g,"").match(/(?:\d*\.?\d+(?:dvh|vh|vw|px|rem|em|%)?)|[()+\-*/]/g);
  if(!tokens||tokens.join("")!==String(expression).replace(/\s+/g,""))return null;
  let i=0;
  function primary(){
    if(tokens[i]==="+"){i++;return primary();}
    if(tokens[i]==="-"){i++;const v=primary();return v===null?null:-v;}
    if(tokens[i]==="("){i++;const v=expr();if(tokens[i]!==")")return null;i++;return v;}
    return lengthAtom(tokens[i++],base);
  }
  function term(){
    let v=primary();if(v===null)return null;
    while(tokens[i]==="*"||tokens[i]==="/"){
      const op=tokens[i++],r=primary();if(r===null)return null;
      if(op==="/"&&r===0)return null;v=op==="*"?v*r:v/r;
    }return v;
  }
  function expr(){
    let v=term();if(v===null)return null;
    while(tokens[i]==="+"||tokens[i]==="-"){
      const op=tokens[i++],r=term();if(r===null)return null;v=op==="+"?v+r:v-r;
    }return v;
  }
  const value=expr();return i===tokens.length&&Number.isFinite(value)?value:null;
}
function splitCssFunctionArgs(value){
  const out=[];let token="",depth=0;
  for(const ch of String(value)){
    if(ch==="(")depth++;
    else if(ch===")")depth--;
    if(ch===","&&depth===0){out.push(token.trim());token="";}
    else token+=ch;
  }
  if(token.trim())out.push(token.trim());
  return out;
}
function parseLength(v,base=0){
  if(v==null||v==="")return null;
  const s=String(v).trim();
  if(/^calc\(/i.test(s)&&s.endsWith(")"))return evalCalcExpression(s.slice(5,-1),base);
  const fn=s.match(/^(min|max|clamp)\((.*)\)$/i);
  if(fn){
    const values=splitCssFunctionArgs(fn[2]).map(part=>parseLength(part,base));
    if(values.some(value=>value===null||!Number.isFinite(value)))return null;
    const kind=fn[1].toLowerCase();
    if(kind==="min")return Math.min(...values);
    if(kind==="max")return Math.max(...values);
    if(values.length===3)return Math.max(values[0],Math.min(values[1],values[2]));
    return null;
  }
  return lengthAtom(s,base);
}

function expandGridTracks(value,available,gap){
  if(!value||value==="none")return [];
  const tokens=[];let text=String(value).trim();
  text=text.replace(/repeat\(\s*(\d+)\s*,\s*([^()]+)\)/g,(_,n,track)=>Array(Number(n)).fill(track.trim()).join(" "));
  // Keep minmax() as one track token.
  const re=/minmax\([^)]*\)|[^\s]+/g;let m;
  while((m=re.exec(text)))tokens.push(m[0]);
  const fixed=[],fr=[];
  let totalFixed=0,totalFr=0;
  for(const token of tokens){
    const minmax=token.match(/^minmax\(\s*([^,]+),\s*([^)]+)\)$/);
    let base=minmax?minmax[1].trim():token;
    if(base.endsWith("fr")){const n=parseFloat(base)||1;fixed.push({fr:n,size:0});totalFr+=n;}
    else {const n=parseLength(base,available-gap*Math.max(0,tokens.length-1));const size=Math.max(0,n??0);fixed.push({fr:0,size});totalFixed+=size;}
  }
  const free=Math.max(0,available-gap*Math.max(0,tokens.length-1)-totalFixed);
  return fixed.map(x=>x.fr?free*x.fr/Math.max(0.0001,totalFr):x.size);
}
function parseGridLine(value){
  const m=String(value||"").match(/(?:span\s+)?(\d+)/);
  return m?Math.max(1,Number(m[1])):1;
}


function parseAngle(value){
  const s=String(value||"0").trim(),n=parseFloat(s)||0;
  return s.endsWith("turn")?n*Math.PI*2:s.endsWith("rad")?n:s.endsWith("grad")?n*Math.PI/200:n*Math.PI/180;
}
function applyNodeTransform(ctx,st,r){
  const text=String(st.transform||"none").replace(/\s*!important\s*$/i,"").trim();
  if(!text||text==="none"||/var\(|calc\(/.test(text))return false;
  const origin=String(st["transform-origin"]||"50% 50%").split(/\s+/);
  const ox=(origin[0]==="left"?0:origin[0]==="right"?r.width:parseLength(origin[0],r.width)??r.width/2)+r.x;
  const oy=(origin[1]==="top"?0:origin[1]==="bottom"?r.height:parseLength(origin[1],r.height)??r.height/2)+r.y;
  ctx.save();ctx.translate(ox,oy);
  const re=/([a-zA-Z0-9]+)\(([^()]*)\)/g;let m;
  while((m=re.exec(text))){
    const name=m[1].toLowerCase(),args=m[2].split(",").map(v=>v.trim());
    if(name==="translate"||name==="translate3d"){
      ctx.translate(parseLength(args[0],r.width)||0,parseLength(args[1]||"0",r.height)||0);
    }else if(name==="translatex")ctx.translate(parseLength(args[0],r.width)||0,0);
    else if(name==="translatey")ctx.translate(0,parseLength(args[0],r.height)||0);
    else if(name==="scale"||name==="scale3d"){
      const sx=parseFloat(args[0])||1,sy=args[1]===undefined?sx:(parseFloat(args[1])||1);ctx.scale(sx,sy);
    }else if(name==="scalex")ctx.scale(parseFloat(args[0])||1,1);
    else if(name==="scaley")ctx.scale(1,parseFloat(args[0])||1);
    else if(name==="rotate"||name==="rotatez")ctx.rotate(parseAngle(args[0]));
    else if(name==="rotatey"){
      const angle=parseAngle(args[0]);ctx.scale(Math.cos(angle),1);
    }else if(name==="rotatex"){
      const angle=parseAngle(args[0]);ctx.scale(1,Math.cos(angle));
    }
  }
  ctx.translate(-ox,-oy);
  return true;
}

function parseCssColorStop(text){
  const m=String(text).trim().match(/^(.*?)(?:\s+(-?\d+(?:\.\d+)?%?))?$/);
  if(!m)return null;
  const position=m[2]===undefined?null:(m[2].endsWith("%")?parseFloat(m[2])/100:Number(m[2]));
  return {color:m[1].trim(),position};
}
function extractCssFunction(text,name){
  const marker=name.toLowerCase()+"(";
  const start=String(text).toLowerCase().indexOf(marker);
  if(start<0)return null;
  let depth=1,quote=null;
  for(let i=start+marker.length;i<text.length;i++){
    const ch=text[i];
    if(quote){if(ch===quote&&text[i-1]!=="\\")quote=null;continue;}
    if(ch==="'"||ch==='"'){quote=ch;continue;}
    if(ch==="(")depth++;
    else if(ch===")"&&--depth===0)return text.slice(start+marker.length,i);
  }
  return null;
}
function splitGradientParts(value){
  const out=[];let token="",depth=0,quote=null;
  for(const ch of String(value)){
    if(quote){token+=ch;if(ch===quote)quote=null;continue;}
    if(ch==="'"||ch==='"'){quote=ch;token+=ch;continue;}
    if(ch==="(")depth++;else if(ch===")")depth--;
    if(ch===","&&depth===0){out.push(token.trim());token="";}else token+=ch;
  }
  if(token.trim())out.push(token.trim());
  return out;
}
function applyBackground(ctx,value,rect){
  const text=String(value||"").trim();
  const radial=extractCssFunction(text,"radial-gradient");
  if(radial){
    const parts=splitGradientParts(radial);
    const geometry=parts.shift()||"";
    const at=geometry.match(/\bat\s+([^\s]+)(?:\s+([^\s]+))?/i);
    const cx=rect.x+(at?(parseLength(at[1],rect.width)??rect.width/2):rect.width/2);
    const cy=rect.y+(at?(parseLength(at[2]||"50%",rect.height)??rect.height/2):rect.height/2);
    const maxX=Math.max(cx-rect.x,rect.x+rect.width-cx);
    const maxY=Math.max(cy-rect.y,rect.y+rect.height-cy);
    const radius=Math.max(1,Math.hypot(maxX,maxY));
    const stops=parts.map(parseCssColorStop).filter(stop=>stop&&stop.color);
    if(stops.length>=2){
      const gradient=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
      stops.forEach((stop,i)=>gradient.addColorStop(Math.max(0,Math.min(1,stop.position===null?i/(stops.length-1):stop.position)),stop.color));
      ctx.fillStyle=gradient;ctx.fillRect(rect.x,rect.y,rect.width,rect.height);return;
    }
  }
  const linear=extractCssFunction(text,"linear-gradient");
  if(!linear){ctx.fillStyle=text;ctx.fillRect(rect.x,rect.y,rect.width,rect.height);return;}
  const parts=splitGradientParts(linear);
  let angle=180;
  if(parts[0]&&(/deg$|^to\s/.test(parts[0]))){
    const dir=parts.shift();
    if(dir.endsWith("deg"))angle=parseFloat(dir);
    else if(dir==="to right")angle=90;
    else if(dir==="to left")angle=270;
    else if(dir==="to top")angle=0;
    else if(dir==="to bottom")angle=180;
    else if(dir==="to bottom right"||dir==="to right bottom")angle=135;
    else if(dir==="to top right"||dir==="to right top")angle=45;
    else if(dir==="to bottom left"||dir==="to left bottom")angle=225;
    else if(dir==="to top left"||dir==="to left top")angle=315;
  }
  const stops=parts.map(parseCssColorStop).filter(Boolean);
  if(stops.length<2){ctx.fillStyle=text;ctx.fillRect(rect.x,rect.y,rect.width,rect.height);return;}
  const rad=(angle-90)*Math.PI/180,cx=rect.x+rect.width/2,cy=rect.y+rect.height/2;
  const extent=Math.abs(rect.width*Math.cos(rad))+Math.abs(rect.height*Math.sin(rad));
  const dx=Math.cos(rad)*extent/2,dy=Math.sin(rad)*extent/2;
  const gradient=ctx.createLinearGradient(cx-dx,cy-dy,cx+dx,cy+dy);
  stops.forEach((stop,i)=>{
    let pos=stop.position;
    if(pos===null)pos=i/(stops.length-1);
    gradient.addColorStop(Math.max(0,Math.min(1,pos)),stop.color);
  });
  ctx.fillStyle=gradient;ctx.fillRect(rect.x,rect.y,rect.width,rect.height);
}

export function createCanvasDOM({ctx,width,height,resolveImage=()=>null,createCanvas=()=>null,cssText="",htmlText="",onInvalidate=()=>{}}){
  VIEWPORT={width:Number(width)||0,height:Number(height)||0};
  const body=new MiniNode("body"), htmlElement=new MiniNode("html"), ids=new Map(), hit=[];
  const pointerDownTargets=new Map();
  htmlElement.appendChild(body);
  const embeddedCss=[...String(htmlText||"").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]);
  const initialCss=[cssText,...embeddedCss].filter(Boolean).join("\n");
  let cssEngine=createCSSCascade(initialCss);
  let motionEngine=createCSSMotion(initialCss);
  let motionTime=0;
  const styleSheets=initialCss?[initialCss]:[];
  if(htmlText){
    const bodyMatch=String(htmlText).match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    if(bodyMatch){
      let markup=bodyMatch[1];
      const scriptIndex=markup.search(/<script\b/i);
      if(scriptIndex>=0)markup=markup.slice(0,scriptIndex);
      parseHTML(markup,body);
    }
  }
  const inheritedStyleProperties=new Set(["color","font-family","font-size","font-style","font-weight","line-height","text-align","letter-spacing","text-transform","visibility","direction","white-space"]);
  const styleCache=new Map();
  const rawStyleCache=new Map();
  const getRawStyle=node=>{
    if(rawStyleCache.has(node))return rawStyleCache.get(node);
    const value=cssEngine.computedStyle(node);
    rawStyleCache.set(node,value);
    return value;
  };
  function getStyle(node){
    if(styleCache.has(node))return styleCache.get(node);
    const own=getRawStyle(node);
    const result=motionEngine.sample(node,own,motionTime);
    const ancestors=[];
    for(let current=node;current;current=current.parentNode)ancestors.push(current);
    if(typeof htmlElement!=="undefined"&&!ancestors.includes(htmlElement))ancestors.push(htmlElement);
    const variables={};
    for(const current of ancestors.slice().reverse()){
      const values=getRawStyle(current);
      for(const [key,value] of Object.entries(values))if(key.startsWith("--"))variables[key]=value;
    }
    for(const property of inheritedStyleProperties){
      if(result[property]!==undefined)continue;
      for(let i=1;i<ancestors.length;i++){
        const inherited=getRawStyle(ancestors[i])[property];
        if(inherited!==undefined){result[property]=inherited;break;}
      }
    }
    const resolveVariable=(value,seen=new Set())=>String(value).replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g,(_,key,fallback)=>{
      if(seen.has(key))return fallback?.trim()||"";
      const replacement=variables[key]??fallback;
      if(replacement===undefined)return "";
      const nextSeen=new Set(seen);nextSeen.add(key);
      return resolveVariable(replacement,nextSeen);
    });
    for(const [key,value] of Object.entries(result))if(typeof value==="string"&&value.includes("var("))result[key]=resolveVariable(value);
    if(result.font&&!result["font-size"]){
      const font=String(result.font).match(/(?:^|\\s)(\\d+(?:\\.\\d+)?(?:px|rem|em))(?:\\s+(.+))?$/);
      if(font){result["font-size"]=font[1];if(font[2]&&!result["font-family"])result["font-family"]=font[2];}
    }
    styleCache.set(node,result);
    return result;
  }
  function estimateNaturalHeight(node,availableW,availableH=VIEWPORT.height){
    if(!node||node.hidden)return 0;
    const st=getStyle(node);
    if(st.display==="none")return 0;
    const explicit=parseLength(st.height,availableH);
    if(explicit!==null)return Math.max(0,explicit);
    const width=parseLength(st.width,availableW)??availableW;
    const ratioText=st["aspect-ratio"];
    if(ratioText&&ratioText!=="auto"){
      const parts=String(ratioText).split("/");
      const ratio=parts.length===2?Number(parts[0])/Number(parts[1]):Number(ratioText);
      if(Number.isFinite(ratio)&&ratio>0)return Math.max(0,width/ratio);
    }
    const children=node.children.filter(child=>!child.hidden&&getStyle(child).display!=="none"&&!["absolute","fixed"].includes(getStyle(child).position));
    const padTop=parseLength(st["padding-top"],availableH)??parseLength(st.padding,availableH)??0;
    const padBottom=parseLength(st["padding-bottom"],availableH)??parseLength(st.padding,availableH)??0;
    const gap=parseLength(st["row-gap"]||st.gap,availableH)||0;
    if(children.length){
      const row=st.display==="flex"||st.display==="inline-flex"
        ?["row","row-reverse"].includes(st["flex-direction"]):false;
      const heights=children.map(child=>{
        const cs=getStyle(child);
        const childW=parseLength(cs.width,width)??width;
        return estimateNaturalHeight(child,childW,availableH);
      });
      const contentHeight=row?Math.max(0,...heights):heights.reduce((sum,value)=>sum+value,0)+gap*Math.max(0,heights.length-1);
      return Math.max(0,padTop+contentHeight+padBottom);
    }
    const fontSize=parseLength(st["font-size"],availableH)||14;
    const lineHeight=parseLength(st["line-height"],availableH)||fontSize*1.25;
    if(node.textContent)return Math.max(lineHeight, node.tagName==="BUTTON"?42:node.tagName==="P"?24:node.tagName==="H2"?32:lineHeight);
    return node.tagName==="IMG"?64:node.tagName==="BUTTON"?42:0;
  }
  const documentListeners={};
  const document={
    body,documentElement:htmlElement,readyState:"complete",hidden:false,visibilityState:"visible",
    title:"",activeElement:null,_listeners:documentListeners,
    createElement(tag){const node=new MiniNode(tag);node.ownerDocument=document;node._canvasFactory=createCanvas;return node;},
    createTextNode(text){const node=new MiniNode("#text",3,String(text));node.ownerDocument=document;return node;},
    getElementById(id){let found=null;walk(body,n=>{if(!found&&n.id===id)found=n;});return found;},
    getElementsByClassName(name){return body.querySelectorAll("."+String(name).trim().split(/\s+/).join("."));},
    getElementsByTagName(name){return String(name).toLowerCase()==="html"?[htmlElement]:String(name).toLowerCase()==="body"?[body]:body.querySelectorAll(String(name));},
    querySelector:s=>body.querySelector(s),querySelectorAll:s=>body.querySelectorAll(s),
    addEventListener(type,fn,options){const node=documentEventTarget();node.addEventListener(type,fn,options);},
    removeEventListener(type,fn,options){documentEventTarget().removeEventListener(type,fn,options);},
    dispatchEvent(event){return documentEventTarget().dispatchEvent(event);}
  };
  const documentEventNode=new MiniNode("#document",9);
  assignOwnerDocument(htmlElement,document);
  walk(body,node=>{if(node.tagName==="CANVAS")node._canvasFactory=createCanvas;});
  documentEventNode.ownerDocument=document;
  function documentEventTarget(){return documentEventNode;}
  function layout(node,x,y,w,h){
    const st=getStyle(node);
    if(node.hidden||st.display==="none") {node._rect={x,y,width:0,height:0};return;}
    const position=st.position||"static";
    const insetParts=String(st.inset||"").trim().split(/\s+/).filter(Boolean).map(v=>v);
    let insetTop=null,insetRight=null,insetBottom=null,insetLeft=null;
    if(insetParts.length===1)[insetTop,insetRight,insetBottom,insetLeft]=[insetParts[0],insetParts[0],insetParts[0],insetParts[0]];
    else if(insetParts.length===2)[insetTop,insetRight,insetBottom,insetLeft]=[insetParts[0],insetParts[1],insetParts[0],insetParts[1]];
    else if(insetParts.length===3)[insetTop,insetRight,insetBottom,insetLeft]=[insetParts[0],insetParts[1],insetParts[2],insetParts[1]];
    else if(insetParts.length>=4)[insetTop,insetRight,insetBottom,insetLeft]=insetParts;
    const left=parseLength(st.left??insetLeft,w),right=parseLength(st.right??insetRight,w);
    const top=parseLength(st.top??insetTop,h),bottom=parseLength(st.bottom??insetBottom,h);
    const marginL=parseLength(st["margin-left"],w)||0,marginR=parseLength(st["margin-right"],w)||0;
    const marginT=parseLength(st["margin-top"],h)||0,marginB=parseLength(st["margin-bottom"],h)||0;
    const padL=parseLength(st["padding-left"],w)??parseLength(st.padding,w)??0;
    const padR=parseLength(st["padding-right"],w)??parseLength(st.padding,w)??0;
    const padT=parseLength(st["padding-top"],h)??parseLength(st.padding,h)??0;
    const padB=parseLength(st["padding-bottom"],h)??parseLength(st.padding,h)??0;
    const isPositioned=position==="absolute"||position==="fixed";
    const widthN=parseLength(st.width,w)??(isPositioned&&left!==null&&right!==null?Math.max(0,w-left-right):null);
    const heightN=parseLength(st.height,h)??(isPositioned&&top!==null&&bottom!==null?Math.max(0,h-top-bottom):null);
    let computedW=widthN??(isPositioned?w:w-marginL-marginR);
    const defaultH=node.tagName==="BUTTON"?42:node.tagName==="IMG"?64:node.tagName==="P"?24:node.tagName==="H2"?32:node.textContent?22:0;
    let computedH=heightN??(node.children.length?estimateNaturalHeight(node,computedW,h):defaultH);
    const ratioText=st["aspect-ratio"];
    if(ratioText&&ratioText!=="auto"){
      const ratioParts=String(ratioText).split("/");
      let ratio=ratioParts.length===2?(parseFloat(ratioParts[0])/parseFloat(ratioParts[1])):parseFloat(ratioText);
      if(Number.isFinite(ratio)&&ratio>0){
        if(widthN!==null&&heightN===null)computedH=computedW/ratio;
        else if(heightN!==null&&widthN===null)computedW=computedH*ratio;
      }
    }
    const rw=Math.max(0,computedW);
    const rh=Math.max(0,computedH);
    const rx=x+(left??(isPositioned&&right!==null?Math.max(0,w-right-rw):marginL));
    const ry=y+(top??(isPositioned&&bottom!==null?Math.max(0,h-bottom-rh):marginT));
    node._rect={x:rx,y:ry,width:rw,height:rh};
    const children=node.children.filter(c=>!c.hidden&&getStyle(c).display!=="none");
    const flowChildren=children.filter(c=>!["absolute","fixed"].includes(getStyle(c).position));
    const absoluteChildren=children.filter(c=>["absolute","fixed"].includes(getStyle(c).position));
    const isGrid=st.display==="grid"||st.display==="inline-grid";
    const isFlex=st.display==="flex"||st.display==="inline-flex";
    const innerW=Math.max(0,rw-padL-padR),innerH=Math.max(0,rh-padT-padB);
    if(isGrid){
      const colGap=parseLength(st["column-gap"]||st.gap,innerW)||0;
      const rowGap=parseLength(st["row-gap"]||st.gap,innerH)||0;
      const cols=expandGridTracks(st["grid-template-columns"],innerW,colGap);
      const rows=expandGridTracks(st["grid-template-rows"],innerH,rowGap);
      const columnCount=Math.max(1,cols.length||parseInt(st["--grid-columns"],10)||1);
      const colWidths=cols.length?cols:[innerW];
      const rowHeights=rows.length?rows:[];
      const colOffsets=[],rowOffsets=[];
      let sum=0;for(let i=0;i<colWidths.length;i++){colOffsets.push(sum);sum+=colWidths[i]+colGap;}
      sum=0;for(let i=0;i<rowHeights.length;i++){rowOffsets.push(sum);sum+=rowHeights[i]+rowGap;}
      let autoIndex=0;
      for(const child of flowChildren){
        const cs=getStyle(child);
        const colSpec=cs["grid-column"]||cs["grid-column-start"];
        const rowSpec=cs["grid-row"]||cs["grid-row-start"];
        let col=colSpec?parseGridLine(colSpec)-1:autoIndex%columnCount;
        let row= rowSpec?parseGridLine(rowSpec)-1:Math.floor(autoIndex/columnCount);
        const colSpan=cs["grid-column"]?parseGridLine(cs["grid-column"].split("/")[1]||"1"):1;
        const rowSpan=cs["grid-row"]?parseGridLine(cs["grid-row"].split("/")[1]||"1"):1;
        autoIndex++;
        col=Math.max(0,Math.min(col,columnCount-1));row=Math.max(0,row);
        let cw=0;for(let k=col;k<Math.min(columnCount,col+colSpan);k++)cw+=colWidths[k]||0;
        cw+=colGap*Math.max(0,Math.min(colSpan,columnCount-col)-1);
        let ch=0;
        if(rowHeights.length){for(let k=row;k<row+rowSpan;k++)ch+=rowHeights[k]||rowHeights[rowHeights.length-1]||0;ch+=rowGap*Math.max(0,rowSpan-1);}
        else ch=parseLength(cs.height,innerH)??estimateNaturalHeight(child,cw||innerW,innerH)??(child.tagName==="BUTTON"?42:child.tagName==="IMG"?64:child.textContent?22:34);
        const xPos=rx+padL+(colOffsets[col]||0),yPos=ry+padT+(rowOffsets[row]??row*(ch+rowGap));
        const placeItems=String(st["place-items"]||"").split(/\s+/);
        const align=cs["align-self"]||st["align-items"]||placeItems[0]||"stretch";
        const justify=cs["justify-self"]||st["justify-items"]||placeItems[1]||placeItems[0]||"stretch";
        const childW=justify==="stretch"?cw:Math.min(cw,parseLength(cs.width,cw)??cw);
        const childH=align==="stretch"?ch:Math.min(ch,parseLength(cs.height,ch)??ch);
        const childX=xPos+(justify==="center"?(cw-childW)/2:justify==="end"?(cw-childW):0);
        const childY=yPos+(align==="center"?(ch-childH)/2:align==="end"?(ch-childH):0);
        layout(child,childX,childY,childW,childH);
      }
    }else{
      const row=isFlex&&["row","row-reverse"].includes(st["flex-direction"]);
      const reverse=isFlex&&["row-reverse","column-reverse"].includes(st["flex-direction"]);
      const gap=parseLength(st.gap,row?rw:rh)||0;
      const sizes=flowChildren.map(child=>{
        const cs=getStyle(child);
        const cw=parseLength(cs.width,innerW)??(row?Math.max(0,(innerW-gap*Math.max(0,flowChildren.length-1))/Math.max(1,flowChildren.length)):innerW);
        let ch=parseLength(cs.height,innerH);
        if(ch===null&&cs["aspect-ratio"]){
          const parts=String(cs["aspect-ratio"]).split("/");
          const ratio=parts.length===2?Number(parts[0])/Number(parts[1]):Number(cs["aspect-ratio"]);
          if(Number.isFinite(ratio)&&ratio>0)ch=cw/ratio;
        }
        if(ch===null)ch=estimateNaturalHeight(child,cw,innerH);
        return {w:cw,h:ch??(child.tagName==="BUTTON"?42:child.tagName==="IMG"?64:child.textContent?22:34)};
      });
      const totalMain=sizes.reduce((a,v)=>a+(row?v.w:v.h),0)+gap*Math.max(0,flowChildren.length-1);
      const available=row?innerW:innerH;
      const justify=st["justify-content"]||"flex-start";
      let extra=0,offset=0;
      if(isFlex){
        if(justify==="center")offset=Math.max(0,(available-totalMain)/2);
        else if(justify==="flex-end")offset=Math.max(0,available-totalMain);
        else if(justify==="space-between"&&flowChildren.length>1)extra=Math.max(0,(available-totalMain)/(flowChildren.length-1));
        else if(justify==="space-around"&&flowChildren.length){extra=Math.max(0,(available-totalMain)/flowChildren.length);offset=extra/2;}
        else if(justify==="space-evenly"&&flowChildren.length){extra=Math.max(0,(available-totalMain)/(flowChildren.length+1));offset=extra;}
      }
      let cursor=(row?rx+padL:ry+padT)+offset;
      const orderedChildren=reverse?[...flowChildren].reverse():flowChildren;
      for(const child of orderedChildren){
        const i=flowChildren.indexOf(child),size=sizes[i]||{w:innerW,h:34},cs=getStyle(child);
        const align=cs["align-self"]&&cs["align-self"]!=="auto"?cs["align-self"]:(st["align-items"]||"stretch");
        let childX=row?cursor:rx+padL,childY=row?ry+padT:cursor;
        let cw=size.w,ch=size.h;
        if(row){
          if(align==="center")childY=ry+padT+Math.max(0,(innerH-ch)/2);
          else if(align==="flex-end")childY=ry+padT+Math.max(0,innerH-ch);
          else if(align==="stretch"&&parseLength(cs.height,innerH)===null)ch=innerH;
        }else{
          if(align==="center")childX=rx+padL+Math.max(0,(innerW-cw)/2);
          else if(align==="flex-end")childX=rx+padL+Math.max(0,innerW-cw);
          else if(align==="stretch"&&parseLength(cs.width,innerW)===null)cw=innerW;
        }
        layout(child,childX,childY,cw,ch);
        cursor+=(row?size.w:size.h)+gap+extra;
      }
    }
    let contentBottom=ry+padT,contentRight=rx+padL;
    for(const child of flowChildren){contentBottom=Math.max(contentBottom,child._rect.y+child._rect.height);contentRight=Math.max(contentRight,child._rect.x+child._rect.width);}
    node.scrollHeight=Math.max(rh,contentBottom-ry+padB);
    node.scrollWidth=Math.max(rw,contentRight-rx+padR);
    node.scrollTop=Math.max(0,Math.min(node.scrollTop,Math.max(0,node.scrollHeight-rh)));
    node.scrollLeft=Math.max(0,Math.min(node.scrollLeft,Math.max(0,node.scrollWidth-rw)));
    for(const child of absoluteChildren)layout(child,rx+padL,ry+padT,innerW,innerH);
    if(node.tagName==="BUTTON"||node.getAttribute("role")==="button"||node.getAttribute("data-action"))hit.push(node);
  }
  function render(timestamp=motionTime){
    if(Number.isFinite(timestamp))motionTime=timestamp;
    styleCache.clear();
    rawStyleCache.clear();
    hit.length=0;
    if(ctx.clearRect)ctx.clearRect(0,0,width,height);
    layout(body,0,0,width,height);
    function paint(node){
      const st=getStyle(node);
      if(node.hidden||st.display==="none"||Number(st.opacity)===0)return;
      const r=node._rect,alpha=ctx.globalAlpha;
      const transformed=!!st.transform&&st.transform!=="none"&&ctx.save&&ctx.translate&&ctx.rotate&&ctx.scale&&applyNodeTransform(ctx,st,r);
      if(st.opacity!==undefined)ctx.globalAlpha=(alpha??1)*Math.max(0,Math.min(1,Number(st.opacity)||0));
      const radius=parseLength(st["border-radius"],Math.min(r.width,r.height))||0;
      if(st["background-color"]||st.background){
        const bg=st.background||st["background-color"];
        if(radius>0&&ctx.beginPath&&ctx.roundRect){
          ctx.save();ctx.beginPath();ctx.roundRect(r.x,r.y,r.width,r.height,radius);ctx.clip();
          applyBackground(ctx,bg,r);ctx.restore();
        }else applyBackground(ctx,bg,r);
      }
      if(st.border||st["border-color"]){
        ctx.strokeStyle=st["border-color"]||"#777";
        ctx.lineWidth=parseLength(st["border-width"],r.width)||1;
        if(radius>0&&ctx.beginPath&&ctx.roundRect){ctx.beginPath();ctx.roundRect(r.x,r.y,r.width,r.height,radius);ctx.stroke();}
        else ctx.strokeRect(r.x,r.y,r.width,r.height);
      }
      if(node.tagName==="IMG"){
        const img=resolveImage(node.getAttribute("src"));
        if(img)try{
          const fit=st["object-fit"]||"fill";
          if(fit==="contain"||fit==="cover"){
            const iw=img.width||r.width,ih=img.height||r.height,scale=fit==="contain"?Math.min(r.width/iw,r.height/ih):Math.max(r.width/iw,r.height/ih);
            const dw=iw*scale,dh=ih*scale;
            ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.width,r.height);ctx.clip();
            ctx.drawImage(img,r.x+(r.width-dw)/2,r.y+(r.height-dh)/2,dw,dh);ctx.restore();
          }else ctx.drawImage(img,r.x,r.y,r.width,r.height);
        }catch(_){}
      }
      if(node.tagName==="CANVAS"&&node._canvas){
        try{ctx.drawImage(node._canvas,r.x,r.y,r.width,r.height);}catch(_){}
      }
      if(node.nodeType===3||(!node.children.length&&node.textContent)){
        const text=node.nodeType===3?node._text:node.textContent;
        const fontSize=parseLength(st["font-size"],r.height)||14;
        const fontWeight=st["font-weight"]||"normal",fontFamily=st["font-family"]||"sans-serif";
        const lineHeight=parseLength(st["line-height"],r.height)||fontSize*1.25;
        const align=st["text-align"]||"left";
        ctx.fillStyle=st.color||"#fff";
        ctx.font=`${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.textBaseline="top";
        ctx.textAlign=align==="center"?"center":align==="right"?"right":"left";
        const tx=align==="center"?r.x+r.width/2:align==="right"?r.x+r.width:r.x+(node.nodeType===3?0:4);
        const ty=r.y+Math.max(0,(r.height-lineHeight)/2);
        ctx.fillText(text,tx,ty,Math.max(0,r.width-8));
      }
      const overflow=st.overflow||st["overflow-y"]||st["overflow-x"];
      const clips=overflow==="auto"||overflow==="scroll"||overflow==="hidden"||st["overflow-y"]==="auto"||st["overflow-y"]==="scroll"||st["overflow-y"]==="hidden";
      if(clips&&ctx.save&&ctx.clip&&ctx.rect){
        ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.width,r.height);ctx.clip();
        for(const child of node.children){
          if(node.scrollTop||node.scrollLeft){
            const old=child._rect;const shifted={...old,x:old.x-node.scrollLeft,y:old.y-node.scrollTop};
            child._rect=shifted;paint(child);child._rect=old;
          }else paint(child);
        }
        ctx.restore();
      }else for(const child of node.children)paint(child);
      if(st.opacity!==undefined)ctx.globalAlpha=alpha??1;
      if(transformed)ctx.restore();
    }
    paint(body);onInvalidate();
  }
  function isNodeVisible(node){
    for(let current=node;current&&current.nodeType===1;current=current.parentNode){
      if(current.hidden)return false;
      const style=getStyle(current);
      if(style.display==="none"||style.visibility==="hidden")return false;
    }
    return true;
  }
  function dispatchTouch(type,x,y,pointerId=1){
    const interactive=[];
    walk(body,n=>{
      if(!isNodeVisible(n))return;
      if(getStyle(n)["pointer-events"]==="none")return;
      if(Object.keys(n._listeners||{}).some(k=>k.startsWith("pointer")||k.startsWith("touch")||k==="click")||["onpointerdown","onpointermove","onpointerup","onpointercancel","ontouchstart","ontouchmove","ontouchend","onclick"].some(key=>typeof n[key]==="function")||n.tagName==="BUTTON"||n.getAttribute("role")==="button"||n.getAttribute("data-action"))interactive.push(n);
    });
    const id=Number(pointerId)||1;
    const pointerType=type.startsWith("pointer")?type:"pointer"+({click:"up",touchstart:"down",touchmove:"move",touchend:"up",touchcancel:"cancel"}[type]||type);
    const captured=interactive.find(n=>n.hasPointerCapture?.(id));
    const target=captured||[...interactive].reverse().find(n=>{const r=n._rect;return x>=r.x&&x<=r.x+r.width&&y>=r.y&&y<=r.y+r.height;});
    if(target){
      const event=new MiniEvent(pointerType,{clientX:x,clientY:y,pointerType:"touch",buttons:pointerType==="pointerdown"||pointerType==="pointermove"?1:0,pointerId:id});
      target.dispatchEvent(event);
      if(pointerType==="pointerdown")pointerDownTargets.set(id,target);
      if(pointerType==="pointerup"){
        const downTarget=pointerDownTargets.get(id);
        pointerDownTargets.delete(id);
        if(downTarget===target&&!event.defaultPrevented){
          target.dispatchEvent(new MiniEvent("click",{clientX:x,clientY:y,pointerType:"touch",pointerId:id}));
        }
      }
    }
    if(pointerType==="pointercancel")pointerDownTargets.delete(id);
    return target||null;
  }
  return {
    document,body,htmlElement,render,dispatchTouch,MiniNode,MiniEvent,MiniMutationObserver,
    addStyleSheet(text){styleSheets.push(String(text||""));const all=styleSheets.join("\n");cssEngine=createCSSCascade(all);motionEngine=createCSSMotion(all);styleCache.clear();rawStyleCache.clear();render();},
    getComputedStyle(node){return getStyle(node);},
    advanceMotion(timestamp){motionTime=Number(timestamp)||0;render(motionTime);return motionTime;},
    get motionTime(){return motionTime;},
    get styleSheetCount(){return styleSheets.length;}
  };
}
