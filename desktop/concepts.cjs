"use strict";
const { createHash } = require("node:crypto");
const { clean, definition, formula } = require("./outline.cjs");
const vocabulary = require("./vocabulary.cjs");

const key = s => clean(s).normalize("NFC").toLowerCase().replace(/i\u0307/g,"i").replace(/[.\s]+$/g,"");
const unique = list=>[...new Set(list)];
const types=["requires","relatedTo","applies"];
const tokenPattern=/[\p{L}\p{N}_]+/gu;
const terms=s=>key(s).match(tokenPattern)||[];
const label=s=>s.replace(/^(?:\d+[.)]\s*|[♦•▪-]\s*)+/u,"");
function subject(s){
  const text=label(s);
  const direct=definition.exec(text)?.[1];
  if(direct)return direct;
  // A sentence-final copula alone cannot identify the subject. Recognize
  // common headwords only alongside the corresponding predicate.
  if(/(?:[dt][ıiuü]r|adlanır|deyilir|deməkdir|demektir|denir|gerektirir|tələb edir)[.!]?$/u.test(text)){
    const term=/^((?:Satış (?:geliri|gəliri)|Kâr marjı|Mənfəət marjası|Gəlir|Gelir|Ciro|Hasılat|Xərc|Maliyet|Məsrəf|Gider|Mənfəət|Kâr|Kar|Marja|Marj|Proqnoz|Tahmin|Büdcə|Bütçe|Faiz|Anapara|Əsas borc|Bakiye|Qalıq|Piksel|Multimedya|Multimediya)),? (?:satış|məhsul|istehsal|maliyyə|gəlir|xərc|mənfəət|borc|üretim|ürün|gelir|maliyet|kâr|borç|bir |gələcək|gelecek|toplam|öden|ödən|tələb|rəngli nöqtə|görüntü|təsvir|bilgisayar|kompüter|metin|mətn|birden|farklı|müxtəlif)/u.exec(text);
    if(term)return term[1];
  }
  // Only an explicit, isolated subject is a safe title for a copular definition.
  if(/(?:[dt][ıiuü]r|adlanır|denir|deyilir|deməkdir|demektir)[.!]?$/u.test(text)){
    return /^([\p{Lu}][\p{L}\p{N}-]+)(?:,? bir (?!çox |neçə |qədər ))/u.exec(text)?.[1];
  }
}
const weak=/^(?:Əlavə et|Buna|Eyni|Çatışmayan|Təhsil$|Saytların yaradılması$|Fənnin məqsədi|Düzəliş üçün|Çəkiliş üçün|Bu|Bunun|Belə|Həmin|Daha|Onun|Onlardan|Ən|Əsas|Hər|Böyük|Verilmiş|Windows-da|FK cihazı|MT-ın|[0-9]+-[a-z]+|The following|There|This|It|They)(?: |$)| (?:üçün|var|kimi|olunur|görmək|təşkil|qurulur|gizlədilmişdir|veb|hazırlanmışdır|çoxu|malikdir|variantı|çoxsaylı|görə|üsul|anlayış|problem|keçirək|nəzərdən|soruşulacaq|baxılır|faylları|təqdimatların)$|(?:larında|lərində|lərinin|larının|[dt][ıiuü]r|acaq|əcək)$/iu;

