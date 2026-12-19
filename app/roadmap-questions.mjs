import { situations } from "./roadmap-cases.mjs";

export const kinds = ["diagnostic","predict","comprehension","application","transfer","review"];
const tokens = (s) => s.match(/[\p{L}\p{N}]+/gu) ?? [];
const norm = (s) => s.toLocaleLowerCase("az").normalize("NFC");
const sameWord = (a,b) => {
  const x=norm(a), y=norm(b);
  return x===y || (Math.min(x.length,y.length)>=4 && x.slice(0,4)===y.slice(0,4));
};

function mask(node) {
  const title=tokens(node.title);
  const body=(node.description||node.sourceQuote).replace(/\((?:pixel|multimediya|multimedia|graphic|scanner)\)/giu,"");
  return body.replace(/[\p{L}\p{N}]+/gu,w=>title.some(t=>sameWord(w,t))?"…":w)
    .replace(/…(\s+…)+/gu,"…").replace(/…\s*\(…\)/gu,"…").replace(/\s+/gu," ").trim();
}
function mentions(text,title) {
  const canonical=s=>norm(s).replaceAll("pixel","piksel");
  return canonical(text).includes(canonical(title));
}
function order(items, seed) {
  const result=[...items];
  let value=0;
  for(const c of seed) value = (Math.imul(value,31)+c.codePointAt(0))>>>0;
  for(let i=result.length-1;i>0;i--) {
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    const j=Math.floor(value/2**32*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
const unique=(items)=>[...new Set(items.filter(Boolean))];

function context(graph, n) {
  const adjacent=[...n.relatedTo,...n.requires,...n.applies];
  const title=norm(n.title);
  const others=graph.nodes.filter(x=>x.id!==n.id && norm(x.title)!==title);
  const rank=(x)=>adjacent.includes(x.id)?0:x.parentId===n.parentId?1:
    x.sourcePages.some(p=>n.sourcePages.includes(p))?2:3;
  return order(others,n.id).sort((a,b)=>rank(a)-rank(b));
}

function completion(n, others, offset, text) {
  // Ask for a content word instead of revealing the concept in a quotation.
  const candidates=(node)=> unique(tokens(node.sourceQuote).filter(w=>
    w.length>3 && !tokens(node.sourceTitle??node.title).some(t=>sameWord(w,t)) &&
    !/^(olan|kimi|üçün|daha|və ya|hansı|üzrə|buna|sonra|daxil|edir|edilir|olur|olan|bütün|olaraq)$/iu.test(w)));
  const terms=candidates(n);
  if(!terms.length) return null;
  const key=terms[offset%terms.length];
  const distractors=unique(others.flatMap(candidates).filter(w=>!norm(n.sourceQuote).includes(norm(w))));
  const choices=distractors.length ? distractors : terms.filter(w=>!sameWord(w,key));
  // Replace the exact spelling only. Case-insensitive replacement corrupts
  // quotes where the same word appears both capitalized and lowercase.
  const gap=n.sourceQuote.replace(/[\p{L}\p{N}]+/gu,w=>w===key?"___":w);
  return {taskType:"cloze",prompt:text("Which word completes the original passage?","Mənbədəki fikri hansı söz tamamlayır?","Kaynak metindeki boşluğa hangi sözcük gelir?")+"\n"+gap,key,choices};
}

export class QuestionUnavailable extends Error {}

// Keep numerical checks limited to rules supported by the cited definition.
// Vary the quantities on review, and include a plausible irrelevant quantity.
function calculation(n,variant,text) {
  const definition=norm(n.sourceQuote);
  const numeric=(prompt,key,choices)=>({taskType:"application",prompt,key:String(key),choices:choices.map(String)});
  if(/^(?:piksel|pixel)$/iu.test(n.title) && /(?:rəngli nöqtə|ən kiçik element|renkli nokta|en küçük (?:birim|öğe)|smallest (?:element|unit))/.test(definition)) {
    const width=8+variant*2, height=5+variant, count=width*height;
    return numeric(text("An image has "+width+" colored dots in each of its "+height+" rows. How many pixels does the image contain?",
      "Bir təsvirin hər sətrində "+width+" rəngli nöqtə var. "+height+" sətirlik bu təsvir neçə pikseldən ibarətdir?",
      "Bir görüntünün her satırında "+width+" renkli nokta var. Görüntüde "+height+" satır olduğuna göre toplam kaç piksel vardır?"),
      count,[count+height,count-width,variant%2?count+width:width+height]);
  }
  const title=norm(n.sourceTitle??n.title);
  if(n.salesTotal || definition.startsWith(title+" ") && /^is (?:the )?total (?:income|revenue) from sales[.!]?$/.test(definition.slice(title.length+1))) {
    const first=48+variant*7, second=35+variant*3, cost=12+variant;
    const total=first+second;
    return numeric(text("A shop makes "+first+" manat in sales in the morning and "+second+" in the afternoon. Delivery costs "+cost+" manat. What is the total revenue in manat?",
      "Mağaza səhər "+first+" manatlıq, günorta "+second+" manatlıq mal satdı. Çatdırılma xərci "+cost+" manatdır. «"+n.title+"» neçə manatdır?",
      "Bir mağaza sabah "+first+", öğleden sonra "+second+" manatlık satış yaptı. Teslimat gideri "+cost+" manat. Satış geliri kaç manattır?"),
      total,[total-cost,total+cost,variant%2?total+second:first+cost]);
  }
}

export function firstCheckKind(node) {
  return !node.application && Object.hasOwn(situations,node.sourceTitle??node.title) ? "transfer" : "application";
}

const identity=text=>tokens(norm(text)).join(" ");
const authentic=(n,text)=>text && identity(text).split(" ").length>=3 &&
  ![n.sourceQuote,n.description].some(s=>s &&
    (identity(s).includes(identity(text)) || identity(text).includes(identity(s))));

export function questionForConcept(graph, id, kind, variant=0) {
  const text=(en,az,tr)=>graph.language==="en"?en:graph.language==="tr"?tr:az;
  const n=graph.nodes.find(x=>x.id===id);
  if(!n || !kinds.includes(kind) || !n.sourceQuote || !graph.source.includes(n.sourceQuote))
    throw Error(text("No matching passage was found for this question.","Bu sual üçün mənbədə uyğun hissə tapılmadı.","Bu soru için kaynakta uygun bir bölüm bulunamadı."));
  const others=context(graph,n);
  const title=n.title, titles=others.map(x=>x.title);
  const scenarios=others.filter(x=>x.application);
  const sourceTitle=n.sourceTitle??title;
  // Select distractors on the source graph so a language switch cannot
  // shuffle the alternatives. Stop once the three visible slots are full.
  const descriptions=()=>{
    const choices=new Set();
    const key=mask(n);
    for(const other of others) {
      const source=other.original??other;
      if(mentions(mask(source),sourceTitle))continue;
      const choice=mask(other);
      if(choice && choice!==key)choices.add(choice);
      if(choices.size===3)break;
    }
    return [...choices];
  };
  const sourceSituation=Object.hasOwn(situations,sourceTitle) && situations[sourceTitle];
  const situation=n.situation || sourceSituation;
  let task;
  switch(kind) {
    case "diagnostic":
      task={prompt:text("Which concept does this describe?","Burada hansı anlayış təsvir olunur?","Burada hangi kavram anlatılıyor?")+"\n"+mask(n),key:title,choices:titles};
      break;
    case "predict":
      if(n.application && scenarios.length)
        task={prompt:n.application+"\n"+text("Which statement explains the outcome?","Bu işin nəticəsini hansı fikir izah edir?","Bu işlemin sonucunu hangi ifade açıklar?"),key:mask(n),choices:descriptions(),scenario:n.application};
      break;
    case "comprehension":
      task={prompt:text("Which statement best describes “"+title+"”?","«"+title+"» anlayışının izahına hansı fikir uyğun gəlir?","“"+title+"” kavramını hangi ifade açıklar?"),key:mask(n),choices:descriptions()};
      break;
    case "application":
      if(n.application && scenarios.length)
        task={taskType:"application",prompt:text("Which situation illustrates “"+title+"”?","«"+title+"» hansı vəziyyətə uyğundur?","Hangi durum “"+title+"” kavramına örnektir?"),key:n.application,
          scenario:n.application,choices:scenarios.map(x=>x.application)};
      else if(n.requires.length) {
        const first=others.find(x=>n.requires.includes(x.id));
        if(first) task={taskType:"prerequisite",prompt:text("Which concept do you need to understand before studying “"+title+"”?","«"+title+"» mövzusunu başa düşmək üçün hansı ilkin anlayış lazımdır?","“"+title+"” konusunu anlamak için önce hangi kavramı bilmek gerekir?"),key:first.title,choices:others.filter(x=>!n.requires.includes(x.id)).map(x=>x.title)};
      }
      break;
    case "transfer":
      // Never invert an application key into a purportedly new situation.
      if(situation && identity(situation)!==identity(n.application||""))
        task={taskType:"situation",scenario:situation,prompt:situation+"\n"+text("Which concept best explains this situation?","Hansı anlayış bu vəziyyəti daha dəqiq izah edir?","Bu durumu en iyi hangi kavram açıklar?"),key:title,choices:titles};
      else if(others.length)
        task={prompt:text("Which term in the source fits this description?","Mənbədə bu təsvir hansı anlayışa aiddir?","Bu açıklama kaynakta hangi kavrama karşılık geliyor?")+"\n"+mask(n),key:title,choices:titles};
      break;
    case "review":
      task=calculation(n,variant,text) ?? {
        prompt:text("Choose the description that matches “"+title+"”.","«"+title+"» üçün uyğun təsviri seç.","“"+title+"” kavramına uygun açıklamayı seç."),key:mask(n),choices:descriptions()};
      break;
  }
  const usable=t=>t && t.choices.some(x=>x && x!==t.key);
  if(!usable(task)) {
    // Only replace an available source exercise with localized recognition.
    // A very short passage can have no remaining questions after diagnosis.
    const offset=kind==="predict"?variant:kinds.indexOf(kind)+variant;
    task=completion(n,others,offset,text);
    if(usable(task) && n.localizedTeaching && others.length) {
      const localized=kind==="predict"
        ? {prompt:text("Which description would you expect for “"+title+"”?","«"+title+"» üçün hansı təsviri gözləyirsən?","“"+title+"” için nasıl bir açıklama beklersin?"),key:mask(n),choices:descriptions()}
        : {prompt:text("Which concept matches this explanation?","Bu izah hansı anlayışa aiddir?","Bu açıklama hangi kavrama ait?")+"\n"+mask(n),key:title,choices:titles};
      if(usable(localized))task=localized;
    }
  }
  if(!usable(task))
    throw new QuestionUnavailable(text("Add more source material for an independent check.","Müstəqil yoxlama üçün daha geniş mənbə əlavə et.","Bağımsız değerlendirme için daha kapsamlı bir kaynak ekle."));
  const {prompt,key,choices,scenario}=task;
  // Compare the original example, even when the learner saw a translation.
  const example=kind==="transfer"?sourceSituation:n.original?.application??scenario;
  const taskType=scenario && (!authentic(n,scenario) || !authentic({...n,description:n.original?.description??n.description},example))?"recognition":task.taskType??"recognition";
  const questionId=[id,kind,variant].join(":");
  const options=order([key,...unique(choices).filter(x=>x!==key).slice(0,3)],questionId);
  return {id:questionId,conceptId:id,kind,taskType,prompt,key,options,
    ...(scenario?{scenario:identity(example)}:{}),
    ...(graph.language?{language:graph.language}:{}),
    taskId:taskType==="cloze"?"cloze:"+norm(key):taskType==="application"&&!scenario?"calculation:"+variant:kind,
    sourcePages:n.sourcePages,sourceQuote:n.sourceQuote,
    rubric:text("Check your choice against this passage. ","Seçim mənbədəki bu fikrə uyğun gəlməlidir. ","Seçimini kaynaktaki şu ifadeyle karşılaştır. ")+n.sourceQuote};
}

// Generate just the requested item. The cache survives shutdown and replay.
export function requestQuestion(state, id, kind, variant=0) {
  const cacheKey=[id,kind,variant].join(":");
  const cached=state.cache[cacheKey];
  const draft=state.learner[id]?.pending?.[cacheKey]?.draft;
  const reuse=cached?.taskType && (cached.language===state.graph.language || draft?.answer || draft?.reason);
  const question=reuse ? cached : questionForConcept(state.graph,id,kind,variant);
  return {...state,activeId:id,question,hints:[],
    cache:cached===question ? state.cache : {...state.cache,[cacheKey]:question}};
}
