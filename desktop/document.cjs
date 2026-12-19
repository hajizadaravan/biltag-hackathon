"use strict";

const fs=require("node:fs/promises");
const path=require("node:path");
const {createHash,randomUUID}=require("node:crypto");
const {promisify}=require("node:util");
const execFile=promisify(require("node:child_process").execFile);
const {tmpdir}=require("node:os");
const {outline}=require("./outline.cjs");
const {localConcepts,linkConcepts,validateDocument}=require("./concepts.cjs");
const vocabulary=require("./vocabulary.cjs");
const models=require("./ask.cjs").models;

async function readPDF(file){
  const tmp=await fs.mkdtemp(path.join(tmpdir(),"learning-pdf-"));
  const text=path.join(tmp,"document.txt");
  try {
    await execFile("pdftotext",["-layout","-enc","UTF-8",path.resolve(file),text],{timeout:120000});
    if((await fs.stat(text)).size>64*1024*1024)throw Error("PDF metin katmanı 64 MiB sınırını aştı.");
    return await fs.readFile(text,"utf8");
  }catch(error){
    if(error.message.includes("64 MiB"))throw error;
    if(error.code==="ENOENT")throw Error("PDF okumak için Poppler içindeki pdftotext gerekli.");
    throw Error("PDF okunamadı. Dosyanın sağlam ve parolasız olduğunu doğrula.");
  }finally{
    await fs.rm(tmp,{force:true,recursive:true});
  }
}

const digest=data=>createHash("sha256").update(data).digest("hex");
function checkpoint(root,raw,goal,model,progress,language,copy){
  const configuration=JSON.stringify([model?"v3":"v2",goal,model,language,vocabulary],(_,v)=>v instanceof RegExp?String(v):v);
  const directory=root && path.join(root,"analysis",digest(configuration+digest(raw)));
  return async (name,produce)=>{
    if(!directory)return produce();
    await fs.mkdir(directory,{recursive:true,mode:0o700});
    const file=path.join(directory,name+".json");
    try{
      const text=await fs.readFile(file,"utf8");
      const {value,checksum}=JSON.parse(text);
      if(checksum===digest(JSON.stringify(value))){
        progress(copy.resume+" · "+name);
        return value;
      }
    }catch(error){
      if(error.code!=="ENOENT" && !(error instanceof SyntaxError))throw error;
    }
    const value=await produce();
    const tmp=file+"."+randomUUID()+".tmp";
    try{
      const json=JSON.stringify(value);
      await fs.writeFile(tmp,JSON.stringify({checksum:digest(json),value}),{mode:0o600,flush:true});
      await fs.rename(tmp,file);
    }finally{await fs.rm(tmp,{force:true});}
    return value;
  };
}

function coverage(doc,nodes){
  const pages=doc.pageStarts.length;
  const all=Array.from({length:pages},(_,i)=>i+1);
  const groups=new Map(doc.groups.map(g=>[g.id,g.parentId||g.id]));
  const direct=new Set(nodes.flatMap(n=>n.sourcePages));
  return {pages,concepts:nodes.length,lectures:doc.lectures.length,
    analyzedPages:all,coveredPages:all.filter(p=>direct.has(p)),uncoveredPages:all.filter(p=>!direct.has(p)),
    frontMatterPages:all.filter(p=>p<doc.lectures[0].sourcePages[0]),
    byLecture:doc.lectures.map(({id,title,sourcePages})=>{
      const matched=nodes.filter(n=>groups.get(n.parentId)===id);
      return {id,title,pages:sourcePages,concepts:matched.length};
    })};
}

const messages={
  en:{
    resume:"Resuming",pdf:"Reading text on all PDF pages",
    outline:"Scanning headings, definitions, formulas and pages",
    connections:"Merging concepts and connecting prerequisites and applications",
    coverage:"Checking quotes, prerequisite cycles and coverage",
    route:"Ordering prerequisites for the learning path",
  },
  az:{
    resume:"Qaldığın yerdən davam",pdf:"PDF-in bütün səhifələri oxunur",
    outline:"Başlıqlar, təriflər, düsturlar və səhifələr yoxlanılır",
    connections:"Anlayışlar birləşdirilir, ilkin şərtlər və tətbiqlər əlaqələndirilir",
    coverage:"Sitatlar, ilkin şərtlərdəki dövrlər və əhatə dairəsi yoxlanılır",
    route:"Öyrənmə yolu üçün ilkin şərtlər sıralanır",
  },
  tr:{
    resume:"Kayıttan devam",pdf:"PDF metni tüm sayfalardan okunuyor",
    outline:"Başlıklar, tanımlar, formüller ve sayfalar taranıyor",
    connections:"Kavramlar birleştiriliyor, ön koşullar ve uygulamalar bağlanıyor",
    coverage:"Alıntılar, ön koşul döngüleri ve kapsam denetleniyor",
    route:"Öğrenme rotasının ön koşul sırası hazırlanıyor",
  },
};

async function analyzeText(raw,goal,root,progress=()=>{},model,complete,language){
  if(typeof raw!=="string" || typeof goal!=="string" || !goal.trim()) throw Error("Bir hedef ve okunabilir metin gerekli.");
  if(model && !models.includes(model))throw Error("Bu model belge analizini desteklemiyor.");
  require("./ai-language.cjs").languageName(language??"tr");
  const copy=messages[language??"tr"];
  const stage=checkpoint(root,raw,goal,model,progress,language,copy);
  progress("1/5 · "+copy.outline);
  const doc=await stage("01-outline",()=>outline(raw,goal));
  const candidates=[];
  for(const [i,lecture] of doc.lectures.entries()){
    progress("2/5 · "+(i+1)+"/"+doc.lectures.length+" · "+lecture.title);
    const batch=await stage("02-"+lecture.id,async()=>{
      const local=localConcepts(doc,lecture);
      if(!model)return local;
      const inferred=await require("./document-ai.cjs").extract({doc,lecture,model,goal,stage,complete,progress,language});
      return [...inferred,...local.filter(c=>c.score>=60)];
    });
    for(const candidate of batch)candidates.push(candidate);
  }
  progress("3/5 · "+copy.connections);
  const {nodes,edges}=await stage("03-connections",async()=>{
    const graph=linkConcepts(candidates,doc.groups);
    if(model) await require("./document-ai.cjs").connect({graph,model,goal,stage,complete,progress,language});
    validateDocument({...graph,source:doc.source,groups:doc.groups});
    return graph;
  });
  const {source,title,groups,toc,definitions,formulas}=doc;
  progress("4/5 · "+copy.coverage);
  const order=validateDocument({source,groups,nodes,edges});
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const depths=new Map();
  for(const id of order){
    const n=byId.get(id);
    const depth=n.requires.reduce((d,r)=>Math.max(d,depths.get(r)+1),0);
    depths.set(id,depth);
    if(n.difficulty==="beginner" && depth)n.difficulty=depth>2?"advanced":"intermediate";
  }
  const report=await stage("04-coverage",()=>coverage(doc,nodes));
  progress("5/5 · "+copy.route);
  await stage("05-route",()=>({goal,order}));
  return {title,source,groups,nodes,edges,coverage:report,toc,definitions,formulas};
}

async function analyzePDF(file,goal,root,progress=()=>{},model,language){
  require("./ai-language.cjs").languageName(language??"tr");
  progress("1/5 · "+messages[language??"tr"].pdf);
  return analyzeText(await readPDF(file),goal,root,progress,model,undefined,language);
}
module.exports={readPDF,analyzePDF,analyzeText,validateDocument};
