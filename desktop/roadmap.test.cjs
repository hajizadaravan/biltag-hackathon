const {test,before} = require("node:test");
const assert = require("node:assert/strict");
const {createStore}=require("./store.cjs");
const {mkdtempSync,rmSync}=require("node:fs");
const {join}=require("node:path");
const {tmpdir}=require("node:os");

let plan, lesson, questions, flow;
before(async()=>{
  [plan,lesson,questions,flow]=await Promise.all(["roadmap","document-learning","roadmap-questions","flow"].map(name=>import("../app/"+name+".mjs")));
});

function fixture() {
  const group={id:"lecture",title:"Təsvir",sourcePages:[1]};
  const nodes=[
    ["vector","Vektor qrafikası","Vektor qrafikası həndəsi primitivlərdən təsvir qurur.",["shape"],"Loqonu xətt və çevrələrlə təsvir edirsən."],
    ["pixel","Piksel","Piksel təsvirin rəngli nöqtəsidir.",[],"Şəkildə tək bir nöqtənin rəngini dəyişirsən."],
    ["shape","Həndəsi primitivlər","Həndəsi primitivlər xətt və düzbucaqlı kimi sadə elementlərdir.",[],"Loqonun hissələrini xətt və çevrəyə ayırırsan."],
    ["zoom","Miqyaslandırma","Miqyaslandırma əmsallarla təsvirin ölçüsünü dəyişir.",["vector"],"Loqonu böyüdürsən."],
    ["raster","Rastr qrafikası","Rastr qrafikası düzbucaqlı piksel matrisinə əsaslanır.",["pixel"],"Matrisi piksellərlə doldurursan."],
  ].map(([id,title,sourceQuote,requires,application])=>({id,title,sourceQuote,requires,application,description:sourceQuote,parentId:group.id,sourcePages:[1],misconceptions:[],relatedTo:["raster"],applies:[]}));
  const edges=nodes.flatMap(n=>n.requires.map(from=>({from,to:n.id,type:"requires",reason:"Əvvəlcə ilkin anlayışı ayırd et."})));
  return {title:"Qrafika",source:nodes.map(n=>n.sourceQuote).join(" "),groups:[group],nodes,edges};
}

function answer(s,correct=true,confidence=80,reason="") {
  const q=s.document.question;
  return lesson.submitDocument(s,q.id,{answer:correct?q.key:q.options.find(x=>x!==q.key),confidence,reason});
}

test("goal selects required closure, omitting unrelated topics and assessed foundations",()=>{
  const g=fixture();
  const all=plan.initializePlan(g,"7 günlük imtahan");
  assert.equal(all.days.length,7);
  assert.equal(all.path.length,5);
  assert.deepEqual(all.days.slice(0,5).flatMap(d=>d.ids),all.path);
  assert.ok(all.path.indexOf("shape")<all.path.indexOf("vector"));
  const focused=plan.initializePlan(g,"Miqyaslandırma");
  assert.deepEqual(focused.path,["shape","vector","zoom"]);
  const learner={vector:{status:"mastered",attempts:[],reviewAt:300}};
  assert.deepEqual(plan.revisePlan(g,focused,learner,100).path,["zoom"]);
  assert.deepEqual(plan.revisePlan(g,focused,learner,301).path,focused.path);
  g.nodes[2].requires=["zoom"];
  assert.throws(()=>plan.initializePlan(g,"test"));
});

test("source-anchored tasks are distinct, cached by demand, and rejected for a forged quote",()=>{
  const graph=fixture(),id="vector";
  const session=lesson.beginDocument(graph,"imtahan","Yerel");
  assert.equal(Object.keys(session.document.cache).length,1);
  const first=questions.requestQuestion(session.document,id,"application");
  const copy=questions.requestQuestion(first,id,"application");
  assert.equal(first.cache,copy.cache);
  const tasks=questions.kinds.map(k=>questions.questionForConcept(graph,id,k));
  assert.equal(new Set(tasks.map(t=>t.prompt)).size,6);
  for(const task of tasks){
    assert.ok(graph.source.includes(task.sourceQuote));
    assert.ok(task.rubric.includes(task.sourceQuote));
    assert.equal(task.options.filter(x=>x===task.key).length,1);
    assert.ok(task.options.length>=2);
  }
  assert.ok(!tasks[0].prompt.includes(tasks[0].key));
  assert.ok(tasks[4].prompt.includes("Xəritədə"));
  graph.nodes[0].sourceQuote="uydurma";
  assert.throws(()=>questions.questionForConcept(graph,id,"transfer"));
});