function localConcepts(doc,lecture){
  const found=[];
  for (const section of doc.sections.filter(s=>s.lectureId===lecture.id)){
    const heading=doc.groups.find(g=>g.id===section.id);
    const candidates=[];
    for(let i=0;i<section.sentences.length;i++){
      const s=section.sentences[i];
      const {text,offset}=s;
      if(!text.match(/\p{L}/u))continue;
      const previous=section.sentences[i-1], next=section.sentences[i+1];
      const entry=(title,score,metadata={})=>{
        let start=offset;
        let end=offset+text.length;
        // Include the antecedent of a pronoun, an enumeration or a short reference.
        if(previous && previous.text.length<320 &&
          /^(?:Bu |Bunun |Bütün bunlar|Beləliklə|Birincisi|Müvafiq|Onlar |Əgər |Adətən,|Məsələn,|This |These |It )/u.test(text))
          start=previous.offset;
        if(next && next.text.length<300 && (text.length<55 || /[:(-]$/u.test(text)) && !subject(next.text) && !formula.test(next.text))
          end=next.offset+next.text.length;
        const sourceQuote=doc.source.slice(start,end);
        const sourcePages=doc.pageStarts.flatMap((a,i)=>a<end && (doc.pageStarts[i+1]??Infinity)>start?[i+1]:[]);
        candidates.push({title,parentId:section.id,sourceQuote,sourcePages,offset:start,score,...metadata});
      };
      const matched=vocabulary.filter(v=>(!v.lecture || v.lecture===lecture.number)&&v.match.test(text));
      for(const term of matched){
        const {match,lecture:_,...metadata}=term;
        const score=100+Number(match.exec(text).index<20)*4+Number(!!subject(text))*3+Number(/[.!?]$/u.test(text))*2+Number(text.length>70);
        entry(term.title,score,{...metadata,vocabularyTerm:term.title});
      }
      if(matched.length)continue;
      if(formula.test(text)){
        const [title,expression]=text.split("=");
        entry(title.trim(),80,{expression:expression.trim()});
        continue;
      }
      const title=subject(text);
      if(title && !weak.test(title) && title.split(" ").length<=4 && text.length<650 && !/^[^()]*\)/.test(text) && !/^(?:[\d.]+|\d+\s+\p{L}+)$/u.test(title) &&
        !/(?:\s[:\-–—]|:)\s*[.;]?$/u.test(text)){
        entry(title,60+Number(text.length>55));
      }
    }
    if(!candidates.length && (heading.parentId || doc.lectures.length>1 || section.start>0)){
      const best=section.sentences.find(s=>s.text.length>=15&&s.text.length<=600&&/\p{L}/u.test(s.text)&&!/:$/.test(s.text));
      if(best){
        const topic = heading.title.replace(/^\d+(?:\.\d+)*\.?\s*/u,"");
        const title=topic.replace(/^(?:lecture|chapter|ders|m[üu]hazirə)\s*\d+[.:\s–—-]*/iu,"").trim();
        if(title.split(" ").length>9 || !/^[\p{Lu}\p{N}]/u.test(title))continue;
        if(!weak.test(title) && title.trim()) candidates.push({title,score:10,parentId:section.id,sourceQuote:doc.source.slice(best.offset,best.offset+best.text.length),sourcePages:best.sourcePages,offset:best.offset});
      }
    }
    found.push(...candidates);
  }
  return found;
}

function linkConcepts(candidates,groups){
  const best=new Map();
  for(const candidate of candidates){
    const name=key(candidate.title);
    if(!name) throw Error("Boş kavram başlığı.");
    if((best.get(name)?.score??-1)<candidate.score)best.set(name,candidate);
  }
  const aliases=new Map();
  for(const c of best.values())for(const alias of c.aliases??[]){
    const other=key(alias);
    if(other===key(c.title))continue;
    aliases.set(other,key(c.title));
    best.delete(other);
  }
  const selected=[...best.values()].sort((a,b)=>a.offset-b.offset);
  const byTitle=new Map(), edges=[], nodes=[];
  for(const c of selected){
    const id="concept-"+createHash("sha256").update(key(c.title)).digest("hex").slice(0,12);
    const {title,parentId,sourceQuote,sourcePages,application}=c;
    const node={id,type:"concept",title,parentId,sourceQuote,sourcePages,
      ...(c.vocabularyTerm?{vocabularyTerm:c.vocabularyTerm}:{}),
      ...(c.aiLanguage?{aiLanguage:c.aiLanguage,...(c.learningTitle?{learningTitle:c.learningTitle}:{})}:{}),
      description:c.description || label(clean(sourceQuote)),
      learningObjectives:c.learningObjectives||[c.expression ? title+" üçün verilmiş qiymətlərdən nəticəni hesabla." : "“"+title+"” anlayışını öz sözlərinlə izah et."],
      misconceptions:c.misconceptions??[],
      ...(application?{application}:{}),
      difficulty:c.difficulty||"beginner", requires:[],relatedTo:[],applies:[]};
    nodes.push(node);byTitle.set(key(title),node);
  }
  for(const [alias,to] of aliases)if(byTitle.has(to))byTitle.set(alias,byTitle.get(to));
  function link(node,other,type,reason){
    if(!other || other===node || node[type].includes(other.id))return;
    node[type].push(other.id);
    const from=type==="requires"?other.id:node.id;
    const to=type==="requires"?node.id:other.id;
    edges.push({from,to,type,reason});
  }
  // Match complete terms only. A shared heading, proximity or lecture order
  // alone is never evidence of a prerequisite.
  const termsByFirst=new Map();
  for(const n of nodes){
    const words=terms(n.title);
    if(!termsByFirst.has(words[0]))termsByFirst.set(words[0],[]);
    termsByFirst.get(words[0]).push({words,n});
  }
  for(const [index,node] of nodes.entries()){
    const c=selected[index];
    for(const type of types)for(const title of c[type]||[]){
      const other=byTitle.get(key(title));
      const reason=c.reason?.[title] || (type==="applies" ? "“"+node.title+"” mövzusunda “"+title+"” tətbiq olunur." : "“"+node.title+"” və “"+title+"” anlayışlarını müqayisə et.");
      link(node,other,type,reason);
    }
    if(c.score>=90 && !c.expression)continue;
    const words=terms(c.expression||c.sourceQuote);
    for(const [i,word] of words.entries())for(const {words:term,n:other}of termsByFirst.get(word)??[]){
      if(!term.every((part,k)=>part===words[i+k]) || other===node)continue;
      if(c.expression){
        link(node,other,"requires",node.title+" = "+c.expression+" hesabında “"+other.title+"” qiyməti lazımdır.");
      }else if(/(?:requires|uses|depends on|based on|needs|requires knowledge of)$/.test(words.slice(0,i).join(" ").replace(/ (?:a|an|the)$/,"")) || /(?:əsaslanır|tələb edir|gerektirir|gerekir|bağlıdır|lazımdır)/u.test(words.slice(i+term.length).join(" "))){
        link(node,other,"requires",clean(c.sourceQuote));
      }else if(other.title.length>2){
        link(node,other,"relatedTo",clean(c.sourceQuote));
      }
    }
  }
  for(const item of [...groups,...nodes]){
    if(!item.parentId)continue;
    edges.push({from:item.parentId,to:item.id,type:"contains",reason:"Mənbədəki bölmə · "+item.title});
  }
  return {nodes,edges};
}

