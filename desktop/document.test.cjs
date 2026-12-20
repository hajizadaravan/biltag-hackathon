"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const {tmpdir}=require("node:os");
const path=require("node:path");
const {analyzePDF,analyzeText,validateDocument}=require("./document.cjs");
const {chunks}=require("./chunks.cjs");
const sample="Table of contents\nLecture 1. Light ....... 2\nLecture 2. Camera .... 3\fLecture 1. Light\n1.1 Color\nHue is the measured color. Tone is a brightness value.\fLecture 2. Camera\nImaging requires Hue. Imaging requires Hue. Lens is an optical element.";
const goal="Imaging";
async function temporary(t){
  const root=await fs.mkdtemp(path.join(tmpdir(),"learning-analysis-test-"));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  return root;
}

test("TOC, section hierarchy, cross-lecture prerequisites and evidence remain distinct",async()=>{
  const g=await analyzeText(sample,goal);
  assert.equal(g.toc.length,2);
  assert.equal(g.groups.length,3);
  assert.deepEqual(g.coverage.byLecture.map(l=>l.concepts),[2,2]);
  assert.deepEqual(g.coverage.coveredPages,[2,3]);
  assert.deepEqual(g.coverage.uncoveredPages,[1]);
  assert.deepEqual(g.nodes.map(n=>n.title),["Hue","Tone","Imaging","Lens"]);
  const [hue,tone,imaging,lens]=g.nodes;
  assert.equal(hue.parentId,g.groups[1].id);
  assert.deepEqual(imaging.requires,[hue.id]);
  assert.deepEqual(tone.requires,[]);
  assert.deepEqual(lens.requires,[]);
  assert.equal(g.edges.filter(e=>e.type==="requires").length,1);
  assert.equal(g.edges.filter(e=>e.type==="contains").length,5);
  assert.ok(g.nodes.every(n=>g.source.includes(n.sourceQuote)));
  assert.ok(g.edges.every(e=>e.reason));
  const changed=await analyzeText(sample,"Another goal");
  assert.deepEqual(g.nodes,changed.nodes);
});

test("exact page spans and arbitrary section numbers survive pages with shared lectures",async()=>{
  const graph=await analyzeText("Lecture 1. Ink\nRed is a\ncolor.\nLecture 2. Light\nWhite is a mix of\fall colors.\n2.8. Spectrum\nBlue is a short wavelength.\n2.8. Filters\nTint is the colored surface.",goal);
  assert.equal(new Set(graph.groups.map(g=>g.id)).size,4);
  assert.deepEqual(graph.nodes.find(n=>n.title==="White").sourcePages,[1,2]);
});
test("formula operands, not line order, determine the DAG",async()=>{
  const g=await analyzeText("Profit = Revenue - Cost\nRevenue = Price * Quantity\nCost = Material + Labor",goal);
  assert.equal(g.formulas.length,3);
  const [profit,revenue,cost]=g.nodes;
  assert.deepEqual(profit.requires,[revenue.id,cost.id]);
  assert.equal(validateDocument(g).at(-1),profit.id);
  await assert.rejects(analyzeText("A = B + C\nB = A + D",goal),/cyclic/);
});

test("one, hundreds and a duplicate concept without a model",async()=>{
  assert.equal((await analyzeText("Scale is the measured ratio.",goal)).nodes.length,1);
  const items=Array.from({length:265},(_,i)=>"Term"+i+" is an independent observation.");
  const g=await analyzeText(items.concat(items).join("\n"),goal);
  assert.equal(g.nodes.length,items.length);
  assert.ok(g.nodes.every(n=>!n.requires.length));
  assert.ok(g.nodes.every(n=>n.type==="concept"));
  await assert.rejects(analyzeText("   \f",goal),/OCR/);
});
test("malformed graph data, quotes, cycles, links and containment cannot pass",async()=>{
  const original=await analyzeText(sample,goal);
  for(const mutate of [
    g=>g.nodes[0].id=g.nodes[1].id,
    g=>g.nodes[0].id="invalid id",
    g=>g.nodes[0].sourceQuote="not in the source",
    g=>g.nodes[0].sourcePages=[3],
    g=>g.nodes[0].requires.push("absent"),
    g=>g.nodes[0].requires.push(g.nodes[0].id),
    g=>g.nodes[2].requires.push(g.nodes[0].id),
    g=>g.groups[1].parentId=g.groups[1].id,
    g=>g.edges.pop(),
    g=>g.edges.push({from:"?",to:"?",type:"requires",reason:"?"}),
    g=>{
      const [hue,,imaging]=g.nodes;
      hue.requires.push(imaging.id);
      g.edges.push({from:imaging.id,to:hue.id,type:"requires",reason:"cycle"});
    }
  ]){
    const value=structuredClone(original);mutate(value);
    assert.throws(()=>validateDocument(value));
  }
});

