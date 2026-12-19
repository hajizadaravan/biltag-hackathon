const {test,before}=require("node:test");
const assert=require("node:assert/strict");
const {mkdtempSync,rmSync}=require("node:fs");
const {join}=require("node:path");
const {tmpdir}=require("node:os");
const {createStore}=require("./store.cjs");
const {analyzeText}=require("./document.cjs");

let lesson,questions,business;
before(async()=>{
  lesson=await import("../app/document-learning.mjs");
  questions=await import("../app/roadmap-questions.mjs");
  business=await analyzeText([
    "Revenue is total income from sales.", "Cost is money spent on production.",
    "Margin is profit as a fraction of sales.", "Profit requires Revenue.",
    "Forecast is an estimate of future demand.", "Budget is a plan for future spending.",
    "Interest is the price of borrowing money.", "Principal is the initial money borrowed.",
    "Balance is the outstanding sum."
  ].join(" "),"exam");
});
const start=(graph=business)=>lesson.beginDocument(graph,"exam","Yerel");
const named=(graph,title)=>graph.nodes.find(n=>n.title===title).id;
const open=(s,title,action="practice")=>lesson.openDocumentConcept(s,named(s.document.graph,title),action);
function answer(s,{answer=s.document.question.key,reason="",confidence=90}={}) {
  return lesson.submitDocument(s,s.document.question.id,{answer,reason,confidence});
}
function reload(t,s) {
  const root=mkdtempSync(join(tmpdir(),"document-integrity-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  createStore(root).save(s);
  return createStore(root).load();
}
function scenarios(){
  const graph=structuredClone(business);
  graph.nodes[1].application="Fabrik məhsul üçün xammal alır və fəhlələrə maaş verir.";
  graph.nodes[4].application="Mağaza keçən ilin satışları ilə gələn ayın tələbatını hesablayır.";
  return graph;
}

test("the audited suffix-only strategy cannot pick the exam keys or clear the roadmap",()=>{
  let s=lesson.startDay(start(),6);
  const initial=s.document.roadmap.path;
  assert.equal(initial.length,9);
  let singledOut=0;
  for(let i=0;i<initial.length;i++){
    const options=s.document.question.options;
    const suffix=options.map(x=>x.split(" → ")[1]);
    const pick=suffix.findIndex(x=>x && suffix.filter(y=>y===x).length===1);
    if(pick!==-1) singledOut++;
    s=answer(s,{answer:options[pick]??options[0],confidence:50});
    assert.equal(s.document.feedback,null);
  }
  assert.equal(singledOut,0);
  assert.equal(s.document.result.answers.length,9);
  assert.ok(s.attempts.some(a=>!a.correct));
  assert.ok(s.attempts.every(a=>!a.mastered && !a.independent));
  assert.deepEqual(s.document.roadmap.path,initial);
});
test("even a perfect business exam of recognition prompts confers no mastery",()=>{
  let s=lesson.startDay(start(),6);
  for(const id of s.document.run.ids)s=answer(s);
  assert.ok(s.document.result.answers.every(a=>a.correct && !a.mastered && !a.independent));
  assert.equal(s.document.roadmap.path.length,9);
});
for(const [title,action,taskType] of [
  ["Cost","practice","cloze"],["Profit","practice","prerequisite"],["Cost","review","recognition"]
])test(title+" "+action+" records "+taskType+" separately from mastery",()=>{
  const s=open(start(),title,action);
  const graded=answer(s);
  const attempt=graded.attempts.at(-1);
  assert.ok(attempt.correct);
  assert.equal(attempt.mastered,false);
  assert.equal(attempt.independent,false);
  assert.equal(attempt.taskType,taskType);
  assert.ok(graded.document.roadmap.path.includes(attempt.id));
});
test("hint and map exposure and draft survive review, restart and returning to practice",t=>{
  let s=open(start(),"Revenue");
  const q=s.document.question;
  const draft={answer:q.key,reason:"İlk cavabım",confidence:85};
  s=lesson.documentHelp({...s,draft},"hint");
  s=open(lesson.documentHelp(s,"map"),"Revenue","review");
  assert.notEqual(s.document.question.id,q.id);
  s=open(lesson.documentHelp(reload(t,s),"map"),"Revenue");
  assert.equal(s.document.question.id,q.id);
  assert.deepEqual(s.draft,draft);
  const graded=answer(s,draft);
  const a=graded.attempts.at(-1);
  assert.ok(a.help && a.hints.includes("map") && a.hints.includes("hint"));
  assert.ok(!a.independent && !a.mastered);
});
test("returning to an exposed eligible application via a different concept is assisted",t=>{
  let s=open(start(scenarios()),"Cost");
  const q=s.document.question;
  s=open(lesson.documentHelp(s,"map"),"Interest");
  s=open(reload(t,s),"Cost");
  assert.equal(s.document.question.id,q.id);
  const a=answer(s).attempts.at(-1);
  assert.ok(a.help && !a.independent && !a.mastered);
});
test("a previously revealed situation cannot count as a new verification in reverse",()=>{
  const s=open(start(scenarios()),"Cost");
  const exposed=lesson.documentHelp(s,"hint");
  const graded=answer(exposed);
  assert.ok(graded.attempts.at(-1).help);
  if(graded.document.activeId===s.document.activeId && graded.document.question) {
    const next=answer(graded).attempts.at(-1);
    assert.ok(!next.mastered && !next.independent);
  } else assert.ok(graded.document.roadmap.path.includes(s.document.activeId));
});
test("fresh situations still support independent evidence",()=>{
  const a=answer(open(start(scenarios()),"Cost")).attempts.at(-1);
  assert.ok(a.correct && a.mastered && a.independent);
});
for(const reason of ["təxmin edirəm","tahmin ettim","emin değilim","I guessed"]) {
  test("document guess remains unconfirmed — "+reason,()=>{
    const a=answer(open(start(scenarios()),"Cost"),{reason,confidence:50}).attempts.at(-1);
    assert.ok(a.uncertain && !a.independent && !a.mastered);
  });
}

for(const source of ["Sun is hot. Ice is cold.","A = B + C\nD = E + F"]) {
  for(const correct of [true,false])test(source.split("\n")[0]+" saves a "+(correct?"correct":"missed")+" attempt once across restart",async t=>{
    const graph=await analyzeText(source,"exam");
    const initial=start(graph);
    const q=initial.document.question;
    const draft={answer:q.options.find(x=>(x===q.key)===correct),confidence:80,reason:"İlk cəhd"};
    const saved=reload(t,answer(initial,draft));
    assert.equal(saved.attempts.length,1);
    assert.equal(saved.attempts[0].correct,correct);
    assert.equal(saved.attempts[0].mastered,false);
    assert.deepEqual(saved.document.learner[q.conceptId].attempts,saved.attempts);
    assert.ok(saved.document.exhausted || saved.document.question?.id!==q.id && saved.document.question);
    assert.equal(lesson.submitDocument(saved,q.id,draft),saved);
    const other=open(saved,graph.nodes[1].title,"learn");
    assert.equal(other.document.question.conceptId,graph.nodes[1].id);
    assert.equal(other.attempts.length,1);
  });
}
test("a coached foundation and a fresh computation restore the missed question and reasoning",t=>{
  const s=open(start(),"Profit");
  const q=s.document.question;
  const draft={answer:q.options.find(x=>x!==q.key),confidence:95,reason:"Yenidən baxmalıyam"};
  const missed=reload(t,answer(s,draft));
  assert.equal(missed.document.activeId,named(business,"Revenue"));
  const coached=answer(missed);
  assert.equal(coached.attempts.at(-1).help,true);
  assert.match(coached.document.question.key,/^\d+$/);
  const restored=answer(coached);
  assert.equal(restored.attempts.at(-1).mastered,true);
  assert.deepEqual(restored.document.question,q);
  assert.deepEqual(restored.draft,draft);
  assert.equal(restored.help,true);
});

test("legacy cloze mastery cannot skip a topic on a matching import",()=>{
  const old=answer(open(start(),"Cost"));
  const id=named(business,"Cost");
  const item=old.document.learner[id];
  item.status="mastered";
  const a=item.attempts[0];
  a.independent=a.mastered=true;
  delete a.taskType;
  const next=lesson.beginDocument(business,"Cost","Yerel",old);
  assert.deepEqual(next.document.roadmap.path,[id]);
  assert.equal(next.document.learner[id].attempts.length,1);
  assert.notEqual(next.document.learner[id].status,"mastered");
});
test("a new session cannot wash away unsubmitted exposure on an identical source",()=>{
  const graph=scenarios();
  const old=lesson.documentHelp(open(start(graph),"Cost"),"hint");
  const next=open(lesson.beginDocument(graph,"Cost","Yerel",old),"Cost");
  assert.equal(next.document.question.id,old.document.question.id);
  const a=answer(next).attempts.at(-1);
  assert.ok(a.help && !a.mastered);
});
test("a correct recognition recheck does not revoke a previous genuine independent success",()=>{
  const graph=scenarios();
  const initial=answer(open(start(graph),"Cost"));
  const id=named(graph,"Cost");
  const updated=answer(open(initial,"Cost","review"));
  assert.equal(updated.attempts.at(-1).mastered,false);
  assert.equal(updated.document.learner[id].status,"mastered");
  assert.equal(updated.document.learner[id].reviewAt,initial.document.learner[id].reviewAt);
  assert.deepEqual(lesson.beginDocument(graph,"Cost","Yerel",updated).document.roadmap.path,[]);
});
test("a recognition-only foundation restores the unfinished task without certifying the foundation",()=>{
  const graph=structuredClone(business);
  const id=named(graph,"Cost");
  graph.nodes.find(n=>n.title==="Profit").requires=[id];
  const s=open(start(graph),"Profit");
  const q=s.document.question;
  const missed=answer(s,{answer:q.options.find(x=>x!==q.key)});
  const restored=answer(answer(missed));
  assert.equal(restored.document.question.id,q.id);
  assert.equal(restored.document.learner[id].status,"review");
  assert.ok(restored.document.roadmap.path.includes(id));
});

test("a revealed example stays assisted when the learner skips directly from lesson to application",t=>{
  const graph=scenarios();
  const taught=open(start(graph),"Cost","learn");
  const practice=open(reload(t,taught),"Cost");
  const a=answer(practice).attempts.at(-1);
  assert.ok(a.help && !a.mastered);
});

test("a quote copied into the example field never counts as a situation",()=>{
  const graph=scenarios();
  graph.nodes[1].application=graph.nodes[1].sourceQuote;
  const a=answer(open(start(graph),"Cost")).attempts.at(-1);
  assert.ok(a.correct && !a.independent && !a.mastered);
});

test("ordinary practice selects the actual situation when there is no example",async()=>{
  const graph=await analyzeText("Scanner is a device for capturing documents. Camera is a device for taking photos.","exam");
  graph.nodes[0].title="Skaner";
  const s=answer(start(graph));
  assert.equal(s.document.question.taskType,"situation");
  assert.equal(answer(s).attempts.at(-1).mastered,true);
});
test("an actual calculation is reachable even when the ordinary practice item is recall",()=>{
  const s=answer(answer(start()));
  assert.equal(s.document.question.conceptId,named(business,"Revenue"));
  assert.equal(s.document.question.taskType,"application");
  assert.equal(answer(s).attempts.at(-1).mastered,true);
});
test("fresh import of a recall-only topic still allows practice",()=>{
  const reviewed=answer(open(start(),"Cost"));
  const next=lesson.beginDocument(business,"Cost","Yerel",reviewed);
  assert.ok(next.document.question);
  assert.equal(next.document.activeId,named(business,"Cost"));
});

test("practice can continue after a recognition-only exam",()=>{
  let s=lesson.startDay(start(),6);
  for(const id of s.document.run.ids)s=answer(s);
  const next=lesson.continueDocument(s);
  assert.ok(next.document.question);
  assert.equal(next.document.exhausted,false);
});
test("a fresh import cannot reuse an example from a lesson left unanswered",()=>{
  const graph=scenarios();
  const taught=open(start(graph),"Cost","learn");
  const next=lesson.beginDocument(graph,"Cost","Yerel",taught);
  const a=answer(open(next,"Cost")).attempts.at(-1);
  assert.ok(a.help && !a.mastered);
});
test("a numeric check computes total sales independently of the expense",()=>{
  const id=named(business,"Revenue");
  for(let variant=0;variant<5;variant++) {
    const q=questions.questionForConcept(business,id,"review",variant);
    const [first,second,cost]=q.prompt.match(/\d+/g).map(Number);
    assert.equal(q.key,String(first+second));
    assert.ok(q.options.includes(String(first+second-cost)));
  }
});

for(const action of ["answer","hint"])test("a paused PDF sees a later "+action+" on the same question after reimport",async t=>{
  const {resume}=await import("../app/flow.mjs");
  const graph=scenarios();
  const paused=open(start(graph),"Cost");
  const other=open(lesson.beginDocument(graph,"Cost","Yerel",paused),"Cost");
  assert.equal(other.document.question.prompt,paused.document.question.prompt);
  const updated=action==="answer"?answer(other):lesson.documentHelp(other,"hint");
  const restored=resume(reload(t,updated),0);
  const a=answer(restored).attempts.at(-1);
  assert.equal(a.correct,true);
  assert.equal(action==="answer"?a.repeated:a.help,true);
  assert.equal(a.mastered,false);
});

test("an unreasoned multiple-choice answer at default confidence needs verification even on a real application",()=>{
  const graph=scenarios();
  const practice=open(start(graph),"Cost");
  const exam=lesson.startDay(start(graph),6);
  for(const s of [practice,exam]) {
    let task=s;
    while(task.document.activeId!==named(graph,"Cost"))task=answer(task);
    // On day 7 use the application after the recognition round.
    if(task.document.question.taskType!=="application") {
      while(task.document.run)task=answer(task);
      task=lesson.startDay(task,6);
      while(task.document.activeId!==named(graph,"Cost"))task=answer(task);
    }
    assert.equal(task.document.question.taskType,"application");
    const result=answer(task,{confidence:50,reason:"  "});
    const a=result.attempts.at(-1);
    assert.equal(a.correct,true);
    assert.equal(a.mastered,false);
    assert.equal(a.independent,false);
    assert.equal(a.uncertain,true);
    assert.ok(result.document.roadmap.path.includes(a.id));
    assert.equal(answer(task,{confidence:90}).attempts.at(-1).mastered,true);
  }
});