test("missed foundation gets its own lesson, independent task and original saved draft",t=>{
  const root=mkdtempSync(join(tmpdir(),"learning-doc-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const store=createStore(root);
  const s=lesson.openDocumentConcept(lesson.beginDocument(fixture(),"imtahan","Yerel"),"vector","practice");
  const missed=answer(s,false,92,"Bunu primitiv hesab edirəm.");
  assert.equal(missed.document.learner.vector.status,"misconception");
  assert.equal(missed.document.activeId,"shape");
  assert.ok(missed.document.hints.includes("lesson"));
  assert.equal(missed.document.roadmap.days[4].ids[0],"vector");
  store.save(missed);
  const coached=answer(store.load());
  assert.equal(coached.document.activeId,"shape");
  assert.equal(coached.document.learner.shape.status,"assisted");
  assert.deepEqual(coached.document.hints,[]);
  const back=answer(coached);
  assert.deepEqual(back.document.question,s.document.question);
  assert.equal(back.draft.reason,"Bunu primitiv hesab edirəm.");
  assert.equal(back.draft.confidence,92);
  assert.ok(back.document.hints.includes("foundation"));
  const verify=answer(back);
  assert.equal(verify.document.learner.vector.status,"assisted");
  assert.notEqual(verify.document.question.prompt,s.document.question.prompt);
  const advanced=answer(verify);
  assert.equal(advanced.document.learner.vector.status,"mastered");
  assert.equal(advanced.document.learner.vector.attempts.length,3);
  assert.ok(advanced.document.learner.vector.reviewAt>Date.now());
  assert.ok(!advanced.document.roadmap.path.includes("vector"));
});

test("hint, uncertain answer, stale submission and exam controls cannot bypass checks",()=>{
  const s=lesson.openDocumentConcept(lesson.beginDocument(fixture(),"imtahan","Yerel"),"vector","practice");
  assert.equal(lesson.submitDocument(s,"stale",{}),s);
  assert.equal(answer(s,true,20).document.learner.vector.status,"review");
  assert.equal(answer(s,true,95,"təxmin edirəm").document.learner.vector.status,"review");
  assert.equal(answer(lesson.documentHelp(s,"map")).document.learner.vector.status,"assisted");
  const exam=lesson.startDay(s,6);
  assert.equal(lesson.documentHelp(exam,"hint"),exam);
  let state=exam;
  while(state.document.run) {
    state=answer(state,false);
    assert.equal(state.document.feedback,null);
  }
  assert.equal(state.document.result.answers.length,5);
  assert.notEqual(lesson.startDay(state,6).document.question.prompt,exam.document.question.prompt);
});

test("during day lessons a foundation return never advances the day queue",()=>{
  let s=lesson.startDay(lesson.beginDocument(fixture(),"imtahan","Yerel"),1);
  assert.equal(s.document.activeId,"vector");
  const q=s.document.question;
  const missed=answer(s,false,80,"Həndəsi primitivlər");
  assert.equal(missed.document.activeId,"shape");
  const back=answer(answer(missed));
  assert.equal(back.document.run.index,0);
  assert.equal(back.document.question.id,q.id);
});

test("repeated review prompts rotate across distinct comparison contexts and recover",()=>{
  let s=lesson.beginDocument(fixture(),"imtahan","Yerel");
  const seen=new Set();
  for(let i=0;i<5;i++) {
    s=lesson.openDocumentConcept(s,"pixel","review");
    const {prompt}=s.document.question;
    assert.ok(!seen.has(prompt));
    seen.add(prompt);
    s=answer(s,i===4);
  }
  assert.equal(s.document.learner.pixel.status,"mastered");
});

test("classic sessions and document drafts survive switching and resuming",()=>{
  const original=flow.start("Python",flow.material,flow.lesson,"Yerel",null);
  const doc=answer(lesson.beginDocument(fixture(),"imtahan","Yerel",original));
  doc.draft={answer:"A",confidence:45,reason:"test"};
  const previous=flow.resume(doc,0);
  assert.equal(previous.goal,"Python");
  assert.equal(previous.document,undefined);
  const resumed=flow.resume(previous,0);
  assert.deepEqual(resumed.document,doc.document);
  assert.deepEqual(resumed.draft,doc.draft);
});