test("bounded non-lossy character segments including long lines and Unicode",()=>{
  const raw=("a".repeat(100)+"😀\n\n").repeat(110);
  const parts=[...chunks(raw,101)];
  assert.equal(parts.join(""),raw);
  assert.ok(parts.every(p=>p.length<=101&&p.isWellFormed()));
});
test("an interrupted model run resumes only completed work, validates output and persists route order",async t=>{
  const root=await temporary(t);
  const seen=[];
  const mock=async(model,prompt,payload)=>{
    assert.equal(model,"Ollama");
    assert.match(prompt,/adaptive learning architect/);
    const {source,targets}=JSON.parse(payload);
    if(targets)return "[]";
    const part=Object.values(source).join(" ");
    assert.ok(part.length<=2200);
    seen.push(part);
    if(seen.length===2)throw Error("interrupted");
    return JSON.stringify([{title:part.includes("Tone")?"Hue":"Imaging",description:source.s1,evidenceId:"s1",learningObjectives:["Identify the property."],misconceptions:[]}]);
  };
  const run=()=>analyzeText(sample,goal,root,()=>{},"Ollama",mock);
  await assert.rejects(run(),/interrupted/);
  const graph=await run();
  assert.equal(seen.length,3);
  assert.equal(seen[1],seen[2]);
  assert.deepEqual(await run(),graph);
  assert.equal(seen.length,3);
  const folder=path.join(root,"analysis",(await fs.readdir(path.join(root,"analysis")))[0]);
  const files=await fs.readdir(folder);
  assert.ok(files.includes("05-route.json")&&!files.some(f=>f.endsWith(".tmp")));
  await fs.writeFile(path.join(folder,"03-connections.json"),"{");
  assert.deepEqual(await run(),graph);
});

test("invalid connections and prerequisite cycles are skipped without losing valid edges",async t=>{
  const root=await temporary(t);
  const run=mock=>analyzeText(sample,goal,root,()=>{},"Ollama",mock,"en");
  const graph=await run((m,p,json)=>{
    const {targets}=JSON.parse(json);
    if(!targets)return "[]";
    const [hue,tone,imaging,lens]=targets.map(n=>n.id);
    const edge={from:imaging,to:lens,type:"requires",reason:"Use the imaging setup."};
    return JSON.stringify([
      null,{...edge,from:"unknown"},{...edge,to:imaging},{...edge,type:"contains"},
      {...edge,to:tone,reason:" "},{...edge,to:tone,reason:"Bu dərs Azərbaycan dilindədir."},
      {...edge,to:hue},edge,edge,{...edge,from:lens,to:hue},
      {...edge,from:lens,to:tone,type:"relatedTo"},
      {...edge,from:lens,to:tone},
    ]);
  });
  const [hue,tone,imaging,lens]=graph.nodes;
  assert.deepEqual(validateDocument(graph),[hue.id,imaging.id,lens.id,tone.id]);
  assert.deepEqual(lens.relatedTo,[tone.id]);
  assert.deepEqual(tone.requires,[lens.id]);
  assert.deepEqual(graph.edges.filter(e=>e.aiLanguage).map(e=>e.type),["requires","relatedTo","requires"]);
  const folder=path.join(root,"analysis",(await fs.readdir(path.join(root,"analysis")))[0]);
  await fs.unlink(path.join(folder,"03-connections.json"));
  assert.deepEqual(await run(()=>assert.fail("expected cached batches")),graph);
});

test("connections respect batch focus and prerequisites from earlier batches",async()=>{
  const raw=Array.from({length:12},(_,i)=>"Term"+i+" is "+"x".repeat(300)+".").join(" ");
  let first,second;
  const graph=await analyzeText(raw,goal,null,()=>{},"Ollama",(m,p,json)=>{
    const {targets,context}=JSON.parse(json);
    if(!targets)return "[]";
    if(!first){
      first=targets[0].id;
      second=context[0].id;
      return JSON.stringify([
        {from:second,to:context[1].id,type:"applies",reason:"Outside focus"},
        {from:first,to:second,type:"requires",reason:"First step"},
      ]);
    }
    if(!targets.some(n=>n.id===second))return "[]";
    return JSON.stringify([
      {from:second,to:first,type:"requires",reason:"Reverse"},
      {from:second,to:first,type:"applies",reason:"Application"},
    ]);
  });
  const order=validateDocument(graph);
  assert.ok(order.indexOf(first)<order.indexOf(second));
  assert.deepEqual(graph.edges.filter(e=>e.type!=="contains").map(e=>e.reason),["First step","Application"]);
});

test("extraction discards invalid items and keeps grounded concepts",async()=>{
  const raw="Hue is the measured color.";
  const valid={title:"Hue",description:"A color property.",evidenceId:"s1",learningObjectives:["Identify hue."],misconceptions:[]};
  const graph=await analyzeText(raw,goal,null,()=>{},"Ollama",(m,p,json)=>{
    if(JSON.parse(json).targets)return "[]";
    return JSON.stringify([null,{...valid,title:"Fake",evidenceId:"s2"},valid,
      {...valid,title:"Other",learningTitle:" "},{...valid,title:"Empty",learningObjectives:[]}]);
  });
  assert.deepEqual(graph.nodes.map(n=>n.title),["Hue"]);
  assert.equal(graph.nodes[0].description,valid.description);
  assert.equal(graph.nodes[0].sourceQuote,raw);
});
test("optional PDF integration verifies whole-document coverage and grounding", {skip:!process.env.LEARNING_TEST_PDF},async t=>{
  const root=await temporary(t);
  const graph=await analyzePDF(process.env.LEARNING_TEST_PDF,goal,root);
  assert.ok(graph.coverage.byLecture.every(l=>l.concepts>0));
  assert.ok(graph.nodes.every(n=>n.sourcePages.length&&graph.source.includes(n.sourceQuote)));
  assert.deepEqual(await analyzePDF(process.env.LEARNING_TEST_PDF,goal,root),graph);
});
