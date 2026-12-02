/**
 * Small CSS motion engine for Canvas DOM.
 * Deterministic: caller supplies a timestamp; no timers or browser globals.
 * Supports basic @keyframes, animation shorthand/longhands, and transitions
 * for numeric CSS values with matching units plus hex colors.
 */
function splitTopLevel(text, delimiter=",") {
  const out=[]; let start=0, depth=0, quote=null;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quote){if(c===quote&&text[i-1]!=="\\")quote=null;continue;}
    if(c==="'"||c==='"'){quote=c;continue;}
    if(c==="(")depth++; else if(c===")")depth--;
    else if(c===delimiter&&depth===0){out.push(text.slice(start,i).trim());start=i+1;}
  }
  out.push(text.slice(start).trim()); return out.filter(Boolean);
}
function parseTime(value){
  const s=String(value||"0").trim();
  if(s.endsWith("ms"))return parseFloat(s)||0;
  if(s.endsWith("s"))return (parseFloat(s)||0)*1000;
  return parseFloat(s)||0;
}
function parseFrames(css){
  const frames=new Map();
  const head=/@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{/g;
  let match;
  while((match=head.exec(css))){
    const name=match[1],open=head.lastIndex;
    let depth=1,i=open;
    for(;i<css.length&&depth>0;i++){if(css[i]==="{")depth++;else if(css[i]==="}")depth--;}
    if(depth!==0)continue;
    const body=css.slice(open,i-1),stops=[];
    const rule=/([^{}]+)\{([^{}]*)\}/g;let r;
    while((r=rule.exec(body))){
      const declarations={};
      for(const part of r[2].split(";")){
        const at=part.indexOf(":");if(at>0)declarations[part.slice(0,at).trim()]=part.slice(at+1).trim();
      }
      for(const point of r[1].split(",")){
        const label=point.trim();
        const pos=label==="from"?0:label==="to"?1:parseFloat(label)/100;
        if(Number.isFinite(pos))stops.push({at:Math.max(0,Math.min(1,pos)),declarations});
      }
    }
    stops.sort((a,b)=>a.at-b.at);
    if(stops.length)frames.set(name,stops);
    head.lastIndex=i;
  }
  return frames;
}
function parseAnimation(style){
  let shorthand=splitTopLevel(style.animation||style["-webkit-animation"]||"none")[0]||"none";
  const words=shorthand.split(/\s+/).filter(Boolean);
  let name=style["animation-name"]||style["-webkit-animation-name"];
  let duration=style["animation-duration"],delay=style["animation-delay"];
  let timing=style["animation-timing-function"]||"ease";
  let iterations=style["animation-iteration-count"]||"1";
  let direction=style["animation-direction"]||"normal";
  let fill=style["animation-fill-mode"]||"none";
  if(!name){
    for(const word of words){
      if(/^-?[\d.]+m?s$/.test(word)){if(duration==null)duration=word;else if(delay==null)delay=word;}
      else if(["linear","ease","ease-in","ease-out","ease-in-out","step-start","step-end"].includes(word))timing=word;
      else if(["infinite"].includes(word)||/^\d+(\.\d+)?$/.test(word))iterations=word;
      else if(["normal","reverse","alternate","alternate-reverse"].includes(word))direction=word;
      else if(["none","forwards","backwards","both"].includes(word))fill=word;
      else if(word!=="running"&&word!=="paused")name=word;
    }
  }
  return {name:name||"none",duration:parseTime(duration||"0s"),delay:parseTime(delay||"0s"),timing,iterations:iterations==="infinite"?Infinity:Math.max(0,parseFloat(iterations)||1),direction,fill};
}
function ease(t,kind){
  t=Math.max(0,Math.min(1,t));
  if(kind==="linear")return t;
  if(kind==="ease-in")return t*t;
  if(kind==="ease-out")return 1-(1-t)*(1-t);
  if(kind==="ease-in-out")return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
}
function interpolateTransform(a,b,t){
  const parse=value=>{
    const out=[],re=/([a-zA-Z0-9]+)\(([^()]*)\)/g;let m,last=0;
    while((m=re.exec(String(value)))){
      if(String(value).slice(last,m.index).trim())return null;
      const args=m[2].split(",").map(v=>v.trim());
      out.push({name:m[1].toLowerCase(),args});last=re.lastIndex;
    }
    return String(value).slice(last).trim()?null:out;
  };
  const aa=parse(a),bb=parse(b);
  if(!aa||!bb||aa.length!==bb.length||aa.some((v,i)=>v.name!==bb[i].name||v.args.length!==bb[i].args.length))return t<1?a:b;
  return aa.map((fn,i)=>{
    const args=fn.args.map((arg,j)=>{
      const x=arg.match(/^(-?[\d.]+)([a-z%]*)$/i),y=bb[i].args[j].match(/^(-?[\d.]+)([a-z%]*)$/i);
      if(!x||!y||x[2]!==y[2])return t<1?arg:bb[i].args[j];
      return `${Number(x[1])+(Number(y[1])-Number(x[1]))*t}${x[2]}`;
    });
    return `${fn.name}(${args.join(", ")})`;
  }).join(" ");
}
function interpolate(a,b,t){
  if(/^\s*(?:none|[a-z]+\([^)]*\))(?:\s+[a-z]+\([^)]*\))*\s*$/i.test(String(a))&&/^\s*(?:none|[a-z]+\([^)]*\))(?:\s+[a-z]+\([^)]*\))*\s*$/i.test(String(b))){
    if(String(a).trim()==="none"||String(b).trim()==="none")return t<1?a:b;
    return interpolateTransform(a,b,t);
  }
  const color=s=>{let h=String(s).trim();if(/^#[\da-f]{3}$/i.test(h))h="#"+[...h.slice(1)].map(c=>c+c).join("");if(/^#[\da-f]{6}$/i.test(h))return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];return null;};
  const ca=color(a),cb=color(b);
  if(ca&&cb)return `rgb(${ca.map((v,i)=>Math.round(v+(cb[i]-v)*t)).join(",")})`;
  const ma=String(a).match(/^(-?[\d.]+)([a-z%]*)$/i),mb=String(b).match(/^(-?[\d.]+)([a-z%]*)$/i);
  if(ma&&mb&&ma[2]===mb[2])return `${Number(ma[1])+(Number(mb[1])-Number(ma[1]))*t}${ma[2]}`;
  return t<1?a:b;
}
function sampleFrames(frames,progress,timing){
  if(!frames?.length)return {};
  let left=frames[0],right=frames[frames.length-1];
  for(let i=0;i<frames.length-1;i++){if(progress>=frames[i].at&&progress<=frames[i+1].at){left=frames[i];right=frames[i+1];break;}}
  const span=right.at-left.at,local=span<=0?1:(progress-left.at)/span,t=ease(local,timing),out={};
  const keys=new Set([...Object.keys(left.declarations),...Object.keys(right.declarations)]);
  for(const key of keys){const a=left.declarations[key]??right.declarations[key],b=right.declarations[key]??a;out[key]=interpolate(a,b,t);}
  return out;
}
export function createCSSMotion(cssText=""){
  const keyframes=parseFrames(cssText), transitionStates=new WeakMap();
  function sample(node,base,timestamp=0){
    const result={...base},anim=parseAnimation(base);
    if(anim.name!=="none"&&keyframes.has(anim.name)&&anim.duration>0&&anim.iterations>0){
      const elapsed=timestamp-anim.delay;
      if(elapsed>=0||anim.fill==="backwards"||anim.fill==="both"){
        const raw=anim.duration>0?Math.max(0,elapsed/anim.duration):0;
        const ended=raw>=anim.iterations,active=ended?1:raw%1;
        let p=active;
        const iteration=Math.max(0,Math.ceil(raw)-1);
        if(anim.direction==="reverse"||(anim.direction==="alternate"&&iteration%2===1)||(anim.direction==="alternate-reverse"&&iteration%2===0))p=1-p;
        if(!ended||anim.fill==="forwards"||anim.fill==="both"||elapsed<0){
          Object.assign(result,sampleFrames(keyframes.get(anim.name),p,anim.timing));
        }
      }
    }
    const transition=String(base.transition||base["-webkit-transition"]||"").trim();
    if(transition&&transition!=="none"){
      const state=transitionStates.get(node)||{last:{},active:{}};
      const targets={};
      for(const item of splitTopLevel(transition)){
        const bits=item.split(/\s+/),property=bits[0],duration=parseTime(bits[1]||"0s"),timing=bits[2]||"ease",delay=parseTime(bits[3]||"0s");
        if(!property||duration<=0)continue;
        const from=state.last[property],to=base[property];
        if(to!==undefined&&from!==undefined&&to!==from){
          state.active[property]={from,to,start:timestamp+delay,duration,timing};
        }
        targets[property]={duration,timing,delay};
      }
      for(const [property,track] of Object.entries(state.active)){
        const p=(timestamp-track.start)/track.duration;
        if(p<0)result[property]=track.from;
        else if(p<1)result[property]=interpolate(track.from,track.to,ease(p,track.timing));
        else {result[property]=track.to;delete state.active[property];}
      }
      for(const property of Object.keys(targets))state.last[property]=base[property];
      transitionStates.set(node,state);
    }
    return result;
  }
  return {keyframes,sample};
}
