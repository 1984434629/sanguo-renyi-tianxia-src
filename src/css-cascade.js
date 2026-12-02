/**
 * Source-oriented CSS cascade subset for the V12.8.0 Canvas DOM adapter.
 * Supports tag, #id, .class, [attr=value], descendant/child combinators,
 * comma groups, specificity and source order. Pseudo-elements and complex
 * state selectors are intentionally not synthesized.
 */
function splitTopLevel(text, delimiter=",") {
  const out=[]; let start=0,depth=0,quote=null;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quote){if(c===quote&&text[i-1]!=="\\")quote=null;continue;}
    if(c==='"'||c==="'"){quote=c;continue;}
    if(c==="("||c==="[")depth++;
    else if(c===")"||c==="]")depth--;
    else if(c===delimiter&&depth===0){out.push(text.slice(start,i).trim());start=i+1;}
  }
  out.push(text.slice(start).trim()); return out.filter(Boolean);
}
function stripComments(css){return css.replace(/\/\*[\s\S]*?\*\//g,"");}
function parseDeclarations(body){
  const out={};
  for(const decl of splitTopLevel(body,";")){
    const i=decl.indexOf(":"); if(i<1)continue;
    const key=decl.slice(0,i).trim().toLowerCase();
    let value=decl.slice(i+1).trim();
    if(!key||!value)continue;
    const important=/\s*!important\s*$/i.test(value);
    value=value.replace(/\s*!important\s*$/i,"").trim();
    out[key]={value,important};
  }
  return out;
}
function parseSelector(selector){
  const parts=[];let buf="",depth=0,quote=null,pending=" ";
  for(let i=0;i<selector.length;i++){
    const c=selector[i];
    if(quote){buf+=c;if(c===quote&&selector[i-1]!=="\\")quote=null;continue;}
    if(c==='"'||c==="'"){quote=c;buf+=c;continue;}
    if(c==="["||c==="(")depth++;
    if(c==="]"||c===")")depth--;
    if(depth===0&&(c===">"||/\s/.test(c))){
      if(buf.trim()){parts.push({compound:buf.trim(),combinator:pending});buf="";}
      if(c===">")pending=">";
      else if(pending!==">")pending=" ";
    }else buf+=c;
  }
  if(buf.trim())parts.push({compound:buf.trim(),combinator:pending});
  if(parts.length)parts[0].combinator="";
  return parts;
}
function matchCompound(node,compound){
  if(!node||node.nodeType!==1)return false;
  const notPseudos=[...compound.matchAll(/:not\(([^()]+)\)/g)];
  for(const m of notPseudos)if(matchCompound(node,m[1].trim()))return false;

  const rootPseudo=/:root\b/.test(compound);
  if(rootPseudo&&node.tagName?.toLowerCase()!=="html")return false;
  const statePseudos=[...compound.matchAll(/:(open|closed|checked|disabled|enabled|first-child|last-child)\b/g)].map(m=>m[1]);
  for(const pseudo of statePseudos){
    if(pseudo==="open"&&!node.hasAttribute?.("open"))return false;
    if(pseudo==="closed"&&node.hasAttribute?.("open"))return false;
    if(pseudo==="checked"&&!node.hasAttribute?.("checked")&&node.checked!==true)return false;
    if(pseudo==="disabled"&&!node.hasAttribute?.("disabled")&&node.disabled!==true)return false;
    if(pseudo==="enabled"&&(node.hasAttribute?.("disabled")||node.disabled===true))return false;
    if(pseudo==="first-child"&&node.parentNode?.children?.[0]!==node)return false;
    if(pseudo==="last-child"&&node.parentNode?.children?.at(-1)!==node)return false;
  }

  const hasPseudos=[...compound.matchAll(/:has\(([^()]+)\)/g)];
  const unsupported=compound.replace(/:not\([^()]+\)/g,"").replace(/:has\([^()]+\)/g,"").replace(/:root\b/g,"").replace(/:(open|closed|checked|disabled|enabled|first-child|last-child)\b/g,"");
  if(/:{1,2}[\w-]+/.test(unsupported))return false;
  const cleanCompound=compound.replace(/:not\([^()]+\)/g,"").replace(/:has\([^()]+\)/g,"").replace(/:root\b/g,"").replace(/:(open|closed|checked|disabled|enabled|first-child|last-child)\b/g,"");
  const tag=cleanCompound.match(/^[a-zA-Z][\w-]*/);
  if(tag&&node.tagName.toLowerCase()!==tag[0].toLowerCase())return false;
  for(const m of cleanCompound.matchAll(/#([\w-]+)/g))if(node.id!==m[1])return false;
  for(const m of cleanCompound.matchAll(/\.([\w-]+)/g))if(!node.classList?.contains(m[1]))return false;
  for(const m of cleanCompound.matchAll(/\[([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\]/g)){
    const got=node.getAttribute?.(m[1]);const expected=m[2]??m[3]??m[4]?.trim();
    if(got===null||got===undefined||(expected!==undefined&&got!==expected))return false;
  }
  if(!(tag||/#|\.|\[|:/.test(compound)))return false;
  for(const m of hasPseudos)if(!node.querySelector?.(m[1].trim()))return false;
  return true;
}
export function matchesSelector(node,selector){
  const parts=parseSelector(selector);if(!parts.length)return false;
  let current=node;
  for(let i=parts.length-1;i>=0;i--){
    const part=parts[i];
    if(!matchCompound(current,part.compound))return false;
    if(i===0)return true;
    const comb=parts[i].combinator;
    if(comb===">"){current=current.parentNode;if(!current)return false;}
    else{
      let parent=current.parentNode;
      while(parent&&!matchCompound(parent,parts[i-1].compound))parent=parent.parentNode;
      if(!parent)return false;
      current=parent;i--;
    }
  }
  return true;
}
function specificity(selector){
  const ids=(selector.match(/#[\w-]+/g)||[]).length;
  const classes=(selector.match(/\.[\w-]+|\[[^\]]+\]/g)||[]).length;
  const tags=(selector.match(/(^|[\s>+~])(?:[a-zA-Z][\w-]*)/g)||[]).length;
  return ids*100+classes*10+tags;
}
export function createCSSCascade(cssText=""){
  const rules=[];let order=0;
  const clean=stripComments(cssText);
  // This parser handles ordinary rules; at-rules are skipped rather than misapplied.
  const re=/([^{}]+)\{([^{}]*)\}/g;let m;
  while((m=re.exec(clean))){
    const selectorText=m[1].trim();
    if(selectorText.startsWith("@")||selectorText.includes("keyframes"))continue;
    const declarations=parseDeclarations(m[2]);
    for(const selector of splitTopLevel(selectorText)){
      if(selector.startsWith("@"))continue;
      rules.push({selector,declarations,specificity:specificity(selector),order:order++});
    }
  }
  function computedStyle(node){
    const winners=new Map();
    for(const rule of rules){
      if(!matchesSelector(node,rule.selector))continue;
      for(const [property,entry] of Object.entries(rule.declarations)){
        const prev=winners.get(property);
        const rank=[entry.important?1:0,rule.specificity,rule.order];
        if(!prev||rank[0]>prev.rank[0]||(rank[0]===prev.rank[0]&&(rank[1]>prev.rank[1]||(rank[1]===prev.rank[1]&&rank[2]>=prev.rank[2]))))
          winners.set(property,{value:entry.value,rank});
      }
    }
    // Inline style wins over stylesheet rules.
    for(const [k,v] of Object.entries(node.style||{}))if(typeof v==="string")winners.set(k.replace(/[A-Z]/g,c=>"-"+c.toLowerCase()),{value:v,rank:[2,1000,Infinity]});
    const result={};
    for(const [k,v] of winners)result[k]=v.value;
    return result;
  }
  return {rules,computedStyle,matchesSelector};
}
