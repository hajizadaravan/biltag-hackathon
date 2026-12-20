const test=require("node:test"),assert=require("node:assert/strict");
const flow=require("../app/flow.mjs");
const {analysisLesson}=require("../app/analysis.mjs");
const {graph}=require("../app/graph.mjs");
const teaching=require("./teaching.cjs");
const start=(language,adaptive=false,old=null)=>flow.start("Python",flow.material,flow.lesson,"Yerel",old,{sessionLearningLanguage:language,detectedSourceLanguage:"tr",adaptive,builtin:true});
for(const lang of ["en","az","tr"])test("authored content and exact source in "+lang,()=>{
 const s=start(lang,true);
 assert.equal(s.sessionLearningLanguage,lang);
 assert.equal(s.source,flow.material);
 assert.equal(s.nodes[0].quote,flow.lesson[0].quote);
 assert.match(s.adaptive.question.prompt,{en:/first/,az:/ilk/i,tr:/İlk/}[lang]);
 const id=s.adaptive.question.id;
 const first=flow.resolveAnswer(flow.recordAnswer(s,id,"zero",90,"I counted from zero"),id);
 assert.equal(first.attempts[0].correct,true);
 assert.equal(first.phase,"teach");
 const next=first.adaptive.question.id;
 const probe=flow.resolveAnswer(flow.recordAnswer(first,next,"3",90,"I counted from zero"),next);
 assert.equal(probe.adaptive.question.kind,"value");
 assert.match(probe.adaptive.question.prompt,{en:/third/,az:/üçüncü.*qiymət/,tr:/üçüncü.*değeri/}[lang]);
});
test("all built-in pedagogical fields have three versions",()=>{
 for(const node of [...flow.lesson,...analysisLesson])for(const key of ["quote","title","measure","predict","question","practice","hint","example","explanation"]){
  assert.ok(teaching.has(node[key]),key+" "+node[key]);
 }
});
test("language switching keeps prior evidence, drafts, original quotes and a single graph identity",()=>{
 const s=flow.submit(start("en"),"sıfır",90,"index starts at zero");
 s.draft={answer:"seven",reason:"English",confidence:75};
 const frozen=structuredClone(s);
 const changed=teaching.switchBuiltin(s,"az");
 assert.deepEqual(s,frozen);
 assert.deepEqual(changed.attempts,s.attempts);
 assert.deepEqual(changed.draft,s.draft);
 assert.equal(changed.nodes[0].title,"İlk mövqe");
 assert.equal(graph([s,changed]).length,2);
 assert.equal(changed.nodes[1].quote,s.nodes[1].quote);
});
test("cross-language answers are accepted without fuzzy credit for other values or language exercises",()=>{
 const {matchesAnswer}=require("./answer-language.cjs");
 for(const form of ["seven","7","yeddi","yedi","7.00"])assert.ok(matchesAnswer({},'measure',form,"7"));
 for(const form of ["8","seventeen","seven or eight","7 + 0"])assert.ok(!matchesAnswer({},'measure',form,"7"));
 assert.ok(matchesAnswer({},'practice',"işıq","light"));
 assert.ok(!matchesAnswer({languageExercise:true},'practice',"işıq","light"));
 assert.ok(matchesAnswer({acceptedAnswers:{teach:['günəş işığı']}},'teach','Günəş işığı','sunlight'));
});
test("changing the demo source language cannot reveal a protected quote or earn duplicate credit",()=>{
 const en=teaching.topics(flow.lesson,"en",true),az=teaching.topics(flow.lesson,"az",true);
 const material=nodes=>nodes.map(n=>n.quote).join("\n");
 assert.ok(teaching.containsQuotation(material(az),en[0]));
 let s=flow.start("Python",material(en),en,"Yerel",null,{builtin:true,sessionLearningLanguage:"en"});
 for(const answer of ["0","7","","0","32"])s=flow.submit(s,answer,90,"");
 const next=flow.start("Digər",material(az),az,"Yerel",s,{builtin:true,sessionLearningLanguage:"az"});
 assert.equal(graph([s,next]).length,2);
 assert.equal(next.nodes[0].priorGoal,"Python");
 assert.notEqual(next.nodes[0].measure,az[0].measure);
});
test("legacy course enrichment preserves the saved records and backfills prompt snapshots before translating",()=>{
 const s=flow.submit(flow.start("Python",flow.material,flow.lesson,"Yerel"),"0",90,"");
 delete s.attempts[0].prompt;
 const restored=teaching.withLanguages(s);
 assert.equal(restored.sessionLearningLanguage,"tr");
 assert.equal(restored.detectedSourceLanguage,"tr");
 const switched=teaching.switchBuiltin(restored,"az");
 assert.equal(switched.attempts[0].prompt,s.nodes[0].measure);
 assert.equal(switched.source,s.source);
 assert.equal(s.attempts[0].prompt,undefined);
 assert.equal(s.sessionLearningLanguage,undefined);
});
test("translated source exercises keep their identity and evidence across multiple switches",()=>{
 const node={...flow.lesson[0],title:"First",id:"concept-0-45",quote:"The first position has index zero."};
 const s=flow.start("Test",node.quote,[node],"Codex",null,{sessionLearningLanguage:"en"});
 const changed=teaching.switchGenerated(s,"tr",[{...node,title:"Birinci",practice:"Başka dilde aynı soru"}]);
 const again=teaching.switchGenerated(changed,"az",[{...changed.nodes[0],title:"Birinci mövqe",practice:"Başqa dildə eyni sual"}]);
 assert.equal(graph([s,changed,again]).length,1);
 const original=require('./mastery.cjs').exposedPractice({...s,phase:"practice",help:true});
 assert.equal(require('./mastery.cjs').exposedPractice({...again,phase:"practice",help:true}),original);
});