function validateDocument({source,groups,nodes,edges}){
  const fail=message=>{throw Error("Belge doğrulama hatası · "+message);};
  if(!nodes.length)fail("Kaynakta doğrulanabilir kavram bulunamadı.");
  const ids=new Map(), pages=source.split("\f");
  const goodId=s=>typeof s==="string"&&s&&!/[\s\p{Cc}]/u.test(s);
  for(const item of [...groups,...nodes]){
    if(!goodId(item.id)||ids.has(item.id))fail("invalid or duplicate id");
    if(!item.title?.trim()||!item.sourcePages?.length||item.sourcePages.some(p=>!Number.isInteger(p)||p<1||p>pages.length))fail("invalid title or page");
    ids.set(item.id,item);
  }
  const parents=new Map();
  for(const group of groups){
    if(group.parentId!==undefined && !parents.has(group.parentId))fail("missing or cyclic parent");
    parents.set(group.id,group);
  }
  const pending=new Map(),children=new Map(),queue=[],edgeSet=new Set();
  for(const edge of edges){
    const {type,from,to,reason}=edge;
    if((type!=="contains"&&!types.includes(type)) || !reason?.trim()|| from===to)fail("invalid edge");
    const k=JSON.stringify([type,from,to]);
    if(edgeSet.has(k))fail("duplicate edge");
    edgeSet.add(k);
  }
  for(const item of [...groups,...nodes]){
    if(item.parentId && !edgeSet.delete(JSON.stringify(["contains",item.parentId,item.id])))fail("missing parent edge");
  }
  for(const node of nodes){
    const group=parents.get(node.parentId);
    if(!group || !node.sourceQuote?.trim()||node.sourcePages.some((p,i)=>!group.sourcePages.includes(p) || (i&&p!==node.sourcePages[i-1]+1)) ||
      !node.sourcePages.map(p=>pages[p-1]).join("\f").includes(node.sourceQuote) ||
      node.sourceQuote.split("\f").length!==node.sourcePages.length) fail("missing source quote or page for "+node.title);
    if(!node.description?.trim()||!node.learningObjectives?.length||!Array.isArray(node.misconceptions))fail("invalid concept");
    for(const type of types){
      if(!Array.isArray(node[type]) || unique(node[type]).length!==node[type].length)fail("duplicate relation");
      for(const id of node[type]){
        if(!ids.has(id)||parents.has(id)||id===node.id) fail("unknown or cyclic prerequisite");
        const pair=type==="requires"?[id,node.id]:[node.id,id];
        if(!edgeSet.delete(JSON.stringify([type,...pair])))fail("missing edge reason");
      }
    }
    pending.set(node.id,node.requires.length);
    if(!node.requires.length)queue.push(node.id);
    for(const id of node.requires){
      if(!children.has(id))children.set(id,[]);
      children.get(id).push(node.id);
    }
  }
  if(edgeSet.size)fail("unmatched edges");
  for(const id of queue) for(const child of children.get(id)??[]){
    pending.set(child,pending.get(child)-1);
    if(!pending.get(child))queue.push(child);
  }
  if(queue.length!==nodes.length)fail("cyclic prerequisites");
  return queue;
}
module.exports={localConcepts,linkConcepts,validateDocument,key};
