"use strict";
const {test,before}=require("node:test");
const assert=require("node:assert/strict");
const {mkdtempSync,rmSync}=require("node:fs");
const {tmpdir}=require("node:os");
const {join}=require("node:path");
const {createStore}=require("./store.cjs");
const {analyzeText,analyzePDF,validateDocument}=require("./document.cjs");

let lesson,questions,translateGraph,business,media;
before(async()=>{
  lesson=await import("../app/document-learning.mjs");
  questions=await import("../app/roadmap-questions.mjs");
  ({translateGraph}=await import("../app/document-language.mjs"));
  business=await analyzeText("Lecture 1. Finance\nRevenue is total income from sales. Cost is money spent on production. Profit requires Revenue.","exam");
  media=await analyzeText("Mühazirə 1. Multimediya\nMultimediya (multimediya), kompüter sistemində mətn, səs, video, qrafika və animasiyanı birləşdirir. İstifadəçi proqramla davamlı əlaqə qurma qabiliyyətinə malikdir.","imtahan");
});

function start(graph,language,goal="exam",old=null) {
  return lesson.beginDocument(graph,goal,"Yerel",old,Date.now(),{
    sessionLearningLanguage:language,detectedSourceLanguage:graph===business?"en":"az"
  });
}
function answer(s,choice=s.document.question.key) {
  const draft={confidence:90,reason:"My own words",answer:choice};
  return lesson.submitDocument(s,s.document.question.id,draft);
}
function reload(t,s) {
  const dir=mkdtempSync(join(tmpdir(),"zehin-doc-lang-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  createStore(dir).save(s);
  return createStore(dir).load();
}

for(const [lang,terms,exam,example,scenario] of [
  ["en",["Revenue","Cost","Profit"],"Practice exam",/You combine/,/museum guide/],
  ["az",["Gəlir","Xərc","Mənfəət"],"Sınaq imtahanı",/Mətn, danışıq/,/Muzey/],
  ["tr",["Gelir","Maliyet","Kâr"],"Deneme sınavı",/Tek bir derste/,/müze rehberinde/]
]){
  test(lang+" · titles, focused goals, explanations, practice, hints and exam results",()=>{
    const s=start(business,lang,terms[2]);
    const {graph,roadmap}=s.document;
    assert.deepEqual(s.nodes.map(n=>n.title),terms);
    assert.deepEqual(roadmap.path,[business.nodes[0].id,business.nodes[2].id]);
    assert.deepEqual(start(business,lang,"Profit").document.roadmap.path,roadmap.path);
    assert.equal(roadmap.days[6].title,exam);
    assert.deepEqual(validateDocument(graph),validateDocument(business));
    assert.equal(graph.source,business.source);
    const m=start(media,lang);
    const id=media.nodes[0].id;
    const practice=lesson.openDocumentConcept(m,id,"practice");
    assert.match(practice.document.question.key,example);
    assert.equal(practice.document.question.taskType,"application");
    const hinted=lesson.documentHelp(practice,"hint");
    assert.match(hinted.document.graph.nodes[0].application,example);
    assert.equal(answer(hinted).attempts.at(-1).mastered,false);
    let run=lesson.startDay(m,6);
    assert.match(run.document.question.prompt,scenario);
    assert.equal(lesson.documentHelp(run,"hint"),run);
    for(const id of run.document.run.ids){
      assert.equal(run.document.activeId,id);
      assert.equal(run.document.question.language,lang);
      run=answer(run);
      assert.equal(run.document.feedback,null);
    }
    assert.equal(run.document.result.answers.length,2);
    for(const a of run.document.result.answers){
      const q=run.document.cache[a.questionId];
      assert.equal(a.language,lang);
      assert.equal(a.answer,q.key);
      assert.equal(q.sourceQuote,media.nodes.find(n=>n.id===a.id).sourceQuote);
      assert.ok(q.rubric.includes(q.sourceQuote));
    }
  });
}

test("switching a blank question keeps the same task, answer position, assistance and schedule",()=>{
  const s=lesson.documentHelp({...start(media,"az"),draft:{answer:"",reason:"",confidence:50}},"map");
  const old=structuredClone(s);
  const en=lesson.setDocumentLanguage(s,"en");
  const a=s.document.question,b=en.document.question;
  assert.equal(a.id,b.id);
  assert.equal(a.options.indexOf(a.key),b.options.indexOf(b.key));
  assert.equal(b.key,"Multimedia");
  assert.equal(en.document.cache[a.id],b);
  assert.deepEqual(en.document.hints,["map"]);
  assert.deepEqual(en.document.learner,s.document.learner);
  assert.deepEqual(en.document.roadmap.days.map(d=>d.ids),s.document.roadmap.days.map(d=>d.ids));
  assert.deepEqual(lesson.setDocumentLanguage(en,"az").document.question,a);
  assert.deepEqual(s,old);
});

test("selected options, reasons, prerequisites and question snapshots survive switches, reimport and restart",t=>{
  const initial=start(business,"en");
  const q=initial.document.question;
  const draft={answer:q.key,reason:"Original text",confidence:65};
  const s=lesson.documentHelp({...initial,draft},"hint");
  const changed=reload(t,lesson.setDocumentLanguage(s,"tr"));
  for(const state of [changed,start(business,"tr","exam",changed)]){
    assert.deepEqual(state.draft,draft);
    assert.deepEqual(state.document.question,q);
    assert.equal(state.detectedSourceLanguage,"en");
    const next=lesson.submitDocument(state,q.id,draft);
    assert.equal(next.document.question.language,"tr");
    assert.equal(next.attempts.at(-1).answer,q.key);
    assert.equal(next.attempts.at(-1).help,true);
  }
  const p=lesson.openDocumentConcept(initial,business.nodes[2].id,"practice");
  const original=p.document.question;
  const missed=answer(p,original.options.find(x=>x!==original.key));
  const detour=lesson.setDocumentLanguage(missed,"az");
  assert.equal(detour.document.question.language,"az");
  const restored=answer(answer(detour));
  assert.deepEqual(restored.document.question,original);
  assert.equal(restored.draft.reason,"My own words");
  assert.ok(restored.document.hints.includes("foundation"));
  assert.deepEqual(restored.attempts[0],missed.attempts[0]);
});

test("answering an exposed situation in another language cannot earn independent credit",()=>{
  const id=media.nodes[0].id;
  const practice=s=>lesson.openDocumentConcept(s,id,"practice");
  const hinted=lesson.documentHelp(practice(start(media,"tr")),"hint");
  const next=practice(start(media,"en","exam",hinted));
  assert.notEqual(next.document.question.key,hinted.document.question.key);
  assert.equal(next.document.question.scenario,hinted.document.question.scenario);
  assert.equal(answer(next).attempts.at(-1).mastered,false);
});

test("legacy sessions upgrade without changing prior answers or formula symbols",async()=>{
  const graph=await analyzeText("Profit = Revenue - Cost\nRevenue = Price * Quantity\nCost = Material + Labor","exam");
  const old=answer(lesson.beginDocument(graph,"exam","Yerel"));
  const switched=lesson.setDocumentLanguage(old,"tr");
  assert.deepEqual(switched.attempts,old.attempts);
  assert.deepEqual(switched.document.learner,old.document.learner);
  assert.deepEqual(switched.document.graph.formulas,graph.formulas);
  assert.match(switched.document.graph.nodes[0].learningObjectives[0],/hesapla/);
});

test("a short passage cannot invent a second application when switching or restarting",async t=>{
  const graph=await analyzeText("Sun is hot. Ice is cold.","exam");
  for(const lang of ["en","tr","az"]){
    const s=start(graph,lang);
    const completed=reload(t,answer(s));
    assert.equal(completed.document.question,null);
    assert.equal(completed.document.exhausted,true);
    assert.equal(completed.attempts.length,1);
    assert.equal(completed.attempts[0].mastered,false);
    assert.equal(lesson.setDocumentLanguage(completed,"en").document.question,null);
  }
});

test("literal cloze items preserve the exact source spelling and never grant mastery",async()=>{
  const graph=await analyzeText("Color is purple. Purple reflects light.","exam");
  const s=start(graph,"az");
  const q=s.document.question;
  assert.equal(q.taskType,"cloze");
  assert.equal(q.prompt.slice(q.prompt.indexOf("\n")+1).replaceAll("___",q.key),q.sourceQuote);
  assert.equal(answer(s).attempts.at(-1).mastered,false);
});

test("multimedia PDF keeps pages and task identities in all three languages",{skip:!process.env.ZEHIN_AZ_PDF},async()=>{
  const graph=await analyzePDF(process.env.ZEHIN_AZ_PDF,"exam");
  assert.equal(graph.coverage.pages,96);
  const localized=["az","en","tr"].map(lang=>translateGraph(graph,lang));
  for(const g of localized){
    assert.deepEqual(validateDocument(g),validateDocument(graph));
    assert.deepEqual(g.coverage.byLecture.map(l=>l.title),g.groups.filter(x=>!x.parentId).map(x=>x.title));
    if(g.language!=="az"){
      for(const item of [...g.groups,...g.nodes,...g.edges]){
        assert.doesNotMatch([item.title,item.description,item.application,item.reason].join(" "),/[Əə]/u);
      }
    }
  }
  for(const n of graph.nodes)for(const kind of questions.kinds){
    const items=localized.map(g=>questions.questionForConcept(g,n.id,kind));
    for(const q of items){
      assert.equal(q.id,items[0].id);
      assert.equal(q.taskType,items[0].taskType);
      assert.equal(q.options.indexOf(q.key),items[0].options.indexOf(items[0].key));
      assert.equal(q.options.filter(x=>x===q.key).length,1);
      assert.equal(q.sourceQuote,n.sourceQuote);
      assert.deepEqual(q.sourcePages,n.sourcePages);
      if(q.language!=="az")assert.doesNotMatch(q.prompt+q.options.join(" "),/[Əə]/u);
    }
  }
});

test("goals in a third language still select the intended concept and prerequisites",()=>{
 const expected=[business.nodes[0].id,business.nodes[2].id];
 for(const lang of ["en","tr","az"]) for(const goal of ["Profit","Mənfəət","Kâr"])
   assert.deepEqual(start(business,lang,goal).document.roadmap.path,expected,lang+" / "+goal);
});

test("a blank legacy diagnostic can change language without reshuffling its original choices",()=>{
 const s=start(business,"az");
 const q=s.document.question;
 const old={...q,options:[...q.options].reverse()};
 for(const key of ["language","taskType","taskId"])delete old[key];
 s.document.question=old;
 s.document.cache[old.id]=old;
 const translated=lesson.setDocumentLanguage(s,"tr");
 const item=translated.document.question;
 assert.equal(item.language,"tr");
 assert.equal(item.key,"Gelir");
 assert.equal(item.options.indexOf(item.key),old.options.indexOf(old.key));
 assert.deepEqual(item.options,old.options.map(x=>({Gəlir:"Gelir",Xərc:"Maliyet",Mənfəət:"Kâr"})[x]));
 assert.deepEqual(translated.document.cache[item.id],item);
 assert.equal(s.document.question,old);
});
